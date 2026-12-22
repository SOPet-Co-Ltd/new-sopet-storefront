'use client';

import { useEffect } from 'react';
import { isAllowed3dsAuthorizeUri } from '@/lib/payment/authorizeUri';

const STORAGE_KEY_PREFIX = 'sopet:3ds-auto-redirect:';

/** Module-level fallback when sessionStorage throws (SPA session only). */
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
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(mark)}; Path=/; Max-Age=900; SameSite=Lax${secure}`;
}

/** True when this tab already left for this authorize URL (storage, memory, or cookie). */
export function hasCompleted3dsAutoRedirect(paymentId: string, authorizeUri: string): boolean {
  if (readStoredAuthorizeUri(threeDSAutoRedirectStorageKey(paymentId)) === authorizeUri) {
    return true;
  }
  return readCookieMark() === uriMark(paymentId, authorizeUri);
}

function readStoredAuthorizeUri(key: string): string | null {
  try {
    const fromStorage = sessionStorage.getItem(key);
    if (fromStorage !== null) {
      return fromStorage;
    }
  } catch {
    // fall through to memory
  }
  return memoryGate.get(key) ?? null;
}

function writeStoredAuthorizeUri(key: string, paymentId: string, authorizeUri: string): void {
  memoryGate.set(key, authorizeUri);
  writeCookieMark(uriMark(paymentId, authorizeUri));
  try {
    sessionStorage.setItem(key, authorizeUri);
  } catch {
    // memory and cookie already hold the one-shot mark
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
 * Writes `sopet:3ds-auto-redirect:{paymentId}` = authorizeUri before navigate;
 * skips when stored value equals the current authorizeUri.
 * Does not navigate when authorizeUri fails the https + Omise/ACS host allowlist.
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

    const key = threeDSAutoRedirectStorageKey(paymentId);
    if (hasCompleted3dsAutoRedirect(paymentId, authorizeUri)) {
      return;
    }

    writeStoredAuthorizeUri(key, paymentId, authorizeUri);
    navigate(authorizeUri);
  }, [paymentId, status, authorizeUri, navigate]);

  return null;
}
