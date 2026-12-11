import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ERROR_CODES } from './errorCodes';
import { DEFAULT_ERROR_MESSAGE, ERROR_MESSAGES, type ErrorMessageCode } from './errorMessages';

const SCREAMING_SNAKE_CODE = /^[A-Z][A-Z0-9_]*$/;

/** Append a stable code so shoppers can reference /errors-message or support. */
export function formatFallbackErrorMessage(message: string, code: string): string {
  const trimmed = message.trim();
  const normalizedCode = code.trim() || ERROR_CODES.UNKNOWN_ERROR;
  if (!trimmed) return `(${normalizedCode})`;
  return `${trimmed} (${normalizedCode})`;
}

type GraphQLErrorLike = {
  message?: string;
  extensions?: { code?: unknown; details?: unknown };
};

function promotionCodeFromDetails(details: unknown): string | null {
  if (!details || typeof details !== 'object') {
    return null;
  }
  const value = (details as { promotionCode?: unknown }).promotionCode;
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  return value.trim();
}

/** Promotion stack failures may include the failing code in GraphQL extensions.details. */
export function extractPromotionCode(error: unknown): string | null {
  if (CombinedGraphQLErrors.is(error)) {
    for (const graphError of error.errors) {
      const fromDetails = promotionCodeFromDetails(graphError.extensions?.details);
      if (fromDetails) {
        return fromDetails;
      }
    }
  }

  if (error && typeof error === 'object') {
    const record = error as {
      graphQLErrors?: GraphQLErrorLike[];
      errors?: GraphQLErrorLike[];
      extensions?: { details?: unknown };
    };

    for (const graphError of record.graphQLErrors ?? []) {
      const fromDetails = promotionCodeFromDetails(graphError.extensions?.details);
      if (fromDetails) {
        return fromDetails;
      }
    }

    for (const graphError of record.errors ?? []) {
      const fromDetails = promotionCodeFromDetails(graphError.extensions?.details);
      if (fromDetails) {
        return fromDetails;
      }
    }

    const fromDetails = promotionCodeFromDetails(record.extensions?.details);
    if (fromDetails) {
      return fromDetails;
    }
  }

  return null;
}

const OTP_VERIFY_RATE_LIMIT_DEFAULT_SECONDS = 60;
const OTP_SEND_TOO_MANY_DEFAULT_SECONDS = 5 * 60;

function codeFromGraphQLError(graphError: GraphQLErrorLike | undefined): string | null {
  const extensionCode = graphError?.extensions?.code;
  if (typeof extensionCode === 'string' && extensionCode.length > 0) {
    return extensionCode;
  }

  const message = graphError?.message?.trim();
  if (message && SCREAMING_SNAKE_CODE.test(message)) {
    return message;
  }

  return null;
}

function codeFromMessage(message: string | undefined): string | null {
  if (!message) return null;
  const trimmed = message.trim();
  if (SCREAMING_SNAKE_CODE.test(trimmed)) {
    return trimmed;
  }

  // Legacy human messages that embed a code, e.g. "Promotion not eligible: GUEST".
  const embedded = trimmed.match(/\b([A-Z][A-Z0-9_]{3,})\b/);
  return embedded?.[1] ?? null;
}

/**
 * Extract a stable error code from Apollo / Nest GraphQL / REST-shaped errors.
 * Prefers `extensions.code`, then treat SCREAMING_SNAKE `message` as the code.
 */
export function extractErrorCode(error: unknown): string | null {
  if (CombinedGraphQLErrors.is(error)) {
    for (const graphError of error.errors) {
      const code = codeFromGraphQLError(graphError);
      if (code) return code;
    }
  }

  if (error && typeof error === 'object') {
    const record = error as {
      graphQLErrors?: GraphQLErrorLike[];
      errors?: GraphQLErrorLike[];
      extensions?: { code?: unknown };
      code?: unknown;
      error?: { code?: unknown; message?: unknown };
      message?: string;
    };

    const nestedCode = record.error?.code;
    if (typeof nestedCode === 'string' && nestedCode.length > 0) {
      return nestedCode;
    }

    if (typeof record.code === 'string' && SCREAMING_SNAKE_CODE.test(record.code)) {
      return record.code;
    }

    const extensionCode = record.extensions?.code;
    if (typeof extensionCode === 'string' && extensionCode.length > 0) {
      return extensionCode;
    }

    for (const graphError of record.graphQLErrors ?? []) {
      const code = codeFromGraphQLError(graphError);
      if (code) return code;
    }

    for (const graphError of record.errors ?? []) {
      const code = codeFromGraphQLError(graphError);
      if (code) return code;
    }

    const fromMessage = codeFromMessage(record.message);
    if (fromMessage) return fromMessage;

    const nestedMessage =
      typeof record.error?.message === 'string' ? record.error.message : undefined;
    const fromNestedMessage = codeFromMessage(nestedMessage);
    if (fromNestedMessage) return fromNestedMessage;
  }

  if (error instanceof Error) {
    return codeFromMessage(error.message);
  }

  return null;
}

function retryAfterSecondsFromDetails(details: unknown): number | null {
  if (!details || typeof details !== 'object') {
    return null;
  }
  const value = (details as { retryAfterSeconds?: unknown }).retryAfterSeconds;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.floor(value);
}

