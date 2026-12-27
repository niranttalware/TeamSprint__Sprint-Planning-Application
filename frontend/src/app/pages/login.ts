import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FormError } from '../core/models';
import { EntryLayout } from '../layout/entry-layout';
import { FormErrorMessage } from '../shared/form-error';

@Component({
  selector: 'app-login',
  imports: [FormsModule, EntryLayout, FormErrorMessage],
  template: `
    <app-entry-layout>
      <form (ngSubmit)="submit()">
        <h1>Log in</h1>
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required [(ngModel)]="form.email" />
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required [(ngModel)]="form.password" />
        <app-form-error [error]="error()" />
        <button class="button primary" [disabled]="busy()">Log in</button>
        <p class="hint">No account? Your manager can add you to the team.</p>
      </form>
    </app-entry-layout>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly form = { email: '', password: '' };
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);

  constructor() {
    this.auth.needsSetup().then(
      (needed) => { if (needed) this.router.navigateByUrl('/setup', { replaceUrl: true }); },
      (err) => this.error.set(toFormError(err)),
    );
  }

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.login(this.form);
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }
}
