export type GameLaunch =
  | { kind: 'FREE_NEW' }
  | { kind: 'FREE_RESUME' }
  | { kind: 'DAILY'; length: number };
