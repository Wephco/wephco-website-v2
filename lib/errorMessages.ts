/**
 * Turns raw errors (Firebase Auth, Firestore, Storage, network, Next.js server
 * action errors) into plain-language messages that are safe to show to users.
 *
 * Users should never see vendor names, error codes or stack details such as
 * "Firebase: Error (auth/invalid-credential)." — those go to the console only.
 *
 * This file has no imports so it can be used from both client components and
 * server actions.
 */

export const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';

const MESSAGES_BY_CODE: Record<string, string> = {
  // ---- Sign in ----
  'auth/invalid-credential': 'The email or password you entered is incorrect.',
  'auth/invalid-login-credentials': 'The email or password you entered is incorrect.',
  'auth/wrong-password': 'The email or password you entered is incorrect.',
  'auth/user-not-found': 'We couldn’t find an account with that email address.',
  'auth/user-disabled': 'This account has been suspended. Please contact support for help.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a few minutes before trying again, or reset your password.',
  'auth/missing-password': 'Please enter your password.',
  'auth/missing-email': 'Please enter your email address.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-token-expired': 'Your session has expired. Please sign in again.',
  'auth/requires-recent-login': 'For your security, please sign in again and retry.',
  'auth/id-token-expired': 'Your session has expired. Please sign in again.',
  'auth/id-token-revoked': 'Your session has expired. Please sign in again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed before finishing. Please try again.',
  'auth/cancelled-popup-request': 'The sign-in window was closed before finishing. Please try again.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Please allow pop-ups and try again.',
  'auth/account-exists-with-different-credential':
    'An account already exists with this email using a different sign-in method.',

  // ---- Registration / profile ----
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
  'auth/email-already-exists': 'An account with this email already exists. Try signing in instead.',
  'auth/weak-password': 'Please choose a stronger password with at least 6 characters.',
  'auth/invalid-password': 'Please choose a stronger password with at least 6 characters.',
  'auth/phone-number-already-exists': 'This phone number is already linked to another account.',
  'auth/invalid-phone-number': 'Please enter a valid phone number.',
  'auth/invalid-display-name': 'Please enter a valid name.',
  'auth/invalid-photo-url': 'We couldn’t use that profile picture. Please try a different image.',
  'auth/operation-not-allowed': 'This sign-in method isn’t available right now. Please contact support.',

  // ---- Connectivity ----
  'auth/network-request-failed': 'We couldn’t connect. Please check your internet connection and try again.',
  'auth/internal-error': DEFAULT_ERROR_MESSAGE,
  'auth/quota-exceeded': 'We’re receiving a lot of requests right now. Please try again shortly.',

  // ---- File uploads ----
  'storage/unauthorized': 'We couldn’t upload your file. Please try again or contact support.',
  'storage/unauthenticated': 'Please sign in to upload files.',
  'storage/canceled': 'The upload was cancelled.',
  'storage/quota-exceeded': 'We can’t accept uploads right now. Please try again later.',
  'storage/retry-limit-exceeded': 'The upload took too long. Please check your connection and try again.',
  'storage/invalid-checksum': 'The file didn’t upload correctly. Please try again.',
  'storage/object-not-found': 'We couldn’t find that file. Please upload it again.',

  // ---- Database (client SDK codes, with or without prefix) ----
  'permission-denied': 'You don’t have permission to do that. If you think this is a mistake, please contact support.',
  unauthenticated: 'Your session has expired. Please sign in again.',
  unavailable: 'Our service is temporarily unavailable. Please try again in a moment.',
  'deadline-exceeded': 'The request took too long. Please check your connection and try again.',
  'resource-exhausted': 'We’re receiving a lot of requests right now. Please try again shortly.',
  'not-found': 'We couldn’t find what you were looking for. It may have been removed.',
  'already-exists': 'This record already exists.',
};

