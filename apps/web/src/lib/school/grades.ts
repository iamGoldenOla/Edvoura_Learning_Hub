// TODO: Replace with Supabase query -> grade_levels

export type SchoolWing = 'Explorer' | 'Builder' | 'Achiever';

export type BuildingCrest =
  | 'leaf'
  | 'sun'
  | 'star'
  | 'shield'
  | 'hex'
  | 'amber'
  | 'prism'
  | 'wave'
  | 'pillar'
  | 'crown'
  | 'compass'
  | 'spire';

export interface GradeBuilding {
  id: string;
  gradeNumber: number;
  gemstoneName: string;
  wing: SchoolWing;
  accentColor: string;
  accentVar: string;
  crest: BuildingCrest;
  tagline: string;
  ageRange: string;
  subjects: string[];
  classTypes: {
    group: {
      summary: string;
      scheduleNote: string;
      idealFor: string;
    };
    oneOnOne: {
      summary: string;
      scheduleNote: string;
      idealFor: string;
    };
  };
  sampleDay: Array<{ time: string; activity: string }>;
  nextIntake: string;
}

export const WING_META: Record<
  SchoolWing,
  {
    gradesLabel: string;
    subtitle: string;
    description: string;
    highlights: string[];
  }
> = {
  Explorer: {
    gradesLabel: 'Grades 1–3',
    subtitle: 'Foundation & Curiosity',
    description:
      'Low, wide, welcoming classrooms with story-led lessons, digital sticker books, phonics, and visual number sense.',
    highlights: [
      'Digital stickers and visual reward gardens',
      'Story-based literacy and hands-on numeracy',
      'Calm, distraction-free pacing for young learners',
    ],
  },
  Builder: {
    gradesLabel: 'Grades 4–6',
    subtitle: 'Mastery & Structure',
    description:
      'Clock-tower buildings where pupils build structured study habits, subject badge walls, and confident problem-solving.',
    highlights: [
      'Subject badge walls and weekly milestones',
      'Structured homework and interactive quiz hubs',
      'Consistent study streaks and guided feedback',
    ],
  },
  Achiever: {
    gradesLabel: 'Grades 7–12',
    subtitle: 'Depth & Exam Readiness',
    description:
      'Tall, formal academic halls built for secondary mastery across WAEC, NECO, JAMB, Cambridge IGCSE, IB, and US Common Core.',
    highlights: [
      'Live whiteboards with worked past-paper drills',
      'Focused exam prep for WAEC, JAMB, IGCSE, SAT, and IB',
      'Clear progress reports shared directly with parents',
    ],
  },
};

