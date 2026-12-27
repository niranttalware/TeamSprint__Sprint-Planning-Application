import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FormError, Sprint, SprintInput, TeamMember } from '../core/models';
import { Dialog } from '../shared/dialog';
import { FormErrorMessage } from '../shared/form-error';
import { LeadSelect } from '../shared/lead-select';

@Component({
  selector: 'app-sprint-form',
  imports: [FormsModule, Dialog, FormErrorMessage, LeadSelect],
  template: `
    <app-dialog [heading]="sprint() ? 'Edit sprint' : 'New sprint'" (closed)="closed.emit()">
      <form (ngSubmit)="save()">
        <label for="name">Sprint name</label>
        <input id="name" name="name" required maxlength="80" [(ngModel)]="form.name" />
        <app-form-error [error]="error()" field="name" />
        <label for="goal">Goal <small>optional</small></label>
        <input id="goal" name="goal" maxlength="300" [(ngModel)]="form.goal" />
        <app-form-error [error]="error()" field="goal" />
        @if (!sprint() && people().length) {
          <app-lead-select label="Team" [people]="people()" [(value)]="managerId" />
          <app-form-error [error]="error()" field="managerId" />
        }
        <div class="field-row">
          <div>
            <label for="start">Start date</label>
            <input id="start" name="start" type="date" required [(ngModel)]="form.startDate" />
            <app-form-error [error]="error()" field="startDate" />
          </div>
          <div>
            <label for="end">End date</label>
            <input id="end" name="end" type="date" required [min]="form.startDate" [(ngModel)]="form.endDate" />
            <app-form-error [error]="error()" field="endDate" />
          </div>
        </div>
        <app-form-error [error]="error()" />
        <div class="dialog-actions">
          <button type="button" class="button" (click)="closed.emit()">Cancel</button>
          <button class="button primary" [disabled]="busy()">{{ sprint() ? 'Save changes' : 'Create sprint' }}</button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class SprintForm implements OnInit {
  private readonly api = inject(ApiService);
  readonly sprint = input<Sprint>();
  readonly closed = output<void>();
  readonly saved = output<Sprint>();
  form: SprintInput = { name: '', goal: '', startDate: '', endDate: '' };
  private readonly auth = inject(AuthService);
  /** Filled only for the admin, who can create a sprint for any team. */
  readonly people = signal<TeamMember[]>([]);
  managerId = this.auth.user()?.id ?? '';
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);

  ngOnInit(): void {
    const sprint = this.sprint();
    if (sprint) this.form = { name: sprint.name, goal: sprint.goal, startDate: sprint.startDate, endDate: sprint.endDate };
    else if (this.auth.isAdmin()) this.api.team().then((people) => this.people.set(people), (err) => this.error.set(toFormError(err)));
  }

  async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const sprint = this.sprint();
      this.saved.emit(await (sprint ? this.api.updateSprint(sprint.id, this.form) : this.api.createSprint({ ...this.form, managerId: this.managerId })));
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }
}
