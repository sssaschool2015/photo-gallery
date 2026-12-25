export const HOST_ID_ALIAS = 'sai anandam';

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeLoginId(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function resolveLoginEmail(rawId: string, hostEmail: string): string | null {
  const normalized = normalizeLoginId(rawId);
  if (!normalized) return null;

  if (
    normalized === HOST_ID_ALIAS ||
    normalized === 'saianandam' ||
    normalized === 'sai-anandam'
  ) {
    return hostEmail.trim().toLowerCase();
  }

  if (SIMPLE_EMAIL_REGEX.test(normalized)) {
    return normalized;
  }

  return null;
}

export function validateSignInCredentials(
  rawId: string,
  password: string,
  hostEmail: string
):
  | { ok: true; email: string }
  | { ok: false; error: string } {
  const trimmedId = rawId.trim();
  if (!trimmedId) {
    return { ok: false, error: 'Please enter your ID or email address.' };
  }
  const email = resolveLoginEmail(trimmedId, hostEmail);
  if (!email) {
    return {
      ok: false,
      error: `Enter "${HOST_ID_ALIAS}" or a valid email address.`,
    };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }
  return { ok: true, email };
}

export function validateSignUpCredentials(
  rawEmail: string,
  password: string
):
  | { ok: true; email: string }
  | { ok: false; error: string } {
  const email = normalizeLoginId(rawEmail);
  if (!email || !SIMPLE_EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  return { ok: true, email };
}

export function mapAuthErrorMessage(code: string, fallback?: string): string {
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid ID or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid ID or email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please switch to Sign In.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact the school administrator.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled. Please tap Continue with Google again.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains.';
    default:
      return fallback || 'Unable to sign in right now. Please try again.';
  }
}
