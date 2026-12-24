export const ACCESS_TOKEN_KEY = 'auth-access-token';
export const REFRESH_TOKEN_KEY = 'auth-refresh-token';

function encode(value: unknown): string {
  return btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function makeToken(payload: unknown): string {
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`;
}

export function makeTokenWithExp(
  expiresInSeconds: number,
  extra: Record<string, unknown> = {}
): string {
  return makeToken({
    username: 'player',
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
    ...extra
  });
}
