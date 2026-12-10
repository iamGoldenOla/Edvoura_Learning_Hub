export type ClassFormatPreference = '1_on_1' | 'group' | 'both';

export interface ClassFormatOption {
  id: ClassFormatPreference;
  label: string;
  badge: string;
  studentDesc: string;
  parentDesc: string;
  tutorDesc: string;
}

export const CLASS_FORMAT_OPTIONS: ClassFormatOption[] = [
  {
    id: '1_on_1',
    label: '1-on-1 Coaching',
    badge: 'Private Tutor',
    studentDesc: 'Private 1-on-1 sessions plus full access to Group Assembly & Peer Games.',
    parentDesc: 'Dedicated 1-on-1 tutor lessons with Group Assembly & Clubs included.',
    tutorDesc: 'Lead private 1-on-1 diagnostic and coaching sessions.',
  },
  {
    id: 'group',
    label: 'Group Classes',
    badge: 'Cohort + Assembly',
    studentDesc: 'Interactive small-group cohorts, weekly assembly, quizzes & team games.',
    parentDesc: 'Collaborative cohort classes, morals assembly & inter-grade competitions.',
    tutorDesc: 'Facilitate cohort classes, School Assembly & peer competitions.',
  },
  {
    id: 'both',
    label: 'Both (Recommended)',
    badge: 'Complete Track',
    studentDesc: 'Private 1-on-1 mastery + Group Assembly, soft skills & peer game rooms.',
    parentDesc: 'Combine tailored 1-on-1 tutoring with Group Assembly & club challenges.',
    tutorDesc: 'Teach both 1-on-1 coaching tracks and Group Assembly sessions.',
  },
];

export function normalizeClassFormat(value: unknown): ClassFormatPreference {
  if (value === '1_on_1' || value === 'group' || value === 'both') {
    return value;
  }
  return 'both';
}

export function getClassFormatMeta(value: unknown): ClassFormatOption {
  const normalized = normalizeClassFormat(value);
  return CLASS_FORMAT_OPTIONS.find((item) => item.id === normalized) ?? CLASS_FORMAT_OPTIONS[2];
}
