import { GameResponseDTO } from './game-responseDTO.type';

export type DailyState = 'AVAILABLE' | 'IN_PROGRESS' | 'FINISHED';

export type DailyChallengeDTO = {
  length: number;
  state: DailyState;
  sessionId: string | null;
  result: GameResponseDTO | null;
};

export type DailyBonusesDTO = {
  firstWinClaimed: boolean;
  firstWinPoints: number;
  allDailiesClaimed: boolean;
  allDailiesPoints: number;
  completedDailies: number;
  totalDailies: number;
};

export type DailyOverviewDTO = {
  date: string;
  challengeNumber: number;
  dailies: DailyChallengeDTO[];
  bonuses: DailyBonusesDTO;
};
