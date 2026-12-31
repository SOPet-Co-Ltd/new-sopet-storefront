import { createHmac, randomUUID } from 'node:crypto';

export const BFF_TS_HEADER = 'x-sopet-ts';
export const BFF_NONCE_HEADER = 'x-sopet-nonce';
export const BFF_SIG_HEADER = 'x-sopet-sig';

export function getBffSigningSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const secret = env.BFF_SIGNING_SECRET?.trim();
  return secret || null;
}

export function extractPathname(urlOrPathname: string): string {
  const trimmed = urlOrPathname.trim();
  if (!trimmed) {
    return '/';
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.pathname || '/';
  } catch {
    const withoutQuery = trimmed.split('?')[0]?.split('#')[0] ?? '/';
    return withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  }
}

export function computeBffSignature(
  secret: string,
  ts: string,
  nonce: string,
  method: string,
  pathname: string,
): string {
  const payload = `${ts}.${nonce}.${method.toUpperCase()}.${pathname}`;
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

/**
 * Generates per-request HMAC-SHA256 headers for BFF/SSR-to-backend GraphQL calls.
 * Returns `{}` when `BFF_SIGNING_SECRET` is unset (local dev/tests).
 */
export function buildBffSignatureHeaders(
  method: string,
  urlOrPathname: string,
  secret: string | null = getBffSigningSecret(),
  opts?: { nowSec?: number; nonce?: string },
): Record<string, string> {
  const trimmedSecret = secret?.trim();
  if (!trimmedSecret) {
    return {};
  }
  const ts = String(opts?.nowSec ?? Math.floor(Date.now() / 1000));
  const nonce = opts?.nonce ?? randomUUID();
  const pathname = extractPathname(urlOrPathname);
  const sig = computeBffSignature(trimmedSecret, ts, nonce, method, pathname);

  return {
    [BFF_TS_HEADER]: ts,
    [BFF_NONCE_HEADER]: nonce,
    [BFF_SIG_HEADER]: sig,
  };
}
