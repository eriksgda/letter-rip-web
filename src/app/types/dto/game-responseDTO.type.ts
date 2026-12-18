import { GameStatus } from './game-status.type';

export type GameResponseDTO = {
  id: string;
  word: string;
  points: number;
  status: GameStatus;
  tries: number;
  guesses: string[];
  playedIn: string;
}
