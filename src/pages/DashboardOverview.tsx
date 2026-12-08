import { useMemo, useState } from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { IconAlertTriangle, IconCalendarPlus, IconListDetails, IconUserPlus, IconSearch, IconLink, IconUsers, IconCalendarEvent } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { Veranstaltungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey, formatDateTime } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { RecordDoorLink } from '@/components/widgets/RecordDoorLink';
import { VeranstaltungAnmeldenQr } from '@/components/widgets/JoinQr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LOOKUP_OPTIONS } from '@/types/app';

type Filter = 'alle' | 'kommend' | 'knapp' | 'ueberbucht' | 'ohneProgramm';

const FLOW_NEW = '#/intents/veranstaltung-anlegen';
const FLOW_PROGRAMM = '#/intents/programmpunkte-ergaenzen';
const FLOW_ANMELDUNG = '#/intents/anmeldung-erfassen';

function toDate(s?: string): Date | null {
  if (!s) return null;
  const d = parseISO(s);
  return isValid(d) ? d : null;
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { veranstaltungen, programmpunkte, anmeldungen } = data;
  const crud = useEntityCrud(data);
  const enrichedAnmeldungen = crud.enriched.anmeldungen;
  const clock = useClock();

  const [filter, setFilter] = useState<Filter>('alle');
  const [sparte, setSparte] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [linkId, setLinkId] = useState<string | null>(null);

  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  const rows = useMemo(() => {
    const persons = new Map<string, number>();
    const regs = new Map<string, number>();
    anmeldungen.forEach(a => {
      const id = extractRecordId(a.fields.veranstaltung);
      if (!id) return;
      persons.set(id, (persons.get(id) ?? 0) + (a.fields.anzahl_personen ?? 0));
      regs.set(id, (regs.get(id) ?? 0) + 1);
    });
    const prog = new Map<string, number>();
    programmpunkte.forEach(p => {
      const id = extractRecordId(p.fields.veranstaltung);
      if (id) prog.set(id, (prog.get(id) ?? 0) + 1);
    });
    return veranstaltungen.map(v => {
      const booked = persons.get(v.record_id) ?? 0;
      const max = v.fields.max_plaetze ?? 0;
      const ratio = max > 0 ? booked / max : 0;
      return {
        v,
        booked,
        max,
        free: Math.max(0, max - booked),
        regs: regs.get(v.record_id) ?? 0,
        prog: prog.get(v.record_id) ?? 0,
        ratio,
        over: max > 0 && booked > max,
        tight: max > 0 && booked <= max && ratio >= 0.9,
        upcoming: (v.fields.beginn ?? '') >= nowKey,
      };
    }).sort((a, b) => {
      if (a.upcoming !== b.upcoming) return a.upcoming ? -1 : 1;
      const x = a.v.fields.beginn ?? '';
      const y = b.v.fields.beginn ?? '';
      return a.upcoming ? x.localeCompare(y) : y.localeCompare(x);
    });
  }, [veranstaltungen, programmpunkte, anmeldungen, nowKey]);

  const overbooked = rows.filter(r => r.over);
  const tight = rows.filter(r => r.tight);
  const noProg = rows.filter(r => r.prog === 0);
  const upcoming = rows.filter(r => r.upcoming);
  const totalBooked = rows.reduce((s, r) => s + r.booked, 0);
  const totalMax = rows.reduce((s, r) => s + r.max, 0);

  const sparten = LOOKUP_OPTIONS['veranstaltungen']?.sparte ?? [];

  const visible = rows.filter(r => {
    if (filter === 'kommend' && !r.upcoming) return false;
    if (filter === 'knapp' && !r.tight) return false;
    if (filter === 'ueberbucht' && !r.over) return false;
    if (filter === 'ohneProgramm' && r.prog !== 0) return false;
    if (sparte && lookupKey(r.v.fields.sparte) !== sparte) return false;
    const q = search.trim().toLowerCase();
    if (q && !(r.v.fields.titel ?? '').toLowerCase().includes(q)) return false;
    return true;
  });

  const linkRow = rows.find(r => r.v.record_id === linkId) ?? upcoming[0] ?? rows[0];

  const newestRegs = [...enrichedAnmeldungen]
    .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''));

  const openVeranstaltung = (id: string) => {
    const v = veranstaltungen.find(x => x.record_id === id);
    if (v) crud.veranstaltungen.openDetail(v);
  };

  const dayLabel = (v: Veranstaltungen) => {
    const d = toDate(v.fields.beginn);
    return d ? format(d, 'EEE, d. MMM', { locale: dateFnsLocale() }) : '';
  };

  const titles = (xs: typeof rows) => xs.slice(0, 2).map(r => r.v.fields.titel ?? '').filter(Boolean).join(' & ');
  let context: string;
  if (rows.length === 0) context = tx('Lege die erste Veranstaltung der Kulturtage an.');
  else if (upcoming.length > 0) {
    const names = titles(upcoming);
    context = overbooked.length > 0
      ? tx`Als Nächstes: ${names} — bei ${titles(overbooked)} sind mehr Personen angemeldet als Plätze da sind.`
      : tx`Als Nächstes: ${names}. ${totalBooked} von ${totalMax} Plätzen sind belegt.`;
  } else {
    const names = titles(rows);
    context = tx`Die letzten Veranstaltungen waren ${names}.`;
  }

  const addAction = (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm"><a href={FLOW_NEW}><IconCalendarPlus size={16} className="shrink-0" />{tx('Veranstaltung anlegen')}</a></Button>
      <Button asChild size="sm" variant="outline"><a href={FLOW_PROGRAMM}><IconListDetails size={16} className="shrink-0" />{tx('Programmpunkte ergänzen')}</a></Button>
      <Button asChild size="sm" variant="outline"><a href={FLOW_ANMELDUNG}><IconUserPlus size={16} className="shrink-0" />{tx('Anmeldung erfassen')}</a></Button>
    </div>
  );

  const hero = rows.length === 0 ? (
    <HeroBanner
      icon={<IconCalendarEvent size={48} />}
      action={{ label: tx('Erste Veranstaltung anlegen'), onClick: () => { window.location.hash = FLOW_NEW; } }}
    >
      {tx('Noch keine Veranstaltungen — starte mit der ersten und ergänze danach Programmpunkte.')}
    </HeroBanner>
  ) : overbooked.length > 0 ? (
    <HeroBanner
      icon={<IconAlertTriangle size={18} />}
      action={{ label: tx('Überbuchte anzeigen'), onClick: () => setFilter('ueberbucht') }}
    >
      {overbooked.length === 1
        ? tx`${overbooked[0].v.fields.titel ?? ''} ist überbucht: ${overbooked[0].booked} Personen für ${overbooked[0].max} Plätze.`
        : tx`${titles(overbooked)} und weitere sind überbucht.`}
    </HeroBanner>
  ) : null;

  const kpis = rows.length === 0 ? undefined : (
    <StatStrip>
      <StatStripItem
        title={tx('Plätze belegt')}
        value={`${totalBooked} / ${totalMax}`}
        icon={<IconUsers size={18} className="text-muted-foreground" />}
      />
      <StatStripItem
        title={tx('Kommend')}
        value={upcoming.length}
        onClick={() => setFilter(f => f === 'kommend' ? 'alle' : 'kommend')}
        active={filter === 'kommend'}
      />
      <StatStripItem
        title={tx('Fast ausgebucht')}
        value={tight.length}
        tone={tight.length > 0 ? 'warning' : 'default'}
        onClick={() => setFilter(f => f === 'knapp' ? 'alle' : 'knapp')}
        active={filter === 'knapp'}
      />
      <StatStripItem
        title={tx('Ohne Programm')}
        value={noProg.length}
        tone={noProg.length > 0 ? 'warning' : 'default'}
        onClick={() => setFilter(f => f === 'ohneProgramm' ? 'alle' : 'ohneProgramm')}
        active={filter === 'ohneProgramm'}
      />
    </StatStrip>
  );

  const primary = (
    <div className="rounded-2xl bg-card shadow-sm border border-border overflow-hidden">
      <div className="p-4 space-y-3 border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{appLabel('veranstaltungen')}</h2>
          <span className="text-sm text-muted-foreground">{countOf('veranstaltungen', visible.length, appLabel('veranstaltungen'))}</span>
        </div>
        <div className="relative">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={tx('Veranstaltung suchen')} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={sparte === null ? 'default' : 'outline'} onClick={() => setSparte(null)}>{tx('Alle Sparten')}</Button>
          {sparten.map(o => (
            <Button key={o.key} size="sm" variant={sparte === o.key ? 'default' : 'outline'} onClick={() => setSparte(s => s === o.key ? null : o.key)}>{o.label}</Button>
          ))}
        </div>
      </div>
      {visible.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">{tx('Keine Veranstaltung passt zu diesem Filter.')}</div>
      ) : (
        <ul className="divide-y divide-border">
          {visible.map(r => {
            const pct = Math.min(100, Math.round(r.ratio * 100));
            const bar = r.over ? 'bg-destructive' : r.tight ? 'bg-amber-500' : 'bg-primary';
            return (
              <li key={r.v.record_id} className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <button type="button" onClick={() => crud.veranstaltungen.openDetail(r.v)} className="min-w-0 flex-1 text-left space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium truncate max-w-full">{r.v.fields.titel}</span>
                    <span className="text-xs text-muted-foreground">{r.v.fields.sparte?.label}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDateTime(r.v.fields.beginn)} · {r.prog === 0
                      ? <span className="font-medium text-amber-600">{tx('Ohne Programmpunkte')}</span>
                      : countOf('programmpunkte', r.prog, appLabel('programmpunkte'))}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={`text-xs tabular-nums shrink-0 ${r.over ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
                      {r.booked} / {r.max}
                    </span>
                  </div>
                </button>
                <Button size="sm" variant={linkRow?.v.record_id === r.v.record_id ? 'default' : 'outline'} onClick={() => setLinkId(r.v.record_id)} className="shrink-0 self-start sm:self-center">
                  <IconLink size={16} className="shrink-0" />{tx('Anmeldelink')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const aside = (
    <>
      <WorkList
        title={tx('Ohne Programmpunkte')}
        icon={<IconListDetails size={16} />}
        items={noProg.map(r => ({
          id: r.v.record_id,
          title: r.v.fields.titel ?? '',
          secondLine: <span className="text-muted-foreground">{dayLabel(r.v)}</span>,
          action: { label: tx('Ergänzen'), onClick: () => { window.location.hash = FLOW_PROGRAMM; } },
        }))}
        onItemClick={openVeranstaltung}
        empty={{ text: tx('Alle Veranstaltungen haben Programmpunkte.') }}
        max={5}
      />
      <WorkList
        title={tx('Neueste Anmeldungen')}
        icon={<IconUserPlus size={16} />}
        items={newestRegs.map(a => ({
          id: a.record_id,
          title: `${a.fields.vorname ?? ''} ${a.fields.nachname ?? ''}`.trim(),
          secondLine: <span className="text-muted-foreground">{a.veranstaltungName} · {countOf('anmeldungen', a.fields.anzahl_personen ?? 0, tx('Personen'))}</span>,
        }))}
        onItemClick={id => { const a = anmeldungen.find(x => x.record_id === id); if (a) crud.anmeldungen.openDetail(a); }}
        empty={{ text: tx('Noch keine Anmeldungen.'), action: { label: tx('Anmeldung erfassen'), onClick: () => { window.location.hash = FLOW_ANMELDUNG; } } }}
        max={5}
      />
      {linkRow && (
        <div className="rounded-2xl bg-card shadow-sm border border-border p-4 space-y-3 overflow-hidden min-w-0">
          <h3 className="font-semibold">{tx('Anmeldelink & QR-Code')}</h3>
          <p className="text-sm text-muted-foreground truncate">{linkRow.v.fields.titel}</p>
          <div className="flex flex-wrap gap-4 items-start">
            <VeranstaltungAnmeldenQr recordId={linkRow.v.record_id} size={140} />
            <RecordDoorLink page="veranstaltung-anmelden" recordId={linkRow.v.record_id} className="min-w-0 flex-1" />
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-muted-foreground">{context}</p>
        </div>
        {addAction}
      </div>
      <DashboardGrid variant="wide" hero={hero} kpis={kpis} aside={aside} primary={primary} />
      {crud.surfaces}
    </div>
  );
}
