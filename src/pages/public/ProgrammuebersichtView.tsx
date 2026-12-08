import { IconSearch } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { tx } from '@/i18n';
import { useProgrammuebersichtPage } from '@/lib/journey/pages/Programmuebersicht';
import { recordIdOf, type JourneyRecord } from '@/lib/journey';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { MapWidget } from '@/components/widgets/MapWidget';
import { PublicShell } from '@/components/PublicShell';

function geoOf(r: JourneyRecord): { lat: number; long: number; info: string } | null {
  const g = r.fields.standort as { lat?: unknown; long?: unknown; info?: unknown } | null | undefined;
  if (!g || typeof g.lat !== 'number' || typeof g.long !== 'number') return null;
  return { lat: g.lat, long: g.long, info: typeof g.info === 'string' ? g.info : '' };
}

export default function ProgrammuebersichtView() {
  const page = useProgrammuebersichtPage();

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }

  const l = page.list;
  const punkte = page.lists.programmpunkte;
  const orte = page.lists.spielorte;
  const sparten = l.options('sparte');

  const markers = (orte?.records ?? []).flatMap(r => {
    const p = geoOf(r);
    return p ? [{ id: r.id, lat: p.lat, long: p.long, title: orte.text(r, 'bezeichnung') || '—', subtitle: p.info || undefined }] : [];
  });

  const counter = (r: JourneyRecord) => {
    const c = page.counters;
    if (!c || c.loading || c.uncertain) return null;
    const values = c.of(r, 'veranstaltungen');
    if (values.length === 0) return null;
    return (
      <p className="mt-2 flex flex-wrap gap-x-3 text-sm font-medium" data-counter="">
        {values.map(v => (
          <span key={v.of} className={v.free === 0 ? 'text-destructive' : 'text-muted-foreground'}>
            {v.free === null ? tx('{n} belegt').replace('{n}', String(v.taken))
              : v.free === 0 ? tx('Ausgebucht') : tx('Noch {n} frei').replace('{n}', String(v.free))}
          </span>
        ))}
      </p>
    );
  };

  return (
    <PublicShell title={page.heading} description={page.lead || undefined} head="invitation" eyebrow={tx('Kulturtage der Stadt')}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3" data-list-narrow="">
          <label className="relative block">
            <span className="sr-only">{tx('Suchen')}</span>
            <IconSearch size={18} stroke={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" value={l.query} onChange={ev => l.setQuery(ev.target.value)} placeholder={tx('Suchen')} className="min-h-11 pl-9" data-list-search="" />
          </label>
          {sparten.length > 0 ? (
            <div className="flex flex-col gap-1" data-list-filter="sparte">
              <span className="text-sm font-medium" id="filter-sparte-label">{tx('Sparte')}</span>
              <ChoiceGroup
                id="filter-sparte"
                aria-labelledby="filter-sparte-label"
                value={l.chosen.sparte ?? null}
                onChange={v => l.choose('sparte', v)}
                options={sparten}
                allowClear
              />
            </div>
          ) : null}
        </div>

        <p className="text-sm text-muted-foreground" aria-live="polite" data-list-count="">
          {l.records.length === 1 ? tx('1 Veranstaltung') : tx('{n} Veranstaltungen').replace('{n}', String(l.records.length))}
        </p>

        {l.records.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-list-empty="">
            {l.total > 0 ? tx('Nichts gefunden. Ändere die Suche oder die Auswahl.') : tx('Das Programm wird bald veröffentlicht. Schau bald wieder vorbei.')}
          </p>
        ) : (
          <ul className="flex flex-col gap-4" data-list-records="cards">
            {l.records.map(r => {
              const mine = (punkte?.records ?? []).filter(p => recordIdOf(p.fields.veranstaltung) === r.id);
              return (
                <li key={r.id} className="overflow-hidden rounded-2xl border border-border bg-card p-4" data-list-record={r.id}>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{l.text(r, 'sparte')}</p>
                  <p className="text-lg font-semibold leading-snug">{l.text(r, 'titel') || '—'}</p>
                  <p className="text-sm text-muted-foreground">{l.text(r, 'beginn')}</p>
                  {l.text(r, 'beschreibung') ? <p className="mt-1 whitespace-pre-line text-sm">{l.text(r, 'beschreibung')}</p> : null}
                  {counter(r)}
                  {mine.length > 0 ? (
                    <ul className="mt-3 flex flex-col divide-y divide-border border-t border-border">
                      {mine.map(p => (
                        <li key={p.id} className="py-2 text-sm">
                          <p className="font-medium">{punkte.text(p, 'titel')}</p>
                          <p className="text-muted-foreground">
                            {[punkte.text(p, 'beginn'), punkte.text(p, 'ende'), punkte.text(p, 'spielort')].filter(Boolean).join(' · ')}
                          </p>
                          {punkte.text(p, 'beschreibung') ? <p className="whitespace-pre-line">{punkte.text(p, 'beschreibung')}</p> : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {markers.length > 0 ? (
          <section className="flex flex-col gap-2" aria-label={tx('Spielorte')}>
            <h2 className="text-base font-semibold">{tx('Spielorte')}</h2>
            <div className="h-80 overflow-hidden rounded-2xl border border-border sm:h-96" data-list-map="">
              <MapWidget markers={markers} />
            </div>
          </section>
        ) : null}
      </div>
    </PublicShell>
  );
}
