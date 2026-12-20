import { GameResponseDTO } from './game-responseDTO.type';
import { PageDataDTO } from './leaderboardDTO.type';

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
