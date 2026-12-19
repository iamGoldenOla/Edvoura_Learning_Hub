import type { ExamSyllabus } from '@/lib/edina/prompts/config';

export type SyllabusSpec = {
  code: ExamSyllabus;
  displayName: string;
  region: string;
  secondsPerQuestion: number;
  scoringRule: string;
  commandWords: string[];
  techniqueTip: string;
};

export const EXAM_SYLLABUS_SPECS: Record<ExamSyllabus, SyllabusSpec> = {
  WAEC: {
    code: 'WAEC',
    displayName: 'WAEC SSCE',
    region: 'NG',
    secondsPerQuestion: 60,
    scoringRule: 'Objective (Paper 1) + Theory/Essay mark-scheme step marks',
    commandWords: ['State', 'Explain', 'Calculate', 'Compare', 'Distinguish'],
    techniqueTip: 'Always show intermediate working for WAEC method marks; eliminate two wrong distractors before choosing.',
  },
  NECO: {
    code: 'NECO',
    displayName: 'NECO SSCE',
    region: 'NG',
    secondsPerQuestion: 60,
    scoringRule: 'NERDC-aligned objective + structured theory grading',
    commandWords: ['Define', 'List', 'Outline', 'Describe', 'Determine'],
    techniqueTip: 'Watch negative phrasing ("Which is NOT...") and match definitions to NERDC keywords.',
  },
  JAMB: {
    code: 'JAMB',
    displayName: 'JAMB UTME (CBT)',
    region: 'NG',
    secondsPerQuestion: 45,
    scoringRule: 'Fast-paced 4-subject CBT objective scoring (no partial credit)',
    commandWords: ['Evaluate', 'Simplify', 'Infer', 'Identify', 'Solve'],
    techniqueTip: 'Target 45 seconds max per question; flag slow calculations and return after securing quick conceptual marks.',
  },
  GCE: {
    code: 'GCE',
    displayName: 'GCE (Private Candidate)',
    region: 'NG',
    secondsPerQuestion: 65,
    scoringRule: 'Independent candidate syllabus-mapped objective & structured papers',
    commandWords: ['Account for', 'Justify', 'Evaluate', 'Examine'],
    techniqueTip: 'Read command words carefully: "State" needs concise facts while "Explain" requires cause-and-effect.',
  },
  SAT: {
    code: 'SAT',
    displayName: 'Digital SAT',
    region: 'US',
    secondsPerQuestion: 75,
    scoringRule: 'Adaptive Reading & Writing + Math module scoring (400–1600 scale)',
    commandWords: ['Which choice best', 'Most nearly means', 'Based on the text', 'Equivalent to'],
    techniqueTip: 'On SAT Reading, verify answers strictly from text evidence; on Math, plug in simple test values when stuck.',
  },
  IGCSE: {
    code: 'IGCSE',
    displayName: 'Cambridge IGCSE',
    region: 'UK',
    secondsPerQuestion: 70,
    scoringRule: 'Cambridge Core & Extended mark-scheme precision',
    commandWords: ['State', 'Describe', 'Explain', 'Suggest', 'Deduce'],
    techniqueTip: 'Cambridge mark schemes award 1 point per distinct idea; match the number of points to the marks shown.',
  },
};

