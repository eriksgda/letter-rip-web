import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MatchHistoryDTO } from '../types/dto/match-historyDTO.type';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl: string = "http://localhost:8080/user/account";

  constructor(private httpClient: HttpClient) { }

  getUserMatchHistory(): Observable<MatchHistoryDTO> {
    return this.httpClient.get<MatchHistoryDTO>(`${this.apiUrl}/history`);
  }
}
