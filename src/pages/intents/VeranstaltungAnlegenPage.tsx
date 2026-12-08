/**
 * Veranstaltung anlegen — 3-Schritt-Wizard.
 * Steps: 1) Veranstaltung erfassen → 2) Programmpunkte mit Spielort erfassen → 3) Prüfen & anlegen.
 * Reads: spielorte. Writes: veranstaltungen, programmpunkte (mehrere pro Durchlauf).
 * Composes: IntentWizardShell, Bound, ListEntries, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ListEntries } from '@/components/blocks/ListEntries';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useVeranstaltungAnlegenFlow } from '@/lib/journey/flows/VeranstaltungAnlegen';
import { tx } from '@/i18n';

export default function VeranstaltungAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useVeranstaltungAnlegenFlow({
    steps: { titel: 1, sparte: 1, beschreibung: 1, beginn: 1, max_plaetze: 1, kontakt_email: 1, ende: 2, spielort: 2 },
    items: {
      spielort: r => ({ id: r.id, title: fieldText(r, 'bezeichnung'), subtitle: fieldText(r, 'ort') }),
    },
  });
  const punkte = flow.forms.programmpunkte;
  const veranstaltung = flow.forms.veranstaltungen;

  return (
    <IntentWizardShell
      title={tx('Veranstaltung anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege eine Veranstaltung mit allen Programmpunkten in einem Zug an.'),
        needs: [tx('Titel und Beginn'), tx('Programmpunkte mit Uhrzeiten'), tx('Spielorte der Programmpunkte')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Worum geht es und wann beginnt es?')}>
        <div className="space-y-4">
          <Bound form={veranstaltung} name="titel" />
          <Bound form={veranstaltung} name="sparte" />
          <Bound form={veranstaltung} name="beschreibung" rows={3} />
          <Bound form={veranstaltung} name="beginn" />
          <Bound form={veranstaltung} name="max_plaetze" />
          <Bound form={veranstaltung} name="kontakt_email" />
          <StepNav hideBack onNext={() => flow.validateStep(1)} nextStepLabel={tx('Programmpunkte')} />
        </div>
      </WizardStep>
      <WizardStep
        label={tx('Programmpunkte')}
        description={tx('Füge jeden Programmpunkt mit Zeit und Spielort hinzu.')}
      >
        <div className="space-y-4">
          <ListEntries list={flow.lists.programmpunkte}>
            <Bound form={punkte} name="titel" />
            <Bound form={punkte} name="beginn" />
            <Bound form={punkte} name="ende" />
            <Bound form={punkte} name="beschreibung" rows={2} />
            <Field form={punkte} name="spielort">
              <EntitySelectStep
                {...flow.picks.spielort.select}
                {...flow.pick('spielort')}
                searchPlaceholder={tx('Spielort suchen …')}
              />
            </Field>
          </ListEntries>
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Veranstaltung und alle Programmpunkte werden angelegt.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Anmeldung erfassen'), href: '#/intents/anmeldung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
