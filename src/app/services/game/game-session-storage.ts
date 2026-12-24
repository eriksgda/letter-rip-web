export const ACTIVE_SESSION_KEY = 'letter-rip-session-id';
export const GUEST_ACTIVE_SESSION_KEY = 'letter-rip-guest-session-id';
const PARTIAL_ROW_KEY_PREFIX = 'letter-rip-partial-row-';

export function partialRowKey(sessionId: string): string {
  return `${PARTIAL_ROW_KEY_PREFIX}${sessionId}`;
}

export function safeSessionGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSessionSet(key: string, value: string): boolean {
  try {
    sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeSessionRemove(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore blocked storage errors
  }
}
