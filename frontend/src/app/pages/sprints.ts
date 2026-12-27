import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Sprint, SprintListItem } from '../core/models';
import { Icon } from '../shared/icon';
import { SprintForm } from './sprint-form';

@Component({
  selector: 'app-sprints',
  imports: [DatePipe, Icon, RouterLink, SprintForm],
  template: `
    <div class="page-head">
      <h1>Sprints</h1>
      <button type="button" class="button primary" (click)="adding.set(true)"><app-icon name="plus" />New sprint</button>
    </div>
    @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
    @if (sprints(); as sprints) {
      @if (sprints.length) {
        <ul class="sprint-grid">
          @for (sprint of sprints; track sprint.id) {
            <li class="card sprint-card">
              <span class="badge" [class]="sprint.phase">{{ { upcoming: 'Upcoming', active: 'Running', finished: 'Finished' }[sprint.phase] }}</span>
              <h2><a [routerLink]="['/sprints', sprint.id]">{{ sprint.name }}</a></h2>
              @if (sprint.goal) { <p class="goal">{{ sprint.goal }}</p> }
              @if (isAdmin()) { <p class="hint meta"><app-icon name="team" />{{ sprint.manager.name }}'s team</p> }
              <p class="hint meta"><app-icon name="calendar" />{{ sprint.startDate | date: 'd MMM' }} to {{ sprint.endDate | date: 'd MMM y' }}</p>
              <div class="sprint-foot">
                <div class="meter" aria-hidden="true"><span [style.width.%]="sprint.tasks ? (sprint.done / sprint.tasks) * 100 : 0"></span></div>
                <p>{{ sprint.tasks ? sprint.done + ' of ' + sprint.tasks + ' tasks done' : 'No tasks yet' }}</p>
              </div>
            </li>
          }
        </ul>
      } @else {
        <section class="card empty"><h2>No sprints yet</h2><p>Create a sprint, then add tasks to it.</p></section>
      }
    } @else if (!error()) { <p class="hint">Loading…</p> }
    @if (adding()) { <app-sprint-form (closed)="adding.set(false)" (saved)="open($event)" /> }
  `,
})
export class Sprints {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  readonly isAdmin = inject(AuthService).isAdmin;
  readonly sprints = signal<SprintListItem[] | null>(null);
  readonly error = signal('');
  readonly adding = signal(false);

  constructor() {
    this.api.sprints().then((list) => this.sprints.set(list), (err) => this.error.set(toFormError(err).message));
  }

  open(sprint: Sprint): void {
    this.router.navigate(['/sprints', sprint.id]);
  }
}
