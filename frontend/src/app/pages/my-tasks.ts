import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ApiService, toFormError } from '../core/api.service';
import { Status, Task } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TimingBadge } from '../shared/timing-badge';
import { ProgressForm } from './progress-form';

@Component({
  selector: 'app-my-tasks',
  imports: [DatePipe, ProgressForm, TimingBadge],
  template: `
    <div class="page-head"><h1>My tasks</h1></div>
    @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
    @if (tasks(); as tasks) {
      @if (!tasks.length) {
        <section class="card empty"><h2>No tasks yet</h2><p>Tasks appear here when your manager assigns them to you.</p></section>
      }
      @for (group of groups(); track group.status) {
        <section>
          <h2>{{ group.label }} <small>{{ group.tasks.length }}</small></h2>
          <ul class="task-list">
            @for (task of group.tasks; track task.id) {
              <li class="card" [class.is-done]="task.status === 'Done'">
                <div>
                  <h3>{{ task.title }}</h3>
                  <p class="hint">{{ task.sprint.name }}</p>
                  @if (task.description) { <p class="description">{{ task.description }}</p> }
                  <p class="facts">
                    @if (task.completedOn) { <span>Finished {{ task.completedOn | date: 'EEE d MMM' }}</span> }
                    @else { <span>Finish by <strong>{{ task.plannedEndDate | date: 'EEE d MMM' }}</strong></span> }
                    <span>{{ task.actualHours ?? 0 }}h spent, {{ task.plannedHours }}h planned</span>
                    <app-timing-badge [timing]="task.timing" />
                  </p>
                  @if (task.status === 'In Progress') {
                    <div class="meter" aria-hidden="true"><span [class.over]="(task.actualHours ?? 0) > task.plannedHours" [style.width.%]="hoursUsed(task)"></span></div>
                  }
                </div>
                <div class="actions">
                  @switch (task.status) {
                    @case ('To Do') { <button type="button" class="button primary" [disabled]="busy()" [attr.aria-label]="'Start ' + task.title" (click)="start(task)">Start</button> }
                    @case ('In Progress') {
                      <button type="button" class="button" [attr.aria-label]="'Update hours for ' + task.title" (click)="edit(task, 'In Progress')">Update hours</button>
                      <button type="button" class="button primary" [attr.aria-label]="'Finish ' + task.title" (click)="edit(task, 'Done')">Finish</button>
                    }
                    @case ('Done') { <button type="button" class="button" [attr.aria-label]="'Correct ' + task.title" (click)="edit(task, 'Done')">Correct</button> }
                  }
                </div>
              </li>
            }
          </ul>
        </section>
      }
    } @else if (!error()) { <p class="hint">Loading…</p> }
    @if (editing(); as edit) {
      <app-progress-form [task]="edit.task" [startWith]="edit.status" (closed)="editing.set(null)" (saved)="saved($event)" />
    }
  `,
})
export class MyTasks {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  readonly tasks = signal<Task[] | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly editing = signal<{ task: Task; status: Status } | null>(null);
  readonly groups = computed(() => {
    const labels: [Status, string][] = [['In Progress', 'In progress'], ['To Do', 'To do'], ['Done', 'Done']];
    return labels
      .map(([status, label]) => ({
        status,
        label,
        tasks: (this.tasks() ?? [])
          .filter((task) => task.status === status)
          .sort((a, b) => status === 'Done'
            ? b.completedOn!.localeCompare(a.completedOn!)
            : a.plannedEndDate.localeCompare(b.plannedEndDate)),
      }))
      .filter((group) => group.tasks.length);
  });

  constructor() {
    this.api.tasks().then((list) => this.tasks.set(list), (err) => this.error.set(toFormError(err).message));
  }

  /** Share of the planned hours already spent, capped at a full bar. */
  hoursUsed = (task: Task) => Math.min(100, ((task.actualHours ?? 0) / task.plannedHours) * 100);

  edit(task: Task, status: Status): void {
    this.editing.set({ task, status });
  }

  async start(task: Task): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.saved(await this.api.updateProgress(task.id, { status: 'In Progress', actualHours: task.actualHours }));
    } catch (err) {
      this.error.set(toFormError(err).message);
    } finally {
      this.busy.set(false);
    }
  }

  saved(task: Task): void {
    this.tasks.update((list) => list!.map((item) => (item.id === task.id ? task : item)));
    this.editing.set(null);
    this.toast.show(`${task.title}: ${task.status}`);
  }
}
