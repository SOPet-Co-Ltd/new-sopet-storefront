'use client';

import { useEffect } from 'react';
import { isAllowed3dsAuthorizeUri } from '@/lib/payment/authorizeUri';

const STORAGE_KEY_PREFIX = 'sopet:3ds-auto-redirect:';

/** Module-level fallback when web storage throws (SPA session only). */
const memoryGate = new Map<string, string>();

export function threeDSAutoRedirectStorageKey(paymentId: string): string {
  return `${STORAGE_KEY_PREFIX}${paymentId}`;
}

/** Clears in-memory gate (tests / optional SPA reset). */
export function resetPayment3dsAutoRedirectMemory(): void {
  memoryGate.clear();
}

const COOKIE_NAME = 'sopet_3ds';

function uriMark(paymentId: string, authorizeUri: string): string {
  let hash = 0;
  for (let i = 0; i < authorizeUri.length; i += 1) {
    hash = (hash * 31 + authorizeUri.charCodeAt(i)) >>> 0;
  }
  return `${paymentId}.${hash.toString(16)}`;
}

function readCookieMark(): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${COOKIE_NAME}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function writeCookieMark(mark: string): void {
  if (typeof document === 'undefined') return;
  const https = window.location.protocol === 'https:';
  // SameSite=None; Secure so a cross-site POST return from ACS still sends the mark.
  // HTTP (local) cannot use None, so Lax stays for non-https.
  const sameSite = https ? '; Secure; SameSite=None' : '; SameSite=Lax';
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(mark)}; Path=/; Max-Age=900${sameSite}`;
}

function clearCookieMark(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
}

function readWebStorageItem(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeWebStorageItem(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // memory and the other stores still hold the one-shot mark
  }
}

function removeWebStorageItem(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

/**
 * True when this browser already left for 3DS on this payment.
 * Any mark for the paymentId counts (session, local, memory, or cookie) so a
 * slightly different authorizeUri cannot replay the same Beam challenge
 * (iss-0101 / CH_AUTHENTICATION_FAILED).
 */
export function hasCompleted3dsAutoRedirect(paymentId: string, authorizeUri: string): boolean {
  const key = threeDSAutoRedirectStorageKey(paymentId);
  if (readStoredAuthorizeUri(key) !== null) {
    return true;
  }
  const mark = readCookieMark();
  if (!mark) {
    return false;
  }
  return mark === uriMark(paymentId, authorizeUri) || mark.startsWith(`${paymentId}.`);
}

function readStoredAuthorizeUri(key: string): string | null {
  const fromSession = readWebStorageItem(sessionStorage, key);
  if (fromSession !== null) {
    return fromSession;
  }
  const fromLocal = readWebStorageItem(localStorage, key);
  if (fromLocal !== null) {
    return fromLocal;
  }
  return memoryGate.get(key) ?? null;
}

function writeStoredAuthorizeUri(key: string, paymentId: string, authorizeUri: string): void {
  memoryGate.set(key, authorizeUri);
  writeCookieMark(uriMark(paymentId, authorizeUri));
  writeWebStorageItem(sessionStorage, key, authorizeUri);
  // localStorage survives iOS/ITP dropping sessionStorage and bounce-deleting cookies
  // after the Beam cross-site hop (iss-0101).
  writeWebStorageItem(localStorage, key, authorizeUri);
}

/** Call before navigating to Beam from auto-redirect or the manual 3DS button. */
export function markPayment3dsAutoRedirect(paymentId: string, authorizeUri: string): void {
  writeStoredAuthorizeUri(threeDSAutoRedirectStorageKey(paymentId), paymentId, authorizeUri);
}

/** Drop the one-shot gate for an abandoned payment so a retry payment can auto-redirect. */
export function clearPayment3dsAutoRedirect(paymentId: string): void {
  const key = threeDSAutoRedirectStorageKey(paymentId);
  memoryGate.delete(key);
  removeWebStorageItem(sessionStorage, key);
  removeWebStorageItem(localStorage, key);
  const mark = readCookieMark();
  if (mark?.startsWith(`${paymentId}.`)) {
    clearCookieMark();
  }
}

function isEmbeddedFrame(): boolean {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

function defaultNavigate(authorizeUri: string): void {
  window.location.href = authorizeUri;
}

export type Payment3dsAutoRedirectProps = {
  paymentId: string;
  status: string | null | undefined;
  authorizeUri: string | null | undefined;
  /** Test seam / optional override; production uses window.location.href */
  navigate?: (uri: string) => void;
};

/**
 * One-shot 3DS auto-redirect gate (AC-003 / AC-012).
 * Writes sessionStorage, localStorage, and `sopet_3ds` before navigate;
 * skips when this paymentId already has a mark.
 * Does not navigate when authorizeUri fails the https + Beam/ACS host allowlist.
 */
export function Payment3dsAutoRedirect({
  paymentId,
  status,
  authorizeUri,
  navigate = defaultNavigate,
}: Payment3dsAutoRedirectProps): null {
  useEffect(() => {
    if (status !== 'pending') {
      return;
    }
    if (!authorizeUri) {
      return;
    }
    if (!isAllowed3dsAuthorizeUri(authorizeUri)) {
      return;
    }

    if (isEmbeddedFrame()) {
      return;
    }

    if (hasCompleted3dsAutoRedirect(paymentId, authorizeUri)) {
      return;
    }

    markPayment3dsAutoRedirect(paymentId, authorizeUri);
    navigate(authorizeUri);
  }, [paymentId, status, authorizeUri, navigate]);

  return null;
}
