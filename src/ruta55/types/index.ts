export type Ruta55Language = 'es' | 'en';

export type DirectoryMode = 'production' | 'preview';

export type EditorialStatus =
  | 'BORRADOR'
  | 'EN_REVISION'
  | 'APROBADO_CON_OBSERVACIONES'
  | 'APROBADO'
  | 'SUSPENDIDO'
  | 'CERRADO'
  | 'RECHAZADO'
  | 'DESCONOCIDO';

export type AvailabilityStatus =
  | 'available_confirmed'
  | 'open_applications'
  | 'waitlist'
  | 'limited_funds'
  | 'temporarily_closed'
  | 'pending_verification';

export type EligibilityAssessment =
  | 'possible'
  | 'conditional'
  | 'insufficient_status_alone'
  | 'requires_verification'
  | 'expressly_excluded';

export interface ProgramLocation {
  programId: string;
  jurisdiction: string;
  areaOrAgency: string;
  scope: string;
  applications: string;
  guidanceEs: string;
  guidanceEn: string;
  routeUrl: string;
  contact: string;
  checkedOn: string;
}

export interface ProgramEligibility {
  programId: string;
  ageGuide: string;
  criteriaEs: string;
  criteriaEn: string;
  prepareEs: string;
  prepareEn?: string;
  incomeLimitsEs?: string;
  incomeLimitsEn?: string;
  assetsEs?: string;
  assetsEn?: string;
  seniorsRulesEs?: string;
  seniorsRulesEn?: string;
  immigrationNoteEs?: string;
  immigrationNoteEn?: string;
  selfEmployedEs?: string;
  selfEmployedEn?: string;
  checkedOn: string;
}

export interface ProgramFunding {
  programId: string;
  benefitType: string;
  amountEs?: string;
  amountEn?: string;
  valueFrequencyEs: string;
  valueFrequencyEn: string;
  responsible: string;
  applications: string;
  fundsOrSlots: string;
  checkedOn: string;
}

export interface ProgramSource {
  sourceId: string;
  section: string;
  publisherDomain: string;
  sourceUrl: string;
  title: string;
  consultedOn: string;
}

export interface ProgramHomeowner {
  programId: string;
  modality: string;
  profile: string;
  benefit: string;
  conditions: string;
  sourceUrl: string;
}

export interface ProgramOrganization {
  programId: string;
  responsible: string;
  contactPoint: string;
  phoneOrRoute: string;
  startUrl: string;
  spanishPhone: string;
}

export interface SyncDiagnostics {
  connectionState: SyncSourceStatus;
  architecture: 'google_sheets_api' | 'apps_script_or_bridge' | 'unconfigured';
  lastSyncAt: string | null;
  syncDurationMs: number;
  rawProgramsReceived: number;
  uniqueProgramsCount: number;
  draftsCount: number;
  approvedCount: number;
  sourcesCount: number;
  locationsCount: number;
  immigrationProfilesCount: number;
  coverageRowsCount: number;
  incompleteRecordsCount: number;
  duplicatesDetected: number;
  rejectedRowsCount?: number;
  missingRelationsCount?: number;
  missingSourcesCount?: number;
  statusBreakdown?: Partial<Record<EditorialStatus, number>>;
  validationErrors: string[];
  cacheStatus: 'hit' | 'miss' | 'bypassed' | 'fallback_backup';
}

export interface ProgramGuideSection {
  programId: string;
  jurisdiction: string;
  guideVariant: string;
  sectionKey: string;
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
  sourceIds: string[];
  officialUrls: string[];
  ruleScope: string;
  verifiedOn: string;
  nextReview: string;
  sectionReview: string;
}

export interface ProgramRecord {
  programId: string;
  categoryEs: string;
  categorySlug: string;
  nameOfficial: string;
  friendlyTitleEs?: string;
  friendlyTitleEn?: string;
  summaryEs: string;
  summaryEn: string;
  renewalEs?: string;
  renewalEn?: string;
  faqEs?: string;
  faqEn?: string;
  firstStepEs: string;
  firstStepEn: string;
  startUrl: string;
  contact: string;
  reviewStatus: string;
  editorialStatus?: EditorialStatus;
  publicObservationEs?: string;
  publicObservationEn?: string;
  isDraft: boolean;
  checkedOn: string;
  minAge: number | null;
  ageExceptionNoteEs?: string;
  ageExceptionNoteEn?: string;
  availabilityStatus: AvailabilityStatus;
  spanishSupport: boolean | null;
  locations: ProgramLocation[];
  eligibility: ProgramEligibility | null;
  funding: ProgramFunding[];
  homeowners?: ProgramHomeowner[];
  organization?: ProgramOrganization | null;
  sources: ProgramSource[];
  guideSections?: ProgramGuideSection[];
}

