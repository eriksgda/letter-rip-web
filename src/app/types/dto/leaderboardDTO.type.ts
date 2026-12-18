export type LeaderboardEntryDTO = {
  playerName: string;
  totalPoints: number;
  totalGames: number;
  wonGames: number;
  winRate: number;
  position: number;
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

export type LeaderboardPageDTO = {
  pagination: PageDataDTO;
  leaderboard: LeaderboardEntryDTO[];
};
