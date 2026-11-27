import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../components/ui/icon-base.component';
import { formatCurrency } from '../../lib/format';
import { usePageTitle } from '../../core/page-title';

const PLANS = [
  { key: 'starter', price: 0, featured: false, features: ['f1', 'f2', 'f3'] },
  { key: 'team', price: 49, featured: true, features: ['f1', 'f2', 'f3', 'f4', 'f5'] },
  { key: 'enterprise', price: 149, featured: false, features: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'] },
];

const FAQ = [
  { q: 'q1', a: 'a1' },
  { q: 'q2', a: 'a2' },
  { q: 'q3', a: 'a3' },
];

@Component({
  selector: 'app-pricing-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-3xl font-bold text-heading sm:text-4xl">{{ t('pricing.title') }}</h1>
        <p class="mt-3 text-muted">{{ t('pricing.subtitle') }}</p>
      </div>

      <div class="mt-12 grid gap-6 lg:grid-cols-3">
        @for (p of plans; track p.key) {
          <div
            [class]="
              'relative flex flex-col rounded-3xl border p-8 ' +
              (p.featured ? 'border-brand-500 shadow-theme-lg' : 'border-themed surface-card')
            "
          >
            @if (p.featured) {
              <span class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-medium text-white">
                {{ t('pricing.popular') }}
              </span>
            }
            <h3 class="text-lg font-semibold text-heading">{{ 'pricing.plans.' + p.key + '.name' | transloco }}</h3>
            <p class="mt-2 text-sm text-muted">{{ 'pricing.plans.' + p.key + '.desc' | transloco }}</p>
            <div class="mt-6 flex items-baseline gap-1">
              <span class="text-4xl font-bold text-heading">
                {{ p.price === 0 ? t('pricing.free') : price(p.price) }}
              </span>
              @if (p.price > 0) { <span class="text-sm text-muted">{{ t('pricing.perAgent') }}</span> }
            </div>
            <ul class="mt-6 flex-1 space-y-3 text-sm">
              @for (f of p.features; track f) {
                <li class="flex items-center gap-2 text-body">
                  <app-icon name="check" [size]="16" class="text-success-500" />
                  {{ 'pricing.plans.' + p.key + '.features.' + f | transloco }}
                </li>
              }
            </ul>
            <a
              routerLink="/registro"
              [class]="
                'mt-8 flex h-11 items-center justify-center rounded-lg text-sm font-semibold transition ' +
                (p.featured
                  ? 'bg-brand-500 text-white hover:bg-brand-600'
                  : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
              "
            >
              {{ t('pricing.cta') }}
            </a>
          </div>
        }
      </div>

      <div class="mx-auto mt-16 max-w-3xl">
        <h2 class="text-center text-2xl font-bold text-heading">{{ t('landing.faqTitle') }}</h2>
        <div class="mt-8 space-y-4">
          @for (item of faq; track item.q) {
            <div class="surface-card rounded-2xl border p-6">
              <h3 class="text-base font-semibold text-heading">{{ 'pricing.faq.' + item.q | transloco }}</h3>
              <p class="mt-2 text-sm text-muted">{{ 'pricing.faq.' + item.a | transloco }}</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PricingPageComponent {
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  readonly plans = PLANS;
  readonly faq = FAQ;

  constructor() {
    usePageTitle('nav.pricing');
  }

  price(value: number) {
    return formatCurrency(value, this.lang());
  }
}
