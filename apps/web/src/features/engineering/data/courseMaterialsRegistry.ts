export type BundledCourseId =
  | 'embedded-c'
  | 'embedded-systems'
  | 'c-programs'
  | 'learn-python'
  | 'agentic-ai';

export interface CourseChapterItem {
  id: string;
  label: string;
  file: string; // relative path under `/courses/<courseId>/`
  moduleGroup: string;
  kind?: 'html' | 'code' | 'markdown' | 'interactive_lab';
}

export interface BundledCourseCollection {
  id: BundledCourseId;
  title: string;
  shortTitle: string;
  compilerLanguage: 'c' | 'python';
  tagline: string;
  description: string;
  basePath: string;
  entryFile: string;
  branchIds: string[];
  subjectIds: string[];
  chapterCountLabel: string;
  chapters: CourseChapterItem[];
}

export interface SubjectCourseMapping {
  courseId: BundledCourseId;
  file: string;
  title: string;
  moduleId?: string;
  badge: string;
  summary: string;
}

export const BUNDLED_COURSES: BundledCourseCollection[] = [
  {
    id: 'embedded-c',
    title: 'Embedded C Programming & Firmware Engineering',
    shortTitle: 'Embedded C',
    compilerLanguage: 'c',
    tagline: '26 Interactive Topics • 5 Firmware Projects • STM32 Execution Visualizer',
    description:
      'Production C programming and toolchain mastery: compilation pipelines, GCC & cross-compilers, objdump/GDB debugging, Make/CMake, interrupts, state machines, modular .c/.h design, and STM32 silicon walkthroughs.',
    basePath: '/courses/embedded-c',
    entryFile: 'index.html',
    branchIds: ['cse', 'ece', 'ee'],
    subjectIds: ['c-programming', 'computer-fundamentals', 'digital-logic'],
    chapterCountLabel: '26 Topics • 5 Projects • Interactive Lab',
    chapters: [
      { id: 'overview', label: 'Course Overview', file: 'index.html', moduleGroup: 'Overview' },
      { id: 'intro', label: 'Prelude: Constrained Systems', file: 'intro.html', moduleGroup: 'Overview' },
      { id: 'topic-01', label: 'Topic 1: C History & Tools', file: 'topic_01.html', moduleGroup: 'Foundations' },
      { id: 'topic-02', label: 'Topic 2: C Best Practices', file: 'topic_02.html', moduleGroup: 'Foundations' },
      { id: 'topic-03', label: 'Topic 3: Compile, Link & Logic Errors', file: 'topic_03.html', moduleGroup: 'Foundations' },
      { id: 'topic-04', label: 'Topic 4: Assertions & Logging', file: 'topic_04.html', moduleGroup: 'Foundations' },
      { id: 'topic-05', label: 'Topic 5: Unit Testing in C', file: 'topic_05.html', moduleGroup: 'Foundations' },
      { id: 'topic-06', label: 'Topic 6: The Build Pipeline', file: 'topic_06.html', moduleGroup: 'Toolchains & Binaries' },
      { id: 'topic-07', label: 'Topic 7: GCC & Cross-Compilers', file: 'topic_07.html', moduleGroup: 'Toolchains & Binaries' },
      { id: 'topic-08', label: 'Topic 8: objdump, size, nm & GDB', file: 'topic_08.html', moduleGroup: 'Toolchains & Binaries' },
      { id: 'topic-09', label: 'Topic 9: Make & CMake Basics', file: 'topic_09.html', moduleGroup: 'Toolchains & Binaries' },
      { id: 'topic-11', label: 'Topic 11: Events & Event Handling', file: 'topic_11.html', moduleGroup: 'Reactive Systems' },
      { id: 'topic-12', label: 'Topic 12: Polling vs Interrupts', file: 'topic_12.html', moduleGroup: 'Reactive Systems' },
      { id: 'topic-16', label: 'Topic 16: Defensive Programming', file: 'topic_16.html', moduleGroup: 'Standards & FSM' },
      { id: 'topic-19', label: 'Topic 19: States, Events & Transitions', file: 'topic_19.html', moduleGroup: 'Standards & FSM' },
      { id: 'topic-20', label: 'Topic 20: State Tables & FSMs', file: 'topic_20.html', moduleGroup: 'Standards & FSM' },
      { id: 'topic-21', label: 'Topic 21: Modular .c & .h Files', file: 'topic_21.html', moduleGroup: 'Architecture' },
      { id: 'topic-24', label: 'Topic 24: App, Driver, HAL & BSP', file: 'topic_24.html', moduleGroup: 'Architecture' },
      {
        id: 'stm32-journey',
        label: 'Interactive Lab: Visualize Execution (STM32)',
        file: 'stm32-firmware-journey.html',
        moduleGroup: 'Interactive Lab',
        kind: 'interactive_lab',
      },
      { id: 'project-01', label: 'Project 1: Module 1 Milestone', file: 'project_01.html', moduleGroup: 'Projects' },
    ],
  },
  {
    id: 'embedded-systems',
    title: 'Embedded Systems Engineering (24-Day Track)',
    shortTitle: 'Embedded Systems',
    compilerLanguage: 'c',
    tagline: '24 Structured Days • Memory Architecture • Bit Manipulation • Peripherals & RTOS',
    description:
      'Hardware-software co-design covering Harvard vs Von Neumann architecture, bit manipulation & register masks, GPIO, interrupts, timers/PWM, ADC/DAC, UART/SPI/I2C, FreeRTOS, DMA, and hardware logic analyzers.',
    basePath: '/courses/embedded-systems',
    entryFile: 'index.html',
    branchIds: ['cse', 'ece', 'ee'],
    subjectIds: ['digital-logic', 'computer-fundamentals', 'c-programming'],
    chapterCountLabel: '24 Daily Modules',
    chapters: [
      { id: 'overview', label: 'Course Overview', file: 'index.html', moduleGroup: 'Overview' },
      { id: 'day-01', label: 'Day 1: Intro to Embedded Systems & C', file: 'day_01.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-02', label: 'Day 2: Memory Architecture & Bit Manipulation', file: 'day_02.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-03', label: 'Day 3: GPIO, Registers & Bare-Metal LED', file: 'day_03.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-04', label: 'Day 4: Interrupts, NVIC & Event-Driven Code', file: 'day_04.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-05', label: 'Day 5: Timers, PWM & Real-Time Clocks', file: 'day_05.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-06', label: 'Day 6: ADC, DAC & Sensor Interfacing', file: 'day_06.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-07', label: 'Day 7: UART, SPI & I2C Communication', file: 'day_07.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-08', label: 'Day 8: Capstone: Sensor Logger', file: 'day_08.html', moduleGroup: 'Week 1: Core' },
      { id: 'day-09', label: 'Day 9: RTOS Fundamentals (FreeRTOS)', file: 'day_09.html', moduleGroup: 'Week 2: RTOS & Buses' },
      { id: 'day-12', label: 'Day 12: DMA & High-Speed Transfers', file: 'day_12.html', moduleGroup: 'Week 2: RTOS & Buses' },
      { id: 'day-18', label: 'Day 18: Flash Memory & File Systems', file: 'day_18.html', moduleGroup: 'Week 3: Reliability' },
      { id: 'day-20', label: 'Day 20: Hardware Debugging & Logic Analyzer', file: 'day_20.html', moduleGroup: 'Week 3: Reliability' },
      { id: 'day-22', label: 'Day 22: Embedded Linux & Device Drivers', file: 'day_22.html', moduleGroup: 'Week 3: Reliability' },
    ],
  },
  {
    id: 'c-programs',
    title: 'C Systems, Memory & Pointers Lab Programs',
    shortTitle: 'C Lab Programs',
    compilerLanguage: 'c',
    tagline: 'Source Code Labs • Stack vs Heap • Bitwise Ops • Pointers & State Machines',
    description:
      'Compilable C reference programs demonstrating stack vs heap allocation, buffer overflow hazards, multi-file Makefiles, bit manipulation & packet packing, pointers & structs, function pointers, preprocessor macros, and finite state machines.',
    basePath: '/courses/c-programs',
    entryFile: 'README.md',
    branchIds: ['cse', 'ece'],
    subjectIds: ['c-programming', 'digital-logic', 'computer-fundamentals'],
    chapterCountLabel: '8 C Source Lab Suites',
    chapters: [
      { id: 'readme', label: 'C Programs Repository Guide', file: 'README.md', moduleGroup: 'Overview', kind: 'markdown' },
      { id: 'stack-heap', label: '01 Memory: Stack vs Heap (.c)', file: '01_memory_issues/01_stack_vs_heap.c', moduleGroup: 'Memory & Pointers', kind: 'code' },
      { id: 'buffer-overflow', label: '01 Memory: Buffer Overflow (.c)', file: '01_memory_issues/02_buffer_overflow.c', moduleGroup: 'Memory & Pointers', kind: 'code' },
      { id: 'use-after-free', label: '01 Memory: Leak & Use-After-Free (.c)', file: '01_memory_issues/03_memory_leak_use_after_free.c', moduleGroup: 'Memory & Pointers', kind: 'code' },
      { id: 'makefile-main', label: '02 Makefiles: Modular main.c', file: '02_makefiles/src/main.c', moduleGroup: 'Modular Builds', kind: 'code' },
      { id: 'bitwise', label: '04 Bitwise: Bit Manipulation (.c)', file: '04_bitwise_ops/01_bit_manipulation.c', moduleGroup: 'Bitwise & Hardware', kind: 'code' },
      { id: 'packet-pack', label: '04 Bitwise: Packet Packing (.c)', file: '04_bitwise_ops/02_packet_packing.c', moduleGroup: 'Bitwise & Hardware', kind: 'code' },
      { id: 'ptr-structs', label: '05 Pointers: Pointers & Structs (.c)', file: '05_pointers/01_pointer_basics_and_structs.c', moduleGroup: 'Memory & Pointers', kind: 'code' },
      { id: 'fn-ptrs', label: '05 Pointers: Function Pointers & Callbacks (.c)', file: '05_pointers/02_function_pointers_and_callbacks.c', moduleGroup: 'Memory & Pointers', kind: 'code' },
      { id: 'preproc', label: '06 Preprocessor: Macro Traps (.c)', file: '06_preprocessor/01_preprocessor_tricks_and_traps.c', moduleGroup: 'Toolchains', kind: 'code' },
      { id: 'fsm-switch', label: '07 State Machines: Switch-Case FSM (.c)', file: '07_state_machines/01_switch_case_fsm.c', moduleGroup: 'Control Flow', kind: 'code' },
    ],
  },
  {
    id: 'learn-python',
    title: 'Learn Python: Interactive Modules, DSA & Math Computing',
    shortTitle: 'Python & DSA',
    compilerLanguage: 'python',
    tagline: '22 Interactive Chapters • Variables, Loops, Matplotlib, NumPy & DSA',
    description:
      'Interactive browser-runnable programming modules spanning fundamentals (variables, logic, strings, loops), Matplotlib data visualization, core DSA (arrays/lists, recursion, hash maps), OOP, file I/O, Raspberry Pi hardware, NumPy matrices, and ML.',
    basePath: '/courses/learn-python',
    entryFile: 'index.html',
    branchIds: ['cse', 'ise'],
    subjectIds: ['mathematics', 'computer-fundamentals', 'c-programming'],
    chapterCountLabel: '22 Interactive Chapters',
    chapters: [
      { id: 'overview', label: 'Course Home', file: 'index.html', moduleGroup: 'Overview' },
      { id: 'ch0', label: 'Ch 0: Setup & Installation', file: 'chapter0.html', moduleGroup: 'Fundamentals' },
      { id: 'ch3', label: 'Ch 3: Memory Boxes (Variables)', file: 'chapter3.html', moduleGroup: 'Fundamentals' },
      { id: 'ch4', label: 'Ch 4: The Calculator (Math Operators)', file: 'chapter4.html', moduleGroup: 'Fundamentals' },
      { id: 'ch6', label: 'Ch 6: Conditionals (Control Flow)', file: 'chapter6.html', moduleGroup: 'Logic & Control' },
      { id: 'ch7', label: 'Ch 7: Loops & Iteration', file: 'chapter7.html', moduleGroup: 'Logic & Control' },
      { id: 'ch8', label: 'Ch 8: Data Visualization (Matplotlib)', file: 'chapter8.html', moduleGroup: 'Math & Viz' },
      { id: 'ch9', label: 'Ch 9: Lists, Tuples & Arrays (DSA)', file: 'chapter9.html', moduleGroup: 'DSA' },
      { id: 'ch10', label: 'Ch 10: Functions & Recursion (DSA)', file: 'chapter10.html', moduleGroup: 'DSA' },
      { id: 'ch11', label: 'Ch 11: Dicts & Hash Maps (DSA)', file: 'chapter11.html', moduleGroup: 'DSA' },
      { id: 'ch14', label: 'Ch 14: File Handling', file: 'chapter14.html', moduleGroup: 'Files & Hardware' },
      { id: 'ch16', label: 'Ch 16: Raspberry Pi & Embedded Hardware', file: 'chapter16.html', moduleGroup: 'Files & Hardware' },
      { id: 'ch17', label: 'Ch 17: NumPy Arrays & Linear Algebra', file: 'chapter17.html', moduleGroup: 'Numerical Computing' },
      { id: 'ch18', label: 'Ch 18: Pandas Data Analysis', file: 'chapter18.html', moduleGroup: 'Numerical Computing' },
    ],
  },
  {
    id: 'agentic-ai',
    title: 'Agentic AI Engineering Masterclass',
    shortTitle: 'Agentic AI',
    compilerLanguage: 'python',
    tagline: '24-Day Engineering Track • Python, LLMs, Tool Use, RAG & Multi-Agent Systems',
    description:
      'Applied AI systems curriculum progressing from Python data foundations and LLM prompting to deterministic function calling, RAG pipelines, LangGraph state machines, security guardrails, and production FastAPI deployment.',
    basePath: '/courses/agentic-ai',
    entryFile: 'index.html',
    branchIds: ['cse', 'ise'],
    subjectIds: ['computer-fundamentals'],
    chapterCountLabel: '24 Daily Modules',
    chapters: [
      { id: 'overview', label: 'Course Overview', file: 'index.html', moduleGroup: 'Overview' },
      { id: 'day-01', label: 'Day 1: Complete Python Fundamentals', file: 'day_01.html', moduleGroup: 'Foundations' },
      { id: 'day-02', label: 'Day 2: The AI Landscape: ML to LLMs', file: 'day_02.html', moduleGroup: 'Foundations' },
      { id: 'day-03', label: 'Day 3: LLM & Prompting Basics', file: 'day_03.html', moduleGroup: 'Foundations' },
      { id: 'day-06', label: 'Day 6: Deterministic Tool Execution', file: 'day_06.html', moduleGroup: 'Tools & Workflows' },
      { id: 'day-10', label: 'Day 10: ReAct & Dynamic Tool Selection', file: 'day_10.html', moduleGroup: 'Agentic Pipelines' },
      { id: 'day-11', label: 'Day 11: Intro to RAG Pipelines', file: 'day_11.html', moduleGroup: 'Agentic Pipelines' },
      { id: 'day-17', label: 'Day 17: LangGraph Cyclic State Machines', file: 'day_17.html', moduleGroup: 'Production Agents' },
      { id: 'day-20', label: 'Day 20: Security & Production Guardrails', file: 'day_20.html', moduleGroup: 'Production Agents' },
    ],
  },
];

