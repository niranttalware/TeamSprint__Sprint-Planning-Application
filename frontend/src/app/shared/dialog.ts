import { Icon } from './icon';
import { Component, ElementRef, OnDestroy, afterNextRender, input, output, viewChild } from '@angular/core';

let nextId = 0;

/** A modal window. Uses the browser's own dialog, which keeps keyboard focus inside it. */
@Component({
  selector: 'app-dialog',
  imports: [Icon],
  template: `
    <dialog #dialog [attr.aria-labelledby]="titleId" (cancel)="$event.preventDefault(); closed.emit()">
      <h2 [id]="titleId">{{ heading() }}</h2>
      <ng-content />
      <button type="button" class="icon-button dialog-close" aria-label="Close" (click)="closed.emit()"><app-icon name="close" /></button>
    </dialog>
  `,
})
export class Dialog implements OnDestroy {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  readonly titleId = `dialog-title-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private opener: Element | null = null;

  constructor() {
    afterNextRender(() => {
      this.opener = document.activeElement;
      this.dialog().nativeElement.showModal();
    });
  }

  /** Angular removes the window from the page before it can hand focus back, so do that here. */
  ngOnDestroy(): void {
    this.dialog().nativeElement.close();
    if (this.opener instanceof HTMLElement && this.opener.isConnected) this.opener.focus();
  }
}
