import { Component, computed, input } from '@angular/core';
import { Summary } from '../core/models';

/** One bar split into done, in progress and to do. */
@Component({
  selector: 'app-status-bar',
  template: `
    <div class="status-bar" role="img" [attr.aria-label]="description()">
      @for (part of parts(); track part.key) {
        @if (part.count) {
          <span [class]="part.key" [style.flex-grow]="part.count" [title]="part.label + ': ' + part.count"></span>
        }
      }
    </div>
    <ul class="legend">
      @for (part of parts(); track part.key) {
        <li><span class="swatch" [class]="part.key"></span>{{ part.label }} <strong>{{ part.count }}</strong></li>
      }
    </ul>
  `,
})
export class StatusBar {
  readonly summary = input.required<Summary>();
  readonly parts = computed(() => [
    { key: 'done', label: 'Done', count: this.summary().done },
    { key: 'in-progress', label: 'In progress', count: this.summary().inProgress },
    { key: 'to-do', label: 'To do', count: this.summary().todo },
  ]);
  readonly description = computed(() => this.parts().map((part) => `${part.label}: ${part.count}`).join(', '));
}
