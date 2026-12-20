export type AchievementCode =
  | 'FIRST_WIN'
  | 'FIRST_TRY_WIN'
  | 'STREAK_7'
  | 'STREAK_30'
  | 'ALL_LENGTHS_3_12'
  | 'LONG_WORD_12'
  | 'WINS_100'
  | 'GAMES_500'
  | 'DAILIES_100';

export type AchievementDTO = {
  code: AchievementCode;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  target: number;
};

export type AchievementsResponseDTO = {
  unlockedCount: number;
  totalCount: number;
  achievements: AchievementDTO[];
};
