import { GameResponseDTO } from './game-responseDTO.type';

export type MatchHistoryDTO = {
  username: string;
  matchHistory: GameResponseDTO[];
}
