import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FormError } from '../core/models';
import { ToastService } from '../core/toast.service';
import { EntryLayout } from '../layout/entry-layout';
import { FormErrorMessage } from '../shared/form-error';

@Component({
  selector: 'app-change-password',
  imports: [FormsModule, EntryLayout, FormErrorMessage],
  template: `
    <app-entry-layout>
      <form (ngSubmit)="submit()">
        <h1>{{ forced ? 'Choose your own password' : 'Change password' }}</h1>
        @if (forced) { <p class="hint">Your manager gave you a temporary password. Replace it to continue.</p> }
        <label for="current">{{ forced ? 'Temporary password' : 'Current password' }}</label>
        <input id="current" name="current" type="password" autocomplete="current-password" required [(ngModel)]="form.currentPassword" />
        <app-form-error [error]="error()" field="currentPassword" />
        <label for="new">New password</label>
        <input id="new" name="new" type="password" autocomplete="new-password" required aria-describedby="new-hint" [(ngModel)]="form.newPassword" />
        <p class="hint" id="new-hint">At least 8 characters</p>
        <app-form-error [error]="error()" field="newPassword" />
        <label for="repeat">New password again</label>
        <input id="repeat" name="repeat" type="password" autocomplete="new-password" required [(ngModel)]="repeat" />
        <app-form-error [error]="error()" field="repeat" />
        <app-form-error [error]="error()" />
        <button class="button primary" [disabled]="busy()">Save password</button>
        <button type="button" class="link" (click)="leave()">{{ forced ? 'Log out' : 'Cancel' }}</button>
      </form>
    </app-entry-layout>
  `,
})
export class ChangePassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly forced = this.auth.user()?.mustChangePassword ?? false;
  readonly form = { currentPassword: '', newPassword: '' };
  repeat = '';
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);

  async submit(): Promise<void> {
    if (this.form.newPassword !== this.repeat) {
      this.error.set({ field: 'repeat', message: 'The two new passwords do not match' });
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.changePassword(this.form);
      this.toast.show('Password saved');
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }

  leave(): void {
    if (this.forced) this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
