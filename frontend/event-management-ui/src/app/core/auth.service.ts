import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly key = 'xyz_events_auth';
  currentUser = signal<AuthResponse | null>(this.readStored());
  constructor(private http: HttpClient, private router: Router) {}
  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap(result => { localStorage.setItem(this.key, JSON.stringify(result)); this.currentUser.set(result); }));
  }
  register(fullName: string, email: string, password: string) {
    return this.http.post(`${environment.apiUrl}/auth/register`, { fullName, email, password });
  }
  updateProfile(fullName: string) {
    return this.http.put<{ fullName: string }>(`${environment.apiUrl}/auth/profile`, { fullName })
      .pipe(tap(result => {
        const current = this.currentUser();
        if (!current) return;
        const updated = { ...current, fullName: result.fullName };
        localStorage.setItem(this.key, JSON.stringify(updated));
        this.currentUser.set(updated);
      }));
  }
  profile() {
    return this.http.get<{ fullName: string; email: string; roles: string[] }>(`${environment.apiUrl}/auth/profile`);
  }
  logout() {
    localStorage.removeItem(this.key);
    this.currentUser.set(null);
    void this.router.navigateByUrl('/login');
  }
  token() { return this.currentUser()?.token ?? null; }
  hasRole(...roles: string[]) { return roles.some(role => this.currentUser()?.roles.includes(role)); }
  private readStored(): AuthResponse | null {
    try {
      const value = localStorage.getItem(this.key);
      if (!value) return null;
      const auth = JSON.parse(value) as AuthResponse;
      if (new Date(auth.expiresAtUtc) <= new Date()) { localStorage.removeItem(this.key); return null; }
      return auth;
    } catch { return null; }
  }
}
