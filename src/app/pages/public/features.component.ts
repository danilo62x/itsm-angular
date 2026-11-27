import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '../../components/ui/icon-base.component';
import { usePageTitle } from '../../core/page-title';

const BLOCKS = [
  { icon: 'server', key: 'cmdb' },
  { icon: 'alert-octagon', key: 'incidents' },
  { icon: 'git-branch', key: 'changes' },
  { icon: 'key', key: 'licenses' },
  { icon: 'layers', key: 'inventory' },
  { icon: 'shield-check', key: 'security' },
];

const DETAIL = [
  { icon: 'cpu', key: 'discovery' },
  { icon: 'clock', key: 'sla' },
  { icon: 'bar-chart', key: 'reports' },
  { icon: 'refresh-cw', key: 'automation' },
];

@Component({
  selector: 'app-features-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-3xl font-bold text-heading sm:text-4xl">{{ t('features.title') }}</h1>
        <p class="mt-3 text-muted">{{ t('features.subtitle') }}</p>
      </div>

      <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (b of blocks; track b.key) {
          <div class="surface-card rounded-2xl border p-6 transition hover:shadow-theme-md">
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="b.icon" [size]="24" />
            </span>
            <h3 class="mt-5 text-lg font-semibold text-heading">{{ 'landing.features.items.' + b.key + '.title' | transloco }}</h3>
            <p class="mt-2 text-sm text-muted">{{ 'landing.features.items.' + b.key + '.desc' | transloco }}</p>
          </div>
        }
      </div>

      <div class="mt-16 grid gap-6 sm:grid-cols-2">
        @for (d of detail; track d.key) {
          <div class="surface-card flex items-start gap-4 rounded-2xl border p-6">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="d.icon" [size]="20" />
            </span>
            <div>
              <h3 class="text-base font-semibold text-heading">{{ 'features.detail.' + d.key + '.title' | transloco }}</h3>
              <p class="mt-1 text-sm text-muted">{{ 'features.detail.' + d.key + '.desc' | transloco }}</p>
            </div>
          </div>
        }
      </div>

      <div class="mt-16 overflow-hidden rounded-3xl bg-brand-500 px-6 py-12 text-center">
        <h2 class="text-2xl font-bold text-white">{{ t('landing.cta.title') }}</h2>
        <a
          routerLink="/registro"
          class="mt-6 inline-flex h-12 items-center justify-center rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
        >
          {{ t('landing.cta.button') }}
        </a>
      </div>
    </div>
  `,
})
export class FeaturesPageComponent {
  readonly blocks = BLOCKS;
  readonly detail = DETAIL;

  constructor() {
    usePageTitle('nav.features');
  }
}