/**
 * Direct mappings from CSE Semester 1 subjects & specific modules to the
 * bundled interactive course chapters and downloadable C lab source files.
 */
export const SUBJECT_COURSE_MAPPINGS: Record<string, SubjectCourseMapping[]> = {
  'c-programming': [
    {
      courseId: 'embedded-c',
      file: 'topic_01.html',
      title: 'C History, Tools & Best Practices (Topics 1–2)',
      moduleId: 'c-mod-2-structure',
      badge: 'Interactive Coursebook',
      summary: 'Covers C language evolution, compiler discipline, headers, and idiomatic C structure.',
    },
    {
      courseId: 'embedded-c',
      file: 'topic_06.html',
      title: 'The C Build Pipeline & Compile/Link Errors (Topics 3 & 6)',
      moduleId: 'c-mod-2-structure',
      badge: 'Interactive Coursebook',
      summary: 'Walks through preprocessing, compilation, linking, and resolving linker/syntax errors.',
    },
    {
      courseId: 'c-programs',
      file: '01_memory_issues/01_stack_vs_heap.c',
      title: 'Lab Source: Stack vs Heap Memory Allocation (C)',
      moduleId: 'c-mod-3-variables',
      badge: 'C Lab Code',
      summary: 'Runnable C lab contrasting automatic stack variables against dynamic heap lifetimes.',
    },
    {
      courseId: 'c-programs',
      file: '07_state_machines/01_switch_case_fsm.c',
      title: 'Lab Source: Switch-Case Control Flow State Machine (C)',
      moduleId: 'c-mod-5-control-flow',
      badge: 'C Lab Code',
      summary: 'Demonstrates clean multi-way switch-case branching and structured state transitions.',
    },
    {
      courseId: 'c-programs',
      file: '05_pointers/02_function_pointers_and_callbacks.c',
      title: 'Lab Source: Modular Functions & Callbacks in C',
      moduleId: 'c-mod-7-functions',
      badge: 'C Lab Code',
      summary: 'Illustrates modular C functions, parameter contracts, and callback dispatch.',
    },
    {
      courseId: 'c-programs',
      file: '01_memory_issues/02_buffer_overflow.c',
      title: 'Lab Source: Array Bounds & Buffer Overflow Safety (C)',
      moduleId: 'c-mod-8-arrays',
      badge: 'C Lab Code',
      summary: 'Explores contiguous C array memory bounds and why unchecked indexing corrupts adjacent data.',
    },
    {
      courseId: 'c-programs',
      file: '05_pointers/01_pointer_basics_and_structs.c',
      title: 'Lab Source: Pointers Basics & Structures in C',
      moduleId: 'c-mod-9-pointers',
      badge: 'C Lab Code',
      summary: 'Hands-on pointer dereferencing, address arithmetic, and struct pointer member access (`->`).',
    },
    {
      courseId: 'embedded-c',
      file: 'topic_21.html',
      title: 'Modular .c & .h Header Files Architecture (Topic 21)',
      moduleId: 'c-mod-10-structures-files',
      badge: 'Interactive Coursebook',
      summary: 'Organizing structures, type declarations, and reusable C interfaces across source files.',
    },
  ],
  mathematics: [
    {
      courseId: 'learn-python',
      file: 'chapter4.html',
      title: 'Interactive Lab: Mathematical Operators & Functions',
      moduleId: 'math-mod-1-limits',
      badge: 'Interactive Notebook',
      summary: 'Explore numerical functions, rates, and algebraic evaluation directly in the browser.',
    },
    {
      courseId: 'learn-python',
      file: 'chapter8.html',
      title: 'Interactive Lab: Curve Plotting & Data Visualization (Matplotlib)',
      moduleId: 'math-mod-2-derivatives',
      badge: 'Interactive Notebook',
      summary: 'Plot continuous functions, examine gradients visually, and inspect discrete samples.',
    },
    {
      courseId: 'learn-python',
      file: 'chapter17.html',
      title: 'Interactive Lab: Matrices, Vectors & NumPy Linear Algebra',
      moduleId: 'math-mod-5-matrices',
      badge: 'Interactive Notebook',
      summary: 'Apply 2D arrays, matrix multiplication, dot products, and rank operations numerically.',
    },
  ],
  'digital-logic': [
    {
      courseId: 'embedded-systems',
      file: 'day_02.html',
      title: 'Memory Architecture & Hardware Bit Manipulation (Day 2)',
      moduleId: 'dl-mod-1-number-systems',
      badge: 'Interactive Coursebook',
      summary: 'Binary/hexadecimal hardware representations, masking, bit shifts, and register flags.',
    },
    {
      courseId: 'c-programs',
      file: '04_bitwise_ops/01_bit_manipulation.c',
      title: 'Lab Source: Bitwise Logic & Mask Operations in C',
      moduleId: 'dl-mod-3-gates',
      badge: 'C Lab Code',
      summary: 'Applies hardware AND (&), OR (|), XOR (^), and NOT (~) logic directly to 8/32-bit registers.',
    },
    {
      courseId: 'embedded-systems',
      file: 'day_03.html',
      title: 'Digital Output Registers & Logic Pins (Day 3)',
      moduleId: 'dl-mod-6-combinational',
      badge: 'Interactive Coursebook',
      summary: 'Connects combinational logic pin control (`MODER`, `ODR`, `BSRR`) to digital hardware state.',
    },
    {
      courseId: 'embedded-c',
      file: 'topic_20.html',
      title: 'Finite State Tables & Sequential Logic Transitions (Topic 20)',
      moduleId: 'dl-mod-7-flipflops',
      badge: 'Interactive Coursebook',
      summary: 'Bridge sequential state memory into deterministic finite state machine transition tables.',
    },
    {
      courseId: 'embedded-systems',
      file: 'day_05.html',
      title: 'Hardware Counters, Timers & Clock Prescalers (Day 5)',
      moduleId: 'dl-mod-8-counters',
      badge: 'Interactive Coursebook',
      summary: 'Practical digital hardware counters, modulus division, and clock synchronization.',
    },
  ],
  'computer-fundamentals': [
    {
      courseId: 'embedded-systems',
      file: 'day_01.html',
      title: 'Computer Organisation: CPU, Microprocessors vs MCUs (Day 1)',
      moduleId: 'cf-mod-2-organisation',
      badge: 'Interactive Coursebook',
      summary: 'Architectural contrast of general-purpose CPUs, microcontrollers, startup vectors, and buses.',
    },
    {
      courseId: 'embedded-systems',
      file: 'day_02.html',
      title: 'Memory Hierarchy, Harvard vs Von Neumann & Call Stack (Day 2)',
      moduleId: 'cf-mod-4-memory',
      badge: 'Interactive Coursebook',
      summary: 'Covers memory layout (.text/.data/.bss/stack/heap), Harvard vs Von Neumann, and data encoding.',
    },
    {
      courseId: 'embedded-c',
      file: 'stm32-firmware-journey.html',
      title: 'Interactive Visualizer: CPU Reset, Memory Map & Execution',
      moduleId: 'cf-mod-5-cpu-cycle',
      badge: 'Interactive Lab',
      summary: 'Step-by-step interactive silicon visualiser tracing Power-On Reset, PC, SP, Fetch-Decode-Execute, and I/O.',
    },
    {
      courseId: 'embedded-systems',
      file: 'day_18.html',
      title: 'Non-Volatile Flash Storage & File Systems (Day 18)',
      moduleId: 'cf-mod-6-os',
      badge: 'Interactive Coursebook',
      summary: 'How persistent storage partitions, Flash/EEPROM, and file systems work beneath OS APIs.',
    },
    {
      courseId: 'embedded-c',
      file: 'topic_07.html',
      title: 'Compilers, GCC, Make & Git Toolchains (Topics 6–10)',
      moduleId: 'cf-mod-8-toolchains',
      badge: 'Interactive Coursebook',
      summary: 'Deep dive into GCC, cross-compilation, Make/CMake, binary inspection, and Git workflows.',
    },
  ],
};

export function getBundledCourseById(id: string): BundledCourseCollection | undefined {
  return BUNDLED_COURSES.find((c) => c.id === id);
}

export function getCoursesForBranch(branchId: string): BundledCourseCollection[] {
  return BUNDLED_COURSES.filter((c) => c.branchIds.includes(branchId));
}

export function getMappingsForSubject(subjectId: string): SubjectCourseMapping[] {
  return SUBJECT_COURSE_MAPPINGS[subjectId] || [];
}

export function getMappingsForModule(
  subjectId: string,
  moduleId: string
): SubjectCourseMapping[] {
  return getMappingsForSubject(subjectId).filter((m) => m.moduleId === moduleId);
}

export function buildCourseViewerUrl(courseId: BundledCourseId, file?: string): string {
  const params = new URLSearchParams({ course: courseId });
  if (file) params.set('file', file);
  return `/engineering/course-viewer?${params.toString()}`;
}

export function getCourseCompilerLanguage(courseId: string, file?: string): 'c' | 'python' {
  if (file) {
    if (file.endsWith('.py')) return 'python';
    if (file.endsWith('.c') || file.endsWith('.h')) return 'c';
  }
  return getBundledCourseById(courseId)?.compilerLanguage || 'c';
}
