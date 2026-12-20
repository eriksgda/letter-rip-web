export type PlayerStatusDTO = {
  playerName: string;
  totalPoints: number;
  totalGames: number;
  wonGames: number;
  defeatedGames: number;
  winRate: number;
  currentRanking: number;
  memberSince: string;
  averageTriesPerGame: number;
  bestScore: number;
  lastPlayedAt: string | null;
  currentStreak: number;
  longestStreak: number;
};
