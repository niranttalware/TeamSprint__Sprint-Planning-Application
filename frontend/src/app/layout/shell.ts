import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ROLE_NAMES } from '../core/models';
import { Avatar } from '../shared/avatar';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { Icon, IconName } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-shell',
  imports: [Avatar, ConfirmDialog, Icon, Logo, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a class="skip-link" href="#content" (click)="$event.preventDefault(); content.focus()">Skip to content</a>
    <div class="shell">
      <header class="sidebar">
        <a routerLink="/" class="brand"><app-logo /></a>
        <nav aria-label="Main">
          @for (link of links(); track link.path) {
            <a [routerLink]="link.path" routerLinkActive="current" ariaCurrentWhenActive="page"><app-icon [name]="link.icon" />{{ link.label }}</a>
          }
        </nav>
        <div class="account">
          <div class="who">
            <app-avatar [name]="auth.user()?.name ?? ''" />
            <span><strong>{{ auth.user()?.name }}</strong><small>{{ roleName() }}</small></span>
          </div>
          <a routerLink="/password"><app-icon name="lock" /><span>Change password</span></a>
          <button type="button" (click)="confirming.set(true)"><app-icon name="logout" /><span>Log out</span></button>
        </div>
      </header>
      <main id="content" tabindex="-1" #content><router-outlet /></main>
    </div>
    @if (confirming()) {
      <app-confirm-dialog heading="Log out?" action="Log out" [run]="ready"
        message="You will need your email and password to log in again."
        (closed)="confirming.set(false)" (confirmed)="logout()" />
    }
  `,
})
export class Shell {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly roleName = computed(() => ROLE_NAMES[this.auth.user()?.role ?? 'developer']);
  readonly confirming = signal(false);
  /** Logging out only clears this browser, so there is nothing to wait for. */
  readonly ready = () => Promise.resolve();

  readonly links = computed<{ path: string; label: string; icon: IconName }[]>(() =>
    this.auth.user()?.role !== 'developer'
      ? [{ path: '/dashboard', label: 'Dashboard', icon: 'dashboard' }, { path: '/sprints', label: 'Sprints', icon: 'sprints' }, { path: '/team', label: 'Team', icon: 'team' }]
      : [{ path: '/my-tasks', label: 'My tasks', icon: 'tasks' }, { path: '/my-results', label: 'My results', icon: 'results' }],
  );

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
