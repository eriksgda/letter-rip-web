export type GameStatus = 'WIN' | 'DEFEAT' | 'GIVE_UP';

export type GameResultDTO = {
  word: string;
  status: GameStatus;
  tries: number;
  guesses: string[];
  playedIn: string;
}
