import { Component, computed, input, signal } from '@angular/core';
import { NamedSummary } from '../core/models';
import { DifferencePipe } from './difference';

/** Planned and actual hours side by side, one pair of bars per row, on one shared scale. */
@Component({
  selector: 'app-hours-chart',
  imports: [DifferencePipe],
  template: `
    <ul class="legend">
      <li><span class="swatch planned"></span>Planned hours</li>
      <li><span class="swatch actual"></span>Actual hours</li>
    </ul>
    <div class="hours-chart">
      @for (row of rows(); track row.id) {
        <div class="hours-row" tabindex="0"
             [attr.aria-label]="row.name + ': planned ' + row.plannedHours + ' hours, actual ' + row.actualHours + ' hours, ' + (row.differencePercent | difference)"
             (mouseenter)="active.set(row.id)" (mouseleave)="active.set(null)"
             (focus)="active.set(row.id)" (blur)="active.set(null)">
          <span class="hours-name">{{ row.name }}</span>
          <span class="hours-bars">
            <span class="hours-line"><span class="bar planned" [style.width.%]="width(row.plannedHours)"></span><span>{{ row.plannedHours }}h</span></span>
            <span class="hours-line"><span class="bar actual" [style.width.%]="width(row.actualHours)"></span><span>{{ row.actualHours }}h</span></span>
          </span>
          @if (active() === row.id) {
            <span class="tooltip" aria-hidden="true">
              <strong>{{ row.differencePercent | difference }}</strong>
              <span>{{ row.done }} finished {{ row.done === 1 ? 'task' : 'tasks' }}</span>
            </span>
          }
        </div>
      }
    </div>
  `,
})
export class HoursChart {
  readonly items = input.required<NamedSummary[]>();
  readonly active = signal<string | null>(null);
  readonly rows = computed(() => this.items().filter((item) => item.done > 0));
  private readonly max = computed(() => Math.max(1, ...this.rows().flatMap((row) => [row.plannedHours, row.actualHours])));

  /** The longest bar stops at 85% so its label always fits beside it. */
  width = (hours: number) => (hours / this.max()) * 85;
}
