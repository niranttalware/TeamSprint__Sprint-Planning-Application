import { Component, computed, input } from '@angular/core';
import { Status } from '../core/models';

@Component({
  selector: 'app-status-pill',
  template: `<span class="status-pill"><span class="dot" [class]="stage()"></span>{{ status() }}</span>`,
})
export class StatusPill {
  readonly status = input.required<Status>();
  readonly stage = computed(() => ({ 'To Do': 'to-do', 'In Progress': 'in-progress', Done: 'done' })[this.status()]);
}
