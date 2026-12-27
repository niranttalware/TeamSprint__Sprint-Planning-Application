import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Session, User } from './models';

const STORAGE_KEY = 'team-sprint-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(readSession());

  readonly user = computed<User | null>(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly homePath = computed(() => (this.user()?.role === 'developer' ? '/my-tasks' : '/dashboard'));

  async needsSetup(): Promise<boolean> {
    return (await firstValueFrom(this.http.get<{ needsSetup: boolean }>('/api/auth/setup'))).needsSetup;
  }

  setup = (body: { name: string; email: string; password: string }) => this.start('/api/auth/setup', body);
  login = (body: { email: string; password: string }) => this.start('/api/auth/login', body);
  changePassword = (body: { currentPassword: string; newPassword: string }) => this.start('/api/auth/password', body);

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  private async start(url: string, body: object): Promise<void> {
    const session = await firstValueFrom(this.http.post<Session>(url, body));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }
}

function readSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}
