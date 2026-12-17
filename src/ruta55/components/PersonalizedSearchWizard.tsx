import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  ShieldAlert,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { US_JURISDICTIONS } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import {
  EmploymentSituation,
  HousingSituation,
  ImmigrationProfile,
  PersonalizedProfile,
  RecipientTarget,
  Ruta55Language,
} from '../types';
import { resolveJurisdictionFromZip, validateAgeInput } from '../utils/zipLookup';

interface PersonalizedSearchWizardProps {
  t: Ruta55Translations;
  lang: Ruta55Language;
  profile: PersonalizedProfile;
  onChangeProfile: (next: PersonalizedProfile) => void;
  onClearProfile: () => void;
  onApplyGuidance: () => void;
}

const WIZARD_STEPS = [
  {
    id: 1,
    titleEs: 'Paso 1. ¿Para quién estás buscando ayuda?',
    titleEn: 'Step 1. Who are you looking for help for?',
    whyEs:
      'Por qué lo preguntamos: algunos programas cambian si buscas para ti o para tus padres o pareja.',
    whyEn:
      'Why we ask: some programs depend on whether you are applying for yourself or a family member.',
  },
  {
    id: 2,
    titleEs: 'Paso 2. ¿Dónde vive la persona?',
    titleEn: 'Step 2. Where does the person live?',
    whyEs:
      'Por qué lo preguntamos: muchas ayudas solo existen en ciertos estados, condados o en Puerto Rico.',
    whyEn:
      'Why we ask: many assistance programs are specific to a state, county, or Puerto Rico.',
  },
  {
    id: 3,
    titleEs: 'Paso 3. ¿Qué edad tiene?',
    titleEn: 'Step 3. How old is the person?',
    whyEs:
      'Por qué lo preguntamos: la edad (55+, 60+, 65+) abre beneficios específicos o excepciones.',
    whyEn:
      'Why we ask: age milestones (55+, 60+, 65+) unlock specific programs and rules.',
  },
  {
    id: 4,
    titleEs: 'Paso 4. ¿Cuál es su situación laboral actual?',
    titleEn: 'Step 4. What is their current work situation?',
    whyEs:
      'Por qué lo preguntamos: hay ayudas compatibles con trabajo W-2, ingresos 1099 o retiro.',
    whyEn:
      'Why we ask: many programs are available while working W-2, 1099 self-employed, or retired.',
  },
  {
    id: 5,
    titleEs: 'Paso 5. Situación económica (opcional)',
    titleEn: 'Step 5. Financial situation (optional)',
    whyEs:
      'Por qué lo preguntamos: es totalmente opcional y solo orienta rangos aproximados de elegibilidad.',
    whyEn:
      'Why we ask: completely optional, used only to orient approximate income thresholds.',
  },
  {
    id: 6,
    titleEs: 'Paso 6. Vivienda y circunstancias personales',
    titleEn: 'Step 6. Housing & personal circumstances',
    whyEs:
      'Por qué lo preguntamos: propietarios, inquilinos, zonas rurales, veteranos y cuidadores tienen ayudas distintas.',
    whyEn:
      'Why we ask: homeowners, renters, rural residents, veterans, and caregivers qualify for different programs.',
  },
  {
    id: 7,
    titleEs: 'Paso 7. Situación migratoria (opcional)',
    titleEn: 'Step 7. Immigration status (optional)',
    whyEs:
      'Por qué lo preguntamos: es opcional y nos ayuda a orientar reglas públicas sin guardar ningún dato.',
    whyEn:
      'Why we ask: optional and never saved; it only helps orient documented eligibility rules.',
  },
] as const;

const TOTAL_STEPS = WIZARD_STEPS.length;

