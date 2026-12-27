import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, toFormError } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FormError, ROLE_NAMES, Role, TeamMember } from '../core/models';
import { ToastService } from '../core/toast.service';
import { Avatar } from '../shared/avatar';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { Dialog } from '../shared/dialog';
import { FormErrorMessage } from '../shared/form-error';
import { Icon } from '../shared/icon';
import { LeadSelect } from '../shared/lead-select';

@Component({
  selector: 'app-team',
  imports: [Avatar, FormsModule, ConfirmDialog, Dialog, FormErrorMessage, Icon, LeadSelect],
  templateUrl: './team.html',
})
export class Team {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  readonly me = this.auth.user;
  readonly isAdmin = this.auth.isAdmin;
  readonly roleNames = ROLE_NAMES;
  readonly people = signal<TeamMember[] | null>(null);
  readonly pageError = signal('');
  readonly open = signal<'add' | 'reset' | 'move' | 'hand-over' | 'switch-off' | null>(null);
  readonly selected = signal<TeamMember | null>(null);
  readonly error = signal<FormError | null>(null);
  readonly busy = signal(false);
  form = this.emptyForm();

  constructor() {
    this.load();
  }

  show(what: 'add' | 'reset' | 'move' | 'hand-over' | 'switch-off', person: TeamMember | null = null): void {
    this.selected.set(person);
    this.form = this.emptyForm();
    if (what === 'move' || what === 'hand-over') this.form.managerId = '';
    this.error.set(null);
    this.open.set(what);
  }

  add = () => this.submit(() => this.api.addMember(this.form), `${this.form.name} added to the team`);
  reset = () => this.submit(
    () => this.api.resetPassword(this.selected()!.id, this.form.password),
    `New temporary password set for ${this.selected()!.name}`,
  );
  move = () => this.submit(
    () => this.api.moveDeveloper(this.selected()!.id, this.form.managerId),
    `${this.selected()!.name} moved to another team`,
  );
  handOver = () => this.submit(
    () => this.api.handOver(this.selected()!.id, this.form.managerId),
    `${this.selected()!.name}'s team handed over`,
  );
  hasTeam = (person: TeamMember) => person.role !== 'developer' && this.people()!.length > 1;
  switchOff = () => this.api.updateMember(this.selected()!.id, { active: false });

  async switchedOff(): Promise<void> {
    this.open.set(null);
    this.toast.show(`${this.selected()!.name}'s account is switched off`);
    await this.load();
  }

  async switchOn(person: TeamMember): Promise<void> {
    try {
      await this.api.updateMember(person.id, { active: true });
      this.toast.show(`${person.name}'s account is switched on`);
      await this.load();
    } catch (err) {
      this.pageError.set(toFormError(err).message);
    }
  }

  private async submit(save: () => Promise<unknown>, message: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await save();
      this.open.set(null);
      this.toast.show(message);
      await this.load();
    } catch (err) {
      this.error.set(toFormError(err));
    } finally {
      this.busy.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      this.people.set(await this.api.team());
    } catch (err) {
      this.pageError.set(toFormError(err).message);
    }
  }

  private emptyForm() {
    return { name: '', email: '', role: 'developer' as Role, password: '', managerId: this.auth.user()?.id ?? '' };
  }
}
