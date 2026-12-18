import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { GameResultDTO } from '../../types/dto/game-resultDTO.type';

@Injectable({
  providedIn: 'root'
})
export class GameService {

  private apiUrl: string = "http://localhost:8080/game";

  constructor(private httpClient: HttpClient) { }

  startGame(): Observable<{ word: string, wordLength: number, guessesLength: number }> {
    return this.httpClient.get<{ word: string, wordLength: number, guessesLength: number }>(`${this.apiUrl}/start`);
  }

  postResult(dto: GameResultDTO): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/done`, dto);
  }
}
