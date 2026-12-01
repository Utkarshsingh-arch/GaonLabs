import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Camera,
  FlaskConical,
  Compass,
  WifiOff,
  Languages,
  ShieldCheck,
} from 'lucide-react';

export interface PlatformCapability {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tag: string;
  icon: LucideIcon;
  accentBg: string;
  accentText: string;
  tagBg: string;
  tagText: string;
}

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

export interface TrustPillar {
  title: string;
  description: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

export const PLATFORM_CAPABILITIES: PlatformCapability[] = [
  {
    id: 'curriculum',
    title: 'Curriculum Textbook Library',
    subtitle: 'CBSE / NCERT & Karnataka State Board',
    description:
      'Structured chapters for Grades 6–8 in Mathematics and Science, with an offline-ready reader and topic explorer.',
    tag: 'Grades 6–8',
    icon: BookOpen,
    accentBg: 'bg-[#FFEEDD]',
    accentText: 'text-[#D47220]',
    tagBg: 'bg-[#FAF5EF]',
    tagText: 'text-[#636160]',
  },
  {
    id: 'stem-lens',
    title: 'STEM Lens',
    subtitle: 'Everyday objects → Science concepts',
    description:
      'Turn soil, crops, hand pumps, and farm tools around the village into instant visual explanations tied to your syllabus.',
    tag: 'Real-World AI',
    icon: Camera,
    accentBg: 'bg-[#FEF7DE]',
    accentText: 'text-[#D47220]',
    tagBg: 'bg-[#FEF7DE]',
    tagText: 'text-[#A1510F]',
  },
  {
    id: 'experiment-studio',
    title: 'Experiment Studio',
    subtitle: 'Hands-on labs with local materials',
    description:
      'Step-by-step guided experiments designed for rural classrooms—no expensive lab equipment required.',
    tag: 'Offline Ready',
    icon: FlaskConical,
    accentBg: 'bg-[#E8F7EE]',
    accentText: 'text-[#389461]',
    tagBg: 'bg-[#CEECDA]',
    tagText: 'text-[#389461]',
  },
  {
    id: 'village-explorer',
    title: 'Village Explorer',
    subtitle: 'Interactive rural STEM sandbox',
    description:
      'Explore how irrigation, solar energy, and village infrastructure work by building and testing in an interactive space.',
    tag: 'Interactive',
    icon: Compass,
    accentBg: 'bg-[#FFEEDD]',
    accentText: 'text-[#FA9C4D]',
    tagBg: 'bg-[#FFEEDD]',
    tagText: 'text-[#D47220]',
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: '01',
    title: 'Pick your board & language',
    description:
      'Start with CBSE (English) or Karnataka State Board (ಕನ್ನಡ) tailored to your class and subjects.',
  },
  {
    step: '02',
    title: 'Connect chapter to village',
    description:
      'Read a textbook concept, then use STEM Lens to see how the exact same principle works in daily rural life.',
  },
  {
    step: '03',
    title: 'Test it hands-on, even offline',
    description:
      'Run guided experiments and explore the Village sandbox with progress saved locally until you reconnect.',
  },
];

export const TRUST_PILLARS: TrustPillar[] = [
  {
    title: 'Offline-First Architecture',
    description:
      'Built for low or intermittent connectivity so textbooks and experiments stay usable in remote classrooms.',
    icon: WifiOff,
    iconBg: 'bg-[#FFEEDD]',
    iconColor: 'text-[#D47220]',
  },
  {
    title: 'Bilingual Curriculum Support',
    description:
      'First-class support for English (CBSE/NCERT) and Kannada (KTBS) without losing scientific clarity.',
    icon: Languages,
    iconBg: 'bg-[#FEF7DE]',
    iconColor: 'text-[#D47220]',
  },
  {
    title: 'DPDP Act Safeguards',
    description:
      'Minor data protection by default, revocable guardian consent, and zero behavioral ad profiling.',
    icon: ShieldCheck,
    iconBg: 'bg-[#CEECDA]',
    iconColor: 'text-[#389461]',
  },
];
