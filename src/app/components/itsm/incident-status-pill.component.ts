import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { INCIDENT_STATUS_COLOR } from '../../data/catalog';
import type { IncidentStatus } from '../../data/types';

/** Colored incident status pill (aberto / em andamento / resolvido). */
@Component({
  selector: 'app-incident-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="color()" [dot]="true">{{ 'incidentStatuses.' + status() | transloco }}</app-badge>
  `,
})
export class IncidentStatusPillComponent {
  @Input({ required: true }) set statusValue(v: IncidentStatus) {
    this.status.set(v);
  }
  readonly status = signal<IncidentStatus>('aberto');
  readonly color = computed(() => INCIDENT_STATUS_COLOR[this.status()]);
}
