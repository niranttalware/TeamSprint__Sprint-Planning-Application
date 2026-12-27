import { Pipe, PipeTransform } from '@angular/core';

/** 25 becomes "25% over", -10 becomes "10% under". */
@Pipe({ name: 'difference' })
export class DifferencePipe implements PipeTransform {
  transform(percent: number | null): string {
    if (percent === null) return '–';
    if (percent === 0) return 'As planned';
    return `${Math.abs(percent)}% ${percent > 0 ? 'over' : 'under'}`;
  }
}
