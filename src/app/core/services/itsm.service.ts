import { Injectable, computed, effect, signal } from '@angular/core';
import { ASSETS, CHANGES, INCIDENTS, LICENSES } from '../../data/mock';
import { INCIDENT_SLA_HOURS } from '../../data/catalog';
import type {
  Asset,
  AssetStatus,
  ChangeRequest,
  ChangeStatus,
  Incident,
  IncidentStatus,
  License,
} from '../../data/types';
import type { AssetFilters, IncidentFilters } from '../../data/query';

let assetSeq = 1000;
let eventSeq = 5000;

const nowIso = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10);

const EMPTY_ASSET_FILTERS: AssetFilters = { query: '', type: '', status: '', department: '' };
const EMPTY_INCIDENT_FILTERS: IncidentFilters = { query: '', status: '', priority: '', category: '' };

const STORAGE_KEY = 'it-itsm';

/** Input for creating an asset from the CMDB modal. */
export interface NewAssetInput {
  tag: string;
  name: string;
  type: Asset['type'];
  status: AssetStatus;
  owner: string | null;
  department: string;
  manufacturer: string;
  model: string;
  cost: number;
}

interface Persisted {
  assets: Asset[];
  incidents: Incident[];
  changes: ChangeRequest[];
  licenses: License[];
  assetFilters: AssetFilters;
  incidentFilters: IncidentFilters;
}

function load(): Persisted {
  const fallback: Persisted = {
    assets: ASSETS,
    incidents: INCIDENTS,
    changes: CHANGES,
    licenses: LICENSES,
    assetFilters: { ...EMPTY_ASSET_FILTERS },
    incidentFilters: { ...EMPTY_INCIDENT_FILTERS },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

function patch<T extends { id: number }>(list: T[], id: number, fn: (x: T) => T): T[] {
  return list.map((x) => (x.id === id ? fn(x) : x));
}

@Injectable({ providedIn: 'root' })
export class ItsmService {
  private initial = load();

  readonly assets = signal<Asset[]>(this.initial.assets);
  readonly incidents = signal<Incident[]>(this.initial.incidents);
  readonly changes = signal<ChangeRequest[]>(this.initial.changes);
  readonly licenses = signal<License[]>(this.initial.licenses);

  /** persisted filters */
  readonly assetFilters = signal<AssetFilters>(this.initial.assetFilters);
  readonly incidentFilters = signal<IncidentFilters>(this.initial.incidentFilters);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            assets: this.assets(),
            incidents: this.incidents(),
            changes: this.changes(),
            licenses: this.licenses(),
            assetFilters: this.assetFilters(),
            incidentFilters: this.incidentFilters(),
          })
        );
      } catch {}
    });
  }

  getAsset(id: number): Asset | undefined {
    return this.assets().find((a) => a.id === id);
  }
  getIncident(id: number): Incident | undefined {
    return this.incidents().find((i) => i.id === id);
  }
  getChange(id: number): ChangeRequest | undefined {
    return this.changes().find((c) => c.id === id);
  }
  getLicense(id: number): License | undefined {
    return this.licenses().find((l) => l.id === id);
  }

  // Assets
  addAsset(input: NewAssetInput): Asset {
    const id = ++assetSeq;
    const asset: Asset = {
      id,
      tag: input.tag,
      name: input.name,
      type: input.type,
      status: input.status,
      owner: input.owner,
      department: input.department,
      manufacturer: input.manufacturer,
      model: input.model,
      acquiredAt: today(),
      warrantyUntil: daysFromNow(365),
      cost: input.cost,
      specs: [],
      history: [{ id: ++eventSeq, kind: 'created', detail: input.tag, at: nowIso() }],
    };
    this.assets.update((list) => [asset, ...list]);
    return asset;
  }
  updateAsset(id: number, p: Partial<Asset>) {
    this.assets.update((list) => patch(list, id, (a) => ({ ...a, ...p })));
  }
  setAssetStatus(id: number, status: AssetStatus) {
    this.assets.update((list) =>
      patch(list, id, (a) => ({
        ...a,
        status,
        history: [...a.history, { id: ++eventSeq, kind: 'status', detail: status, at: nowIso() }],
      }))
    );
  }

  // Incidents
  setIncidentStatus(id: number, status: IncidentStatus) {
    this.incidents.update((list) =>
      patch(list, id, (i) => ({
        ...i,
        status,
        updatedAt: nowIso(),
        resolvedAt: status === 'resolvido' ? nowIso() : null,
      }))
    );
  }
  assignIncident(id: number, assignee: string | null) {
    this.incidents.update((list) => patch(list, id, (i) => ({ ...i, assignee, updatedAt: nowIso() })));
  }

  // Changes
  moveChangeStage(id: number, status: ChangeStatus) {
    this.changes.update((list) => patch(list, id, (c) => ({ ...c, status })));
  }
  approveChange(id: number, approver: string) {
    this.changes.update((list) =>
      patch(list, id, (c) => (c.status === 'solicitada' ? { ...c, status: 'aprovada', approver } : c))
    );
  }

  // Licenses
  renewLicense(id: number, months = 12) {
    this.licenses.update((list) =>
      patch(list, id, (l) => ({
        ...l,
        expiresAt: daysFromNow(months * 30),
      }))
    );
  }

  // Filters
  setAssetFilters(p: Partial<AssetFilters>) {
    this.assetFilters.update((f) => ({ ...f, ...p }));
  }
  resetAssetFilters() {
    this.assetFilters.set({ ...EMPTY_ASSET_FILTERS });
  }
  setIncidentFilters(p: Partial<IncidentFilters>) {
    this.incidentFilters.update((f) => ({ ...f, ...p }));
  }
  resetIncidentFilters() {
    this.incidentFilters.set({ ...EMPTY_INCIDENT_FILTERS });
  }

  reset() {
    this.assets.set(ASSETS);
    this.incidents.set(INCIDENTS);
    this.changes.set(CHANGES);
    this.licenses.set(LICENSES);
    this.assetFilters.set({ ...EMPTY_ASSET_FILTERS });
    this.incidentFilters.set({ ...EMPTY_INCIDENT_FILTERS });
  }
}

/** Referenced for SLA target lookups in UI. */
export { INCIDENT_SLA_HOURS };
