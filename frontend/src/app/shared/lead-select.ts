import { Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeamMember } from '../core/models';

/** Lets the admin choose whose team something belongs to. */
@Component({
  selector: 'app-lead-select',
  imports: [FormsModule],
  template: `
    <label for="lead">{{ label() }}</label>
    <select id="lead" name="lead" required [ngModelOptions]="{ standalone: true }" [(ngModel)]="value">
      <option value="" disabled>Choose a manager</option>
      @for (person of leads(); track person.id) {
        <option [value]="person.id">{{ person.name }}{{ person.role === 'admin' ? ' (admin)' : '' }}</option>
      }
    </select>
  `,
})
export class LeadSelect {
  readonly people = input.required<TeamMember[]>();
  readonly label = input('Manager');
  /** Someone to leave out, such as the person handing over their team. */
  readonly except = input<string>();
  readonly value = model.required<string>();
  readonly leads = computed(() =>
    this.people().filter((person) => person.role !== 'developer' && person.active && person.id !== this.except()));
}
