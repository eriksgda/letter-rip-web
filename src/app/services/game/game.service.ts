import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { GameSessionDTO, GuessResultDTO } from '../../types/dto/game-sessionDTO.type';
import { DailyOverviewDTO } from '../../types/dto/dailyDTO.type';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GameService {

  private apiUrl: string = `${environment.apiBaseUrl}/game`;

  constructor(private httpClient: HttpClient) { }

  startGame(): Observable<GameSessionDTO> {
    return this.httpClient.post<GameSessionDTO>(`${this.apiUrl}/start`, {});
  }

  getActiveSession(): Observable<GameSessionDTO | null> {
    return this.httpClient.get<GameSessionDTO | null>(`${this.apiUrl}/active`);
  }

  getSession(sessionId: string): Observable<GameSessionDTO> {
    return this.httpClient.get<GameSessionDTO>(`${this.apiUrl}/sessions/${sessionId}`);
  }

  submitGuess(sessionId: string, guess: string): Observable<GuessResultDTO> {
    return this.httpClient.post<GuessResultDTO>(`${this.apiUrl}/sessions/${sessionId}/guess`, { guess });
  }

  giveUp(sessionId: string): Observable<GameResponseDTO> {
    return this.httpClient.post<GameResponseDTO>(`${this.apiUrl}/sessions/${sessionId}/give-up`, {});
  }

  getDailyOverview(): Observable<DailyOverviewDTO> {
    return this.httpClient.get<DailyOverviewDTO>(`${this.apiUrl}/daily`);
  }

  startDailyChallenge(length: number): Observable<GameSessionDTO> {
    return this.httpClient.post<GameSessionDTO>(`${this.apiUrl}/daily/${length}/start`, {});
  }

  startGuestGame(): Observable<GameSessionDTO> {
    return this.httpClient.post<GameSessionDTO>(`${this.apiUrl}/guest/start`, {});
  }

  getGuestSession(sessionId: string): Observable<GameSessionDTO> {
    return this.httpClient.get<GameSessionDTO>(`${this.apiUrl}/guest/sessions/${sessionId}`);
  }

  submitGuestGuess(sessionId: string, guess: string): Observable<GuessResultDTO> {
    return this.httpClient.post<GuessResultDTO>(`${this.apiUrl}/guest/sessions/${sessionId}/guess`, { guess });
  }

  giveUpGuest(sessionId: string): Observable<GameResponseDTO> {
    return this.httpClient.post<GameResponseDTO>(`${this.apiUrl}/guest/sessions/${sessionId}/give-up`, {});
  }
}
