/**
 * Programmpunkte ergänzen — 4-Schritt-Wizard.
 * Steps: 1) Veranstaltung wählen → 2) Spielort wählen → 3) Programmpunkte (Titel, Beginn, Ende) erfassen → 4) Prüfen & anlegen.
 * Reads: veranstaltungen, spielorte. Writes: programmpunkte (mehrere pro Durchlauf).
 * Composes: IntentWizardShell, EntitySelectStep, ListEntries, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { ListEntries } from '@/components/blocks/ListEntries';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate } from '@/lib/journey';
import { useProgrammpunkteErgaenzenFlow } from '@/lib/journey/flows/ProgrammpunkteErgaenzen';
import { tx } from '@/i18n';

export default function ProgrammpunkteErgaenzenPage() {
  const [step, setStep] = useState(1);
  const flow = useProgrammpunkteErgaenzenFlow({
    steps: { veranstaltung: 1, spielort: 2, titel: 3, beginn: 3, ende: 3, beschreibung: 3 },
    items: {
      veranstaltung: r => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [fieldText(r, 'sparte'), fieldDate(r, 'beginn') ?? ''].filter(Boolean).join(' · '),
      }),
      spielort: r => ({
        id: r.id,
        title: fieldText(r, 'bezeichnung'),
        subtitle: fieldText(r, 'ort'),
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Programmpunkte ergänzen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ergänze eine bestehende Veranstaltung um weitere Programmpunkte.'),
        needs: [tx('Name der Veranstaltung'), tx('Titel, Beginn und Ende der Programmpunkte')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Zu welcher Veranstaltung gehören die neuen Programmpunkte?')}>
        <EntitySelectStep
          {...flow.picks.veranstaltung.select}
          {...flow.pick('veranstaltung')}
          searchPlaceholder={tx('Titel der Veranstaltung …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Spielort')}
        description={tx('Wo finden die Programmpunkte statt? Für einen anderen Ort wählst du ihn später erneut.')}
        needs={['veranstaltung']}
      >
        <EntitySelectStep
          {...flow.picks.spielort.select}
          {...flow.pick('spielort')}
          searchPlaceholder={tx('Name oder Ort …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Programmpunkte')}
        description={tx('Erfasse einen oder mehrere Programmpunkte mit Beginn, Ende und Titel.')}
        needs={['veranstaltung', 'spielort']}
      >
        <ListEntries list={flow.lists.programmpunkte}>
          <Bound form={flow.forms.programmpunkte} name="titel" />
          <Bound form={flow.forms.programmpunkte} name="beginn" />
          <Bound form={flow.forms.programmpunkte} name="ende" />
          <Bound form={flow.forms.programmpunkte} name="beschreibung" rows={3} />
        </ListEntries>
        <StepNav
          onBack={() => setStep(2)}
          onNext={() => flow.validateStep(3)}
          nextStepLabel={tx('Prüfen')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Programmpunkte erscheinen sofort bei der Veranstaltung.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Veranstaltung mit Programmpunkten anlegen'), href: '#/intents/veranstaltung-anlegen' },
            { label: tx('Anmeldung erfassen'), href: '#/intents/anmeldung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
