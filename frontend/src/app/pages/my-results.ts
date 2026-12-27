import { Component, inject, signal } from '@angular/core';
import { ApiService, toFormError } from '../core/api.service';
import { MyReport } from '../core/models';
import { Icon } from '../shared/icon';
import { DifferencePipe } from '../shared/difference';
import { HoursChart } from '../shared/hours-chart';

@Component({
  selector: 'app-my-results',
  imports: [DifferencePipe, Icon, HoursChart],
  template: `
    <div class="page-head"><h1>My results</h1></div>
    @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
    @if (report(); as report) {
      @if (!report.totals.done) {
        <section class="card empty"><h2>No finished tasks yet</h2><p>Your planned and actual hours appear here after you finish a task.</p></section>
      } @else {
        <dl class="stats">
          <div><dt><app-icon name="check" />Tasks done</dt><dd>{{ report.totals.done }} <small>of {{ report.totals.total }}</small></dd></div>
          <div><dt><app-icon name="calendar" />Finished on time</dt><dd>{{ report.totals.onTime }} <small>of {{ report.totals.done }}</small></dd></div>
          <div><dt><app-icon name="alert" />Overdue now</dt><dd>{{ report.totals.overdue }}</dd></div>
          <div><dt><app-icon name="clock" />Hours against plan</dt><dd>{{ report.totals.differencePercent | difference }}</dd></div>
        </dl>
        <section class="card">
          <h2>Planned and actual hours</h2>
          <p class="hint">Finished tasks only, by sprint</p>
          <app-hours-chart [items]="report.sprints" />
        </section>
        <section class="card">
          <h2>By sprint</h2>
          <div class="table-wrap" tabindex="0" role="region" aria-label="Results by sprint">
            <table class="stack">
              <thead><tr><th>Sprint</th><th class="num">Done</th><th class="num">On time</th><th class="num">Late</th><th class="num">Planned hours</th><th class="num">Actual hours</th><th class="num">Difference</th></tr></thead>
              <tbody>
                @for (row of report.sprints; track row.id) {
                  <tr>
                    <th scope="row">{{ row.name }}</th><td class="num" data-label="Done">{{ row.done }} of {{ row.total }}</td><td class="num" data-label="On time">{{ row.onTime }}</td><td class="num" data-label="Late">{{ row.late }}</td>
                    <td class="num" data-label="Planned hours">{{ row.plannedHours }}</td><td class="num" data-label="Actual hours">{{ row.actualHours }}</td><td class="num" data-label="Difference">{{ row.differencePercent | difference }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    } @else if (!error()) { <p class="hint">Loading…</p> }
  `,
})
export class MyResults {
  readonly report = signal<MyReport | null>(null);
  readonly error = signal('');

  constructor() {
    inject(ApiService).myReport().then((report) => this.report.set(report), (err) => this.error.set(toFormError(err).message));
  }
}
