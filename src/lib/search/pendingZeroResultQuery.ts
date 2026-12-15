const STORAGE_KEY = 'sopet_pending_zero_result_query';
const TTL_MS = 30 * 60 * 1000;

type PendingZeroResultPayload = {
  query: string;
  savedAt: number;
};

export function rememberZeroResultSearchQuery(query: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  const trimmed = query.trim();
  if (!trimmed) {
    return;
  }

  const payload: PendingZeroResultPayload = { query: trimmed, savedAt: Date.now() };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function consumePendingZeroResultSearchQuery(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  sessionStorage.removeItem(STORAGE_KEY);

  try {
    const payload = JSON.parse(raw) as PendingZeroResultPayload;
    if (Date.now() - payload.savedAt > TTL_MS) {
      return null;
    }
    return payload.query.trim() || null;
  } catch {
    return null;
  }
}
