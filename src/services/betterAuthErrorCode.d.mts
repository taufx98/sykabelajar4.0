export function safeBetterAuthErrorCode(body: unknown): string;

export type SocialAuthErrorCategory = "account_not_linked" | "signup_disabled" | "cancelled" | "failed";
export function getSocialAuthErrorCategory(value: unknown): SocialAuthErrorCategory;
