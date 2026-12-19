/**
 * Coastal Vault — premium personal-finance palette.
 * Cool porcelain surfaces + deep ink for trust, refined teal for Nemo,
 * champagne amber for money moments. Distinct from generic mint fintech.
 */
export const colors = {
  abyss: '#0F2438',
  abyssMid: '#163A45',
  abyssSoft: '#1C4A52',
  ink: '#12263A',
  teal: '#0E9F90',
  tealBright: '#5ED4C4',
  tealDeep: '#0B6E64',
  coral: '#C94C5C',
  coralSoft: '#F3D4D8',
  gold: '#C9A227',
  goldSoft: '#F3E6B8',
  sky: '#4A90A4',
  foam: '#F4FAF8',
  mist: '#D8EBE7',
  surface: 'rgba(255,255,255,0.88)',
  surfaceSolid: '#FFFFFF',
  white: '#FFFFFF',
  muted: '#5E7180',
  slate: '#2F4456',
  line: 'rgba(18,38,58,0.08)',
  danger: '#C94C5C',
  success: '#1F8A70',
  warning: '#C9892A',
  bg: '#EEF2F6',
  card: '#FFFFFF',
  // Gradients (day / deep)
  dayTop: '#E8EEF4',
  dayMid: '#F5F8FA',
  dayBot: '#E4F0ED',
  blobTeal: 'rgba(14,159,144,0.16)',
  blobAmber: 'rgba(201,162,39,0.14)',
  blobDeep: 'rgba(94,212,196,0.14)',
  blobDeepWarm: 'rgba(201,162,39,0.10)',
};

export const gradients = {
  primary: ['#5ED4C4', '#0E9F90', '#0B6E64'] as const,
  gold: ['#E8C95A', '#C9A227', '#A6841A'] as const,
  deep: ['#0F2438', '#163A45', '#1C4A52'] as const,
  day: ['#E8EEF4', '#F5F8FA', '#E4F0ED'] as const,
  hero: ['#12263A', '#0B6E64'] as const,
};

export const chartPalette = [
  '#0E9F90',
  '#C9A227',
  '#4A90A4',
  '#C94C5C',
  '#1F8A70',
  '#7B8C9E',
];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 14,
  md: 20,
  lg: 28,
  xl: 36,
  full: 999,
};

export const shadow = {
  soft: {
    shadowColor: '#12263A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  glow: {
    shadowColor: '#0E9F90',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  float: {
    shadowColor: '#12263A',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
};

export const expenseCategories = [
  'Housing',
  'Groceries',
  'Transportation',
  'Utilities',
  'Shopping',
  'Entertainment',
  'Subscriptions',
  'Healthcare',
  'Other',
];

export const goalOptions = [
  'Build savings',
  'Reduce unnecessary spending',
  'Manage monthly expenses',
  'Reduce debt',
  'Save for a major purchase',
  'Improve overall financial wellness',
];

export const challengeOptions = [
  'Difficulty saving money',
  'Spending more than planned',
  'Not knowing how to allocate a paycheck',
  'Difficulty managing expenses',
  'Not having a clear financial plan',
];
