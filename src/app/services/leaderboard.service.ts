import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LeaderboardResponseDTO } from '../types/dto/leaderboardDTO.type';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LeaderboardService {

  private apiUrl: string = `${environment.apiBaseUrl}/leaderboard`;

  constructor(private httpClient: HttpClient) { }

  getLeaderboard(period: string, board: string, page: number = 0, size: number = 10): Observable<LeaderboardResponseDTO> {
    const params = new HttpParams()
      .set('period', period)
      .set('board', board)
      .set('page', page.toString())
      .set('size', size.toString());

    return this.httpClient.get<LeaderboardResponseDTO>(this.apiUrl, { params });
  }
}
