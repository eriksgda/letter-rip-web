import { AchievementCode } from '../dto/achievementDTO.type';

export type AchievementMeta = {
  icon: string;
  titleKey: string;
  bodyKey: string;
  unitKey?: string;
};

export const ACHIEVEMENT_META: Record<AchievementCode, AchievementMeta> = {
  FIRST_WIN: {
    icon: 'sparkles',
    titleKey: 'achievements.firstWin.title',
    bodyKey: 'achievements.firstWin.body'
  },
  FIRST_TRY_WIN: {
    icon: 'target',
    titleKey: 'achievements.firstTry.title',
    bodyKey: 'achievements.firstTry.body'
  },
  STREAK_7: {
    icon: 'flame',
    titleKey: 'achievements.streak7.title',
    bodyKey: 'achievements.streak7.body',
    unitKey: 'achievements.unitDays'
  },
  STREAK_30: {
    icon: 'flame',
    titleKey: 'achievements.streak30.title',
    bodyKey: 'achievements.streak30.body',
    unitKey: 'achievements.unitDays'
  },
  ALL_LENGTHS_3_12: {
    icon: 'star',
    titleKey: 'achievements.allLengths.title',
    bodyKey: 'achievements.allLengths.body',
    unitKey: 'achievements.unitLengths'
  },
  LONG_WORD_12: {
    icon: 'book-open',
    titleKey: 'achievements.longWord.title',
    bodyKey: 'achievements.longWord.body',
    unitKey: 'achievements.unitLetters'
  },
  WINS_100: {
    icon: 'trophy',
    titleKey: 'achievements.wins100.title',
    bodyKey: 'achievements.wins100.body'
  },
  GAMES_500: {
    icon: 'gamepad-2',
    titleKey: 'achievements.games500.title',
    bodyKey: 'achievements.games500.body'
  },
  DAILIES_100: {
    icon: 'calendar-days',
    titleKey: 'achievements.dailies100.title',
    bodyKey: 'achievements.dailies100.body'
  }
};

export function achievementMeta(code: AchievementCode): AchievementMeta {
  return ACHIEVEMENT_META[code] ?? {
    icon: 'medal',
    titleKey: 'achievements.locked',
    bodyKey: 'achievements.subtitle'
  };
}
