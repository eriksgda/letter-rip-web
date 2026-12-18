export type GameStatus = 'WIN' | 'DEFEAT';

export type GameResultDTO = {
  word: string;
  status: GameStatus;
  tries: number;
  guesses: string[];
  playedIn: string;
}