// Server-side (gRPC) database errors carry a numeric code and a message such
// as "7 PERMISSION_DENIED: Missing or insufficient permissions."
const GRPC_CODE_TO_NAME: Record<number, string> = {
  4: 'deadline-exceeded',
  5: 'not-found',
  6: 'already-exists',
  7: 'permission-denied',
  8: 'resource-exhausted',
  14: 'unavailable',
  16: 'unauthenticated',
};

// Messages that leak implementation details and must never reach the user.
const TECHNICAL_MESSAGE_PATTERN =
  /firebase|firestore|firebasestorage|googleapis|gcloud|grpc|bucket|auth\/|storage\/|PERMISSION_DENIED|UNAVAILABLE|DEADLINE_EXCEEDED|RESOURCE_EXHAUSTED|UNAUTHENTICATED|Server Components render|digest|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|\bundefined\b|\bnull\b|is not a function|is not defined|Cannot read prop|Unexpected token|status code \d{3}|^\s*\d{3}\s+forbidden/i;

const NETWORK_MESSAGE_PATTERN = /network|failed to fetch|load failed|fetch failed|offline/i;

const normaliseCode = (code: unknown): string | null => {
  if (typeof code === 'number') return GRPC_CODE_TO_NAME[code] ?? null;
  if (typeof code !== 'string' || !code) return null;
  return code.replace(/^firestore\//, '').trim();
};

/** Pull an error code out of an error object or a "Firebase: Error (auth/xyz)." message. */
const extractCode = (error: any, message: string): string | null => {
  const fromProp = normaliseCode(error?.code);
  if (fromProp && MESSAGES_BY_CODE[fromProp]) return fromProp;

  const inParens = message.match(/\(((?:auth|storage|firestore)\/[a-z-]+)\)/i);
  if (inParens) return normaliseCode(inParens[1]);

  const bare = message.match(/\b((?:auth|storage)\/[a-z-]+)\b/i);
  if (bare) return normaliseCode(bare[1]);

  const grpc = message.match(/^(\d+)\s+[A-Z_]+:/);
  if (grpc) return normaliseCode(Number(grpc[1]));

  return fromProp;
};

const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: 'Some of the information you entered is invalid. Please check and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You don’t have permission to do that.',
  404: 'We couldn’t find what you were looking for.',
  409: 'This record already exists.',
  413: 'That file is too large. Please choose a smaller file.',
  429: 'We’re receiving a lot of requests right now. Please try again shortly.',
};

/**
 * Returns a message that is safe and helpful to show to a user.
 *
 * - Known error codes are mapped to friendly text.
 * - Messages we wrote ourselves for users (e.g. "Only 2 seats remaining.") are
 *   passed through unchanged.
 * - Anything technical falls back to `fallback`.
 */
export const getFriendlyErrorMessage = (
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE
): string => {
  if (!error) return fallback;

  const anyError = error as any;
  const message: string =
    typeof error === 'string'
      ? error
      : typeof anyError?.message === 'string'
        ? anyError.message
        : '';

  const code = extractCode(anyError, message);
  if (code && MESSAGES_BY_CODE[code]) return MESSAGES_BY_CODE[code];

  // HTTP-style errors (axios / fetch wrappers)
  const apiMessage = anyError?.response?.data?.error ?? anyError?.response?.data?.message;
  if (typeof apiMessage === 'string' && apiMessage && !TECHNICAL_MESSAGE_PATTERN.test(apiMessage)) {
    return apiMessage;
  }
  const status = anyError?.response?.status ?? anyError?.status;
  if (typeof status === 'number') {
    if (HTTP_STATUS_MESSAGES[status]) return HTTP_STATUS_MESSAGES[status];
    if (status >= 500) return 'Our servers are having trouble right now. Please try again shortly.';
  }

  if (NETWORK_MESSAGE_PATTERN.test(message)) {
    return 'We couldn’t connect. Please check your internet connection and try again.';
  }

  if (/body exceeded|too large|payload/i.test(message)) {
    return 'That file is too large. Please choose a smaller file.';
  }

  if (message && !TECHNICAL_MESSAGE_PATTERN.test(message) && message.length <= 200) {
    return message;
  }

  return fallback;
};
