import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, toFormError } from '../core/api.service';
import { plannedEndDate, today } from '../core/dates';
import { FormError, STATUSES, Sprint, Task, TaskInput } from '../core/models';
import { Dialog } from '../shared/dialog';
import { FormErrorMessage } from '../shared/form-error';

@Component({
  selector: 'app-task-form',
  imports: [DatePipe, FormsModule, Dialog, FormErrorMessage],
  template: `
    <app-dialog [heading]="task() ? 'Edit task ' + task()!.taskNo : 'New task'" (closed)="closed.emit()">
      <form (ngSubmit)="save()">
        <label for="title">Title</label>
        <input id="title" name="title" required maxlength="120" [(ngModel)]="form.title" />
        <app-form-error [error]="error()" field="title" />
        <label for="description">Description <small>optional</small></label>
        <textarea id="description" name="description" rows="3" maxlength="2000" [(ngModel)]="form.description"></textarea>
        <app-form-error [error]="error()" field="description" />
        <label for="assignee">Developer</label>
        <select id="assignee" name="assignee" required [(ngModel)]="form.assigneeId">
          <option value="" disabled>Choose a developer</option>
          @for (person of developers(); track person.id) {
            <option [value]="person.id">{{ person.name }}{{ person.active ? '' : ' (switched off)' }}</option>
          }
        </select>
        <app-form-error [error]="error()" field="assigneeId" />
        <div class="field-row">
          <div>
            <label for="start">Start date</label>
            <input id="start" name="start" type="date" required [min]="sprint().startDate" [max]="sprint().endDate" [(ngModel)]="form.startDate" />
            <app-form-error [error]="error()" field="startDate" />
          </div>
          <div>
            <label for="planned">Planned hours</label>
            <input id="planned" name="planned" type="number" required min="0.25" max="1000" step="0.25" [(ngModel)]="form.plannedHours" />
            <app-form-error [error]="error()" field="plannedHours" />
          </div>
        </div>
        <p class="plan-preview" aria-live="polite">
          @if (previewEnd(); as end) {
            Planned finish: <strong>{{ end | date: 'EEE d MMM y' }}</strong>
            @if (end > sprint().endDate) { <span class="warn">This is after the sprint ends.</span> }
          } @else { Planned finish appears here. 6 hours count as one working day. }
        </p>
        @if (task()) {
          <div class="field-row">
            <div>
              <label for="status">Status</label>
              <select id="status" name="status" [(ngModel)]="form.status">
                @for (status of statuses; track status) { <option [value]="status">{{ status }}</option> }
              </select>
            </div>
            <div>
              <label for="actual">Actual hours</label>
              <input id="actual" name="actual" type="number" min="0" max="1000" step="0.25" [(ngModel)]="form.actualHours" />
              <app-form-error [error]="error()" field="actualHours" />
            </div>
          </div>
          @if (form.status === 'Done') {
            <label for="completed">Finished on</label>
            <input id="completed" name="completed" type="date" [max]="today" [(ngModel)]="form.completedOn" />
            <app-form-error [error]="error()" field="completedOn" />
          }
        }
        <app-form-error [error]="error()" />
        <div class="dialog-actions">
          <button type="button" class="button" (click)="closed.emit()">Cancel</button>
          <button class="button primary" [disabled]="busy()">{{ task() ? 'Save changes' : 'Add task' }}</button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class TaskForm implements OnInit {
  private readonly api = inject(ApiService);
  readonly sprint = input.required<Sprint>();
  readonly developers = input.required<Task['assignee'][]>();
  readonly task = input<Task>();
  readonly closed = output<void>();
  readonly saved = output<Task>();
  readonly statuses = STATUSES;
  readonly today = today();
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);
  form: TaskInput = {
    title: '', description: '', assigneeId: '', startDate: '', plannedHours: null, status: 'To Do', actualHours: null, completedOn: null,
  };

  ngOnInit(): void {
    const task = this.task();
    if (task) {
      const { title, description, startDate, plannedHours, status, actualHours, completedOn } = task;
      this.form = { title, description, assigneeId: task.assignee.id, startDate, plannedHours, status, actualHours, completedOn: completedOn ?? this.today };
    } else {
      const { startDate, endDate } = this.sprint();
      this.form.startDate = this.today >= startDate && this.today <= endDate ? this.today : startDate;
    }
  }

  previewEnd = () => plannedEndDate(this.form.startDate, this.form.plannedHours);

  async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const task = this.task();
      this.saved.emit(await (task ? this.api.updateTask(task.id, this.form) : this.api.createTask(this.sprint().id, this.form)));
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }
}
