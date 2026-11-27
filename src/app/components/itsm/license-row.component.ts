import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { formatCurrency, formatDate } from '../../lib/format';
import { daysUntil, licenseStatus } from '../../data/query';
import { IconComponent } from '../ui/icon-base.component';
import type { License } from '../../data/types';

/** A single license/contract row: used/total bar, expiry highlight, renew action. */
@Component({
  selector: 'tr[app-license-row]',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'border-b border-themed last:border-0' },
  template: `
    <ng-container *transloco="let t">
      <td class="px-5 py-4">
        <p class="font-medium text-heading">{{ license().software }}</p>
        <p class="text-xs text-muted">{{ license().vendor }} · {{ license().contractRef }}</p>
      </td>
      <td class="px-5 py-4">
        <div class="flex items-center gap-2">
          <div class="h-2 w-28 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div [class]="'h-full rounded-full ' + barColor()" [style.width.%]="pct()"></div>
          </div>
          <span class="text-xs font-medium text-body">{{ license().used }}/{{ license().total }}</span>
        </div>
      </td>
      <td class="px-5 py-4">
        <span [class]="'inline-flex items-center gap-1.5 text-sm font-medium ' + expiryClass()">
          @if (status() !== 'ativa') { <app-icon name="alert-triangle" [size]="14" /> }
          {{ expiryDate() }}
        </span>
        <p class="text-xs text-muted">
          {{
            days() < 0
              ? t('licenses.expiredAgo', { count: absDays() })
              : t('licenses.inDays', { count: days() })
          }}
        </p>
      </td>
      <td class="px-5 py-4 text-sm text-body">{{ costFormatted() }}</td>
      <td class="px-5 py-4 text-right">
        <button
          type="button"
          (click)="renew.emit(license())"
          class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <app-icon name="refresh-cw" [size]="14" /> {{ t('licenses.renew') }}
        </button>
      </td>
    </ng-container>
  `,
})
export class LicenseRowComponent {
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  @Input({ required: true }) set licenseValue(v: License) {
    this.license.set(v);
  }
  readonly license = signal<License>(null as unknown as License);

  @Output() renew = new EventEmitter<License>();

  readonly pct = computed(() => Math.min(100, Math.round((this.license().used / this.license().total) * 100)));
  readonly status = computed(() => licenseStatus(this.license()));
  readonly days = computed(() => daysUntil(this.license().expiresAt));
  readonly absDays = computed(() => Math.abs(this.days()));

  readonly barColor = computed(() => {
    const p = this.pct();
    return p >= 100 ? 'bg-error-500' : p >= 85 ? 'bg-warning-500' : 'bg-brand-500';
  });

  readonly expiryClass = computed(() => {
    const s = this.status();
    return s === 'vencida'
      ? 'text-error-600 dark:text-error-500'
      : s === 'a-vencer'
        ? 'text-warning-600 dark:text-warning-500'
        : 'text-body';
  });

  readonly expiryDate = computed(() => formatDate(this.license().expiresAt, this.lang()));
  readonly costFormatted = computed(() => formatCurrency(this.license().cost, this.lang()));
}
