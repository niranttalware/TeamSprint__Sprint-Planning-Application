import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FormError } from '../core/models';
import { EntryLayout } from '../layout/entry-layout';
import { FormErrorMessage } from '../shared/form-error';

@Component({
  selector: 'app-setup',
  imports: [FormsModule, EntryLayout, FormErrorMessage],
  template: `
    <app-entry-layout>
      <form (ngSubmit)="submit()">
        <h1>Create the admin account</h1>
        <p class="hint">This is a one-time step. After logging in, you add the managers, and they add their developers.</p>
        <label for="name">Name</label>
        <input id="name" name="name" autocomplete="name" required [(ngModel)]="form.name" />
        <app-form-error [error]="error()" field="name" />
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required [(ngModel)]="form.email" />
        <app-form-error [error]="error()" field="email" />
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="new-password" required aria-describedby="password-hint" [(ngModel)]="form.password" />
        <p class="hint" id="password-hint">At least 8 characters</p>
        <app-form-error [error]="error()" field="password" />
        <app-form-error [error]="error()" />
        <button class="button primary" [disabled]="busy()">Create account</button>
      </form>
    </app-entry-layout>
  `,
})
export class Setup {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly form = { name: '', email: '', password: '' };
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);

  constructor() {
    this.auth.needsSetup().then(
      (needed) => { if (!needed) this.router.navigateByUrl('/login', { replaceUrl: true }); },
      (err) => this.error.set(toFormError(err)),
    );
  }

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.setup(this.form);
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }
}
