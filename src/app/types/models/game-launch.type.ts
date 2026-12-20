export type GameLaunch =
  | { kind: 'FREE_NEW' }
  | { kind: 'FREE_RESUME' }
  | { kind: 'GUEST_NEW' }
  | { kind: 'GUEST_RESUME' }
  | { kind: 'DAILY'; length: number };
