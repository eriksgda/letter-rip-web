export type LeaderboardPeriod = 'TODAY' | 'WEEK' | 'ALL_TIME';
export type LeaderboardMetric = 'POINTS' | 'NORMALIZED';

export type LeaderboardEntryDTO = {
  position: number;
  playerName: string;
  score: number;
  points: number;
  games: number;
  wins: number;
  winRate: number;
};

export type PageDataDTO = {
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
};

export type LeaderboardResponseDTO = {
  period: LeaderboardPeriod;
  board: string;
  metric: LeaderboardMetric;
  lengths: number[];
  pagination: PageDataDTO;
  entries: LeaderboardEntryDTO[];
  currentPlayer: LeaderboardEntryDTO | null;
};
