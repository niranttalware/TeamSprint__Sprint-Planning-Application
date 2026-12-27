import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div class="toast-area" role="status">
      @if (toast.message(); as message) { <p class="toast">{{ message }}</p> }
    </div>
  `,
})
export class App {
  readonly toast = inject(ToastService);
}
