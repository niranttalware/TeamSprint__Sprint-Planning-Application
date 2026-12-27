import { Component, input, output, signal } from '@angular/core';
import { toFormError } from '../core/api.service';
import { Dialog } from './dialog';

/** Asks before doing something that cannot be undone, and stays open if it fails. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Dialog],
  template: `
    <app-dialog [heading]="heading()" (closed)="closed.emit()">
      <p>{{ message() }}</p>
      @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
      <div class="dialog-actions">
        <button type="button" class="button" (click)="closed.emit()">Cancel</button>
        <button type="button" class="button danger" [disabled]="busy()" (click)="confirm()">{{ action() }}</button>
      </div>
    </app-dialog>
  `,
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly action = input.required<string>();
  readonly run = input.required<() => Promise<unknown>>();
  readonly closed = output<void>();
  readonly confirmed = output<void>();
  readonly busy = signal(false);
  readonly error = signal('');

  async confirm(): Promise<void> {
    this.busy.set(true);
    try {
      await this.run()();
      this.confirmed.emit();
    } catch (err) {
      this.error.set(toFormError(err).message);
      this.busy.set(false);
    }
  }
}
