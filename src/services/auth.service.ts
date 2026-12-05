import { supabase } from '@/lib/supabase';
import { env } from '@/lib/env';
import { getStagingBetterAuthClient, isBetterAuthFrontendEnabledForSupabase } from '@/services/betterAuthApi.client';
import {
  broadcastBetterAuthSessionEvent,
  createBetterAuthSessionBridge,
} from '@/services/betterAuthSessionBridge.mjs';
import { publishAuthSessionEvent } from '@/services/authSessionEvents.mjs';
import { resolveSafeInternalRedirect } from '@/lib/safeInternalRedirect.mjs';
import {
  confirmSessionAfterSignIn,
  getAuthRetryAtUtc,
  isD1FreeQuotaError,
  isValidBetterAuthSignInUser,
} from '@/services/authSessionConfirmation.mjs';

export const LOGIN_REJECTION_SIGNOUT_KEY = 'syka_login_rejection_signout_v1';
export const LOGIN_IN_PROGRESS_KEY = 'syka_auth_login_in_progress_v1';

/** True only for the exact non-production Better Auth preview + staging project. */
export function isBetterAuthEnabled(): boolean {
  return isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl);
}

/** Keep password changes behind the same provider boundary as sign-in/session handling. */
export async function updatePassword(newPassword: string, currentPassword?: string): Promise<void> {
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    if (!currentPassword) throw new Error('AUTH_CURRENT_PASSWORD_REQUIRED');
    await getStagingBetterAuthClient().changePassword(currentPassword, newPassword, true);
    return;
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export interface ApplicationAuthSession {
  user: {
    id: string;
    email?: string;
    emailVerified?: boolean;
  };
}

export type ApplicationAuthEvent =
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY'
  | 'MFA_CHALLENGE_VERIFIED';

export type ApplicationAuthListener = (
  event: ApplicationAuthEvent,
  session: ApplicationAuthSession | null,
) => void;

type ApplicationAuthSubscription = {
  data: { subscription: { unsubscribe: () => void } };
};

function toApplicationSession(
  value: Awaited<ReturnType<ReturnType<typeof getStagingBetterAuthClient>['getSession']>>,
): ApplicationAuthSession | null {
  if (!value) return null;
  return {
    user: {
      id: value.user.id,
      email: value.user.email,
      emailVerified: value.user.emailVerified,
    },
  };
}

export async function signIn(email: string, password: string) {
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    const client = getStagingBetterAuthClient();
    // The credential POST is sent exactly once. Only the subsequent safe
    // session GET receives bounded retries if cookie visibility is delayed.
    const credentialResult = await client.signInWithEmail(email.trim(), password);
    try {
      const session = await confirmSessionAfterSignIn(() => client.getSession());
      publishAuthSessionEvent('SIGNED_IN', session.user.id);
      broadcastBetterAuthSessionEvent('SIGNED_IN');
      return { user: session.user, session: session.session };
    } catch (error) {
      const retryAtUtc = getAuthRetryAtUtc(error);
      // The successful credential response can preserve the account identity,
      // but it is not proof of a readable session or a Supabase resource token.
      // On the exact D1 daily quota response, show recovery until get-session works.
      if (!isD1FreeQuotaError(error) || !retryAtUtc ||
          !isValidBetterAuthSignInUser(credentialResult.user)) {
        throw error;
      }
      publishAuthSessionEvent('SIGNED_IN', credentialResult.user.id);
      broadcastBetterAuthSessionEvent('SIGNED_IN');
      return {
        user: credentialResult.user,
        session: null,
        authUnavailableRetryAtUtc: retryAtUtc,
      };
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithSocial(
  provider: 'google' | 'github',
  callbackURL: string,
  options: { requestSignUp?: boolean; errorCallbackURL?: string } = {},
) {
  if (!isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    throw new Error('BETTER_AUTH_SOCIAL_SIGNIN_DISABLED');
  }
  const safeCallbackPath = resolveSafeInternalRedirect(callbackURL, window.location.origin);
  const safeCallbackURL = new URL(safeCallbackPath, window.location.origin).toString();
  const safeErrorCallbackPath = resolveSafeInternalRedirect(
    options.errorCallbackURL ?? '/login?oauthError=1',
    window.location.origin,
  );
  const safeErrorCallbackURL = new URL(safeErrorCallbackPath, window.location.origin).toString();
  const result = await getStagingBetterAuthClient().signInWithSocial(provider, safeCallbackURL, {
    ...(options.requestSignUp === true ? { requestSignUp: true } : {}),
    errorCallbackURL: safeErrorCallbackURL,
  });
  if (result.url) window.location.assign(result.url);
  return result;
}

export async function getLinkedSocialProviders(): Promise<('google' | 'github')[]> {
  if (!isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    throw new Error('BETTER_AUTH_SOCIAL_SIGNIN_DISABLED');
  }
  return getStagingBetterAuthClient().getLinkedSocialProviders();
}

/**
 * Link a Google/GitHub identity to the currently authenticated Better Auth user.
 * This is an explicit, session-bound flow; normal social sign-in never links implicitly.
 */
export async function linkSocialAccount(
  provider: 'google' | 'github',
  callbackURL: string,
) {
  if (!isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    throw new Error('BETTER_AUTH_SOCIAL_SIGNIN_DISABLED');
  }
  const safeCallbackPath = resolveSafeInternalRedirect(callbackURL, window.location.origin);
  const safeCallbackURL = new URL(safeCallbackPath, window.location.origin).toString();
  const result = await getStagingBetterAuthClient().linkSocial(provider, safeCallbackURL);
  if (result.url) window.location.assign(result.url);
  return result;
}

export async function signUp(
  email: string,
  password: string,
  profile: {
    username: string;
    full_name: string;
    account_type: 'student' | 'teacher' | 'organizer';
    birth_date?: string;
    institution?: string;
    grade?: string;
    subjects?: string;
    referral_id?: string;
  },
) {
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    return getStagingBetterAuthClient().signUp({
      email,
      password,
      name: profile.full_name,
      username: profile.username,
      accountType: profile.account_type,
      callbackURL: new URL('/auth/verified', window.location.origin).toString(),
      ...(profile.birth_date ? { birthDate: profile.birth_date } : {}),
      ...(profile.institution ? { institution: profile.institution } : {}),
      ...(profile.grade ? { grade: profile.grade } : {}),
      ...(profile.subjects ? { subjects: profile.subjects } : {}),
      ...(profile.referral_id ? { referralCode: profile.referral_id } : {}),
    });
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: profile },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    await getStagingBetterAuthClient().signOut();
    publishAuthSessionEvent('SIGNED_OUT', null);
    broadcastBetterAuthSessionEvent('SIGNED_OUT');
    return;
  }

  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function getSession(): Promise<ApplicationAuthSession | null> {
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    return toApplicationSession(await getStagingBetterAuthClient().getSession());
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(
  callback: ApplicationAuthListener,
): ApplicationAuthSubscription {
  if (!isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(
        event as ApplicationAuthEvent,
        session as ApplicationAuthSession | null,
      );
    });
  }

  const client = getStagingBetterAuthClient();
  const bridge = createBetterAuthSessionBridge({
    onSessionChanged: () => client.invalidateResourceTokenCache(),
    getSession: async () => {
      const session = await client.getSession();
      return session
        ? { user: { id: session.user.id, email: session.user.email }, session: { expiresAt: session.session.expiresAt } }
        : null;
    },
    onChange: (event, session) => {
      callback(
        event as ApplicationAuthEvent,
        session ? { user: { id: session.user.id, email: session.user.email } } : null,
      );
    },
  });

  return {
    data: {
      subscription: {
        unsubscribe: () => bridge.unsubscribe(),
      },
    },
  };
}

/**
 * Resend the account email-verification challenge through the selected auth
 * provider. Better Auth staging uses a numeric OTP; legacy Supabase keeps its
 * existing link flow. The response must not disclose account existence.
 */
export async function sendVerificationEmail(email: string, callbackURL?: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('EMAIL_INVALID');
  }

  const destinationPath = resolveSafeInternalRedirect(
    callbackURL ?? '/auth/verified',
    window.location.origin,
  );
  const destination = new URL(destinationPath, window.location.origin).toString();
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    await getStagingBetterAuthClient().sendVerificationOtp(normalizedEmail);
    return;
  }

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizedEmail,
    options: { emailRedirectTo: destination },
  });
  if (error) throw error;
}

export async function resetPassword(email: string, redirectTo?: string) {
  const redirectPath = resolveSafeInternalRedirect(
    redirectTo ?? '/reset-password',
    window.location.origin,
  );
  const destination = new URL(redirectPath, window.location.origin).toString();
  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    await getStagingBetterAuthClient().requestPasswordReset(email, destination);
    return;
  }

  const legacyRedirectPath = redirectTo ?? '/#/login';
  const safeLegacyPath = resolveSafeInternalRedirect(legacyRedirectPath, window.location.origin);
  const legacyRedirect = new URL(safeLegacyPath, window.location.origin).toString();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: legacyRedirect });
  if (error) throw error;
}

/** Complete a password reset using the currently selected provider's trusted recovery session/token. */
export async function completePasswordReset(token: string, newPassword: string): Promise<void> {
  if (newPassword.length < 8) throw new Error('PASSWORD_RESET_INPUT_INVALID');

  if (isBetterAuthFrontendEnabledForSupabase(env.supabaseUrl)) {
    await getStagingBetterAuthClient().resetPassword(token, newPassword);
    return;
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
