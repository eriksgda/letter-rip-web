import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MatchDetailDTO, MatchHistoryDTO } from '../types/dto/match-historyDTO.type';
import { PlayerStatusDTO } from '../types/dto/player-statusDTO.type';
import { DeleteAccountResponseDTO, UpdateAccountResponseDTO } from '../types/dto/accountDTO.type';
import { AchievementsResponseDTO } from '../types/dto/achievementDTO.type';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl: string = `${environment.apiBaseUrl}/user/account`;

  constructor(private httpClient: HttpClient) { }

  getUserMatchHistory(page: number = 0, size: number = 10): Observable<MatchHistoryDTO> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.httpClient.get<MatchHistoryDTO>(`${this.apiUrl}/history`, { params });
  }

  getMatchDetail(gameId: string): Observable<MatchDetailDTO> {
    return this.httpClient.get<MatchDetailDTO>(`${this.apiUrl}/history/${gameId}`);
  }

  getUserStatus(): Observable<PlayerStatusDTO> {
    return this.httpClient.get<PlayerStatusDTO>(`${this.apiUrl}/status`);
  }

  getAchievements(): Observable<AchievementsResponseDTO> {
    return this.httpClient.get<AchievementsResponseDTO>(`${this.apiUrl}/achievements`);
  }

  updateAccount(newUsername: string, newPassword: string): Observable<UpdateAccountResponseDTO> {
    return this.httpClient.patch<UpdateAccountResponseDTO>(`${this.apiUrl}/update`, {
      newUsername,
      newPassword
    });
  }

  deleteAccount(): Observable<DeleteAccountResponseDTO> {
    return this.httpClient.delete<DeleteAccountResponseDTO>(`${this.apiUrl}/delete`);
  }
}
