import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService } from '../../core/services/itsm.service';
import { UiService } from '../../core/services/ui.service';
import { formatCurrency, formatDate } from '../../lib/format';
import { getDepartment, ASSET_STATUSES } from '../../data/catalog';
import { daysUntil } from '../../data/query';
import { DrawerComponent } from '../ui/drawer.component';
import { IconComponent } from '../ui/icon-base.component';
import { AssetTypeIconComponent } from './asset-type-icon.component';
import { StatusPillComponent } from './status-pill.component';
import type { Asset, AssetStatus } from '../../data/types';

const EVENT_ICON: Record<string, string> = {
  created: 'plus',
  assigned: 'user',
  maintenance: 'sliders',
  status: 'refresh-cw',
  note: 'file-text',
};

/** Slide-in detail panel for a CMDB asset: specs, owner, history, quick status change. */
@Component({
  selector: 'app-asset-drawer',
  standalone: true,
  imports: [TranslocoModule, DrawerComponent, IconComponent, AssetTypeIconComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-drawer [open]="!!asset()" (closed)="closed.emit()" [title]="asset()?.tag" width="max-w-lg">
      @if (asset(); as a) {
        <div class="space-y-6" *transloco="let t">
          <div class="flex items-start gap-4">
            <app-asset-type-icon [type]="a.type" [boxed]="true" [size]="24" />
            <div class="min-w-0 flex-1">
              <h3 class="text-lg font-semibold text-heading">{{ a.name }}</h3>
              <p class="text-sm text-muted">{{ a.manufacturer }} · {{ a.model }}</p>
              <div class="mt-2">
                <app-status-pill [statusValue]="a.status" />
              </div>
            </div>
            <button
              type="button"
              (click)="edit.emit(a)"
              class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="edit" [size]="14" /> {{ t('common.edit') }}
            </button>
          </div>

          <dl class="grid grid-cols-2 gap-4 rounded-xl border border-themed p-4 text-sm">
            <div>
              <dt class="text-xs text-muted">{{ t('assets.columns.type') }}</dt>
              <dd class="mt-0.5 font-medium text-body">{{ 'assetTypes.' + a.type | transloco }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted">{{ t('assets.columns.department') }}</dt>
              <dd class="mt-0.5 font-medium text-body">{{ 'departments.' + deptKey(a) | transloco }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted">{{ t('assets.columns.owner') }}</dt>
              <dd class="mt-0.5 font-medium text-body">{{ a.owner ?? '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted">{{ t('assets.columns.cost') }}</dt>
              <dd class="mt-0.5 font-medium text-body">{{ cost(a) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted">{{ t('assets.acquiredAt') }}</dt>
              <dd class="mt-0.5 font-medium text-body">{{ date(a.acquiredAt) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted">{{ t('assets.warranty') }}</dt>
              <dd [class]="'mt-0.5 font-medium ' + (warrantyDays(a) < 0 ? 'text-error-600 dark:text-error-500' : 'text-body')">
                {{ date(a.warrantyUntil) }}
              </dd>
            </div>
          </dl>

          @if (a.specs.length > 0) {
            <div>
              <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('assets.specs') }}</h4>
              <ul class="divide-y divide-themed rounded-xl border border-themed">
                @for (s of a.specs; track s.label) {
                  <li class="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span class="text-muted">{{ s.label }}</span>
                    <span class="font-medium text-body">{{ s.value }}</span>
                  </li>
                }
              </ul>
            </div>
          }

          <div>
            <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('assets.history') }}</h4>
            <ol class="space-y-3">
              @for (e of a.history; track e.id) {
                <li class="flex gap-3">
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-muted dark:bg-gray-800">
                    <app-icon [name]="eventIcon(e.kind)" [size]="14" />
                  </span>
                  <div>
                    <p class="text-sm text-body">{{ 'assets.events.' + e.kind | transloco: { detail: e.detail } }}</p>
                    <p class="text-xs text-muted">{{ date(e.at) }}</p>
                  </div>
                </li>
              }
            </ol>
          </div>

          <div>
            <h4 class="mb-3 text-sm font-semibold text-heading">{{ t('assets.quickStatus') }}</h4>
            <div class="flex flex-wrap gap-2">
              @for (s of assetStatuses; track s) {
                <button
                  type="button"
                  (click)="changeStatus(a, s)"
                  [disabled]="s === a.status"
                  [class]="
                    'rounded-lg border px-3 py-1.5 text-sm font-medium transition ' +
                    (s === a.status
                      ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15'
                      : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                  "
                >
                  {{ 'assetStatuses.' + s | transloco }}
                </button>
              }
            </div>
          </div>
        </div>
      }
    </app-drawer>
  `,
})
export class AssetDrawerComponent {
  private itsm = inject(ItsmService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  @Input() set assetValue(v: Asset | null) {
    this.asset.set(v);
  }
  readonly asset = signal<Asset | null>(null);

  @Output() closed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Asset>();

  readonly assetStatuses = ASSET_STATUSES;

  deptKey(a: Asset) {
    return getDepartment(a.department).nameKey;
  }
  warrantyDays(a: Asset) {
    return daysUntil(a.warrantyUntil);
  }
  cost(a: Asset) {
    return formatCurrency(a.cost, this.lang());
  }
  date(iso: string) {
    return formatDate(iso, this.lang());
  }
  eventIcon(kind: string) {
    return EVENT_ICON[kind] ?? 'activity';
  }

  changeStatus(a: Asset, status: AssetStatus) {
    this.itsm.setAssetStatus(a.id, status);
    this.ui.notifySuccess(this.transloco.translate('assets.statusChanged'));
    // refresh local signal so pills update
    this.asset.set(this.itsm.getAsset(a.id) ?? null);
  }
}
