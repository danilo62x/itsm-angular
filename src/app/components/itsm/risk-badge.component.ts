import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { CHANGE_RISK_COLOR } from '../../data/catalog';
import type { ChangeRisk } from '../../data/types';

/** Colored change-risk badge (baixo / médio / alto). */
@Component({
  selector: 'app-risk-badge',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="color()" icon="shield">{{ 'risks.' + risk() | transloco }}</app-badge>
  `,
})
export class RiskBadgeComponent {
  @Input({ required: true }) set riskValue(v: ChangeRisk) {
    this.risk.set(v);
  }
  readonly risk = signal<ChangeRisk>('baixo');
  readonly color = computed(() => CHANGE_RISK_COLOR[this.risk()]);
}
