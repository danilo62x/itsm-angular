import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { ItsmService } from '../../core/services/itsm.service';
import { INCIDENT_CATEGORIES } from '../../data/catalog';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { TabsComponent, type TabItem } from '../../components/ui/tabs.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { FormFieldComponent } from '../../components/ui/form-field.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { usePageTitle } from '../../core/page-title';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoModule,
    PageHeaderComponent,
    TabsComponent,
    SwitchToggleComponent,
    FormFieldComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('settings.title')"
        [subtitle]="t('settings.subtitle')"
        [crumbs]="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('settings.title') }]"
      />
      <div class="surface-card rounded-2xl border p-5 md:p-6">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)">
          @switch (tab()) {
            <!-- Profile -->
            @case (0) {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="max-w-xl space-y-5">
                <app-form-field name="name" [control]="$any(profileForm.get('name'))" [label]="t('settings.profile.name')" />
                <app-form-field name="email" [control]="$any(profileForm.get('email'))" [label]="t('settings.profile.email')" type="email" />
                <app-form-field name="role" [control]="$any(profileForm.get('role'))" [label]="t('settings.profile.role')" />
                <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
            }

            <!-- Organization -->
            @case (1) {
              <form [formGroup]="orgForm" (ngSubmit)="saveOrg()" class="max-w-xl space-y-5">
                <app-form-field name="org" [control]="$any(orgForm.get('org'))" [label]="t('settings.org.name')" />
                <app-form-field name="domain" [control]="$any(orgForm.get('domain'))" [label]="t('settings.org.domain')" />
                <app-form-field name="timezone" [control]="$any(orgForm.get('timezone'))" [label]="t('settings.org.timezone')" control-type="select">
                  <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                  <option value="America/New_York">America/New_York</option>
                  <option value="Europe/Madrid">Europe/Madrid</option>
                </app-form-field>
                <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('common.save') }}
                </button>
              </form>
            }

            <!-- Categories -->
            @case (2) {
              <div class="max-w-2xl">
                <p class="mb-4 text-sm text-muted">{{ t('settings.categories.desc') }}</p>
                <ul class="divide-y divide-themed rounded-xl border border-themed">
                  @for (c of categories; track c) {
                    <li class="flex items-center justify-between px-4 py-3">
                      <span class="flex items-center gap-2 text-sm font-medium text-body">
                        <app-icon name="tag" [size]="16" class="text-brand-500" />
                        {{ 'incidentCategories.' + c | transloco }}
                      </span>
                      <button type="button" class="text-gray-400 hover:text-error-500">
                        <app-icon name="trash" [size]="16" />
                      </button>
                    </li>
                  }
                </ul>
              </div>
            }

            <!-- Notifications -->
            @case (3) {
              <div class="max-w-2xl space-y-6">
                <ul class="divide-y divide-themed rounded-xl border border-themed">
                  @for (k of notifKeys; track k) {
                    <li class="flex items-center justify-between px-4 py-3.5">
                      <div>
                        <p class="text-sm font-medium text-heading">{{ 'settings.notifications.' + k + '.title' | transloco }}</p>
                        <p class="text-xs text-muted">{{ 'settings.notifications.' + k + '.desc' | transloco }}</p>
                      </div>
                      <app-switch-toggle [checked]="prefs()[k]" (checkedChange)="setPref(k, $event)" />
                    </li>
                  }
                </ul>

                <div class="rounded-xl border border-dashed border-themed p-4">
                  <p class="text-sm font-medium text-heading">{{ t('settings.resetTitle') }}</p>
                  <p class="mt-0.5 text-xs text-muted">{{ t('settings.resetDesc') }}</p>
                  <button
                    type="button"
                    (click)="resetData()"
                    class="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <app-icon name="refresh-cw" [size]="14" /> {{ t('settings.resetButton') }}
                  </button>
                </div>
              </div>
            }
          }
        </app-tabs>
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private itsm = inject(ItsmService);
  private transloco = inject(TranslocoService);
  private fb = inject(FormBuilder);

  readonly categories = INCIDENT_CATEGORIES;
  readonly notifKeys = ['slaBreach', 'newIncident', 'changeApproval', 'weeklyReport'] as const;

  protected tab = signal(0);
  protected prefs = signal<Record<string, boolean>>({
    slaBreach: true,
    newIncident: true,
    changeApproval: true,
    weeklyReport: false,
  });

  private user = this.auth.user();
  protected profileForm = this.fb.group({
    name: [this.user?.name ?? ''],
    email: [this.user?.email ?? ''],
    role: [this.user?.role ?? ''],
  });
  protected orgForm = this.fb.group({
    org: ['Nimbus IT'],
    domain: ['empresa.com'],
    timezone: ['America/Sao_Paulo'],
  });

  private lang = signal(this.transloco.getActiveLang());

  constructor() {
    usePageTitle('settings.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  protected tabs(): TabItem[] {
    this.lang();
    return [
      { label: this.transloco.translate('settings.tabs.profile'), icon: 'user' },
      { label: this.transloco.translate('settings.tabs.org'), icon: 'building' },
      { label: this.transloco.translate('settings.tabs.categories'), icon: 'tag' },
      { label: this.transloco.translate('settings.tabs.notifications'), icon: 'bell' },
    ];
  }

  saveProfile() {
    this.auth.updateProfile(this.profileForm.getRawValue() as any);
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }
  saveOrg() {
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }
  setPref(key: string, val: boolean) {
    this.prefs.update((p) => ({ ...p, [key]: val }));
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }
  resetData() {
    this.itsm.reset();
    this.ui.notifySuccess(this.transloco.translate('settings.resetDone'));
  }
}