export const PersonalizedSearchWizard: React.FC<PersonalizedSearchWizardProps> = ({
  t,
  lang,
  profile,
  onChangeProfile,
  onClearProfile,
  onApplyGuidance,
}) => {
  const [step, setStep] = useState(1);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [clearNotice, setClearNotice] = useState(false);
  const isEn = lang === 'en';

  const update = <K extends keyof PersonalizedProfile>(
    key: K,
    value: PersonalizedProfile[K]
  ) => {
    setFieldError(null);
    setClearNotice(false);
    onChangeProfile({ ...profile, [key]: value });
  };

  const currentStepDef = WIZARD_STEPS[step - 1];
  const remaining = TOTAL_STEPS - step;
  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  const remainingLabel =
    remaining === 0
      ? isEn
        ? 'Final question'
        : 'Última pregunta'
      : remaining === 1
        ? isEn
          ? '1 question remaining'
          : 'Falta 1 pregunta'
        : isEn
          ? `${remaining} questions remaining`
          : `Faltan ${remaining} preguntas`;

  const validateCurrentStep = (): boolean => {
    setFieldError(null);

    if (step === 2 && profile.zipCode.trim() !== '') {
      const zipRes = resolveJurisdictionFromZip(profile.zipCode);
      if (!zipRes.valid || !zipRes.jurisdiction) {
        setFieldError(
          isEn
            ? 'Could not verify that ZIP code. Enter a valid 5-digit U.S. or Puerto Rico ZIP code, or clear it to select manually.'
            : 'No se pudo verificar ese código postal. Ingresa un código válido de 5 dígitos en EE. UU. o Puerto Rico, o bórralo para elegir manualmente.'
        );
        return false;
      }
      if (
        profile.jurisdiction &&
        profile.jurisdiction !== zipRes.jurisdiction
      ) {
        setFieldError(
          isEn
            ? `Conflict: ZIP ${profile.zipCode.trim()} belongs to ${zipRes.jurisdiction}, which contradicts your selected state (${profile.jurisdiction}). Please correct either the state or the ZIP code.`
            : `Conflicto: el código postal ${profile.zipCode.trim()} corresponde a ${zipRes.jurisdiction}, lo que contradice el estado seleccionado (${profile.jurisdiction}). Corrige el estado o el código postal antes de continuar.`
        );
        return false;
      }
      if (!profile.jurisdiction && zipRes.jurisdiction) {
        onChangeProfile({ ...profile, jurisdiction: zipRes.jurisdiction });
      }
    }

    if (step === 3 && profile.age.trim() !== '') {
      const ageRes = validateAgeInput(profile.age);
      if (!ageRes.valid) {
        setFieldError(
          isEn
            ? 'Enter a whole age between 18 and 115 (or leave blank).'
            : 'Ingresa una edad entera entre 18 y 115 años (o déjalo vacío).'
        );
        return false;
      }
    }

    if (step === 5 && !profile.preferNotToAnswerEconomy) {
      if (profile.approximateIncome.trim() !== '') {
        const inc = Number(profile.approximateIncome);
        if (!Number.isFinite(inc) || inc < 0) {
          setFieldError(
            isEn
              ? 'Approximate income cannot be negative.'
              : 'El ingreso aproximado no puede ser negativo.'
          );
          return false;
        }
      }
      if (profile.householdSize.trim() !== '') {
        const size = Number(profile.householdSize);
        if (!Number.isInteger(size) || size < 1 || size > 20) {
          setFieldError(
            isEn
              ? 'Household size must be at least 1 person.'
              : 'El número de personas en el hogar debe ser al menos 1.'
          );
          return false;
        }
      }
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleClearAll = () => {
    setFieldError(null);
    onClearProfile();
    setStep(1);
    setClearNotice(true);
  };

  const togglePreferNotEconomy = (checked: boolean) => {
    setFieldError(null);
    if (checked) {
      onChangeProfile({
        ...profile,
        preferNotToAnswerEconomy: true,
        approximateIncome: '',
        householdSize: '',
        hasPensionIncome: false,
        hasSocialSecurityIncome: false,
      });
    } else {
      onChangeProfile({
        ...profile,
        preferNotToAnswerEconomy: false,
      });
    }
  };

  const recipientOptions: Array<{
    key: RecipientTarget;
    es: string;
    en: string;
  }> = [
    { key: 'self', es: 'Para mí', en: 'For myself' },
    { key: 'partner', es: 'Para mi pareja', en: 'For my partner' },
    { key: 'parents', es: 'Para mis padres', en: 'For my parents' },
    { key: 'other_family', es: 'Para otro familiar', en: 'For another family member' },
  ];

  return (
    <div className="space-y-6 ruta55-animate-in">
      {/* Privacy guarantee & immediate wipe button */}
      <div className="bg-[#E8F4F1] border border-[#006A64]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base text-[#0C2339] font-medium">
            {t.personalized.privacyBanner}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearAll}
          className="min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-[#0C2339] border border-[#0C2339]/20 text-sm font-bold cursor-pointer"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          <span>{t.personalized.clearAllNow}</span>
        </button>
      </div>

      {clearNotice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl px-4 py-3 text-sm font-bold flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            {isEn
              ? 'All your answers and active search filters have been cleared.'
              : 'Se borraron todas tus respuestas y los filtros de búsqueda.'}
          </span>
        </div>
      )}

      {/* Animated Progress Bar & Remaining indicator */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-extrabold">
          <span className="text-[#006A64]">
            {t.personalized.stepLabel(step, TOTAL_STEPS)}
          </span>
          <span className="text-[#486375]">{remainingLabel}</span>
        </div>
        <div
          className="w-full h-3 rounded-full bg-[#0C2339]/10 overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#006A64] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Why we ask */}
      <div className="flex items-start gap-2.5 text-sm text-[#486375] bg-[#FAFBF8] border border-[#0C2339]/10 rounded-xl px-4 py-3">
        <Info className="w-4 h-4 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
        <span>{isEn ? currentStepDef.whyEn : currentStepDef.whyEs}</span>
      </div>

      {fieldError && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-300 text-rose-900 rounded-xl px-4 py-3 text-sm font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{fieldError}</span>
        </div>
      )}

      {/* Screen 1: Who is this for? */}
      {step === 1 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recipientOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setFieldError(null);
                  onChangeProfile({
                    ...profile,
                    recipient: opt.key,
                    searchingForFamilyMember: opt.key !== 'self',
                  });
                }}
                aria-pressed={profile.recipient === opt.key}
                className={`min-h-[56px] text-left px-5 py-3.5 rounded-2xl border-2 text-lg font-bold transition-colors cursor-pointer ${
                  profile.recipient === opt.key
                    ? 'border-[#006A64] bg-[#E8F4F1] text-[#0C2339]'
                    : 'border-[#0C2339]/15 bg-white hover:border-[#006A64]/40 text-[#0C2339]'
                }`}
              >
                {isEn ? opt.en : opt.es}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {/* Screen 2: Location */}
      {step === 2 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="pers-jurisdiction"
                className="block text-sm font-bold text-[#0C2339] mb-1.5"
              >
                {t.search.jurisdictionLabel}
              </label>
              <select
                id="pers-jurisdiction"
                value={profile.jurisdiction}
                onChange={(e) => update('jurisdiction', e.target.value)}
                className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
              >
                <option value="">{t.search.jurisdictionPlaceholder}</option>
                {US_JURISDICTIONS.map((j) => (
                  <option key={j.code} value={j.code}>
                    {isEn ? j.labelEn : j.labelEs}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="pers-county"
                className="block text-sm font-bold text-[#0C2339] mb-1.5"
              >
                {t.personalized.steps.countyLabel}
              </label>
              <input
                id="pers-county"
                type="text"
                value={profile.countyOrMunicipality}
                onChange={(e) => update('countyOrMunicipality', e.target.value)}
                className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
              />
            </div>
            <div>
              <label
                htmlFor="pers-zip"
                className="block text-sm font-bold text-[#0C2339] mb-1.5"
              >
                {t.personalized.steps.zipLabel}
              </label>
              <input
                id="pers-zip"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={profile.zipCode}
                onChange={(e) => update('zipCode', e.target.value)}
                placeholder="Ej. 00961"
                className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
              />
            </div>
          </div>
        </fieldset>
      )}

      {/* Screen 3: Age */}
      {step === 3 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <div className="max-w-sm">
            <label
              htmlFor="pers-age"
              className="block text-sm font-bold text-[#0C2339] mb-1.5"
            >
              {t.personalized.steps.exactAgeLabel}
            </label>
            <input
              id="pers-age"
              type="number"
              min={18}
              max={115}
              step={1}
              value={profile.age}
              onChange={(e) => update('age', e.target.value)}
              placeholder={t.search.agePlaceholder}
              className="w-full min-h-[52px] px-4 py-3 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-lg font-bold"
            />
          </div>
        </fieldset>
      )}

      {/* Screen 4: Current employment situation */}
      {step === 4 && (
        <fieldset className="space-y-3">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              Object.entries(t.personalized.employmentOptions) as Array<
                [EmploymentSituation, string]
              >
            )
              .filter(([key]) => key !== '')
              .map(([key, label]) => (
                <label
                  key={key}
                  className={`min-h-[52px] flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer ${
                    profile.employment === key
                      ? 'border-[#006A64] bg-[#E8F4F1]/60'
                      : 'border-[#0C2339]/15 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="pers-employment"
                    checked={profile.employment === key}
                    onChange={() => update('employment', key)}
                    className="w-5 h-5 accent-[#006A64]"
                  />
                  <span className="text-base font-semibold text-[#0C2339]">
                    {label}
                  </span>
                </label>
              ))}
          </div>
        </fieldset>
      )}

      {/* Screen 5: Economic situation (Optional) */}
      {step === 5 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <label className="min-h-[50px] flex items-center gap-3 px-4 py-3 rounded-xl border border-[#0C2339]/20 bg-[#FAFBF8] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.preferNotToAnswerEconomy}
              onChange={(e) => togglePreferNotEconomy(e.target.checked)}
              className="w-5 h-5 accent-[#006A64]"
            />
            <span className="text-base font-bold text-[#0C2339]">
              {t.personalized.preferNotToSay}
            </span>
          </label>

          {!profile.preferNotToAnswerEconomy && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pers-income-period"
                  className="block text-sm font-bold text-[#0C2339] mb-1.5"
                >
                  {profile.incomePeriod === 'monthly'
                    ? t.personalized.steps.incomePeriodMonthly
                    : t.personalized.steps.incomePeriodAnnual}
                </label>
                <select
                  id="pers-income-period"
                  value={profile.incomePeriod}
                  onChange={(e) =>
                    update(
                      'incomePeriod',
                      e.target.value === 'annual' ? 'annual' : 'monthly'
                    )
                  }
                  className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339]"
                >
                  <option value="monthly">
                    {t.personalized.steps.incomePeriodMonthly}
                  </option>
                  <option value="annual">
                    {t.personalized.steps.incomePeriodAnnual}
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pers-income-amount"
                  className="block text-sm font-bold text-[#0C2339] mb-1.5"
                >
                  {t.personalized.steps.incomeAmountLabel}
                </label>
                <input
                  id="pers-income-amount"
                  type="number"
                  min={0}
                  value={profile.approximateIncome}
                  onChange={(e) => update('approximateIncome', e.target.value)}
                  className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339]"
                />
              </div>
              <div>
                <label
                  htmlFor="pers-household-size"
                  className="block text-sm font-bold text-[#0C2339] mb-1.5"
                >
                  {t.personalized.steps.householdSizeLabel}
                </label>
                <input
                  id="pers-household-size"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  value={profile.householdSize}
                  onChange={(e) => update('householdSize', e.target.value)}
                  className="w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339]"
                />
              </div>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.hasPensionIncome}
                    onChange={(e) => update('hasPensionIncome', e.target.checked)}
                    className="w-5 h-5 accent-[#006A64]"
                  />
                  <span className="text-base text-[#0C2339]">
                    {t.personalized.steps.pensionIncomeLabel}
                  </span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.hasSocialSecurityIncome}
                    onChange={(e) =>
                      update('hasSocialSecurityIncome', e.target.checked)
                    }
                    className="w-5 h-5 accent-[#006A64]"
                  />
                  <span className="text-base text-[#0C2339]">
                    {t.personalized.steps.ssIncomeLabel}
                  </span>
                </label>
              </div>
            </div>
          )}
        </fieldset>
      )}

      {/* Screen 6: Housing tenure separated from rurality & subsidy */}
      {step === 6 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-2">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              Object.entries(t.personalized.housingOptions) as Array<
                [HousingSituation, string]
              >
            )
              .filter(([key]) => key !== '')
              .map(([key, label]) => (
                <label
                  key={key}
                  className={`min-h-[50px] flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer ${
                    profile.housing === key
                      ? 'border-[#006A64] bg-[#E8F4F1]/60'
                      : 'border-[#0C2339]/15 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="pers-housing"
                    checked={profile.housing === key}
                    onChange={() => update('housing', key)}
                    className="w-5 h-5 accent-[#006A64]"
                  />
                  <span className="text-base font-semibold text-[#0C2339]">
                    {label}
                  </span>
                </label>
              ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {(
              [
                [
                  'isRuralHousing',
                  isEn ? 'Rural housing' : 'Vivienda rural',
                ],
                [
                  'isSubsidizedHousing',
                  isEn ? 'Subsidized housing' : 'Vivienda subsidiada',
                ],
                ['hasDisability', t.personalized.steps.disabilityLabel],
                ['isVeteran', t.personalized.steps.veteranLabel],
                ['isFamilyCaregiver', t.personalized.steps.caregiverLabel],
                ['hasMedicare', t.personalized.steps.medicareLabel],
                ['hasMedicaid', t.personalized.steps.medicaidLabel],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                className="min-h-[50px] flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#0C2339]/20 bg-[#FAFBF8] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={profile[field]}
                  onChange={(e) => update(field, e.target.checked)}
                  className="w-5 h-5 accent-[#006A64]"
                />
                <span className="text-base font-semibold text-[#0C2339]">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* Screen 7: Optional Immigration Status (single Prefiero no responder) */}
      {step === 7 && (
        <fieldset className="space-y-4">
          <legend className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mb-1">
            {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
          </legend>
          <p className="text-sm sm:text-base text-[#486375]">
            {t.personalized.steps.immigrationNote}
          </p>
          <div>
            <label htmlFor="pers-immigration" className="sr-only">
              {isEn ? currentStepDef.titleEn : currentStepDef.titleEs}
            </label>
            <select
              id="pers-immigration"
              value={profile.immigrationStatus}
              onChange={(e) =>
                update('immigrationStatus', e.target.value as ImmigrationProfile)
              }
              className="w-full min-h-[52px] px-4 py-3 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base font-medium"
            >
              {Object.entries(t.personalized.immigrationOptions).map(
                ([key, label]) => (
                  <option key={key || 'prefer_not'} value={key}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>
        </fieldset>
      )}

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#0C2339]/10">
        <button
          type="button"
          onClick={() => {
            setFieldError(null);
            setStep((s) => Math.max(1, s - 1));
          }}
          disabled={step === 1}
          className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.personalized.prevStep}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {(step === 5 || step === 7) && (
            <button
              type="button"
              onClick={() => {
                setFieldError(null);
                if (step === 5) {
                  togglePreferNotEconomy(true);
                  setStep(6);
                } else {
                  update('immigrationStatus', '');
                  onApplyGuidance();
                }
              }}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#0C2339]/20 bg-[#FAFBF8] text-[#486375] font-bold cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Skip' : 'Omitir'}</span>
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white font-bold cursor-pointer transition-colors"
            >
              <span>{t.personalized.nextStep}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onApplyGuidance}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white font-extrabold cursor-pointer transition-colors"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>{t.personalized.applyGuidance}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
