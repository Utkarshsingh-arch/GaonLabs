import type { EngineeringBranch } from '../types/engineering';

export const ENGINEERING_BRANCHES: EngineeringBranch[] = [
  {
    id: 'cse',
    code: 'CSE',
    name: 'Computer Science & Engineering',
    shortName: 'Computer Science Engineering',
    availability: 'active',
    description:
      'Foundations of computation, programming in C, engineering mathematics, digital hardware logic, algorithms, operating systems, databases, and networks.',
    coreFocusAreas: [
      'Structured & Systems Programming',
      'Discrete & Engineering Mathematics',
      'Digital Logic & Computer Architecture',
      'Data Structures, Algorithms & OS',
    ],
    semesterCount: 8,
    activeSemesters: ['semester-1'],
    curriculumNote:
      'Semester 1 is active with 4 core foundational subjects and 34 structured modules aligned with standard B.E./B.Tech CSE undergraduate outcomes.',
  },
  {
    id: 'ece',
    code: 'ECE',
    name: 'Electronics & Communication Engineering',
    shortName: 'Electronics & Communication',
    availability: 'planned',
    description:
      'Semiconductor devices, analog and digital circuits, signals and systems, embedded microcontrollers, VLSI fundamentals, and communication systems.',
    coreFocusAreas: [
      'Circuit Theory & Semiconductor Devices',
      'Analog & Digital Signal Processing',
      'Communication & RF Systems',
      'Embedded Systems & VLSI Design',
    ],
    semesterCount: 8,
    activeSemesters: [],
    curriculumNote:
      'Structural branch entry ready for future rollout. Shared Semesters 1–2 fundamentals (Math, Digital Logic, C) will connect here in future releases.',
  },
  {
    id: 'me',
    code: 'ME',
    name: 'Mechanical Engineering',
    shortName: 'Mechanical Engineering',
    availability: 'planned',
    description:
      'Engineering mechanics, thermodynamics, fluid mechanics, strength of materials, CAD modeling, manufacturing science, and machine design.',
    coreFocusAreas: [
      'Statics, Dynamics & Mechanics of Solids',
      'Thermodynamics & Heat Transfer',
      'Fluid Mechanics & Hydraulics',
      'Manufacturing & CAD/CAM',
    ],
    semesterCount: 8,
    activeSemesters: [],
    curriculumNote:
      'Structural branch entry planned. Interactive physics visualisations will extend GaonLabs mechanics models in later phases.',
  },
  {
    id: 'ce',
    code: 'CE',
    name: 'Civil Engineering',
    shortName: 'Civil Engineering',
    availability: 'planned',
    description:
      'Structural analysis, surveying, geotechnical engineering, rural water supply systems, concrete technology, and sustainable infrastructure design.',
    coreFocusAreas: [
      'Surveying & Geomatics',
      'Structural Mechanics & RCC Design',
      'Water Resources & Environmental Systems',
      'Soil & Foundation Engineering',
    ],
    semesterCount: 8,
    activeSemesters: [],
    curriculumNote:
      'Structural branch entry planned for future phases with real-world rural water, road, and structural engineering case studies.',
  },
  {
    id: 'ee',
    code: 'EE',
    name: 'Electrical Engineering',
    shortName: 'Electrical Engineering',
    availability: 'planned',
    description:
      'Electrical networks, DC/AC machines, power electronics, control systems, power transmission, and rural microgrid renewable systems.',
    coreFocusAreas: [
      'AC/DC Circuit Analysis',
      'Electrical Machines & Transformers',
      'Control Systems & Power Electronics',
      'Renewable Microgrids & Power Systems',
    ],
    semesterCount: 8,
    activeSemesters: [],
    curriculumNote:
      'Structural branch entry planned for future development.',
  },
  {
    id: 'ise',
    code: 'ISE',
    name: 'Information Science & Engineering',
    shortName: 'Information Science Engineering',
    availability: 'planned',
    description:
      'Software engineering, information systems, database architecture, web engineering, security fundamentals, and distributed data systems.',
    coreFocusAreas: [
      'Software Design & Engineering',
      'Database & Information Systems',
      'Networks, Cloud & Security',
      'Data Modelling & Analytics',
    ],
    semesterCount: 8,
    activeSemesters: [],
    curriculumNote:
      'Structural branch entry planned; shares foundational computing core with CSE Semesters 1–4.',
  },
];

export function getBranchById(branchId: string): EngineeringBranch | undefined {
  return ENGINEERING_BRANCHES.find((b) => b.id === branchId);
}