export type DrillQuestionItem = {
  id: string;
  syllabus: ExamSyllabus;
  subject: string;
  topic: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  commandWord: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

export const SYLLABUS_FALLBACK_BANK: Record<ExamSyllabus, DrillQuestionItem[]> = {
  WAEC: [
    {
      id: 'waec-math-1',
      syllabus: 'WAEC',
      subject: 'Mathematics',
      topic: 'Indices & Algebra',
      questionText: 'Simplify 2^3 × 2^4 ÷ 2^2.',
      options: ['2^5', '2^9', '2^6', '2^10'],
      correctAnswer: '2^5',
      explanation: 'Add exponents when multiplying like bases (3 + 4 = 7) and subtract when dividing (7 - 2 = 5), giving 2^5.',
      commandWord: 'Simplify',
      difficulty: 'medium',
    },
    {
      id: 'waec-eng-1',
      syllabus: 'WAEC',
      subject: 'English Language',
      topic: 'Concord & Grammar',
      questionText: 'Neither the teacher nor the students ___ present at the morning briefing.',
      options: ['were', 'was', 'is', 'has been'],
      correctAnswer: 'were',
      explanation: 'With "neither...nor", the verb agrees with the nearer subject ("students", plural), so "were" is correct.',
      commandWord: 'Identify',
      difficulty: 'medium',
    },
    {
      id: 'waec-sci-1',
      syllabus: 'WAEC',
      subject: 'Biology',
      topic: 'Cell Transport (Osmosis)',
      questionText: 'Explain why a fresh yam strip placed in concentrated salt solution becomes flaccid.',
      options: [
        'Water moves out of the yam cells by osmosis into the stronger salt solution',
        'Salt crystals push the cell wall inward directly',
        'Water enters the cells until they burst',
        'Chlorophyll dissolves in salt water',
      ],
      correctAnswer: 'Water moves out of the yam cells by osmosis into the stronger salt solution',
      explanation: 'Osmosis moves water from higher water potential (inside cells) to lower water potential (concentrated salt solution).',
      commandWord: 'Explain',
      difficulty: 'medium',
    },
  ],
  NECO: [
    {
      id: 'neco-math-1',
      syllabus: 'NECO',
      subject: 'Mathematics',
      topic: 'Percentages & Profit',
      questionText: 'A trader buys a bag for ₦4,000 and sells it for ₦5,000. Calculate the percentage profit.',
      options: ['25%', '20%', '15%', '80%'],
      correctAnswer: '25%',
      explanation: 'Profit = ₦1,000. Percentage profit = (1000 / 4000) × 100% = 25% (always divide by cost price).',
      commandWord: 'Determine',
      difficulty: 'easy',
    },
    {
      id: 'neco-sci-1',
      syllabus: 'NECO',
      subject: 'Basic Science',
      topic: 'Photosynthesis',
      questionText: 'Which gas is released as a byproduct during photosynthesis in green leaves?',
      options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Methane'],
      correctAnswer: 'Oxygen',
      explanation: 'Plants absorb CO2 and water using sunlight and chlorophyll to produce glucose and release oxygen.',
      commandWord: 'State',
      difficulty: 'easy',
    },
  ],
  JAMB: [
    {
      id: 'jamb-math-1',
      syllabus: 'JAMB',
      subject: 'Mathematics',
      topic: 'Linear Equations',
      questionText: 'If 3x - 7 = 2x + 5, find the value of x.',
      options: ['12', '2', '-12', '6'],
      correctAnswer: '12',
      explanation: 'Subtract 2x from both sides (x - 7 = 5), then add 7 to both sides: x = 12.',
      commandWord: 'Solve',
      difficulty: 'easy',
    },
    {
      id: 'jamb-eng-1',
      syllabus: 'JAMB',
      subject: 'English Language',
      topic: 'Lexis & Structure',
      questionText: 'Choose the option nearest in meaning to "candid":',
      options: ['Frank', 'Secretive', 'Careless', 'Hostile'],
      correctAnswer: 'Frank',
      explanation: '"Candid" means truthful, straightforward, and frank.',
      commandWord: 'Identify',
      difficulty: 'medium',
    },
  ],
  GCE: [
    {
      id: 'gce-math-1',
      syllabus: 'GCE',
      subject: 'Mathematics',
      topic: 'Ratio & Proportion',
      questionText: 'Share ₦9,000 between Ada and Tunde in the ratio 2:3. How much does Tunde receive?',
      options: ['₦5,400', '₦3,600', '₦4,500', '₦6,000'],
      correctAnswer: '₦5,400',
      explanation: 'Total parts = 2 + 3 = 5. Tunde gets (3/5) × ₦9,000 = ₦5,400.',
      commandWord: 'Evaluate',
      difficulty: 'medium',
    },
  ],
  SAT: [
    {
      id: 'sat-math-1',
      syllabus: 'SAT',
      subject: 'Mathematics',
      topic: 'Linear Functions & Slope',
      questionText: 'In the linear equation y = 4x - 9, what is the value of y when x = 5?',
      options: ['11', '29', '-1', '14'],
      correctAnswer: '11',
      explanation: 'Substitute x = 5: y = 4(5) - 9 = 20 - 9 = 11.',
      commandWord: 'Equivalent to',
      difficulty: 'easy',
    },
    {
      id: 'sat-rw-1',
      syllabus: 'SAT',
      subject: 'Reading & Writing',
      topic: 'Transitions & Logic',
      questionText: 'The researchers expected the alloy to corrode quickly; ___, it remained intact after six months in saltwater. Which choice completes the text logically?',
      options: ['however', 'therefore', 'for instance', 'similarly'],
      correctAnswer: 'however',
      explanation: 'The second clause contrasts with the researchers’ expectation, requiring a contrast transition ("however").',
      commandWord: 'Which choice best',
      difficulty: 'medium',
    },
  ],
  IGCSE: [
    {
      id: 'igcse-math-1',
      syllabus: 'IGCSE',
      subject: 'Mathematics',
      topic: 'Fractions & Percentages',
      questionText: 'A jacket priced at £80 is reduced by 15% in a sale. Work out the sale price.',
      options: ['£68', '£65', '£72', '£12'],
      correctAnswer: '£68',
      explanation: '15% of £80 = 0.15 × 80 = £12. Sale price = £80 - £12 = £68.',
      commandWord: 'Deduce',
      difficulty: 'easy',
    },
  ],
};
