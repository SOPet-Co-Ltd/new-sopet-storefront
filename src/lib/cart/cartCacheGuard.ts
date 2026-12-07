/**
 * Tracks local cart edits so an in-flight Cart query that started earlier
 * cannot overwrite a newer quantity or resurrect a removed line (iss-0076).
 */
let epoch = 0;
let rejectStaleWrites = false;
let rejectToken = 0;

export function bumpCartEpoch(): number {
  epoch += 1;
  return epoch;
}

export function getCartEpoch(): number {
  return epoch;
}

/**
 * Call from the Cart query link when the response is older than a local edit.
 * The flag stays set through the microtasks that write the result into the
 * cache, then drops on the next turn so later cart writes are accepted.
 */
export function armStaleCartRejection(): void {
  rejectStaleWrites = true;
  const token = ++rejectToken;
  setTimeout(() => {
    if (rejectToken === token) {
      rejectStaleWrites = false;
    }
  }, 0);
}

export function shouldRejectStaleCartWrite(): boolean {
  return rejectStaleWrites;
}

export function resetCartCacheGuardForTests(): void {
  epoch = 0;
  rejectToken = 0;
  rejectStaleWrites = false;
}
