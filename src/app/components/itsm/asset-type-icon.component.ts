import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { IconComponent } from '../ui/icon-base.component';
import { ASSET_TYPE_ICON } from '../../data/catalog';
import type { AssetType } from '../../data/types';

/** Icon for an asset type, optionally wrapped in a tinted square. */
@Component({
  selector: 'app-asset-type-icon',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (boxed) {
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">
        <app-icon [name]="icon()" [size]="size" />
      </span>
    } @else {
      <app-icon [name]="icon()" [size]="size" />
    }
  `,
})
export class AssetTypeIconComponent {
  @Input({ required: true }) set type(v: AssetType) {
    this._type.set(v);
  }
  private _type = signal<AssetType>('notebook');
  @Input() size: number | string = 20;
  @Input() boxed = false;

  readonly icon = computed(() => ASSET_TYPE_ICON[this._type()]);
}
