import { Component } from '@angular/core';
import { Logo } from '../shared/logo';

/** Frame for the pages outside the app itself: log in, set up and change password. */
@Component({
  selector: 'app-entry-layout',
  imports: [Logo],
  template: `
    <div class="entry">
      <header class="entry-brand">
        <app-logo />
        <svg class="entry-mark" viewBox="8 8 34 32" aria-hidden="true">
          <path d="M37 24A13 13 0 1 1 30.5 12.74" /><path class="tick" d="M17.5 23.5 23.5 29.5 38 13.5" />
        </svg>
        <p class="entry-line">Plan the sprint.<br />See how it really went.</p>
      </header>
      <main><ng-content /></main>
    </div>
  `,
})
export class EntryLayout {}
