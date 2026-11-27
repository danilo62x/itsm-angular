import { ChangeDetectionStrategy, Component, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService, type NewAssetInput } from '../../core/services/itsm.service';
import { UiService } from '../../core/services/ui.service';
import { filterAssets } from '../../data/query';
import { getDepartment, ASSET_STATUSES, ASSET_TYPES, DEPARTMENTS, TEAM_MEMBERS } from '../../data/catalog';
import { formatCurrency } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { DataTableComponent, DataColumn } from '../../components/ui/data-table.component';
import { FilterBarComponent } from '../../components/itsm/filter-bar.component';
import { AssetTypeIconComponent } from '../../components/itsm/asset-type-icon.component';
import { StatusPillComponent } from '../../components/itsm/status-pill.component';
import { AssetDrawerComponent } from '../../components/itsm/asset-drawer.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { Asset } from '../../data/types';
import { usePageTitle } from '../../core/page-title';

@Component({
  selector: 'app-assets-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoModule,
    PageHeaderComponent,
    DataTableComponent,
    FilterBarComponent,
    AssetTypeIconComponent,
    StatusPillComponent,
    AssetDrawerComponent,
    ModalComponent,
    FormFieldComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('assets.title')"
        [subtitle]="t('assets.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('assets.title') }]"
        [hasAction]="true"
      >
        <button
          type="button"
          (click)="openCreate()"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('assets.new') }}
        </button>
      </app-page-header>

      <app-filter-bar />

      <app-data-table [columns]="columns()" [data]="rows()" [pageSize]="10" [searchable]="false" />

      <app-asset-drawer [assetValue]="selected()" (closed)="selected.set(null)" (edit)="openEdit($event)" />

      <app-modal
        [open]="modalOpen()"
        (closed)="modalOpen.set(false)"
        [title]="editing() ? t('assets.editTitle') : t('assets.newTitle')"
        size="lg"
      >
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <app-form-field name="tag" [control]="$any(form.get('tag'))" [label]="t('assets.columns.tag')" placeholder="NB-0099" [errorText]="t('assets.errors.tag')" />
            <app-form-field name="name" [control]="$any(form.get('name'))" [label]="t('assets.columns.asset')" [placeholder]="t('assets.namePlaceholder')" [errorText]="t('assets.errors.name')" />
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <app-form-field name="type" [control]="$any(form.get('type'))" [label]="t('assets.columns.type')" control-type="select">
              @for (ty of assetTypes; track ty) {
                <option [value]="ty">{{ 'assetTypes.' + ty | transloco }}</option>
              }
            </app-form-field>
            <app-form-field name="status" [control]="$any(form.get('status'))" [label]="t('assets.columns.status')" control-type="select">
              @for (s of assetStatuses; track s) {
                <option [value]="s">{{ 'assetStatuses.' + s | transloco }}</option>
              }
            </app-form-field>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <app-form-field name="manufacturer" [control]="$any(form.get('manufacturer'))" [label]="t('assets.manufacturer')" placeholder="Dell" />
            <app-form-field name="model" [control]="$any(form.get('model'))" [label]="t('assets.model')" placeholder="Latitude 5440" />
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <app-form-field name="department" [control]="$any(form.get('department'))" [label]="t('assets.columns.department')" control-type="select">
              @for (d of departments; track d.id) {
                <option [value]="d.id">{{ 'departments.' + d.nameKey | transloco }}</option>
              }
            </app-form-field>
            <app-form-field name="owner" [control]="$any(form.get('owner'))" [label]="t('assets.columns.owner')" control-type="select">
              <option value="">{{ t('assets.noOwner') }}</option>
              @for (o of teamMembers; track o) {
                <option [value]="o">{{ o }}</option>
              }
            </app-form-field>
            <app-form-field name="cost" [control]="$any(form.get('cost'))" [label]="t('assets.columns.cost')" type="number" [min]="0" [errorText]="t('assets.errors.cost')" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="modalOpen.set(false)"
              class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {{ t('common.cancel') }}
            </button>
            <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              {{ editing() ? t('common.save') : t('assets.create') }}
            </button>
          </div>
        </form>
      </app-modal>

      <!-- cell templates -->
      <ng-template #assetCell let-a>
        <div class="flex items-center gap-3">
          <app-asset-type-icon [type]="a.type" [boxed]="true" />
          <div>
            <p class="font-medium text-heading">{{ a.name }}</p>
            <p class="text-xs text-muted">{{ a.tag }} · {{ a.manufacturer }}</p>
          </div>
        </div>
      </ng-template>
      <ng-template #typeCell let-a>{{ 'assetTypes.' + a.type | transloco }}</ng-template>
      <ng-template #statusCell let-a><app-status-pill [statusValue]="a.status" /></ng-template>
      <ng-template #ownerCell let-a>{{ a.owner ?? '—' }}</ng-template>
      <ng-template #deptCell let-a>{{ 'departments.' + deptKey(a) | transloco }}</ng-template>
      <ng-template #costCell let-a>{{ cost(a) }}</ng-template>
      <ng-template #actionsCell let-a>
        <button
          type="button"
          (click)="selected.set(a)"
          class="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          {{ t('common.details') }} <app-icon name="chevron-right" [size]="14" />
        </button>
      </ng-template>
    </ng-container>
  `,
})
export class AssetsPageComponent {
  private itsm = inject(ItsmService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  private fb = inject(FormBuilder);

  readonly assetTypes = ASSET_TYPES;
  readonly assetStatuses = ASSET_STATUSES;
  readonly departments = DEPARTMENTS;
  readonly teamMembers = TEAM_MEMBERS;

  readonly selected = signal<Asset | null>(null);
  readonly modalOpen = signal(false);
  readonly editing = signal<Asset | null>(null);

  protected form = this.fb.group({
    tag: ['', Validators.required],
    name: ['', Validators.required],
    type: ['notebook'],
    status: ['estoque'],
    owner: [''],
    department: [DEPARTMENTS[0].id],
    manufacturer: [''],
    model: [''],
    cost: [0, [Validators.required, Validators.min(0)]],
  });

  @ViewChild('assetCell', { static: true }) assetCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('typeCell', { static: true }) typeCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('statusCell', { static: true }) statusCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('ownerCell', { static: true }) ownerCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('deptCell', { static: true }) deptCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('costCell', { static: true }) costCell!: TemplateRef<{ $implicit: Asset }>;
  @ViewChild('actionsCell', { static: true }) actionsCell!: TemplateRef<{ $implicit: Asset }>;

  readonly rows = computed(() => filterAssets(this.itsm.assets(), this.itsm.assetFilters()));

  readonly columns = computed<DataColumn<Asset>[]>(() => {
    this.lang();
    const t = (k: string) => this.transloco.translate(k);
    return [
      { key: 'name', header: t('assets.columns.asset'), cell: this.assetCell },
      { key: 'type', header: t('assets.columns.type'), cell: this.typeCell },
      { key: 'status', header: t('assets.columns.status'), cell: this.statusCell },
      { key: 'owner', header: t('assets.columns.owner'), cell: this.ownerCell },
      { key: 'department', header: t('assets.columns.department'), cell: this.deptCell },
      { key: 'cost', header: t('assets.columns.cost'), cell: this.costCell },
      { key: 'actions', header: '', sortable: false, align: 'right', accessor: () => '', cell: this.actionsCell },
    ];
  });

  constructor() {
    usePageTitle('assets.title');
  }

  deptKey(a: Asset) {
    return getDepartment(a.department).nameKey;
  }
  cost(a: Asset) {
    return formatCurrency(a.cost, this.lang());
  }

  openCreate() {
    this.editing.set(null);
    this.form.reset({
      tag: '',
      name: '',
      type: 'notebook',
      status: 'estoque',
      owner: '',
      department: DEPARTMENTS[0].id,
      manufacturer: '',
      model: '',
      cost: 0,
    });
    this.modalOpen.set(true);
  }

  openEdit(asset: Asset) {
    this.editing.set(asset);
    this.selected.set(null);
    this.form.reset({
      tag: asset.tag,
      name: asset.name,
      type: asset.type,
      status: asset.status,
      owner: asset.owner ?? '',
      department: asset.department,
      manufacturer: asset.manufacturer,
      model: asset.model,
      cost: asset.cost,
    });
    this.modalOpen.set(true);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload: NewAssetInput = {
      tag: v.tag!,
      name: v.name!,
      type: v.type as Asset['type'],
      status: v.status as Asset['status'],
      owner: v.owner ? v.owner : null,
      department: v.department!,
      manufacturer: v.manufacturer!,
      model: v.model!,
      cost: Number(v.cost),
    };
    const editing = this.editing();
    if (editing) {
      this.itsm.updateAsset(editing.id, payload);
      this.ui.notifySuccess(this.transloco.translate('assets.updated'));
    } else {
      this.itsm.addAsset(payload);
      this.ui.notifySuccess(this.transloco.translate('assets.created'));
    }
    this.modalOpen.set(false);
  }
}
