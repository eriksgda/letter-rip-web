import { GameResponseDTO } from './game-responseDTO.type';
import { PageDataDTO } from './leaderboardDTO.type';
import { GameStatus } from './game-status.type';
import { GameMode } from './game-mode.type';
import { SubmittedGuessDTO } from './game-sessionDTO.type';

export type GuessDistributionDTO = {
  tries: number;
  count: number;
};

export type MatchHistoryStatsDTO = {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPoints: number;
  distribution: GuessDistributionDTO[];
};

export type MatchHistoryDTO = {
  username: string;
  pagination: PageDataDTO;
  stats: MatchHistoryStatsDTO;
  matchHistory: GameResponseDTO[];
};

export type MatchDetailDTO = {
  id: string;
  word: string;
  status: GameStatus;
  tries: number;
  points: number;
  playedIn: string;
  mode?: GameMode;
  challengeDate?: string | null;
  challengeLength?: number | null;
  guesses: SubmittedGuessDTO[];
};