/** Remaining wait from GraphQL `extensions.details.retryAfterSeconds` when present. */
export function extractRetryAfterSeconds(error: unknown): number | null {
  if (CombinedGraphQLErrors.is(error)) {
    for (const graphError of error.errors) {
      const seconds = retryAfterSecondsFromDetails(graphError.extensions?.details);
      if (seconds != null) {
        return seconds;
      }
    }
  }

  if (error && typeof error === 'object') {
    const record = error as {
      extensions?: { details?: unknown };
      details?: unknown;
      graphQLErrors?: GraphQLErrorLike[];
      errors?: GraphQLErrorLike[];
    };

    const fromRoot =
      retryAfterSecondsFromDetails(record.extensions?.details) ??
      retryAfterSecondsFromDetails(record.details);
    if (fromRoot != null) {
      return fromRoot;
    }

    for (const graphError of record.graphQLErrors ?? []) {
      const seconds = retryAfterSecondsFromDetails(graphError.extensions?.details);
      if (seconds != null) {
        return seconds;
      }
    }

    for (const graphError of record.errors ?? []) {
      const seconds = retryAfterSecondsFromDetails(graphError.extensions?.details);
      if (seconds != null) {
        return seconds;
      }
    }
  }

  return null;
}

export function isOtpVerifyRateLimitError(error: unknown): boolean {
  const code = extractErrorCode(error);
  return code === ERROR_CODES.RATE_LIMIT_EXCEEDED || code === ERROR_CODES.TOO_MANY_REQUESTS;
}

/** AF-OTP-14: wrong-OTP verify lockout copy with explicit wait time. */
export function formatOtpVerifyRateLimitMessage(retryAfterSeconds: number): string {
  const seconds = Math.max(1, Math.floor(retryAfterSeconds));
  return `ใส่รหัส OTP ผิดหลายครั้งเกินไป กรุณารอ ${seconds} วินาทีแล้วลองใหม่`;
}

export function formatOtpSendTooManyAttemptsMessage(retryAfterSeconds: number): string {
  const seconds = Math.max(1, Math.floor(retryAfterSeconds));
  return `ขอรหัส OTP บ่อยเกินไป กรุณารอ ${seconds} วินาทีแล้วลองใหม่`;
}

export function getErrorMessageByCode(
  code: string | null | undefined,
  fallback: string = DEFAULT_ERROR_MESSAGE,
): string {
  if (!code) {
    return formatFallbackErrorMessage(fallback, ERROR_CODES.UNKNOWN_ERROR);
  }

  const mapped = ERROR_MESSAGES[code as ErrorMessageCode];
  if (mapped) return mapped;

  return formatFallbackErrorMessage(fallback, code);
}

const CONNECTION_ERROR_MESSAGE_PATTERNS = [
  'failed to fetch',
  'networkerror when attempting to fetch',
  'load failed',
  'network request failed',
  'internet connection appears to be offline',
] as const;

function errorMessageText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return '';
}

/** Uncoded fetch / offline failures from Apollo HttpLink (not GraphQL business errors). */
export function isConnectionError(error: unknown): boolean {
  if (extractErrorCode(error)) {
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }

  const message = errorMessageText(error).toLowerCase();
  return CONNECTION_ERROR_MESSAGE_PATTERNS.some((pattern) => message.includes(pattern));
}

/**
 * Map any thrown / returned error to shopper-facing Thai copy.
 * Connection failures use catalog network copy; uncoded errors use the fallback only.
 * Unknown coded errors append `(CODE)` for support lookup via `getErrorMessageByCode`.
 */
export function getErrorMessage(error: unknown, fallback: string = DEFAULT_ERROR_MESSAGE): string {
  if (isConnectionError(error)) {
    return ERROR_MESSAGES[ERROR_CODES.NETWORK_ERROR];
  }

  const code = extractErrorCode(error);
  if (!code) {
    const trimmed = fallback.trim();
    return trimmed || ERROR_MESSAGES[ERROR_CODES.UNKNOWN_ERROR];
  }

  return getErrorMessageByCode(code, fallback);
}

const OTP_SEND_FALLBACK = 'ส่งรหัส OTP ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const OTP_VERIFY_FALLBACK = 'รหัส OTP ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง';

/** Shopper-readable copy for login / checkout OTP send failures. */
export function getOtpSendErrorMessage(error: unknown): string {
  if (isConnectionError(error)) {
    return ERROR_MESSAGES[ERROR_CODES.NETWORK_ERROR];
  }

  const code = extractErrorCode(error);
  if (code === ERROR_CODES.TOO_MANY_ATTEMPTS) {
    const seconds = extractRetryAfterSeconds(error) ?? OTP_SEND_TOO_MANY_DEFAULT_SECONDS;
    return formatOtpSendTooManyAttemptsMessage(seconds);
  }

  return getErrorMessage(error, OTP_SEND_FALLBACK);
}

/** Shopper-readable copy for OTP verify failures. */
export function getOtpVerifyErrorMessage(error: unknown): string {
  if (isConnectionError(error)) {
    return ERROR_MESSAGES[ERROR_CODES.NETWORK_ERROR];
  }

  if (isOtpVerifyRateLimitError(error)) {
    const seconds = extractRetryAfterSeconds(error) ?? OTP_VERIFY_RATE_LIMIT_DEFAULT_SECONDS;
    return formatOtpVerifyRateLimitMessage(seconds);
  }

  return getErrorMessage(error, OTP_VERIFY_FALLBACK);
}
