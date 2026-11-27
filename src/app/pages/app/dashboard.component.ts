import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import type { ApexOptions } from 'apexcharts';
import { AuthService } from '../../core/services/auth.service';
import { ItsmService } from '../../core/services/itsm.service';
import { INCIDENT_SERIES } from '../../data/mock';
import { assetsByType, computeMetrics, daysUntil, expiringLicenses, licenseStatus } from '../../data/query';
import { formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { KpiCardComponent } from '../../components/itsm/kpi-card.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';
import { IncidentStatusPillComponent } from '../../components/itsm/incident-status-pill.component';
import { SlaBadgeComponent } from '../../components/itsm/sla-badge.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { usePageTitle } from '../../core/page-title';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoModule,
    PageHeaderComponent,
    KpiCardComponent,
    ApexChartComponent,
    IncidentStatusPillComponent,
    SlaBadgeComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('dashboard.title')" [subtitle]="t('dashboard.welcome', { name: userName() })" />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card
          [title]="t('dashboard.kpis.openIncidents')"
          [value]="m().openIncidents"
          icon="alert-octagon"
          accent="error"
          [hint]="t('dashboard.kpis.breached', { count: m().breached })"
        />
        <app-kpi-card [title]="t('dashboard.kpis.activeAssets')" [value]="m().activeAssets" icon="server" accent="brand" />
        <app-kpi-card
          [title]="t('dashboard.kpis.sla')"
          [value]="m().slaCompliance + '%'"
          icon="shield-check"
          accent="success"
          trend="up"
          trendValue="3%"
        />
        <app-kpi-card
          [title]="t('dashboard.kpis.pendingChanges')"
          [value]="m().pendingChanges"
          icon="git-branch"
          accent="warning"
          [hint]="t('dashboard.kpis.expiring', { count: m().expiringLicenses })"
        />
      </div>

      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 xl:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.incidentsTitle') }}</h3>
            <div class="flex gap-1 rounded-lg border border-themed p-0.5 text-xs">
              @for (p of periods; track p) {
                <button
                  type="button"
                  (click)="period.set(p)"
                  [class]="
                    'rounded-md px-3 py-1.5 font-medium transition ' +
                    (period() === p ? 'bg-brand-500 text-white' : 'text-muted hover:text-body')
                  "
                >
                  {{ 'dashboard.period.' + p | transloco }}
                </button>
              }
            </div>
          </div>
          <div class="mt-4">
            <app-apex-chart type="area" [height]="300" [series]="incidentSeries()" [options]="incidentOptions()" />
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.assetsByType') }}</h3>
          <div class="mt-4">
            <app-apex-chart type="donut" [height]="300" [series]="typeSeries()" [options]="typeOptions()" />
          </div>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border p-5 xl:col-span-2">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.recentIncidents') }}</h3>
            <a routerLink="/app/incidentes" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          <div class="mt-4 overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-themed text-muted">
                  <th class="pb-2 pr-4 font-medium">{{ t('incidents.columns.title') }}</th>
                  <th class="pb-2 pr-4 font-medium">{{ t('incidents.columns.status') }}</th>
                  <th class="pb-2 font-medium">{{ t('incidents.columns.sla') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (inc of recent(); track inc.id) {
                  <tr class="border-b border-themed last:border-0">
                    <td class="py-3 pr-4">
                      <p class="font-medium text-heading">{{ inc.title }}</p>
                      <p class="text-xs text-muted">{{ inc.ref }} · {{ inc.requester }}</p>
                    </td>
                    <td class="py-3 pr-4"><app-incident-status-pill [statusValue]="inc.status" /></td>
                    <td class="py-3"><app-sla-badge [incident]="inc" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.expiringLicenses') }}</h3>
            <a routerLink="/app/licencas" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          <ul class="mt-4 space-y-3">
            @for (lic of expiring(); track lic.id) {
              <li class="flex items-center gap-3">
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <app-icon name="key" [size]="16" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-heading">{{ lic.software }}</p>
                  <p class="text-xs text-muted">{{ licDate(lic.expiresAt) }}</p>
                </div>
                <span [class]="'text-xs font-medium ' + licColor(lic)">
                  {{
                    licDays(lic) < 0
                      ? t('licenses.expiredAgo', { count: licAbs(lic) })
                      : t('licenses.inDays', { count: licDays(lic) })
                  }}
                </span>
              </li>
            }
          </ul>
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  private auth = inject(AuthService);
  private itsm = inject(ItsmService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly periods = ['week', 'month'] as const;
  readonly period = signal<'week' | 'month'>('week');

  readonly userName = computed(() => this.auth.user()?.name ?? '');

  readonly m = computed(() =>
    computeMetrics(this.itsm.assets(), this.itsm.incidents(), this.itsm.changes(), this.itsm.licenses())
  );
  readonly byType = computed(() => assetsByType(this.itsm.assets()).filter((x) => x.count > 0));
  readonly expiring = computed(() => expiringLicenses(this.itsm.licenses(), 60).slice(0, 5));
  readonly recent = computed(() =>
    [...this.itsm.incidents()].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 6)
  );

  private series = computed(() => INCIDENT_SERIES[this.period()]);

  readonly incidentSeries = computed<ApexOptions['series']>(() => {
    this.lang();
    return [
      { name: this.tr('dashboard.opened'), data: this.series().opened },
      { name: this.tr('dashboard.resolved'), data: this.series().resolved },
    ];
  });

  readonly incidentOptions = computed<ApexOptions>(() => ({
    chart: { type: 'area' },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0 } },
    xaxis: { categories: this.series().categories },
    legend: { show: true, position: 'top' },
    colors: ['#465fff', '#12b76a'],
  }));

  readonly typeSeries = computed<ApexOptions['series']>(() => this.byType().map((x) => x.count));

  readonly typeOptions = computed<ApexOptions>(() => {
    this.lang();
    return {
      labels: this.byType().map((x) => this.tr('assetTypes.' + x.type)),
      legend: { position: 'bottom' },
      colors: ['#465fff', '#0ba5ec', '#f79009', '#12b76a', '#7592ff', '#f04438'],
      dataLabels: { enabled: true },
    };
  });

  constructor() {
    usePageTitle('dashboard.title');
  }

  licDate(iso: string) {
    return formatDate(iso, this.lang());
  }
  licDays(lic: { expiresAt: string }) {
    return daysUntil(lic.expiresAt);
  }
  licAbs(lic: { expiresAt: string }) {
    return Math.abs(daysUntil(lic.expiresAt));
  }
  licColor(lic: { expiresAt: string }) {
    const status = licenseStatus(lic as any);
    return status === 'vencida'
      ? 'text-error-600 dark:text-error-500'
      : status === 'a-vencer'
        ? 'text-warning-600 dark:text-warning-500'
        : 'text-muted';
  }

  private tr(key: string): string {
    return this.transloco.translate(key) as string;
  }
}
