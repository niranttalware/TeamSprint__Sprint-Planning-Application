import { Component, computed, input } from '@angular/core';

/** Initials in a circle. The colour comes from the name, so a person always looks the same. */
@Component({
  selector: 'app-avatar',
  template: `<span class="avatar" [class]="'tone-' + tone()" aria-hidden="true">{{ initials() }}</span>`,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly initials = computed(() => {
    const words = this.name().trim().split(/\s+/);
    return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  });
  readonly tone = computed(() => [...this.name()].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5);
}
