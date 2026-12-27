import { Component, computed, input } from '@angular/core';
import { FormError } from '../core/models';

/** With `field`, shows the error for that input. Without it, shows errors that belong to no input. */
@Component({
  selector: 'app-form-error',
  template: `@if (message()) { <p class="form-error" role="alert">{{ message() }}</p> }`,
})
export class FormErrorMessage {
  readonly error = input.required<FormError | null>();
  readonly field = input<string>();
  readonly message = computed(() => (this.error()?.field === this.field() ? this.error()?.message : undefined));
}
