import { ChangeDetectionStrategy, Component, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService } from '../../core/services/itsm.service';
import { UiService } from '../../core/services/ui.service';
import { filterIncidents } from '../../data/query';
import { INCIDENT_CATEGORIES, INCIDENT_PRIORITIES, INCIDENT_STATUSES, TEAM_MEMBERS } from '../../data/catalog';
import { formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { DataTableComponent, DataColumn } from '../../components/ui/data-table.component';
import { DrawerComponent } from '../../components/ui/drawer.component';
import { IncidentStatusPillComponent } from '../../components/itsm/incident-status-pill.component';
import { PriorityPillComponent } from '../../components/itsm/priority-pill.component';
import { SlaBadgeComponent } from '../../components/itsm/sla-badge.component';
import { AssetTypeIconComponent } from '../../components/itsm/asset-type-icon.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { Incident, IncidentStatus } from '../../data/types';
import { usePageTitle } from '../../core/page-title';

const selectCls = 'h-10 rounded-lg border border-themed bg-card-bg px-3 text-sm text-body focus-ring surface-card';

@Component({
  selector: 'app-incidents-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    DataTableComponent,
    DrawerComponent,
    IncidentStatusPillComponent,
    PriorityPillComponent,
    SlaBadgeComponent,
    AssetTypeIconComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('incidents.title')"
        [subtitle]="t('incidents.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('incidents.title') }]"
      />

      <div class="surface-card mb-4 flex flex-wrap items-center gap-3 rounded-xl border p-3">
        <div class="relative min-w-[220px] flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            [ngModel]="filters().query ?? ''"
            (ngModelChange)="itsm.setIncidentFilters({ query: $event })"
            [placeholder]="t('incidents.searchPlaceholder')"
            class="h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body focus-ring"
          />
        </div>
        <select [ngModel]="filters().status ?? ''" (ngModelChange)="itsm.setIncidentFilters({ status: $event })" [class]="selectCls">
          <option value="">{{ t('incidents.filters.allStatuses') }}</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ 'incidentStatuses.' + s | transloco }}</option>
          }
        </select>
        <select [ngModel]="filters().priority ?? ''" (ngModelChange)="itsm.setIncidentFilters({ priority: $event })" [class]="selectCls">
          <option value="">{{ t('incidents.filters.allPriorities') }}</option>
          @for (p of priorities; track p) {
            <option [value]="p">{{ 'priorities.' + p | transloco }}</option>
          }
        </select>
        <select [ngModel]="filters().category ?? ''" (ngModelChange)="itsm.setIncidentFilters({ category: $event })" [class]="selectCls">
          <option value="">{{ t('incidents.filters.allCategories') }}</option>
          @for (c of categories; track c) {
            <option [value]="c">{{ 'incidentCategories.' + c | transloco }}</option>
          }
        </select>
        @if (hasActive()) {
          <button
            type="button"
            (click)="itsm.resetIncidentFilters()"
            class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm font-medium text-muted hover:text-body"
          >
            <app-icon name="x" [size]="14" /> {{ t('common.clear') }}
          </button>
        }
      </div>

      <app-data-table [columns]="columns()" [data]="rows()" [pageSize]="10" [searchable]="false" />

      <app-drawer [open]="!!current()" (closed)="selectedId.set(null)" [title]="current()?.ref" width="max-w-lg">
        @if (current(); as inc) {
          <div class="space-y-6">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <app-priority-pill [priorityValue]="inc.priority" />
                <app-incident-status-pill [statusValue]="inc.status" />
                <app-sla-badge [incident]="inc" />
              </div>
              <h3 class="mt-3 text-lg font-semibold text-heading">{{ inc.title }}</h3>
              <p class="mt-1 text-sm text-muted">{{ inc.description }}</p>
            </div>

            <dl class="grid grid-cols-2 gap-4 rounded-xl border border-themed p-4 text-sm">
              <div>
                <dt class="text-xs text-muted">{{ t('incidents.columns.requester') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ inc.requester }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('incidents.category') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ 'incidentCategories.' + inc.category | transloco }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('incidents.createdAt') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ date(inc.createdAt) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('incidents.resolutionDue') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ date(inc.resolutionDue) }}</dd>
              </div>
            </dl>

            <div>
              <h4 class="mb-2 text-sm font-semibold text-heading">{{ t('incidents.linkedAsset') }}</h4>
              @if (linkedAsset(); as la) {
                <div class="flex items-center gap-3 rounded-xl border border-themed p-3">
                  <app-asset-type-icon [type]="la.type" [boxed]="true" />
                  <div>
                    <p class="text-sm font-medium text-heading">{{ la.name }}</p>
                    <p class="text-xs text-muted">{{ la.tag }} · {{ la.manufacturer }}</p>
                  </div>
                </div>
              } @else {
                <p class="rounded-xl border border-dashed border-themed p-3 text-sm text-muted">{{ t('incidents.noAsset') }}</p>
              }
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-heading">{{ t('incidents.columns.assignee') }}</label>
              <select
                [ngModel]="inc.assignee ?? ''"
                (ngModelChange)="assign(inc, $event)"
                class="h-10 w-full rounded-lg border border-themed bg-card-bg px-3 text-sm text-body focus-ring surface-card"
              >
                <option value="">{{ t('incidents.unassigned') }}</option>
                @for (m of teamMembers; track m) {
                  <option [value]="m">{{ m }}</option>
                }
              </select>
            </div>

            <div>
              <h4 class="mb-2 text-sm font-semibold text-heading">{{ t('incidents.changeStatus') }}</h4>
              <div class="flex flex-wrap gap-2">
                @for (s of statuses; track s) {
                  <button
                    type="button"
                    (click)="setStatus(inc, s)"
                    [disabled]="s === inc.status"
                    [class]="
                      'rounded-lg border px-3 py-1.5 text-sm font-medium transition ' +
                      (s === inc.status
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15'
                        : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                    "
                  >
                    {{ 'incidentStatuses.' + s | transloco }}
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </app-drawer>

      <!-- cell templates -->
      <ng-template #titleCell let-i>
        <div>
          <p class="font-medium text-heading">{{ i.title }}</p>
          <p class="text-xs text-muted">
            {{ i.ref }} · {{ i.requester }}@if (assetTag(i.assetId)) { · {{ assetTag(i.assetId) }} }
          </p>
        </div>
      </ng-template>
      <ng-template #priorityCell let-i><app-priority-pill [priorityValue]="i.priority" /></ng-template>
      <ng-template #statusCell let-i><app-incident-status-pill [statusValue]="i.status" /></ng-template>
      <ng-template #slaCell let-i><app-sla-badge [incident]="i" /></ng-template>
      <ng-template #assigneeCell let-i>{{ i.assignee ?? t('incidents.unassigned') }}</ng-template>
      <ng-template #actionsCell let-i>
        <button
          type="button"
          (click)="selectedId.set(i.id)"
          class="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          {{ t('common.details') }} <app-icon name="chevron-right" [size]="14" />
        </button>
      </ng-template>
    </ng-container>
  `,
})
export class IncidentsPageComponent {
  itsm = inject(ItsmService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly selectCls = selectCls;
  readonly statuses = INCIDENT_STATUSES;
  readonly priorities = INCIDENT_PRIORITIES;
  readonly categories = INCIDENT_CATEGORIES;
  readonly teamMembers = TEAM_MEMBERS;

  readonly filters = this.itsm.incidentFilters;
  readonly selectedId = signal<number | null>(null);

  readonly hasActive = computed(() => {
    const f = this.filters();
    return !!f.query || !!f.status || !!f.priority || !!f.category;
  });

  readonly rows = computed(() => filterIncidents(this.itsm.incidents(), this.filters()));
  readonly current = computed(() => {
    const id = this.selectedId();
    return id == null ? null : (this.itsm.incidents().find((i) => i.id === id) ?? null);
  });
  readonly linkedAsset = computed(() => {
    const inc = this.current();
    return inc && inc.assetId != null ? (this.itsm.getAsset(inc.assetId) ?? null) : null;
  });

  @ViewChild('titleCell', { static: true }) titleCell!: TemplateRef<{ $implicit: Incident }>;
  @ViewChild('priorityCell', { static: true }) priorityCell!: TemplateRef<{ $implicit: Incident }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Incident }>;
  @ViewChild('slaCell', { static: true }) slaCell!: TemplateRef<{ $implicit: Incident }>;
  @ViewChild('assigneeCell', { static: true }) assigneeCell!: TemplateRef<{ $implicit: Incident }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Incident }>;

  readonly columns = computed<DataColumn<Incident>[]>(() => {
    this.lang();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'title', header: t('incidents.columns.title'), cell: this.titleCell },
      { key: 'priority', header: t('incidents.columns.priority'), cell: this.priorityCell },
      { key: 'status', header: t('incidents.columns.status'), cell: this.statusCell },
      { key: 'sla', header: t('incidents.columns.sla'), sortable: false, accessor: () => '', cell: this.slaCell },
      { key: 'assignee', header: t('incidents.columns.assignee'), cell: this.assigneeCell },
      { key: 'actions', header: '', sortable: false, align: 'right', accessor: () => '', cell: this.actionsCell },
    ];
  });

  constructor() {
    usePageTitle('incidents.title');
  }

  date(iso: string) {
    return formatDate(iso, this.lang());
  }
  assetTag(assetId: number | null) {
    if (assetId == null) return '';
    return this.itsm.getAsset(assetId)?.tag ?? '';
  }

  assign(inc: Incident, assignee: string) {
    this.itsm.assignIncident(inc.id, assignee || null);
    this.ui.notifySuccess(this.transloco.translate('incidents.assigned'));
  }
  setStatus(inc: Incident, status: IncidentStatus) {
    this.itsm.setIncidentStatus(inc.id, status);
    this.ui.notifySuccess(this.transloco.translate('incidents.statusChanged'));
  }
}
