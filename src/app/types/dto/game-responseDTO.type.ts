import { GameStatus } from './game-resultDTO.type';

export type GameResponseDTO = {
  id: string;
  word: string;
  points: number;
  status: GameStatus;
  tries: number;
  guesses: string[];
  playedIn: string;
}
