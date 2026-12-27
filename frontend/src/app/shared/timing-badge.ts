import { Component, computed, input } from '@angular/core';
import { Timing } from '../core/models';

@Component({
  selector: 'app-timing-badge',
  template: `<span class="badge" [class]="timing().state"><span aria-hidden="true">{{ icon() }}</span> {{ label() }}</span>`,
})
export class TimingBadge {
  readonly timing = input.required<Timing>();
  readonly icon = computed(() => ({ 'on-track': '○', overdue: '!', 'on-time': '✓', late: '↷' })[this.timing().state]);
  readonly label = computed(() => {
    const { state, daysLate } = this.timing();
    const days = `${daysLate} ${daysLate === 1 ? 'day' : 'days'}`;
    return { 'on-track': 'On track', overdue: `Overdue by ${days}`, 'on-time': 'On time', late: `Late by ${days}` }[state];
  });
}
