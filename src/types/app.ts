import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Spielorte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    ort?: string;
    standort?: GeoLocation; // { lat, long, info }
    barrierefreiheit?: string;
  };
}

export interface Veranstaltungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    sparte?: LookupValue;
    beschreibung?: string;
    beginn?: string; // Format: YYYY-MM-DD oder ISO String
    max_plaetze?: number;
    kontakt_email?: string;
  };
}

export interface Programmpunkte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    veranstaltung?: RecordUrl; // applookup -> URL zu 'Veranstaltungen' Record
    titel?: string;
    beginn?: string; // Format: YYYY-MM-DD oder ISO String
    ende?: string; // Format: YYYY-MM-DD oder ISO String
    spielort?: RecordUrl; // applookup -> URL zu 'Spielorte' Record
    beschreibung?: string;
  };
}

export interface Anmeldungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    veranstaltung?: RecordUrl; // applookup -> URL zu 'Veranstaltungen' Record
    vorname?: string;
    nachname?: string;
    email?: string;
    anzahl_personen?: number;
  };
}

export const APP_IDS = {
  SPIELORTE: '6b17fcd4a92ddb650a0269d0',
  VERANSTALTUNGEN: '6b17fce66590b481a88170af',
  PROGRAMMPUNKTE: '6b17fcec6b93f33c54d3da4e',
  ANMELDUNGEN: '6b17fcfa3b31486205c3485a',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'veranstaltungen': {
    sparte: [{ key: "konzert", get label() { return lookupLabel('veranstaltungen', 'sparte', "konzert") ?? "Konzert"; } }, { key: "lesung", get label() { return lookupLabel('veranstaltungen', 'sparte', "lesung") ?? "Lesung"; } }, { key: "fuehrung", get label() { return lookupLabel('veranstaltungen', 'sparte', "fuehrung") ?? "Führung"; } }, { key: "theater", get label() { return lookupLabel('veranstaltungen', 'sparte', "theater") ?? "Theater"; } }, { key: "ausstellung", get label() { return lookupLabel('veranstaltungen', 'sparte', "ausstellung") ?? "Ausstellung"; } }, { key: "sonstiges", get label() { return lookupLabel('veranstaltungen', 'sparte', "sonstiges") ?? "Sonstiges"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'spielorte': {
    'bezeichnung': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'ort': 'string/text',
    'standort': 'geo',
    'barrierefreiheit': 'string/textarea',
  },
  'veranstaltungen': {
    'titel': 'string/text',
    'sparte': 'lookup/select',
    'beschreibung': 'string/textarea',
    'beginn': 'date/datetimeminute',
    'max_plaetze': 'number',
    'kontakt_email': 'string/email',
  },
  'programmpunkte': {
    'veranstaltung': 'applookup/select',
    'titel': 'string/text',
    'beginn': 'date/datetimeminute',
    'ende': 'date/datetimeminute',
    'spielort': 'applookup/select',
    'beschreibung': 'string/textarea',
  },
  'anmeldungen': {
    'veranstaltung': 'applookup/select',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'anzahl_personen': 'number',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateSpielorte = StripLookup<Spielorte['fields']>;
export type CreateVeranstaltungen = StripLookup<Veranstaltungen['fields']>;
export type CreateProgrammpunkte = StripLookup<Programmpunkte['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;