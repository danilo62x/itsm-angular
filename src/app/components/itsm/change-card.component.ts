import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { ItsmService } from '../../core/services/itsm.service';
import { formatDate } from '../../lib/format';
import { CHANGE_TYPE_ICON } from '../../data/catalog';
import { IconComponent } from '../ui/icon-base.component';
import { RiskBadgeComponent } from './risk-badge.component';
import type { ChangeRequest } from '../../data/types';

/** A change request card for the change-management board column. */
@Component({
  selector: 'app-change-card',
  standalone: true,
  imports: [TranslocoModule, IconComponent, RiskBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      (click)="cardClick.emit()"
      class="surface-card cursor-pointer rounded-xl border p-3 shadow-theme-xs transition hover:shadow-theme-md"
    >
      <div class="flex items-start justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
          <app-icon [name]="typeIcon()" [size]="13" />
          {{ change().ref }}
        </span>
        <app-risk-badge [riskValue]="change().risk" />
      </div>

      <p class="mt-2 text-sm font-semibold text-heading">{{ change().title }}</p>

      <div class="mt-3 flex items-center gap-2 text-xs text-muted">
        <span class="rounded-full bg-gray-100 px-2 py-0.5 font-medium dark:bg-gray-800">
          {{ 'changeTypes.' + change().type | transloco }}
        </span>
        @if (affectedCount() > 0) {
          <span class="inline-flex items-center gap-1">
            <app-icon name="layers" [size]="12" />
            {{ affectedCount() }}
          </span>
        }
      </div>

      <div class="mt-3 flex items-center justify-between border-t border-themed pt-3 text-xs text-muted">
        <span class="inline-flex items-center gap-1">
          <app-icon name="calendar" [size]="12" />
          {{ windowDate() }}
        </span>
        @if (change().status === 'solicitada') {
          <button
            type="button"
            (click)="onApproveClick($event)"
            class="inline-flex items-center gap-1 rounded-md bg-brand-500 px-2 py-1 text-xs font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="check" [size]="12" [strokeWidth]="2.5" /> {{ t('changes.approve') }}
          </button>
        } @else {
          <span class="font-medium text-body">{{ change().approver ?? '—' }}</span>
        }
      </div>
    </div>
  `,
})
export class ChangeCardComponent {
  private itsm = inject(ItsmService);
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  @Input({ required: true }) set changeValue(v: ChangeRequest) {
    this.change.set(v);
  }
  readonly change = signal<ChangeRequest>(null as unknown as ChangeRequest);

  @Output() approve = new EventEmitter<ChangeRequest>();
  @Output() cardClick = new EventEmitter<void>();

  readonly typeIcon = computed(() => CHANGE_TYPE_ICON[this.change().type]);
  readonly affectedCount = computed(
    () => this.change().assetIds.map((id) => this.itsm.getAsset(id)).filter(Boolean).length
  );
  readonly windowDate = computed(() => formatDate(this.change().windowStart, this.lang()));

  onApproveClick(e: Event) {
    e.stopPropagation();
    this.approve.emit(this.change());
  }
}
