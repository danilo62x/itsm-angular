import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService } from '../../core/services/itsm.service';
import { UiService } from '../../core/services/ui.service';
import { expiringLicenses, licenseStatus } from '../../data/query';
import { formatCurrency } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { KpiCardComponent } from '../../components/itsm/kpi-card.component';
import { LicenseRowComponent } from '../../components/itsm/license-row.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { License } from '../../data/types';
import { usePageTitle } from '../../core/page-title';

type StatusFilter = '' | 'ativa' | 'a-vencer' | 'vencida';

@Component({
  selector: 'app-licenses-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, KpiCardComponent, LicenseRowComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('licenses.title')"
        [subtitle]="t('licenses.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('licenses.title') }]"
      />

      <div class="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card [title]="t('licenses.kpis.total')" [value]="licenses().length" icon="key" accent="brand" />
        <app-kpi-card [title]="t('licenses.kpis.seats')" [value]="usedSeats() + '/' + totalSeats()" icon="users" accent="info" />
        <app-kpi-card [title]="t('licenses.kpis.expiring')" [value]="expiringCount()" icon="alert-triangle" accent="warning" />
        <app-kpi-card [title]="t('licenses.kpis.annualCost')" [value]="totalCostFormatted()" icon="dollar" accent="success" />
      </div>

      <div class="surface-card mb-4 flex flex-wrap items-center gap-2 rounded-xl border p-3">
        @for (s of statusFilters; track s) {
          <button
            type="button"
            (click)="statusFilter.set(s)"
            [class]="
              'rounded-lg px-3 py-1.5 text-sm font-medium transition ' +
              (statusFilter() === s
                ? 'bg-brand-500 text-white'
                : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
            "
          >
            {{ s === '' ? t('licenses.filters.all') : ('licenseStatuses.' + s | transloco) }}
          </button>
        }
      </div>

      <div class="surface-card overflow-hidden rounded-xl border">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-5 py-3 font-medium">{{ t('licenses.columns.software') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('licenses.columns.usage') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('licenses.columns.expiry') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('licenses.columns.cost') }}</th>
                <th class="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              @if (rows().length === 0) {
                <tr>
                  <td colspan="5" class="px-5 py-10 text-center text-muted">
                    <app-icon name="key" [size]="28" class="mx-auto mb-2 text-gray-400" />
                    {{ t('common.noResults') }}
                  </td>
                </tr>
              }
              @for (lic of rows(); track lic.id) {
                <tr app-license-row [licenseValue]="lic" (renew)="handleRenew($event)"></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
})
export class LicensesPageComponent {
  private itsm = inject(ItsmService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly statusFilters: StatusFilter[] = ['', 'ativa', 'a-vencer', 'vencida'];
  readonly statusFilter = signal<StatusFilter>('');

  readonly licenses = this.itsm.licenses;

  readonly rows = computed(() => {
    const f = this.statusFilter();
    const list = this.licenses();
    return f ? list.filter((l) => licenseStatus(l) === f) : list;
  });

  readonly totalCost = computed(() => this.licenses().reduce((s, l) => s + l.cost, 0));
  readonly totalCostFormatted = computed(() => formatCurrency(this.totalCost(), this.lang()));
  readonly totalSeats = computed(() => this.licenses().reduce((s, l) => s + l.total, 0));
  readonly usedSeats = computed(() => this.licenses().reduce((s, l) => s + l.used, 0));
  readonly expiringCount = computed(() => expiringLicenses(this.licenses(), 30).length);

  constructor() {
    usePageTitle('licenses.title');
  }

  handleRenew(license: License) {
    this.itsm.renewLicense(license.id);
    this.ui.notifySuccess(this.transloco.translate('licenses.renewed', { software: license.software }));
  }
}
