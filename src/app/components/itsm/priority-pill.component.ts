import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { INCIDENT_PRIORITY_COLOR, INCIDENT_PRIORITY_ICON } from '../../data/catalog';
import type { IncidentPriority } from '../../data/types';

/** Colored incident priority pill (baixa / média / alta / crítica). */
@Component({
  selector: 'app-priority-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="color()" [icon]="icon()">{{ 'priorities.' + priority() | transloco }}</app-badge>
  `,
})
export class PriorityPillComponent {
  @Input({ required: true }) set priorityValue(v: IncidentPriority) {
    this.priority.set(v);
  }
  readonly priority = signal<IncidentPriority>('media');
  readonly color = computed(() => INCIDENT_PRIORITY_COLOR[this.priority()]);
  readonly icon = computed(() => INCIDENT_PRIORITY_ICON[this.priority()]);
}
