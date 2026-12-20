import { GameStatus } from './game-status.type';
import { DailyBonusType, GameMode } from './game-mode.type';
import { AchievementDTO } from './achievementDTO.type';

export type DailyBonusAwardDTO = {
  type: DailyBonusType;
  points: number;
};

export type GameResponseDTO = {
  id: string;
  word: string;
  points: number;
  status: GameStatus;
  tries: number;
  guesses: string[];
  playedIn: string;
  mode?: GameMode;
  challengeDate?: string | null;
  challengeLength?: number | null;
  bonuses?: DailyBonusAwardDTO[];
  newAchievements?: AchievementDTO[];
};
