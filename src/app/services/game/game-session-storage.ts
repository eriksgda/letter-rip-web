export const ACTIVE_SESSION_KEY = 'letter-rip-session-id';
const PARTIAL_ROW_KEY_PREFIX = 'letter-rip-partial-row-';

export function partialRowKey(sessionId: string): string {
  return `${PARTIAL_ROW_KEY_PREFIX}${sessionId}`;
}
