import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, AuthUser, InitialSetupRequest, LoginRequest } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiBase = '/api/auth';
  private readonly tokenKey = 'nikpal.access_token';

  readonly accessToken = signal<string | null>(localStorage.getItem(this.tokenKey));
  readonly currentUser = signal<AuthUser | null>(null);
  readonly isAuthenticated = computed(() => Boolean(this.accessToken()));

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/login`, payload, { withCredentials: true }).pipe(
      tap((response) => {
        const token = response.data?.accessToken;
        if (token) {
          this.setAccessToken(token);
        }
        if (response.data?.user) {
          this.currentUser.set(response.data.user);
        }
      }),
    );
  }

  setupStatus(): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.apiBase}/setup/status`);
  }

  createInitialSuperAdmin(payload: InitialSetupRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/setup`, payload);
  }

  logout(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/logout`, {}, { withCredentials: true }).pipe(
      tap(() => this.clearSession()),
    );
  }

  refresh(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/refresh`, {}, { withCredentials: true }).pipe(
      tap((response) => {
        const token = response.data?.accessToken;
        if (token) {
          this.setAccessToken(token);
        }
      }),
    );
  }

  me(): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.apiBase}/me`, { withCredentials: true }).pipe(
      tap((response) => {
        if (response.data?.user) {
          this.currentUser.set(response.data.user);
        }
      }),
    );
  }

  forgotPassword(identifier: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/forgot-password`, { identifier });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/change-password`, { currentPassword, newPassword }, { withCredentials: true });
  }

  setAccessToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
    this.accessToken.set(token);
  }

  clearSession(): void {
    localStorage.removeItem(this.tokenKey);
    this.accessToken.set(null);
    this.currentUser.set(null);
  }

  redirectToSessionExpired(): void {
    this.clearSession();
    void this.router.navigateByUrl('/auth/session-expired');
  }
}
