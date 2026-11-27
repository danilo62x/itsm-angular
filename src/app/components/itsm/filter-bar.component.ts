import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { ASSET_STATUSES, ASSET_TYPES, DEPARTMENTS } from '../../data/catalog';
import { ItsmService } from '../../core/services/itsm.service';

const selectCls = 'h-10 rounded-lg border border-themed bg-card-bg px-3 text-sm text-body focus-ring surface-card';

/** Asset/CMDB filter bar bound to the persisted itsm-store asset filters. */
@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card mb-4 flex flex-wrap items-center gap-3 rounded-xl border p-3" *transloco="let t">
      <div class="relative min-w-[220px] flex-1">
        <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          <app-icon name="search" [size]="16" />
        </span>
        <input
          [ngModel]="filters().query ?? ''"
          (ngModelChange)="itsm.setAssetFilters({ query: $event })"
          [placeholder]="t('assets.searchPlaceholder')"
          class="h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body focus-ring"
        />
      </div>

      <select
        [ngModel]="filters().type ?? ''"
        (ngModelChange)="itsm.setAssetFilters({ type: $event })"
        [class]="selectCls"
      >
        <option value="">{{ t('assets.filters.allTypes') }}</option>
        @for (ty of assetTypes; track ty) {
          <option [value]="ty">{{ 'assetTypes.' + ty | transloco }}</option>
        }
      </select>

      <select
        [ngModel]="filters().status ?? ''"
        (ngModelChange)="itsm.setAssetFilters({ status: $event })"
        [class]="selectCls"
      >
        <option value="">{{ t('assets.filters.allStatuses') }}</option>
        @for (s of assetStatuses; track s) {
          <option [value]="s">{{ 'assetStatuses.' + s | transloco }}</option>
        }
      </select>

      <select
        [ngModel]="filters().department ?? ''"
        (ngModelChange)="itsm.setAssetFilters({ department: $event })"
        [class]="selectCls"
      >
        <option value="">{{ t('assets.filters.allDepartments') }}</option>
        @for (d of departments; track d.id) {
          <option [value]="d.id">{{ 'departments.' + d.nameKey | transloco }}</option>
        }
      </select>

      @if (hasActive()) {
        <button
          type="button"
          (click)="itsm.resetAssetFilters()"
          class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm font-medium text-muted hover:text-body"
        >
          <app-icon name="x" [size]="14" /> {{ t('common.clear') }}
        </button>
      }
    </div>
  `,
})
export class FilterBarComponent {
  itsm = inject(ItsmService);

  readonly selectCls = selectCls;
  readonly assetTypes = ASSET_TYPES;
  readonly assetStatuses = ASSET_STATUSES;
  readonly departments = DEPARTMENTS;

  readonly filters = this.itsm.assetFilters;
  readonly hasActive = computed(() => {
    const f = this.filters();
    return !!f.query || !!f.type || !!f.status || !!f.department;
  });
}
