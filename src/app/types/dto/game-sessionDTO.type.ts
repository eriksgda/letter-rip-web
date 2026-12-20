import { LetterState } from '../enums/letter-state.enum';
import { GameResponseDTO } from './game-responseDTO.type';
import { GameMode } from './game-mode.type';

export type SubmittedGuessDTO = {
  guess: string;
  letters: LetterState[];
}

export type GameSessionDTO = {
  sessionId: string;
  wordLength: number;
  attemptsTotal: number;
  guesses: SubmittedGuessDTO[];
  mode?: GameMode;
  challengeDate?: string | null;
  challengeLength?: number | null;
}

export type GuessResultDTO = {
  sessionId: string;
  guess: string;
  letters: LetterState[];
  finished: boolean;
  result: GameResponseDTO | null;
}
