import { Component } from '@angular/core';
import { APP_NAME } from '../core/brand';

@Component({
  selector: 'app-logo',
  template: `<img src="logo.svg" alt="" width="36" height="36" /><span>{{ name }}</span>`,
})
export class Logo {
  readonly name = APP_NAME;
}
