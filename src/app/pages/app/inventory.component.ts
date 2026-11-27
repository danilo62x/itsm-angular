import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import type { ApexOptions } from 'apexcharts';
import { ItsmService } from '../../core/services/itsm.service';
import { assetsByType, inventoryByDepartment, valueByType } from '../../data/query';
import { ASSET_TYPES } from '../../data/catalog';
import { formatCurrency } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';
import { AssetTypeIconComponent } from '../../components/itsm/asset-type-icon.component';
import { usePageTitle } from '../../core/page-title';

@Component({
  selector: 'app-inventory-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, ApexChartComponent, AssetTypeIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('inventory.title')"
        [subtitle]="t('inventory.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('inventory.title') }]"
      />

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div class="surface-card rounded-2xl border p-5">
          <h3 class="text-base font-semibold text-heading">{{ t('inventory.byDepartment') }}</h3>
          <div class="mt-4">
            <app-apex-chart type="bar" [height]="320" [series]="deptSeries()" [options]="deptOptions()" />
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <h3 class="text-base font-semibold text-heading">{{ t('inventory.byType') }}</h3>
          <div class="mt-4">
            <app-apex-chart type="bar" [height]="320" [series]="typeSeries()" [options]="typeOptions()" />
          </div>
        </div>
      </div>

      <!-- Value per type cards -->
      <div class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        @for (v of valuePerType(); track v.type) {
          <div class="surface-card rounded-2xl border p-4">
            <div class="flex items-center gap-2 text-brand-500">
              <app-asset-type-icon [type]="v.type" [size]="18" />
              <span class="text-xs font-medium text-muted">{{ 'assetTypes.' + v.type | transloco }}</span>
            </div>
            <p class="mt-2 text-lg font-bold text-heading">{{ value(v.value) }}</p>
          </div>
        }
      </div>

      <!-- Department matrix table -->
      <div class="surface-card mt-5 overflow-hidden rounded-2xl border">
        <div class="border-b border-themed px-5 py-4">
          <h3 class="text-base font-semibold text-heading">{{ t('inventory.matrixTitle') }}</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-muted">
                <th class="px-5 py-3 font-medium">{{ t('inventory.department') }}</th>
                @for (type of assetTypes; track type) {
                  <th class="px-3 py-3 text-center font-medium">{{ 'assetTypes.' + type | transloco }}</th>
                }
                <th class="px-5 py-3 text-right font-medium">{{ t('inventory.total') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (d of byDept(); track d.department) {
                <tr class="border-b border-themed last:border-0">
                  <td class="px-5 py-3 font-medium text-heading">{{ 'departments.' + d.nameKey | transloco }}</td>
                  @for (type of assetTypes; track type) {
                    <td class="px-3 py-3 text-center text-body">
                      @if (d.byType[type]) {
                        {{ d.byType[type] }}
                      } @else {
                        <span class="text-gray-300 dark:text-gray-700">—</span>
                      }
                    </td>
                  }
                  <td class="px-5 py-3 text-right font-semibold text-heading">{{ d.total }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
  `,
})
export class InventoryPageComponent {
  private itsm = inject(ItsmService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly assetTypes = ASSET_TYPES;

  readonly byDept = computed(() => inventoryByDepartment(this.itsm.assets()));
  readonly byType = computed(() => assetsByType(this.itsm.assets()));
  readonly valuePerType = computed(() => valueByType(this.itsm.assets()));

  readonly deptSeries = computed<ApexOptions['series']>(() => {
    this.lang();
    return ASSET_TYPES.map((type) => ({
      name: this.tr('assetTypes.' + type),
      data: this.byDept().map((d) => d.byType[type]),
    }));
  });

  readonly deptOptions = computed<ApexOptions>(() => {
    this.lang();
    return {
      chart: { type: 'bar', stacked: true },
      plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
      xaxis: { categories: this.byDept().map((d) => this.tr('departments.' + d.nameKey)) },
      legend: { position: 'top' },
      colors: ['#465fff', '#0ba5ec', '#f79009', '#12b76a', '#7592ff', '#f04438'],
    };
  });

  readonly typeSeries = computed<ApexOptions['series']>(() => {
    this.lang();
    return [{ name: this.tr('inventory.count'), data: this.byType().map((x) => x.count) }];
  });

  readonly typeOptions = computed<ApexOptions>(() => {
    this.lang();
    return {
      chart: { type: 'bar' },
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '55%' } },
      xaxis: { categories: this.byType().map((x) => this.tr('assetTypes.' + x.type)) },
      colors: ['#465fff'],
      dataLabels: { enabled: true },
      legend: { show: false },
    };
  });

  constructor() {
    usePageTitle('inventory.title');
  }

  value(v: number) {
    return formatCurrency(v, this.lang());
  }

  private tr(key: string): string {
    return this.transloco.translate(key) as string;
  }
}
