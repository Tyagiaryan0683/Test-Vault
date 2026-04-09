import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../constants/api.constants';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userSignal = signal<any>(null);
  public user = this.userSignal.asReadonly();
  public isAuthenticated = computed(() => !!this.userSignal());

  constructor(private http: HttpClient, private router: Router) {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('testvault_user');
      if (stored) {
        this.userSignal.set(JSON.parse(stored));
      }
    }
  }

  login(credentials: { email: string; password: any }): Observable<any> {
    return this.http.post<any>(`${API_BASE_URL}/auth/login`, credentials).pipe(
      tap(res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('testvault_token', res.data.accessToken);
          localStorage.setItem('testvault_user', JSON.stringify(res.data.user));
        }
        this.userSignal.set(res.data.user);
      })
    );
  }

  signup(data: any): Observable<any> {
    return this.http.post<any>(`${API_BASE_URL}/auth/register`, data).pipe(
      tap(res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('testvault_token', res.data.accessToken);
          localStorage.setItem('testvault_user', JSON.stringify(res.data.user));
        }
        this.userSignal.set(res.data.user);
      })
    );
  }

  logout() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('testvault_token');
      localStorage.removeItem('testvault_user');
    }
    this.userSignal.set(null);
    this.router.navigate(['/login']);
  }
}