export const SCHOOL_GRADES: GradeBuilding[] = [
  {
    id: 'grade-1',
    gradeNumber: 1,
    gemstoneName: 'Emerald',
    wing: 'Explorer',
    accentColor: '#15803D',
    accentVar: 'var(--gem-emerald)',
    crest: 'leaf',
    tagline: 'First steps in reading, counting, and joyful discovery.',
    ageRange: 'Ages 6–7',
    subjects: ['Phonics & Reading', 'Number Sense', 'Basic Science', 'Creative Arts'],
    classTypes: {
      group: {
        summary: 'Small 4–6 pupil circle with guided turn-taking and story read-alouds.',
        scheduleNote: '3 live sessions/week · 40 mins',
        idealFor: 'Building classroom confidence and listening skills',
      },
      oneOnOne: {
        summary: 'Dedicated primary tutor pacing every sound, letter, and sum to your child.',
        scheduleNote: 'Flexible 1-on-1 · 45 mins',
        idealFor: 'Focused phonics catch-up or bilingual support',
      },
    },
    sampleDay: [
      { time: '09:00', activity: 'Morning bell & 5-minute phonics warm-up' },
      { time: '09:10', activity: 'Live interactive lesson with visual manipulatives' },
      { time: '09:40', activity: 'Sticker-book practice & short audio reading' },
      { time: '16:00', activity: 'Parent summary card sent to dashboard' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-2',
    gradeNumber: 2,
    gemstoneName: 'Gold',
    wing: 'Explorer',
    accentColor: '#B45309',
    accentVar: 'var(--gem-gold)',
    crest: 'sun',
    tagline: 'Fluent sentences, mental math, and curious questions.',
    ageRange: 'Ages 7–8',
    subjects: ['English Literacy', 'Mathematics', 'Basic Science', 'Civic Habits'],
    classTypes: {
      group: {
        summary: 'Interactive small-group sessions with shared picture boards and spelling games.',
        scheduleNote: '3 live sessions/week · 45 mins',
        idealFor: 'Peer motivation and spoken confidence',
      },
      oneOnOne: {
        summary: 'Private study room tailored to reading fluency and addition/subtraction mastery.',
        scheduleNote: 'Flexible 1-on-1 · 45 mins',
        idealFor: 'Steady individual attention without rushing',
      },
    },
    sampleDay: [
      { time: '09:00', activity: 'Morning bell & mental math quick-draw' },
      { time: '09:10', activity: 'Live guided reading and sentence building' },
      { time: '09:45', activity: 'Play-yard spelling bee mini-round' },
      { time: '16:00', activity: 'Parent progress note & next-step tip' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-3',
    gradeNumber: 3,
    gemstoneName: 'Sapphire',
    wing: 'Explorer',
    accentColor: '#1D4ED8',
    accentVar: 'var(--gem-sapphire)',
    crest: 'star',
    tagline: 'Bridging early play into independent reading and multiplication.',
    ageRange: 'Ages 8–9',
    subjects: ['English Grammar', 'Multiplication & Fractions', 'Science Explorers', 'Social Studies'],
    classTypes: {
      group: {
        summary: 'Collaborative small-group lessons with structured turn-taking and team quizzes.',
        scheduleNote: '3–4 live sessions/week · 45 mins',
        idealFor: 'Transitioning smoothly into upper primary',
      },
      oneOnOne: {
        summary: 'One-on-one coaching on times tables, comprehension, and neat written work.',
        scheduleNote: 'Flexible 1-on-1 · 45 mins',
        idealFor: 'Closing gaps before Grade 4',
      },
    },
    sampleDay: [
      { time: '09:00', activity: 'Morning bell & times-table sprint' },
      { time: '09:10', activity: 'Live whiteboard lesson on fractions' },
      { time: '09:45', activity: 'Short comprehension check & badge unlock' },
      { time: '16:00', activity: 'Parent weekly report update' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-4',
    gradeNumber: 4,
    gemstoneName: 'Ruby',
    wing: 'Builder',
    accentColor: '#DC2626',
    accentVar: 'var(--gem-ruby)',
    crest: 'shield',
    tagline: 'Structured subjects, clear notebooks, and steady problem-solving.',
    ageRange: 'Ages 9–10',
    subjects: ['Mathematics', 'English Composition', 'Basic Science', 'Quantitative Reasoning'],
    classTypes: {
      group: {
        summary: 'Focused small-group classes with live whiteboard worked examples.',
        scheduleNote: '4 live sessions/week · 50 mins',
        idealFor: 'Building weekly study rhythm with peers',
      },
      oneOnOne: {
        summary: 'Private study room targeting word problems, grammar, and exam technique.',
        scheduleNote: 'Flexible 1-on-1 · 50 mins',
        idealFor: 'Personalized pace for international or Nigerian curricula',
      },
    },
    sampleDay: [
      { time: '10:00', activity: 'Morning bell & 3-question warm-up' },
      { time: '10:10', activity: 'Live concept walkthrough on Edvoura Whiteboard' },
      { time: '10:45', activity: 'Guided homework brief & submission upload' },
      { time: '17:00', activity: 'Tutor feedback & parent score alert' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-5',
    gradeNumber: 5,
    gemstoneName: 'Amethyst',
    wing: 'Builder',
    accentColor: '#7E22CE',
    accentVar: 'var(--gem-amethyst)',
    crest: 'hex',
    tagline: 'Deeper reasoning, multi-step math, and confident writing.',
    ageRange: 'Ages 10–11',
    subjects: ['Mathematics', 'English Language', 'Science', 'Verbal & Quantitative Reasoning'],
    classTypes: {
      group: {
        summary: 'Structured cohort lessons with weekly milestone quizzes and peer discussion.',
        scheduleNote: '4 live sessions/week · 50 mins',
        idealFor: 'Healthy academic momentum and accountability',
      },
      oneOnOne: {
        summary: 'Dedicated tutor working through Common Entrance / Cambridge Checkpoint skills.',
        scheduleNote: 'Flexible 1-on-1 · 50 mins',
        idealFor: 'Targeted entrance-exam readiness',
      },
    },
    sampleDay: [
      { time: '10:00', activity: 'Morning bell & reasoning puzzle' },
      { time: '10:10', activity: 'Live step-by-step math & essay workshop' },
      { time: '10:45', activity: 'Timed mini-quiz with instant review' },
      { time: '17:00', activity: 'Parent dashboard attendance & streak sync' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-6',
    gradeNumber: 6,
    gemstoneName: 'Topaz',
    wing: 'Builder',
    accentColor: '#C2410C',
    accentVar: 'var(--gem-topaz)',
    crest: 'amber',
    tagline: 'Primary capstone: ready for secondary school with confidence.',
    ageRange: 'Ages 11–12',
    subjects: ['Mathematics', 'English Language', 'Basic Science', 'Computer Studies'],
    classTypes: {
      group: {
        summary: 'Capstone primary group preparing for secondary transition and entrance papers.',
        scheduleNote: '4 live sessions/week · 55 mins',
        idealFor: 'Exam-style pacing and group problem-solving',
      },
      oneOnOne: {
        summary: 'Custom 1-on-1 prep for Common Entrance, Cambridge Primary Checkpoint, or 11+.',
        scheduleNote: 'Flexible 1-on-1 · 55 mins',
        idealFor: 'Focused secondary entrance preparation',
      },
    },
    sampleDay: [
      { time: '10:00', activity: 'Morning bell & past-paper starter' },
      { time: '10:10', activity: 'Live teacher-led mastery session' },
      { time: '10:50', activity: 'Homework upload & rubric check' },
      { time: '17:00', activity: 'Parent progress digest' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-7',
    gradeNumber: 7,
    gemstoneName: 'Opal',
    wing: 'Achiever',
    accentColor: '#4F46E5',
    accentVar: 'var(--gem-opal)',
    crest: 'prism',
    tagline: 'Stepping into junior secondary algebra, sciences, and essays.',
    ageRange: 'Ages 12–13',
    subjects: ['Algebra & Geometry', 'English Language', 'Integrated Science', 'Computer Studies'],
    classTypes: {
      group: {
        summary: 'Subject-specialist group seminars with structured note-taking and quizzes.',
        scheduleNote: '4–5 live sessions/week · 60 mins',
        idealFor: 'Building independent secondary study skills',
      },
      oneOnOne: {
        summary: 'Private study room for algebra foundations and structured essay writing.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'Personalized junior secondary support',
      },
    },
    sampleDay: [
      { time: '14:00', activity: 'Bell & prerequisite check-in' },
      { time: '14:10', activity: 'Live Algebra Mission on interactive board' },
      { time: '14:55', activity: 'Assignment brief & PDF upload window' },
      { time: '18:00', activity: 'Graded feedback & parent notification' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-8',
    gradeNumber: 8,
    gemstoneName: 'Turquoise',
    wing: 'Achiever',
    accentColor: '#0E7490',
    accentVar: 'var(--gem-turquoise)',
    crest: 'wave',
    tagline: 'Sharpening analytical thinking across STEM and humanities.',
    ageRange: 'Ages 13–14',
    subjects: ['Mathematics', 'English & Literature', 'Basic Science', 'Civic Education'],
    classTypes: {
      group: {
        summary: 'Small-group classes focused on analytical reasoning and lab-style problems.',
        scheduleNote: '4–5 live sessions/week · 60 mins',
        idealFor: 'Consistent practice across core subjects',
      },
      oneOnOne: {
        summary: 'One-on-one subject coaching tailored to school syllabus and weak topics.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'Accelerating or reinforcing specific subjects',
      },
    },
    sampleDay: [
      { time: '14:00', activity: 'Bell & concept recap' },
      { time: '14:10', activity: 'Live problem-solving & discussion' },
      { time: '14:55', activity: 'Quiz check & targeted practice' },
      { time: '18:00', activity: 'Parent attendance & score log' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-9',
    gradeNumber: 9,
    gemstoneName: 'Onyx',
    wing: 'Achiever',
    accentColor: '#1E293B',
    accentVar: 'var(--gem-onyx)',
    crest: 'pillar',
    tagline: 'BECE, IGCSE Year 1, and disciplined exam-craft.',
    ageRange: 'Ages 14–15',
    subjects: ['Mathematics', 'English Language', 'Physics / Chemistry / Biology', 'Computer Studies'],
    classTypes: {
      group: {
        summary: 'Exam-track cohorts covering BECE, Cambridge Lower Secondary, and IGCSE foundations.',
        scheduleNote: '4–5 live sessions/week · 60 mins',
        idealFor: 'Structured mock-exam preparation',
      },
      oneOnOne: {
        summary: 'Private intensive coaching on core sciences, math proofs, and structured answers.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'High-focus subject mastery',
      },
    },
    sampleDay: [
      { time: '15:00', activity: 'Bell & timed past-question warm-up' },
      { time: '15:10', activity: 'Live syllabus walkthrough & worked examples' },
      { time: '15:55', activity: 'Marked assignment & rubric review' },
      { time: '19:00', activity: 'Parent weekly report' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-10',
    gradeNumber: 10,
    gemstoneName: 'Garnet',
    wing: 'Achiever',
    accentColor: '#9F1239',
    accentVar: 'var(--gem-garnet)',
    crest: 'crown',
    tagline: 'Senior secondary depth: Physics, Chemistry, Biology, and Literature.',
    ageRange: 'Ages 15–16',
    subjects: ['Mathematics', 'English Language', 'Physics & Chemistry', 'Biology'],
    classTypes: {
      group: {
        summary: 'Focused senior subject groups with past-question clinics and weekly drills.',
        scheduleNote: '5 live sessions/week · 60 mins',
        idealFor: 'Consistent senior secondary discipline',
      },
      oneOnOne: {
        summary: 'Dedicated specialist tutor aligned to SS1, IGCSE, or IB MYP.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'Deep topic mastery and lab-paper technique',
      },
    },
    sampleDay: [
      { time: '15:00', activity: 'Bell & formula/concept check' },
      { time: '15:10', activity: 'Live specialist seminar' },
      { time: '15:55', activity: 'Structured past-paper assignment' },
      { time: '19:00', activity: 'Parent report & attendance summary' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-11',
    gradeNumber: 11,
    gemstoneName: 'Platinum',
    wing: 'Achiever',
    accentColor: '#475569',
    accentVar: 'var(--gem-platinum)',
    crest: 'compass',
    tagline: 'WAEC, IGCSE, SAT, and IB readiness in full stride.',
    ageRange: 'Ages 16–17',
    subjects: ['Further & Core Math', 'English', 'Sciences', 'Economics / ICT'],
    classTypes: {
      group: {
        summary: 'Exam-focused seminar groups with timed mock reviews and examiner-style feedback.',
        scheduleNote: '5 live sessions/week · 60 mins',
        idealFor: 'Peer-paced exam accountability',
      },
      oneOnOne: {
        summary: '1-on-1 intensive prep for WAEC, NECO, IGCSE, SAT, or IB DP.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'Targeted score improvement on specific papers',
      },
    },
    sampleDay: [
      { time: '16:00', activity: 'Bell & timed drill' },
      { time: '16:10', activity: 'Live examiner-style walkthrough' },
      { time: '16:55', activity: 'Submission & detailed written feedback' },
      { time: '19:30', activity: 'Parent progress & readiness check' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
  {
    id: 'grade-12',
    gradeNumber: 12,
    gemstoneName: 'Diamond',
    wing: 'Achiever',
    accentColor: '#0369A1',
    accentVar: 'var(--gem-diamond)',
    crest: 'spire',
    tagline: 'Final-year mastery for WAEC, JAMB, A-Levels, IB, and university entry.',
    ageRange: 'Ages 17–18',
    subjects: ['Core & Further Math', 'English', 'Sciences / Humanities', 'Exam Mock Clinics'],
    classTypes: {
      group: {
        summary: 'Final-year revision cohorts with structured past-paper clinics and mock exams.',
        scheduleNote: '5 live sessions/week · 60 mins',
        idealFor: 'Disciplined final-stretch exam revision',
      },
      oneOnOne: {
        summary: 'Private study room with senior faculty for JAMB, WAEC, SAT, or A-Level targets.',
        scheduleNote: 'Flexible 1-on-1 · 60 mins',
        idealFor: 'High-stakes university entrance readiness',
      },
    },
    sampleDay: [
      { time: '16:00', activity: 'Bell & timed past-paper sprint' },
      { time: '16:10', activity: 'Live line-by-line solution review' },
      { time: '16:55', activity: 'Mock submission & tutor rubric' },
      { time: '20:00', activity: 'Parent & student readiness summary' },
    ],
    nextIntake: 'Next cohort opens Monday (mock schedule)',
  },
];

export type FacilityCategory = 'Administration' | 'Academic' | 'Innovation' | 'Sports & Life';

export interface CampusFacility {
  id: string;
  name: string;
  shortLabel: string;
  category: FacilityCategory;
  status: 'operational' | 'planned';
  route: string | null;
  description: string;
  accentColor: string;
  position: { x: number; z: number };
}

export type PlotDevelopmentStage = 0 | 1 | 2 | 3;

export interface StudentLandPlot {
  id: string;
  plotNumber: number;
  label: string;
  stage: PlotDevelopmentStage;
  stageName: string;
  assignmentsRequired: number;
  isPrivate: boolean;
  district: 'West Innovation Cul-de-Sac';
  position: { x: number; z: number };
  description: string;
}

export const PLOT_STAGE_META: Record<
  PlotDevelopmentStage,
  { name: string; summary: string; badgeColor: string }
> = {
  0: {
    name: 'Garden Parcel',
    summary: 'Your personal neighborhood parcel, ready to grow as you complete your first assignments.',
    badgeColor: '#65A30D',
  },
  1: {
    name: 'Foundation & Frame',
    summary: 'A new study cabin takes shape after completing 5 assignments in your student dashboard.',
    badgeColor: '#D97706',
  },
  2: {
    name: 'Student Study Studio',
    summary: 'A bright personal study studio unlocked at 15 completed assignments.',
    badgeColor: '#2563EB',
  },
  3: {
    name: 'Scholar Residence',
    summary: 'A full two-story study home and garden unlocked at 30+ completed assignments.',
    badgeColor: '#7E22CE',
  },
};

export const STUDENT_LAND_PLOTS: StudentLandPlot[] = Array.from({ length: 8 }, (_, idx) => {
  const row = Math.floor(idx / 4);
  const col = idx % 4;
  const stage = (idx % 4) as PlotDevelopmentStage;
  const isPrivate = idx % 2 === 1;
  const thresholds = [0, 5, 15, 30];
  return {
    id: `plot-${idx + 1}`,
    plotNumber: idx + 1,
    label: `Home ${String(idx + 1).padStart(2, '0')}`,
    stage,
    stageName: PLOT_STAGE_META[stage].name,
    assignmentsRequired: thresholds[stage],
    isPrivate,
    district: 'West Innovation Cul-de-Sac',
    position: {
      x: -35 + col * 7.2,
      z: 30.8 + row * 7.2,
    },
    description: isPrivate
      ? 'Private student study home — customizable only by its student owner.'
      : 'Open student showcase home celebrating coursework milestones.',
  };
});

export function getGradeCode(gradeNumber: number): string {
  return `grade_${gradeNumber}`;
}

export function getGradeDestinationRoute(gradeNumber: number): string {
  return `/dash?grade=grade_${gradeNumber}`;
}

/**
 * Intentional Campus Master Plan coordinates for Grades 1–12:
 * Arranged along West Academic Avenue (Grades 1–6) and East Academic Avenue (Grades 7–12)
 * framing the Central Courtyard & Plaza.
 */
export function getGradeCampusPosition(gradeNumber: number): { x: number; z: number } {
  if (gradeNumber <= 6) {
    const idx = gradeNumber - 1;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    return {
      x: col === 0 ? -19 : -10.5,
      z: 16 - row * 12,
    };
  }
  const idx = gradeNumber - 7;
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  return {
    x: col === 0 ? 10.5 : 19,
    z: 16 - row * 12,
  };
}

export const CAMPUS_FACILITIES: CampusFacility[] = [
  {
    id: 'main-gate',
    name: 'Main Entrance & Security Gate',
    shortLabel: 'MAIN GATE',
    category: 'Administration',
    status: 'operational',
    route: '/login',
    description: 'Campus reception, visitor check-in, and student/parent portal sign-in.',
    accentColor: '#F5C518',
    position: { x: 0, z: 42 },
  },
  {
    id: 'admin-hall',
    name: 'Administration & School Management',
    shortLabel: 'ADMIN HALL',
    category: 'Administration',
    status: 'operational',
    route: '/dash',
    description: 'Central school management & role-verified portal for students, parents, tutors, and admins.',
    accentColor: '#1E293B',
    position: { x: -25.5, z: 11.5 },
  },
  {
    id: 'library-centre',
    name: 'Library & Reading Centre',
    shortLabel: 'LIBRARY',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/library',
    description: 'Storybook library, reading guides, and quiet study resources.',
    accentColor: '#7E22CE',
    position: { x: -12.5, z: -34 },
  },
  {
    id: 'science-lab',
    name: 'Science & 3D Laboratories',
    shortLabel: 'SCIENCE LAB',
    category: 'Academic',
    status: 'operational',
    route: '/anatomy-lab',
    description: 'Interactive 3D anatomy and virtual science discovery labs.',
    accentColor: '#0E7490',
    position: { x: 12.5, z: -34 },
  },
  {
    id: 'math-centre',
    name: 'Mathematics Discovery Centre',
    shortLabel: 'MATH STUDIO',
    category: 'Academic',
    status: 'operational',
    route: '/math-studio',
    description: 'Visual math studio, problem-solving drills, and quantitative reasoning.',
    accentColor: '#1D4ED8',
    position: { x: -9, z: -22 },
  },
  {
    id: 'exam-centre',
    name: 'Examination & Assessment Centre',
    shortLabel: 'EXAM HALL',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/exam-prep',
    description: 'Timed mock exams, past questions, and readiness diagnostics.',
    accentColor: '#9F1239',
    position: { x: 9, z: -22 },
  },
  {
    id: 'tutoring-hub',
    name: 'Live Classroom & Tutoring Rooms',
    shortLabel: 'LIVE CLASSES',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/live',
    description: 'Live interactive whiteboard classrooms and 1-on-1 tutoring rooms.',
    accentColor: '#15803D',
    position: { x: -18, z: -36 },
  },
  {
    id: 'staff-lounge',
    name: 'Staff & Tutor Faculty Building',
    shortLabel: 'STAFF ROOM',
    category: 'Administration',
    status: 'operational',
    route: '/dash/tutor',
    description: 'Faculty workspace, lesson builder, and grading rooms.',
    accentColor: '#B45309',
    position: { x: 18, z: -36 },
  },
  {
    id: 'sports-pitch',
    name: 'Football Pitch & Athletics Track',
    shortLabel: 'FOOTBALL & TRACK',
    category: 'Sports & Life',
    status: 'operational',
    route: '/dash/student/games',
    description: 'Live campus football pitch, 400m athletics running track, aquatic deck, and links to student dashboard games.',
    accentColor: '#15803D',
    position: { x: 64, z: 12 },
  },
  {
    id: 'basketball-court',
    name: 'Campus Basketball Court',
    shortLabel: 'BASKETBALL',
    category: 'Sports & Life',
    status: 'operational',
    route: '/dash/student/games',
    description: 'Full outdoor basketball hardcourt linked to competitive team quizzes and interactive student dashboard games.',
    accentColor: '#EA580C',
    position: { x: 10.8, z: -4.5 },
  },
  {
    id: 'coding-lab',
    name: 'Technology & Coding Lab',
    shortLabel: 'CODING LAB',
    category: 'Innovation',
    status: 'planned',
    route: null,
    description: 'Dedicated student coding & robotics studio (coming soon).',
    accentColor: '#4F46E5',
    position: { x: -12.5, z: -45.5 },
  },
  {
    id: 'cafeteria-social',
    name: 'Cafeteria & Student Social Hall',
    shortLabel: 'CAFETERIA',
    category: 'Sports & Life',
    status: 'planned',
    route: null,
    description: 'Peer clubs & social hangout pavilion (coming soon).',
    accentColor: '#C2410C',
    position: { x: 12.5, z: -45.5 },
  },
  {
    id: 'gaming-arena',
    name: 'Interactive Quiz & Logic Games Hall',
    shortLabel: 'LOGIC GAMES',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/games',
    description: 'Interactive educational chess, vocabulary, and problem-solving practice.',
    accentColor: '#06B6D4',
    position: { x: -27.5, z: -24.5 },
  },
  {
    id: 'vr-lab',
    name: '3D Science & Discovery Studio',
    shortLabel: '3D STUDIO',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/3d-lab',
    description: 'Interactive 3D simulations for science, anatomy, geometry, and hands-on tutorials.',
    accentColor: '#6366F1',
    position: { x: 27, z: -40.5 },
  },
  {
    id: 'adult-education',
    name: 'Adult & Continuing Education Centre',
    shortLabel: 'ADULT LEARNING',
    category: 'Academic',
    status: 'operational',
    route: '/services',
    description: 'Flexible live online tutorials for adult learners, career upskilling, languages, and exam prep.',
    accentColor: '#0F766E',
    position: { x: 29, z: 8 },
  },
  {
    id: 'student-plots',
    name: 'Student Study Neighborhood',
    shortLabel: 'NEIGHBORHOOD',
    category: 'Academic',
    status: 'operational',
    route: '/dash/student/garden',
    description: 'Personal student spaces that unlock rewards as assignments and lessons are completed.',
    accentColor: '#16A34A',
    position: { x: -31, z: 29 },
  },
];

export interface CampusFacultyMember {
  id: string;
  name: string;
  title: string;
  department: string;
  subjects: string[];
  accentColor: string;
}

export const CAMPUS_FACULTY: CampusFacultyMember[] = [
  {
    id: 'tutor-akinola',
    name: 'Akinola Olujobi',
    title: 'Director of Studies & Founder',
    department: 'Director of Studies · Curriculum & Academic Oversight (Grades 1–12, Exam Prep & Adult Learning)',
    subjects: [
      'Curriculum Direction & Quality Oversight',
      'Academic Placement & Exam Strategy (IGCSE, TOEFL, WAEC, JAMB)',
      'Adult & Continuing Education Supervision',
    ],
    accentColor: '#F5C518',
  },
  {
    id: 'tutor-richard-omoniyi',
    name: 'Richard Omoniyi',
    title: 'Head of STEM & Quantitative Tutoring',
    department: 'Mathematics, Sciences & Quantitative Reasoning',
    subjects: [
      'Mathematics & Quantitative Reasoning',
      'Physics, Applied Sciences & Problem Solving',
      'STEM Lab Coaching & Exam Readiness',
    ],
    accentColor: '#1D4ED8',
  },
  {
    id: 'tutor-3plef',
    name: '3plef',
    title: 'Academic & Curriculum Tutor',
    department: 'English Literacy, Digital Fluency & Guided Practice',
    subjects: [
      'English Literacy & Structured Writing',
      'Coding, Interactive Games & Digital Fluency',
      'Daily Guided Practice & Assessment Support',
    ],
    accentColor: '#059669',
  },
];

export interface CampusComplex {
  id: string;
  name: string;
  shortLabel: string;
  wingBadge: string;
  summary: string;
  gradeNumbers: number[];
  tracks: string[];
  accentColor: string;
  route: string;
  position: { x: number; z: number };
}

export const CAMPUS_COMPLEXES: CampusComplex[] = [
  {
    id: 'elementary-complex',
    name: 'Elementary School Complex (Grades 1–6)',
    shortLabel: 'ELEMENTARY (1–6)',
    wingBadge: 'Primary Academy · Ages 6–12',
    summary:
      'One welcoming L-shaped complex housing Grade 1 Emerald, Grade 2 Gold, Grade 3 Sapphire, Grade 4 Ruby, Grade 5 Amethyst, and Grade 6 Topaz.',
    gradeNumbers: [1, 2, 3, 4, 5, 6],
    tracks: ['Grade 1 Emerald', 'Grade 2 Gold', 'Grade 3 Sapphire', 'Grade 4 Ruby', 'Grade 5 Amethyst', 'Grade 6 Topaz'],
    accentColor: '#15803D',
    route: '/campus/elementary-complex',
    position: { x: 12.4, z: 15 },
  },
  {
    id: 'junior-complex',
    name: 'Junior Secondary School (Grades 7–9)',
    shortLabel: 'JUNIOR SCHOOL (7–9)',
    wingBadge: 'Middle Academy · Ages 12–15',
    summary:
      'Dedicated U-shaped courtyard wing for Grade 7 Opal, Grade 8 Turquoise, and Grade 9 Onyx — bridging upper primary into secondary mastery.',
    gradeNumbers: [7, 8, 9],
    tracks: ['Grade 7 Opal', 'Grade 8 Turquoise', 'Grade 9 Onyx'],
    accentColor: '#0E7490',
    route: '/campus/junior-complex',
    position: { x: -14, z: -12 },
  },
  {
    id: 'senior-complex',
    name: 'Senior High School Academy (Grades 10–12)',
    shortLabel: 'SENIOR HIGH (10–12)',
    wingBadge: 'High School · Ages 15–18',
    summary:
      'Flagship three-wing brick and stone academy for Grade 10 Garnet, Grade 11 Platinum, and Grade 12 Diamond.',
    gradeNumbers: [10, 11, 12],
    tracks: ['Grade 10 Garnet', 'Grade 11 Platinum', 'Grade 12 Diamond'],
    accentColor: '#9F1239',
    route: '/campus/senior-complex',
    position: { x: 25, z: -8 },
  },
  {
    id: 'igcse-prep',
    name: 'IGCSE, TOEFL & Cambridge Prep Hall',
    shortLabel: 'IGCSE & CAMBRIDGE',
    wingBadge: 'International Exams Centre',
    summary:
      'Specialized live tutoring and past-paper mastery classes for Cambridge IGCSE, Checkpoint, IB, SAT, and TOEFL candidates.',
    gradeNumbers: [],
    tracks: ['Cambridge IGCSE', 'TOEFL Mastery', 'Cambridge Checkpoint', 'SAT & IB Prep'],
    accentColor: '#1D4ED8',
    route: '/campus/igcse-prep',
    position: { x: 26.2, z: 15 },
  },
  {
    id: 'waec-prep',
    name: 'WAEC, NECO, GCE & JAMB Prep Centre',
    shortLabel: 'WAEC & JAMB PREP',
    wingBadge: 'National & Entrance Exams',
    summary:
      'Intensive live coaching, CBT practice drills, and worked past questions for WAEC, NECO, GCE, and JAMB university admissions.',
    gradeNumbers: [],
    tracks: ['WAEC SSCE', 'NECO & GCE', 'JAMB UTME CBT', 'Core Sciences & Arts'],
    accentColor: '#B45309',
    route: '/campus/waec-prep',
    position: { x: 25, z: -25 },
  },
  {
    id: 'adult-education',
    name: 'Adult & Continuing Education Centre',
    shortLabel: 'ADULT EDUCATION',
    wingBadge: 'Lifelong & Professional Study',
    summary:
      'Flexible 1-on-1 online tutorials tailored for adult learners — English fluency, numeracy, career upskilling, and professional certifications.',
    gradeNumbers: [],
    tracks: ['Adult Literacy & Numeracy', 'Business English', 'Digital Fluency', 'Professional Exam Prep'],
    accentColor: '#0F766E',
    route: '/campus/adult-education',
    position: { x: -15.5, z: 22.5 },
  },
  {
    id: 'staff-quarters',
    name: 'Staff Quarters & Faculty Hall',
    shortLabel: 'STAFF QUARTERS',
    wingBadge: 'Meet Our Certified Tutors',
    summary:
      'Home to Edvoura’s vetted teaching faculty across Elementary, Junior Secondary, Senior High, International & National Exams, and Adult Education.',
    gradeNumbers: [],
    tracks: ['Elementary Mentors', 'STEM & Math Specialists', 'Exam & Language Coaches'],
    accentColor: '#7E22CE',
    route: '/campus/staff-quarters',
    position: { x: -25.5, z: -1 },
  },
  {
    id: 'library-centre',
    name: 'Grand Library & Research Rotunda',
    shortLabel: 'LIBRARY HALL',
    wingBadge: 'Digital Reading & Curriculum',
    summary:
      'Curated storybooks, research guides, and vocabulary tools powering every Edvoura classroom.',
    gradeNumbers: [],
    tracks: ['Storybook Library', 'Curriculum Matrix', 'Vocabulary Atlas'],
    accentColor: '#4F46E5',
    route: '/campus/library-centre',
    position: { x: -12.5, z: -34 },
  },
  {
    id: 'science-lab',
    name: 'Science & 3D STEM Laboratory',
    shortLabel: 'SCIENCE & STEM',
    wingBadge: 'Interactive Discovery Studio',
    summary:
      'Hands-on 3D anatomy, physics simulations, chemistry demonstrations, and quantitative discovery labs.',
    gradeNumbers: [],
    tracks: ['3D Anatomy Lab', 'MathMotion Studio', 'Virtual Science Demos'],
    accentColor: '#0284C7',
    route: '/campus/science-lab',
    position: { x: 12.5, z: -34 },
  },
  {
    id: 'admin-hall',
    name: 'Administration & Admissions Hall',
    shortLabel: 'ADMINISTRATION',
    wingBadge: 'Enrollment & Portal Access',
    summary:
      'Family admissions, parent onboarding (automatically setting up your child’s student dashboard), and role portal sign-in.',
    gradeNumbers: [],
    tracks: ['Parent Onboarding', 'Student & Tutor Portals', 'Admissions Support'],
    accentColor: '#1E293B',
    route: '/campus/admin-hall',
    position: { x: -25.5, z: 11.5 },
  },
];
