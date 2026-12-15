import type { VRModuleId } from '@/components/classroom/VRLabExplorer';

export interface GradeDashboardTheme {
  gradeNumber: number;
  code: string;
  label: string;
  houseName: string;
  studioTitle: string;
  tagline: string;
  bannerGradient: string;
  accentBg: string;
  accentText: string;
  badgeColor: string;
  podDefaultName: string;
  vrWorld: {
    id: VRModuleId;
    label: string;
    subject: string;
  };
  focusPillars: string[];
}

export const GRADE_DASHBOARD_THEMES: Record<number, GradeDashboardTheme> = {
  1: {
    gradeNumber: 1,
    code: 'grade_1',
    label: 'Grade 1',
    houseName: 'Emerald House',
    studioTitle: 'Grade 1 Emerald · Early Sparks Classroom',
    tagline: 'Phonics sounds, counting adventures, stories & joyful discovery.',
    bannerGradient: 'from-emerald-500 via-green-600 to-teal-700',
    accentBg: 'bg-emerald-100',
    accentText: 'text-emerald-950',
    badgeColor: '#15803D',
    podDefaultName: 'Grade 1 Emerald Circle',
    vrWorld: { id: 'solar-system', label: '🪐 Solar System 3D', subject: 'Space Discovery' },
    focusPillars: ['Phonics & Reading', 'Number Counting 1–100', 'Nature & Story Time'],
  },
  2: {
    gradeNumber: 2,
    code: 'grade_2',
    label: 'Grade 2',
    houseName: 'Gold House',
    studioTitle: 'Grade 2 Gold · Story Builders Classroom',
    tagline: 'Confident sentences, addition puzzles & reading aloud.',
    bannerGradient: 'from-amber-400 via-yellow-500 to-orange-500',
    accentBg: 'bg-amber-100',
    accentText: 'text-amber-950',
    badgeColor: '#B45309',
    podDefaultName: 'Grade 2 Gold Circle',
    vrWorld: { id: 'plant-cell', label: '🌿 Plant Cell 3D', subject: 'Living Things' },
    focusPillars: ['Fluent Sentences', 'Mental Math Sprint', 'Creative Spelling'],
  },
  3: {
    gradeNumber: 3,
    code: 'grade_3',
    label: 'Grade 3',
    houseName: 'Sapphire House',
    studioTitle: 'Grade 3 Sapphire · Fact Finders Classroom',
    tagline: 'Times tables mastery, science curiosity & brave writing.',
    bannerGradient: 'from-blue-500 via-indigo-600 to-sky-700',
    accentBg: 'bg-sky-100',
    accentText: 'text-sky-950',
    badgeColor: '#1D4ED8',
    podDefaultName: 'Grade 3 Sapphire Circle',
    vrWorld: { id: 'earth-volcano', label: '🌋 Volcano & Earth 3D', subject: 'World Explorer' },
    focusPillars: ['Multiplication Tables', 'Paragraph Writing', 'Hands-On Science'],
  },
  4: {
    gradeNumber: 4,
    code: 'grade_4',
    label: 'Grade 4',
    houseName: 'Amber House',
    studioTitle: 'Grade 4 Amber · Logic Trailblazers Hall',
    tagline: 'Fractions, clear essays & collaborative Pod challenges.',
    bannerGradient: 'from-orange-500 via-amber-600 to-red-600',
    accentBg: 'bg-orange-100',
    accentText: 'text-orange-950',
    badgeColor: '#EA580C',
    podDefaultName: 'Grade 4 Amber Pod',
    vrWorld: { id: 'geometry-volume', label: '📐 3D Geometry Studio', subject: 'Shapes & Volume' },
    focusPillars: ['Fractions & Decimals', 'Grammar Mastery', 'Pod Quiz Battles'],
  },
  5: {
    gradeNumber: 5,
    code: 'grade_5',
    label: 'Grade 5',
    houseName: 'Ruby House',
    studioTitle: 'Grade 5 Ruby · Pre-Scholar Academy',
    tagline: 'Multi-step word problems, science labs & peer leadership.',
    bannerGradient: 'from-rose-600 via-red-600 to-pink-700',
    accentBg: 'bg-rose-100',
    accentText: 'text-rose-950',
    badgeColor: '#E11D48',
    podDefaultName: 'Grade 5 Ruby Pod',
    vrWorld: { id: 'human-heart', label: '🫀 Human Heart 3D', subject: 'Body & Biology' },
    focusPillars: ['Ratios & Word Problems', 'Comprehension Drills', 'Scientific Inquiry'],
  },
  6: {
    gradeNumber: 6,
    code: 'grade_6',
    label: 'Grade 6',
    houseName: 'Topaz House',
    studioTitle: 'Grade 6 Topaz · Primary Graduates Hall',
    tagline: 'Common Entrance readiness, capstone projects & confidence.',
    bannerGradient: 'from-yellow-500 via-amber-600 to-teal-700',
    accentBg: 'bg-yellow-100',
    accentText: 'text-amber-950',
    badgeColor: '#CA8A04',
    podDefaultName: 'Grade 6 Topaz Pod',
    vrWorld: { id: 'bohr-atom', label: '⚛️ Bohr Atom VR', subject: 'Physical Science' },
    focusPillars: ['Entrance Quantitative Prep', 'Verbal Reasoning', 'Graduation Portfolio'],
  },
  7: {
    gradeNumber: 7,
    code: 'grade_7',
    label: 'Grade 7',
    houseName: 'Opal House',
    studioTitle: 'Grade 7 Opal · Junior Discovery Studio',
    tagline: 'Algebra foundations, lab notebooks & organized independent study.',
    bannerGradient: 'from-indigo-600 via-violet-600 to-purple-700',
    accentBg: 'bg-indigo-100',
    accentText: 'text-indigo-950',
    badgeColor: '#4F46E5',
    podDefaultName: 'Grade 7 Opal Pod',
    vrWorld: { id: 'dna-helix', label: '🧬 DNA Helix 3D', subject: 'Life Sciences' },
    focusPillars: ['Algebraic Thinking', 'Essay Structure', 'Junior Lab Reports'],
  },
  8: {
    gradeNumber: 8,
    code: 'grade_8',
    label: 'Grade 8',
    houseName: 'Turquoise House',
    studioTitle: 'Grade 8 Turquoise · STEM Innovators Lab',
    tagline: 'Geometry proofs, critical arguments & cross-pod competitions.',
    bannerGradient: 'from-cyan-600 via-teal-600 to-emerald-700',
    accentBg: 'bg-cyan-100',
    accentText: 'text-cyan-950',
    badgeColor: '#0E7490',
    podDefaultName: 'Grade 8 Turquoise Pod',
    vrWorld: { id: 'geometry-volume', label: '📐 3D Geometry Studio', subject: 'Spatial Proofs' },
    focusPillars: ['Linear Equations & Proofs', 'Integrated Science', 'Debate & Soft Skills'],
  },
  9: {
    gradeNumber: 9,
    code: 'grade_9',
    label: 'Grade 9',
    houseName: 'Onyx House',
    studioTitle: 'Grade 9 Onyx · BECE & Checkpoint Wing',
    tagline: 'Junior secondary mastery, timed mocks & senior pathway readiness.',
    bannerGradient: 'from-slate-800 via-slate-900 to-indigo-950',
    accentBg: 'bg-slate-200',
    accentText: 'text-slate-950',
    badgeColor: '#1E293B',
    podDefaultName: 'Grade 9 Onyx Pod',
    vrWorld: { id: 'ancient-pyramid', label: '🏛️ Great Pyramid VR', subject: 'Civic & History' },
    focusPillars: ['BECE / Checkpoint Mocks', 'Quadratics & Graphs', 'Research Projects'],
  },
  10: {
    gradeNumber: 10,
    code: 'grade_10',
    label: 'Grade 10',
    houseName: 'Amethyst House',
    studioTitle: 'Grade 10 Amethyst · Senior Honours I',
    tagline: 'Physics, Biology, Literature & global curriculum rigor.',
    bannerGradient: 'from-purple-700 via-fuchsia-700 to-indigo-900',
    accentBg: 'bg-purple-100',
    accentText: 'text-purple-950',
    badgeColor: '#7E22CE',
    podDefaultName: 'Grade 10 Amethyst Pod',
    vrWorld: { id: 'bohr-atom', label: '⚛️ Atomic Structure VR', subject: 'Chemistry & Physics' },
    focusPillars: ['IGCSE / SS1 Core', 'Analytical Writing', 'STEM Lab Simulations'],
  },
  11: {
    gradeNumber: 11,
    code: 'grade_11',
    label: 'Grade 11',
    houseName: 'Pearl House',
    studioTitle: 'Grade 11 Pearl · Senior Honours II',
    tagline: 'Past-paper diagnostics, calculus basics & team mastery sprints.',
    bannerGradient: 'from-pink-600 via-rose-700 to-navy',
    accentBg: 'bg-pink-100',
    accentText: 'text-pink-950',
    badgeColor: '#BE185D',
    podDefaultName: 'Grade 11 Pearl Pod',
    vrWorld: { id: 'dna-helix', label: '🧬 Genetics & DNA VR', subject: 'Senior Biology' },
    focusPillars: ['WAEC / IGCSE Drills', 'Advanced Problem Solving', 'Peer Study Sprints'],
  },
  12: {
    gradeNumber: 12,
    code: 'grade_12',
    label: 'Grade 12',
    houseName: 'Diamond House',
    studioTitle: 'Grade 12 Diamond · Graduating Fellows',
    tagline: 'Final WAEC, NECO, JAMB, IGCSE, IB & TOEFL peak readiness.',
    bannerGradient: 'from-sky-500 via-blue-700 to-navy',
    accentBg: 'bg-sky-100',
    accentText: 'text-sky-950',
    badgeColor: '#0369A1',
    podDefaultName: 'Grade 12 Diamond Pod',
    vrWorld: { id: 'solar-system', label: '🪐 Astrophysics & Space VR', subject: 'Capstone Physics' },
    focusPillars: ['CBT Exam Sprints', 'University Readiness', 'Leadership & Portfolio'],
  },
};

export function getGradeTheme(gradeLevelCode?: string | null): GradeDashboardTheme {
  const match = (gradeLevelCode || '').match(/\d+/);
  const num = match ? Math.min(12, Math.max(1, parseInt(match[0], 10))) : 1;
  return GRADE_DASHBOARD_THEMES[num] ?? GRADE_DASHBOARD_THEMES[1];
}

export function getGradeBand(gradeLevelCode?: string | null): '1-3' | '4-6' | '7-12' {
  const { gradeNumber } = getGradeTheme(gradeLevelCode);
  if (gradeNumber <= 3) return '1-3';
  if (gradeNumber <= 6) return '4-6';
  return '7-12';
}
