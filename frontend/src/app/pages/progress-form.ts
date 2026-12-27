import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, toFormError } from '../core/api.service';
import { FormError, ProgressInput, STATUSES, Status, Task } from '../core/models';
import { Dialog } from '../shared/dialog';
import { FormErrorMessage } from '../shared/form-error';

@Component({
  selector: 'app-progress-form',
  imports: [FormsModule, Dialog, FormErrorMessage],
  template: `
    <app-dialog [heading]="task().title" (closed)="closed.emit()">
      <form (ngSubmit)="save()">
        <fieldset>
          <legend>Status</legend>
          <div class="choices">
            @for (status of statuses; track status) {
              <label><input type="radio" name="status" [value]="status" [(ngModel)]="form.status" /> {{ status }}</label>
            }
          </div>
        </fieldset>
        <label for="actual">Hours spent so far</label>
        <input id="actual" name="actual" type="number" min="0" max="1000" step="0.25" aria-describedby="actual-hint" [(ngModel)]="form.actualHours" />
        <p class="hint" id="actual-hint">Total for the whole task. {{ task().plannedHours }} hours were planned.</p>
        <app-form-error [error]="error()" field="actualHours" />
        <app-form-error [error]="error()" />
        <div class="dialog-actions">
          <button type="button" class="button" (click)="closed.emit()">Cancel</button>
          <button class="button primary" [disabled]="busy()">Save progress</button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class ProgressForm implements OnInit {
  private readonly api = inject(ApiService);
  readonly task = input.required<Task>();
  readonly startWith = input.required<Status>();
  readonly closed = output<void>();
  readonly saved = output<Task>();
  readonly statuses = STATUSES;
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);
  form: ProgressInput = { status: 'To Do', actualHours: null };

  ngOnInit(): void {
    this.form = { status: this.startWith(), actualHours: this.task().actualHours };
  }

  async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      this.saved.emit(await this.api.updateProgress(this.task().id, this.form));
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }
}
