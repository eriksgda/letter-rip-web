import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MatchHistoryDTO } from '../types/dto/match-historyDTO.type';
import { PlayerStatusDTO } from '../types/dto/player-statusDTO.type';
import { DeleteAccountResponseDTO, UpdateAccountResponseDTO } from '../types/dto/accountDTO.type';
import { AchievementsResponseDTO } from '../types/dto/achievementDTO.type';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl: string = "http://localhost:8080/user/account";

  constructor(private httpClient: HttpClient) { }

  getUserMatchHistory(): Observable<MatchHistoryDTO> {
    return this.httpClient.get<MatchHistoryDTO>(`${this.apiUrl}/history`);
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
