import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Github, Link2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/store/AppContext';
import { useLanguage } from '@/lib/LanguageContext';
import { getLinkedSocialProviders, isBetterAuthEnabled, linkSocialAccount } from '@/services/auth.service';
import { getStagingBetterAuthClient, type BetterAuthSocialProvider } from '@/services/betterAuthApi.client';

const PROVIDERS: BetterAuthSocialProvider[] = ['google', 'github'];

export function SocialAccountConnections() {
  const { toast } = useApp();
  const { language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [available, setAvailable] = useState<BetterAuthSocialProvider[]>([]);
  const [linked, setLinked] = useState<BetterAuthSocialProvider[]>([]);
  const [loading, setLoading] = useState<BetterAuthSocialProvider | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const enabled = isBetterAuthEnabled();
  const text = (id: string, en: string) => language === 'en' ? en : id;

  const refreshLinked = useCallback(async () => {
    const client = getStagingBetterAuthClient();
    const [providers, linkedProviders] = await Promise.all([
      client.getAvailableSocialProviders(),
      getLinkedSocialProviders(),
    ]);
    setAvailable(PROVIDERS.filter((provider) => providers.includes(provider)));
    setLinked(PROVIDERS.filter((provider) => linkedProviders.includes(provider)));
    setLoadFailed(false);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void refreshLinked().catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [enabled, refreshLinked]);

  useEffect(() => {
    const linkedProvider = searchParams.get('socialLinked');
    if (linkedProvider !== 'google' && linkedProvider !== 'github') return;

    const label = linkedProvider === 'google' ? 'Google / Gmail' : 'GitHub';
    toast(text(`${label} berhasil dihubungkan ke akun SYKABELAJAR.`, `${label} has been linked to your SYKABELAJAR account.`), 'success');
    const next = new URLSearchParams(searchParams);
    next.delete('socialLinked');
    setSearchParams(next, { replace: true });
    void refreshLinked().catch(() => setLoadFailed(true));
  }, [searchParams, setSearchParams, toast, language, refreshLinked]);

  const handleLink = async (provider: BetterAuthSocialProvider) => {
    setLoading(provider);
    const callbackURL = `/profile/edit?tab=profile&socialLinked=${provider}`;
    try {
      const result = await linkSocialAccount(provider, callbackURL);
      if (!result.url) setLoading(null);
    } catch {
      toast(text(
        'Akun sosial belum berhasil dihubungkan. Pastikan kamu masuk dengan akun SYKABELAJAR yang benar dan email provider sesuai dengan email akun ini.',
        'The social account could not be linked. Make sure you are signed in to the correct SYKABELAJAR account and the provider email matches this account.',
      ), 'error');
      setLoading(null);
    }
  };

  if (!enabled) return null;

  return (
    <section className="mt-6 rounded-2xl border surface-border surface-card-bg p-5 sm:p-6" aria-labelledby="social-account-connections-title">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <ShieldCheck size={19} />
        </span>
        <div className="min-w-0">
          <h2 id="social-account-connections-title" className="font-display text-base font-bold text-fg">
            {text('Akun sosial yang terhubung', 'Connected social accounts')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted">
            {text(
              'Jika Google atau GitHub memakai email yang sudah terdaftar di SYKABELAJAR, masuk dahulu dengan metode akun tersebut lalu hubungkan secara manual di sini. Penautan memerlukan persetujuan OAuth dan email harus sesuai.',
              'If Google or GitHub uses an email already registered with SYKABELAJAR, sign in with that account method first, then link it here. Linking requires OAuth consent and the email must match.',
            )}
          </p>
        </div>
      </div>

      {loadFailed ? (
        <p role="alert" className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-fg-muted">
          {text('Status akun sosial belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.', 'Connected account status could not be loaded. Reload this page to try again.')}
        </p>
      ) : available.length === 0 ? (
        <p className="mt-4 text-xs text-fg-muted">
          {text('Belum ada provider sosial yang aktif di staging.', 'No social providers are enabled in staging.')}
        </p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {available.map((provider) => {
            const isLinked = linked.includes(provider);
            const label = provider === 'google' ? 'Google / Gmail' : 'GitHub';
            const Icon = provider === 'github' ? Github : Link2;
            return (
              <div key={provider} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border surface-border px-3 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon size={17} className="shrink-0 text-fg-muted" />
                  <span className="truncate text-sm font-semibold text-fg">{label}</span>
                </div>
                {isLinked ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 size={14} /> {text('Terhubung', 'Connected')}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={loading === provider}
                    disabled={loading !== null}
                    onClick={() => void handleLink(provider)}
                  >
                    {text('Hubungkan', 'Link')}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
