export interface AcademicInstitution {
  id: string;
  name: string;
  shortName: string;
  state: string;
  cityOrRegion?: string;
  institutionType: 'state_technical_university' | 'autonomous_or_deemed' | 'central_institute' | 'other';
  status: 'active' | 'extensible';
}

export interface AcademicFrameworkOption {
  id: string;
  name: string;
  description: string;
}

/**
 * Extensible catalogue of Universities & Academic Authorities across Indian states.
 * Regulatory / curriculum frameworks (such as AICTE alignment) are tracked separately
 * in ACADEMIC_FRAMEWORKS and must never be conflated with a student's university.
 */
export const ENGINEERING_INSTITUTIONS: AcademicInstitution[] = [
  {
    id: 'vtu',
    name: 'Visvesvaraya Technological University (VTU)',
    shortName: 'VTU, Belagavi',
    state: 'Karnataka',
    cityOrRegion: 'Belagavi',
    institutionType: 'state_technical_university',
    status: 'active',
  },
  {
    id: 'anna-university',
    name: 'Anna University',
    shortName: 'Anna University, Chennai',
    state: 'Tamil Nadu',
    cityOrRegion: 'Chennai',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'sppu-pune',
    name: 'Savitribai Phule Pune University (SPPU)',
    shortName: 'SPPU, Pune',
    state: 'Maharashtra',
    cityOrRegion: 'Pune',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'mumbai-university',
    name: 'University of Mumbai',
    shortName: 'Mumbai University',
    state: 'Maharashtra',
    cityOrRegion: 'Mumbai',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'jntuh',
    name: 'Jawaharlal Nehru Technological University Hyderabad (JNTUH)',
    shortName: 'JNTUH, Hyderabad',
    state: 'Telangana',
    cityOrRegion: 'Hyderabad',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'jntuk',
    name: 'Jawaharlal Nehru Technological University Kakinada (JNTUK)',
    shortName: 'JNTUK, Kakinada',
    state: 'Andhra Pradesh',
    cityOrRegion: 'Kakinada',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'ktu-kerala',
    name: 'APJ Abdul Kalam Technological University (KTU)',
    shortName: 'KTU, Thiruvananthapuram',
    state: 'Kerala',
    cityOrRegion: 'Thiruvananthapuram',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'aktu',
    name: 'Dr. A.P.J. Abdul Kalam Technical University (AKTU)',
    shortName: 'AKTU, Lucknow',
    state: 'Uttar Pradesh',
    cityOrRegion: 'Lucknow',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'gtu',
    name: 'Gujarat Technological University (GTU)',
    shortName: 'GTU, Ahmedabad',
    state: 'Gujarat',
    cityOrRegion: 'Ahmedabad',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'rgpv',
    name: 'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)',
    shortName: 'RGPV, Bhopal',
    state: 'Madhya Pradesh',
    cityOrRegion: 'Bhopal',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'makaut',
    name: 'Maulana Abul Kalam Azad University of Technology (MAKAUT)',
    shortName: 'MAKAUT, Kolkata',
    state: 'West Bengal',
    cityOrRegion: 'Kolkata',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'rtu-kota',
    name: 'Rajasthan Technical University (RTU)',
    shortName: 'RTU, Kota',
    state: 'Rajasthan',
    cityOrRegion: 'Kota',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'bput',
    name: 'Biju Patnaik University of Technology (BPUT)',
    shortName: 'BPUT, Rourkela',
    state: 'Odisha',
    cityOrRegion: 'Rourkela',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'ipu-delhi',
    name: 'Guru Gobind Singh Indraprastha University (GGSIPU)',
    shortName: 'GGSIPU, New Delhi',
    state: 'Delhi',
    cityOrRegion: 'New Delhi',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'autonomous-deemed',
    name: 'Autonomous / Deemed Engineering Institute (India)',
    shortName: 'Autonomous / Deemed University',
    state: 'All India',
    institutionType: 'autonomous_or_deemed',
    status: 'extensible',
  },
  {
    id: 'other',
    name: 'Other / Not Listed Institution',
    shortName: 'Other / Not Listed',
    state: 'All States',
    institutionType: 'other',
    status: 'extensible',
  },
];

export const ACADEMIC_FRAMEWORKS: AcademicFrameworkOption[] = [
  {
    id: 'university-prescribed',
    name: 'University Prescribed Scheme',
    description: 'Standard affiliated/university scheme & credit structure.',
  },
  {
    id: 'aicte-aligned',
    name: 'AICTE Model Curriculum Aligned',
    description: 'Outcome-based engineering framework aligned with AICTE UG model guidelines.',
  },
  {
    id: 'nep-2020-eng',
    name: 'NEP-2020 Multidisciplinary Engineering Scheme',
    description: 'Credit-flexible UG engineering framework aligned with NEP-2020.',
  },
  {
    id: 'autonomous-scheme',
    name: 'Autonomous Institution Syllabus',
    description: 'Institution-managed autonomous B.E. / B.Tech curriculum.',
  },
];

export function getInstitutionStates(): string[] {
  const states = Array.from(
    new Set(
      ENGINEERING_INSTITUTIONS.map((inst) => inst.state).filter(
        (s) => s !== 'All States'
      )
    )
  ).sort((a, b) => a.localeCompare(b));
  return ['All States', ...states];
}

export function getInstitutionById(id?: string): AcademicInstitution | undefined {
  if (!id) return undefined;
  return ENGINEERING_INSTITUTIONS.find((inst) => inst.id === id);
}

export function filterInstitutions(
  query: string,
  stateFilter: string
): AcademicInstitution[] {
  const q = query.trim().toLowerCase();
  return ENGINEERING_INSTITUTIONS.filter((inst) => {
    const matchesState =
      !stateFilter ||
      stateFilter === 'All States' ||
      inst.id === 'other' ||
      inst.state === stateFilter;

    if (!matchesState) return false;
    if (!q) return true;

    return (
      inst.name.toLowerCase().includes(q) ||
      inst.shortName.toLowerCase().includes(q) ||
      inst.state.toLowerCase().includes(q) ||
      (inst.cityOrRegion || '').toLowerCase().includes(q) ||
      inst.id.toLowerCase().includes(q)
    );
  });
}
