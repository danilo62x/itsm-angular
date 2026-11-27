import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService } from '../../core/services/itsm.service';
import { UiService } from '../../core/services/ui.service';
import { AuthService } from '../../core/services/auth.service';
import { changesByStage } from '../../data/query';
import { CHANGE_STAGES, CHANGE_STAGE_COLOR } from '../../data/catalog';
import { formatDate } from '../../lib/format';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { ChangeCardComponent } from '../../components/itsm/change-card.component';
import { DrawerComponent } from '../../components/ui/drawer.component';
import { RiskBadgeComponent } from '../../components/itsm/risk-badge.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import type { ChangeRequest, ChangeStatus } from '../../data/types';
import { usePageTitle } from '../../core/page-title';

@Component({
  selector: 'app-changes-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    ChangeCardComponent,
    DrawerComponent,
    RiskBadgeComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('changes.title')"
        [subtitle]="t('changes.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('changes.title') }]"
      />

      <div class="flex gap-4 overflow-x-auto pb-4">
        @for (stage of stages; track stage) {
          <div class="flex w-80 shrink-0 flex-col rounded-2xl border border-themed bg-card-bg p-3 surface-card">
            <div class="mb-3 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full" [style.backgroundColor]="stageColor[stage]"></span>
                <span class="text-sm font-semibold text-heading">{{ 'changeStatuses.' + stage | transloco }}</span>
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-muted dark:bg-gray-800">
                  {{ grouped()[stage].length }}
                </span>
              </div>
            </div>
            <div class="flex flex-1 flex-col gap-2.5" style="min-height: 80px">
              @for (change of grouped()[stage]; track change.id) {
                <app-change-card
                  [changeValue]="change"
                  (approve)="handleApprove($event)"
                  (cardClick)="selectedId.set(change.id)"
                />
              }
              @if (grouped()[stage].length === 0) {
                <div class="flex flex-1 items-center justify-center rounded-xl border border-dashed border-themed py-6 text-xs text-muted">
                  {{ t('changes.empty') }}
                </div>
              }
            </div>
          </div>
        }
      </div>

      <app-drawer [open]="!!current()" (closed)="selectedId.set(null)" [title]="current()?.ref" width="max-w-lg">
        @if (current(); as c) {
          <div class="space-y-6">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-body dark:bg-gray-800">
                  {{ 'changeTypes.' + c.type | transloco }}
                </span>
                <app-risk-badge [riskValue]="c.risk" />
              </div>
              <h3 class="mt-3 text-lg font-semibold text-heading">{{ c.title }}</h3>
              <p class="mt-1 text-sm text-muted">{{ c.description }}</p>
            </div>

            <dl class="grid grid-cols-2 gap-4 rounded-xl border border-themed p-4 text-sm">
              <div>
                <dt class="text-xs text-muted">{{ t('changes.columns.requester') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ c.requester }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('changes.columns.approver') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ c.approver ?? '—' }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('changes.window') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ date(c.windowStart) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">{{ t('changes.columns.status') }}</dt>
                <dd class="mt-0.5 font-medium text-body">{{ 'changeStatuses.' + c.status | transloco }}</dd>
              </div>
            </dl>

            @if (affected().length > 0) {
              <div>
                <h4 class="mb-2 text-sm font-semibold text-heading">{{ t('changes.affectedAssets') }}</h4>
                <ul class="space-y-2">
                  @for (a of affected(); track a.id) {
                    <li class="flex items-center gap-2 rounded-lg border border-themed px-3 py-2 text-sm">
                      <app-icon name="layers" [size]="14" class="text-muted" />
                      <span class="font-medium text-body">{{ a.name }}</span>
                      <span class="text-xs text-muted">· {{ a.tag }}</span>
                    </li>
                  }
                </ul>
              </div>
            }

            <div>
              <h4 class="mb-2 text-sm font-semibold text-heading">{{ t('changes.advance') }}</h4>
              <div class="flex flex-wrap gap-2">
                @if (c.status === 'solicitada') {
                  <button
                    type="button"
                    (click)="handleApprove(c)"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    <app-icon name="check" [size]="14" [strokeWidth]="2.5" /> {{ t('changes.approve') }}
                  </button>
                }
                @for (stage of stages; track stage) {
                  <button
                    type="button"
                    (click)="moveStage(c, stage)"
                    [disabled]="stage === c.status"
                    [class]="
                      'rounded-lg border px-3 py-1.5 text-sm font-medium transition ' +
                      (stage === c.status
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15'
                        : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                    "
                  >
                    {{ 'changeStatuses.' + stage | transloco }}
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </app-drawer>
    </ng-container>
  `,
})
export class ChangesPageComponent {
  private itsm = inject(ItsmService);
  private ui = inject(UiService);
  private auth = inject(AuthService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly stages = CHANGE_STAGES;
  readonly stageColor = CHANGE_STAGE_COLOR;

  readonly selectedId = signal<number | null>(null);

  readonly grouped = computed(() => changesByStage(this.itsm.changes()));
  readonly current = computed(() => {
    const id = this.selectedId();
    return id == null ? null : (this.itsm.changes().find((c) => c.id === id) ?? null);
  });
  readonly affected = computed(() => {
    const c = this.current();
    if (!c) return [];
    return c.assetIds.map((id) => this.itsm.getAsset(id)).filter((a): a is NonNullable<typeof a> => !!a);
  });

  constructor() {
    usePageTitle('changes.title');
  }

  date(iso: string) {
    return formatDate(iso, this.lang());
  }

  handleApprove(change: ChangeRequest) {
    this.itsm.approveChange(change.id, this.auth.user()?.name ?? 'Aprovador');
    this.ui.notifySuccess(this.transloco.translate('changes.approved', { ref: change.ref }));
  }
  moveStage(change: ChangeRequest, stage: ChangeStatus) {
    this.itsm.moveChangeStage(change.id, stage);
    this.ui.notifySuccess(
      this.transloco.translate('changes.moved', { stage: this.transloco.translate('changeStatuses.' + stage) })
    );
  }
}
