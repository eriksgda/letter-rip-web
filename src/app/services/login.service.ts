import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { LoginResponse } from '../types/dto/login-responseDTO.type';
import { tap } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class LoginService {

  private apiUrl: string = "http://localhost:8080/user/auth/login";

  constructor(private httpClient: HttpClient, private authService: AuthService) { }

  login(username: string, password: string) {
    return this.httpClient.post<LoginResponse>(this.apiUrl, { username, password }).pipe(
      tap((value) => {
        this.authService.setAuthTokens(value.access_token, value.refresh_token);
      })
    )
  }
}
