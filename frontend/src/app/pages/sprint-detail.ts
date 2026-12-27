import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Sprint, Task, TeamMember } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { TimingBadge } from '../shared/timing-badge';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { StatusPill } from '../shared/status-pill';
import { SprintForm } from './sprint-form';
import { TaskForm } from './task-form';

@Component({
  selector: 'app-sprint-detail',
  imports: [Avatar, DatePipe, Icon, RouterLink, StatusPill, ConfirmDialog, TimingBadge, SprintForm, TaskForm],
  templateUrl: './sprint-detail.html',
})
export class SprintDetail implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** From the page address: /sprints/:id */
  readonly id = input.required<string>();
  readonly sprint = signal<Sprint | null>(null);
  readonly tasks = signal<Task[]>([]);
  readonly team = signal<TeamMember[]>([]);
  readonly error = signal('');
  readonly open = signal<'edit-sprint' | 'delete-sprint' | 'task' | 'delete-task' | null>(null);
  readonly selected = signal<Task | undefined>(undefined);
  readonly doneCount = computed(() => this.tasks().filter((task) => task.status === 'Done').length);
  readonly donePercent = computed(() => (this.tasks().length ? Math.round((this.doneCount() / this.tasks().length) * 100) : 0));
  readonly isAdmin = inject(AuthService).isAdmin;
  /** The developers in this sprint's team. The admin's list also holds other teams. */
  private readonly members = computed(() =>
    this.team().filter((person) => person.role === 'developer' && person.manager?.id === this.sprint()?.manager.id));
  readonly activeDevelopers = computed(() => this.members().filter((person) => person.active));
  /** Someone who was switched off or changed teams stays selectable on the tasks they already have. */
  readonly choices = computed(() => {
    const current = this.selected()?.assignee;
    const active = this.activeDevelopers();
    return !current || active.some((person) => person.id === current.id) ? active : [...active, current];
  });

  async ngOnInit(): Promise<void> {
    try {
      const [sprint, tasks, team] = await Promise.all([this.api.sprint(this.id()), this.api.tasks(this.id()), this.api.team()]);
      this.sprint.set(sprint);
      this.tasks.set(tasks);
      this.team.set(team);
    } catch (err) {
      this.error.set(toFormError(err).message);
    }
  }

  show(what: 'task' | 'delete-task', task?: Task): void {
    this.selected.set(task);
    this.open.set(what);
  }

  sprintSaved(sprint: Sprint): void {
    this.sprint.set(sprint);
    this.finish('Sprint saved');
  }

  async taskSaved(): Promise<void> {
    this.finish(this.selected() ? 'Task saved' : 'Task added');
    await this.reload();
  }

  async taskDeleted(): Promise<void> {
    this.finish('Task deleted');
    await this.reload();
  }

  deleteSprint = () => this.api.deleteSprint(this.id());
  deleteTask = () => this.api.deleteTask(this.selected()!.id);

  sprintDeleted(): void {
    this.toast.show('Sprint deleted');
    this.router.navigateByUrl('/sprints');
  }

  private finish(message: string): void {
    this.open.set(null);
    this.toast.show(message);
  }

  private async reload(): Promise<void> {
    try {
      this.tasks.set(await this.api.tasks(this.id()));
    } catch (err) {
      this.error.set(toFormError(err).message);
    }
  }
}
