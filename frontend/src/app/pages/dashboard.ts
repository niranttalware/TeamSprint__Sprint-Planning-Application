import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { SprintListItem, TeamMember, TeamReport } from '../core/models';
import { Avatar } from '../shared/avatar';
import { DifferencePipe } from '../shared/difference';
import { HoursChart } from '../shared/hours-chart';
import { Icon } from '../shared/icon';
import { StatusBar } from '../shared/status-bar';
import { TimingBadge } from '../shared/timing-badge';

@Component({
  selector: 'app-dashboard',
  imports: [Avatar, DatePipe, Icon, FormsModule, RouterLink, DifferencePipe, HoursChart, StatusBar, TimingBadge],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly api = inject(ApiService);
  readonly sprints = signal<SprintListItem[] | null>(null);
  readonly sprintId = signal('');
  readonly report = signal<TeamReport | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly isAdmin = inject(AuthService).isAdmin;
  /** The admin can narrow everything to one team; empty means all teams. */
  readonly teamId = signal('');
  readonly leads = signal<TeamMember[]>([]);
  readonly shownSprints = computed(() =>
    (this.sprints() ?? []).filter((sprint) => !this.teamId() || sprint.manager.id === this.teamId()));
  readonly sprint = computed(() => this.sprints()?.find((sprint) => sprint.id === this.sprintId()));

  constructor() {
    this.start();
  }

  private async start(): Promise<void> {
    try {
      const [sprints, team] = await Promise.all([this.api.sprints(), this.isAdmin() ? this.api.team() : []]);
      this.leads.set(team.filter((person) => person.role !== 'developer'));
      this.sprints.set(sprints);
      await this.showFirst();
    } catch (err) {
      this.error.set(toFormError(err).message);
    }
  }

  async showTeam(teamId: string): Promise<void> {
    this.teamId.set(teamId);
    await this.showFirst();
  }

  /** Newest first, so this prefers the running sprint, then the latest one that has started. */
  private showFirst(): Promise<void> {
    const sprints = this.shownSprints();
    const first = sprints.find((s) => s.phase === 'active') ?? sprints.find((s) => s.phase === 'finished') ?? sprints[0];
    return this.show(first?.id ?? '');
  }

  async show(sprintId: string): Promise<void> {
    const teamId = this.teamId();
    const isCurrent = () => this.sprintId() === sprintId && this.teamId() === teamId;
    this.sprintId.set(sprintId);
    this.loading.set(true);
    this.error.set('');
    try {
      const report = await this.api.teamReport({ ...(sprintId && { sprint: sprintId }), ...(teamId && { manager: teamId }) });
      if (isCurrent()) this.report.set(report);
    } catch (err) {
      this.error.set(toFormError(err).message);
    } finally {
      if (isCurrent()) this.loading.set(false);
    }
  }

  percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
}
