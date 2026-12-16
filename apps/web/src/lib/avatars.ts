export interface EdvouraAvatarOption {
  id: string;
  label: string;
  src: string;
  shirtColor: string;
  hairColor: string;
  roleTag?: string;
}

export const TUTOR_EDINA_AVATAR: EdvouraAvatarOption = {
  id: 'tutor-edina',
  label: 'Tutor Edina',
  src: '/images/avatars/tutor-edina.jpg',
  shirtColor: '#EA580C',
  hairColor: '#1E1B18',
  roleTag: 'Student Advisor & Faculty Guide',
};

export const EDVOURA_AVATARS: EdvouraAvatarOption[] = [
  TUTOR_EDINA_AVATAR,
  {
    id: 'avatar-female-glasses',
    label: 'Zara (Blue Headband)',
    src: '/images/avatars/avatar-female-glasses.jpg',
    shirtColor: '#1D4ED8',
    hairColor: '#0F172A',
  },
  {
    id: 'avatar-male-glasses',
    label: 'Daniel (Suspenders)',
    src: '/images/avatars/avatar-male-glasses.jpg',
    shirtColor: '#FB923C',
    hairColor: '#1E1B18',
  },
  {
    id: 'avatar-male-hoodie',
    label: 'Tomiwa (Blonde Curl)',
    src: '/images/avatars/avatar-male-hoodie.jpg',
    shirtColor: '#1E293B',
    hairColor: '#EAB308',
  },
  {
    id: 'avatar-boy-curly',
    label: 'Leo (Classic Hoodie)',
    src: '/images/avatars/avatar-boy-curly.jpg',
    shirtColor: '#0F172A',
    hairColor: '#451A03',
  },
  {
    id: 'avatar-mentor-tech',
    label: 'Kola (Tech Scholar)',
    src: '/images/avatars/avatar-mentor-tech.jpg',
    shirtColor: '#0284C7',
    hairColor: '#111827',
  },
  {
    id: 'avatar-girl-library',
    label: 'Amara (Library Scholar)',
    src: '/images/avatars/avatar-girl-library.jpg',
    shirtColor: '#78350F',
    hairColor: '#27170E',
  },
  {
    id: 'avatar-woman-red-glasses',
    label: 'Chidinma (Ruby Glasses)',
    src: '/images/avatars/avatar-woman-red-glasses.jpg',
    shirtColor: '#B91C1C',
    hairColor: '#0F172A',
  },
  {
    id: 'avatar-woman-afro-pearls',
    label: 'Adanna (Afro Crown)',
    src: '/images/avatars/avatar-woman-afro-pearls.jpg',
    shirtColor: '#D6D3D1',
    hairColor: '#09090B',
  },
  {
    id: 'avatar-woman-white',
    label: 'Maya (Bright Tee)',
    src: '/images/avatars/avatar-woman-white.jpg',
    shirtColor: '#F8FAFC',
    hairColor: '#18181B',
  },
  {
    id: 'avatar-woman-scarf',
    label: 'Ngozi (Cozy Scarf)',
    src: '/images/avatars/avatar-woman-scarf.jpg',
    shirtColor: '#475569',
    hairColor: '#18181B',
  },
];

export function getAvatarOptionBySrcOrId(value?: string | null): EdvouraAvatarOption | null {
  if (!value) return null;
  return EDVOURA_AVATARS.find((item) => item.id === value || item.src === value) ?? null;
}

const MALE_DEFAULT_AVATARS = [
  EDVOURA_AVATARS[5], // Kola (Tech Scholar)
  EDVOURA_AVATARS[2], // Daniel (Glasses)
  EDVOURA_AVATARS[3], // Tomiwa
  EDVOURA_AVATARS[4], // Leo
];

const FEMALE_DEFAULT_AVATARS = [
  EDVOURA_AVATARS[0], // Tutor Edina
  EDVOURA_AVATARS[1], // Zara
  EDVOURA_AVATARS[6], // Amara
  EDVOURA_AVATARS[7], // Chidinma
  EDVOURA_AVATARS[8], // Adanna
  EDVOURA_AVATARS[9], // Maya
  EDVOURA_AVATARS[10], // Ngozi
];

const COMMON_FEMALE_NAMES = new Set([
  'victoria', 'grace', 'mary', 'sarah', 'chidinma', 'adanna', 'zara', 'amara', 'maya', 'ngozi',
  'blessing', 'faith', 'joy', 'peace', 'favor', 'favour', 'esther', 'rebecca', 'ruth', 'rachel',
  'deborah', 'mercy', 'funke', 'nike', 'kemi', 'bisola', 'temi', 'shade', 'chioma', 'ifeoma',
  'ada', 'chiamaka', 'olivia', 'emma', 'sophia', 'amelia', 'isabella', 'chloe', 'aisha', 'fatima',
  'zainab', 'halima', 'amina', 'ebunoluwa', 'temiloluwa', 'anita', 'princess', 'abigail', 'hannah',
]);

const COMMON_MALE_NAMES = new Set([
  'adewale', 'james', 'john', 'david', 'samuel', 'daniel', 'danielz', 'peter', 'paul', 'tunde',
  'kola', 'leo', 'tomiwa', 'joseph', 'emmanuel', 'michael', 'matthew', 'joshua', 'caleb', 'ibrahim',
  'musa', 'yusuf', 'chinedu', 'uche', 'seun', 'femi', 'gbenga', 'bamidele', 'jedidiah', 'richard',
  'omoniyi', 'ahmed', 'mohammed', 'adam', 'benjamin', 'ethan', 'noah', 'liam', 'oliver',
]);

export function getDefaultAvatar(role: string, name?: string | null): EdvouraAvatarOption {
  const clean = (name || 'Edvoura').trim();
  const tokens = clean.toLowerCase().split(/\s+/);
  const hash = clean.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  // Check explicit given female names first so surname-first Nigerian names (e.g. "Adewale Victoria") resolve accurately
  const looksFemale = tokens.some((t) => COMMON_FEMALE_NAMES.has(t));
  const looksMale = !looksFemale && tokens.some((t) => COMMON_MALE_NAMES.has(t));

  if (role === 'tutor') {
    return looksMale ? MALE_DEFAULT_AVATARS[0] : TUTOR_EDINA_AVATAR;
  }
  if (role === 'parent') {
    if (looksMale) return MALE_DEFAULT_AVATARS[hash % MALE_DEFAULT_AVATARS.length];
    return EDVOURA_AVATARS[hash % EDVOURA_AVATARS.length];
  }
  if (looksMale) return MALE_DEFAULT_AVATARS[hash % MALE_DEFAULT_AVATARS.length];
  return FEMALE_DEFAULT_AVATARS[hash % FEMALE_DEFAULT_AVATARS.length];
}
