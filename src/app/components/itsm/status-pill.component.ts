import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { ASSET_STATUS_COLOR } from '../../data/catalog';
import type { AssetStatus } from '../../data/types';

/** Colored asset status pill (em uso / estoque / manutenção / baixado). */
@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="color()" [dot]="true">{{ 'assetStatuses.' + status() | transloco }}</app-badge>
  `,
})
export class StatusPillComponent {
  @Input({ required: true }) set statusValue(v: AssetStatus) {
    this.status.set(v);
  }
  readonly status = signal<AssetStatus>('em-uso');
  readonly color = computed(() => ASSET_STATUS_COLOR[this.status()]);
}