export type SyncSourceStatus =
  | 'live'
  | 'cached'
  | 'backup'
  | 'unconfigured'
  | 'pending_publication'
  | 'stale'
  | 'error';

export type DirectoryEmptyReason =
  | 'loading'
  | 'error'
  | 'pending_publication'
  | 'no_filter_matches'
  | 'category_under_research';

export interface ProgramsApiResponse {
  mode: DirectoryMode;
  programs: ProgramRecord[];
  lastSuccessfulSync: string | null;
  totalCount: number;
  draftCount?: number;
  isFallbackBackup: boolean;
  sourceStatus: SyncSourceStatus;
  publicationBlocked?: boolean;
  errorMessage?: string;
  diagnostics?: SyncDiagnostics;
}

export type SortOption = 'relevance' | 'category' | 'name' | 'updated';

export type ResultsViewMode = 'cards' | 'list' | 'map';

export interface QuickSearchFilters {
  jurisdiction: string;
  age: string;
  category: string;
  selectedCategories: string[];
  keyword: string;
  sortBy: SortOption;
}

export type RecipientTarget = '' | 'self' | 'partner' | 'parents' | 'other_family';

export type MiRutaTaskKey =
  | 'review_requirements'
  | 'gather_documents'
  | 'contact_agency'
  | 'complete_application'
  | 'follow_up';

export type MiRutaProgressMap = Record<string, Record<MiRutaTaskKey, boolean>>;

export type EmploymentSituation =
  | ''
  | 'w2'
  | 'self_employed_1099'
  | 'business_owner'
  | 'unemployed'
  | 'retired'
  | 'ss_and_working'
  | 'other';

export type HousingSituation = '' | 'homeowner' | 'renter';

export type ImmigrationProfile =
  | ''
  | 'us_citizen'
  | 'lpr_under_5'
  | 'lpr_5_plus'
  | 'tps'
  | 'daca'
  | 'refugee'
  | 'asylum_granted'
  | 'asylum_pending'
  | 'humanitarian_parole'
  | 'nonimmigrant_visa'
  | 'no_regular_status'
  | 'mixed_status_household'
  | 'prefer_not_to_say';

/**
 * Ephemeral browser-only profile for Personalized Search.
 * NEVER persisted in localStorage, cookies, URL params, analytics, or server logs.
 */
export interface PersonalizedProfile {
  // Step 1: Who is this for
  recipient: RecipientTarget;
  // Step 2: Location
  jurisdiction: string;
  countyOrMunicipality: string;
  zipCode: string;
  // Step 3: Age
  age: string;
  searchingForFamilyMember: boolean;
  // Step 3: Employment
  employment: EmploymentSituation;
  // Step 4: Economic situation (optional)
  incomePeriod: 'monthly' | 'annual';
  approximateIncome: string;
  householdSize: string;
  hasPensionIncome: boolean;
  hasSocialSecurityIncome: boolean;
  preferNotToAnswerEconomy: boolean;
  // Step 5: Housing & personal circumstances
  housing: HousingSituation;
  isRuralHousing: boolean;
  isSubsidizedHousing: boolean;
  hasDisability: boolean;
  isVeteran: boolean;
  isFamilyCaregiver: boolean;
  hasMedicare: boolean;
  hasMedicaid: boolean;
  // Step 6: Optional immigration situation
  immigrationStatus: ImmigrationProfile;
}

export interface EligibilityGuidanceResult {
  programId: string;
  assessment: EligibilityAssessment;
  reasonsEs: string[];
  reasonsEn: string[];
  missingInfoEs: string | null;
  missingInfoEn: string | null;
}

export interface AlertSubscriptionDraft {
  name: string;
  email: string;
  jurisdiction: string;
  categories: string[];
  language: Ruta55Language;
  consent: boolean;
}

export type Ruta55View =
  | 'landing'
  | 'search'
  | 'explore'
  | 'diagnostic'
  | 'results'
  | 'detail'
  | 'favorites'
  | 'how-it-works'
  | 'admin';

export interface Ruta55RouteMatch {
  view: Ruta55View;
  programId?: string;
}

export type TextScale = 'normal' | 'large' | 'xlarge';
