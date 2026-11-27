import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { IconComponent } from '../ui/icon-base.component';
import { computeSla, type SlaState } from '../../data/query';
import type { Incident } from '../../data/types';

const STYLES: Record<SlaState, string> = {
  'on-time': 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
  'due-soon': 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
  breached: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
  met: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

const ICON: Record<SlaState, string> = {
  'on-time': 'clock',
  'due-soon': 'clock',
  breached: 'zap',
  met: 'check-circle',
};

/** SLA status badge with humanized remaining/overdue time. */
@Component({
  selector: 'app-sla-badge',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ' + style()">
      <app-icon [name]="icon()" [size]="12" [strokeWidth]="2.2" />
      {{ label() }}
    </span>
  `,
})
export class SlaBadgeComponent {
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  @Input({ required: true }) set incident(v: Incident) {
    this._incident.set(v);
  }
  private _incident = signal<Incident | null>(null);

  private sla = computed(() => {
    const inc = this._incident();
    return inc ? computeSla(inc) : null;
  });

  readonly style = computed(() => (this.sla() ? STYLES[this.sla()!.state] : STYLES['met']));
  readonly icon = computed(() => (this.sla() ? ICON[this.sla()!.state] : ICON['met']));

  readonly label = computed(() => {
    this.lang();
    const sla = this.sla();
    if (!sla) return '';
    const abs = Math.abs(sla.hoursLeft);
    const human =
      abs < 1
        ? this.transloco.translate('sla.minutes', { count: Math.max(1, Math.round(abs * 60)) })
        : this.transloco.translate('sla.hours', { count: Math.round(abs) });
    if (sla.state === 'met') return this.transloco.translate('sla.met');
    if (sla.state === 'breached') return this.transloco.translate('sla.breachedBy', { time: human });
    return this.transloco.translate('sla.dueIn', { time: human });
  });
}
