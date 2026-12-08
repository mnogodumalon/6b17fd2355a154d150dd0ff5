/**
 * Anmeldung erfassen — 3-Schritt-Wizard.
 * Steps: 1) Veranstaltung wählen → 2) Teilnehmer-Angaben erfassen (mit Live-Anzeige freier Plätze) → 3) Prüfen & anlegen.
 * Reads: veranstaltungen (Auswahl, max_plaetze), anmeldungen (belegte Plätze). Writes: anmeldungen (via useAnmeldungErfassenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, BudgetTracker, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { format } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { BudgetTracker } from '@/components/blocks/BudgetTracker';
import {
  fieldText, fieldLookup, fieldNumber, fieldDate, refFilter, useLiveList,
} from '@/lib/journey';
import type { PlanContext } from '@/lib/journey';
import { useAnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import type { AnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import { tx } from '@/i18n';

function formatBeginn(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : format(d, 'dd.MM.yyyy HH:mm');
}

export default function AnmeldungErfassenPage() {
  const [step, setStep] = useState(1);
  const flowRef = useRef<AnmeldungErfassenFlow | null>(null);

  const flow = useAnmeldungErfassenFlow({
    steps: { veranstaltung: 1, vorname: 2, nachname: 2, email: 2, anzahl_personen: 2 },
    items: {
      veranstaltung: r => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [
          fieldLookup(r, 'sparte')?.label,
          formatBeginn(fieldDate(r, 'beginn')),
        ].filter(Boolean).join(' · '),
      }),
    },
    // Frische Prüfung direkt vor dem Schreiben: reichen die freien Plätze?
    check: async (ctx: PlanContext) => {
      const f = flowRef.current;
      if (!f) return null;
      const eventId = f.forms.anmeldungen.get('veranstaltung') as string | undefined;
      if (!eventId) return null;
      const wanted = Number(f.forms.anmeldungen.get('anzahl_personen')) || 0;
      const event = await ctx.port.get('veranstaltungen', eventId);
      const max = event ? fieldNumber(event, 'max_plaetze') : null;
      if (max == null) return null;
      const existing = await ctx.port.list('anmeldungen', { filter: refFilter('veranstaltung', eventId), limit: 1000 });
      const taken = existing.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0);
      return taken + wanted > max ? tx('Für diese Veranstaltung sind nicht genug Plätze frei.') : null;
    },
  });
  flowRef.current = flow;

  const form = flow.forms.anmeldungen;
  const eventId = (form.get('veranstaltung') as string | undefined) || undefined;
  const event = eventId ? flow.picks.veranstaltung.recordOf(eventId) : undefined;
  const maxPlaetze = event ? fieldNumber(event, 'max_plaetze') : null;

  const booked = useLiveList(flow.port, 'anmeldungen', {
    intervalMs: 0,
    list: eventId ? { filter: refFilter('veranstaltung', eventId), limit: 1000 } : undefined,
    enabled: Boolean(eventId),
  });
  const taken = booked.records.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0);
  const capacityKnown = Boolean(eventId) && maxPlaetze != null && booked.loaded;
  const free = capacityKnown ? Math.max(0, (maxPlaetze as number) - taken) : null;
  const wanted = Number(form.get('anzahl_personen')) || 0;
  const tooMany = free != null && wanted > free;

  const capacity = capacityKnown && maxPlaetze != null ? (
    <div className="space-y-2">
      <BudgetTracker format="count" unit={tx('Plätze')} budget={maxPlaetze} booked={taken + wanted}
        label={tx('Auslastung inkl. dieser Anmeldung')} />
      {tooMany && (
        <p className="text-sm text-destructive">
          {tx`Nur noch ${free ?? 0} Plätze frei — du möchtest ${wanted} anmelden.`}
        </p>
      )}
    </div>
  ) : null;

  return (
    <IntentWizardShell
      title={tx('Anmeldung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Erfasse eine Anmeldung, z. B. telefonisch, und prüfe die freien Plätze.'),
        needs: [tx('Veranstaltung'), tx('Name und E-Mail der Person'), tx('Anzahl Personen')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Für welche Veranstaltung meldet sich die Person an?')}>
        <EntitySelectStep {...flow.picks.veranstaltung.select} {...flow.pick('veranstaltung')}
          searchPlaceholder={tx('Titel der Veranstaltung …')} />
      </WizardStep>

      <WizardStep label={tx('Angaben')} description={tx('Wer kommt und mit wie vielen Personen?')} needs={['veranstaltung']}>
        <div className="space-y-4">
          {event && (
            <p className="text-sm text-muted-foreground">
              {fieldText(event, 'titel')}
              {free != null && <> — <span className="font-medium text-foreground">{tx`${free} von ${maxPlaetze ?? 0} Plätzen frei`}</span></>}
            </p>
          )}
          <Bound form={form} name="vorname" />
          <Bound form={form} name="nachname" />
          <Bound form={form} name="email" />
          <Bound form={form} name="anzahl_personen" />
          {capacity}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => {
              const ok = flow.validateStep(2);
              if (ok !== true && ok !== undefined) return ok;
              if (tooMany) return tx('Für diese Veranstaltung sind nicht genug Plätze frei.');
              return ok;
            }}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} description={tx('Die freien Plätze werden vor dem Speichern geprüft.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={free != null ? [{ key: 'freie_plaetze', label: tx('Freie Plätze aktuell'), value: String(free) }] : undefined}
            whatHappensNext={tx('Vor dem Speichern wird nochmals geprüft, ob genug Plätze frei sind.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Veranstaltung anlegen'), href: '#/intents/veranstaltung-anlegen' },
            { label: tx('Programmpunkte ergänzen'), href: '#/intents/programmpunkte-ergaenzen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
