/**
 * ══════════════════════════════════════════════════════════════════════════════
 * EDVOURA CURRICULUM WORKSHEET GENERATOR ENGINE (TWINKL-TIER MULTI-ACTIVITY)
 * ══════════════════════════════════════════════════════════════════════════════
 * Features:
 * - Differentiated 3-Star Tiers (1-Star Emerging, 2-Star Expected, 3-Star Greater Depth)
 * - Multi-activity format: Worked Example ("How To Do It"), Boxed Word Banks,
 *   Draw-a-Line Matching Pairs, Column Math Grids, MCQs, Fill-in-the-Blanks,
 *   and Dashed Phonics/Handwriting Trace Guides for Early Years & Adult Literacy
 * - Global real-world contexts (default USD / global names, configurable currency)
 * - Full step-by-step Teacher Marking & Answer Key
 */

export type WorksheetDiagramKind =
  | 'fractions'
  | 'place_value'
  | 'food_chain'
  | 'parts_of_speech'
  | 'geometry'
  | 'phonics_tiles';

export interface WorksheetQuestion {
  number: number;
  question: string;
  questionType?: 'mcq' | 'fill_blank' | 'column_math' | 'short_answer' | 'trace';
  badge?: string;
  columnFormat?: {
    topNumber: string;
    bottomNumber: string;
    operator: string;
  };
  hint?: string;
  answerSpaceLines: number;
  options?: string[];
  answer: string;
  studentAnswer?: string;
}

export interface GeneratedWorksheet {
  title: string;
  subject: string;
  grade: string;
  starLevel?: 1 | 2 | 3;
  starLabel?: string;
  learningObjective?: string;
  instructions: string;
  workedExample?: {
    title: string;
    steps: string[];
    tip: string;
  };
  wordBank?: string[];
  matchingPairs?: Array<{ left: string; right: string }>;
  diagramKind?: WorksheetDiagramKind | null;
  handwritingLines?: boolean;
  questions: WorksheetQuestion[];
  bonusChallenge?: string;
  answerKey: string[];
}

export interface GeneratorParams {
  topic: string;
  subject: string;
  gradeLevel: string;
  difficulty: 'Foundation' | 'Standard' | 'Advanced';
  questionCount: number;
  pupilName?: string;
  currencySymbol?: '$' | '£' | 'NGN ';
  activityStyle?: 'mixed' | 'column_math' | 'phonics_trace' | 'comprehension';
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const GLOBAL_SCHOLARS = [
  'Maya',
  'Kenji',
  'Zara',
  'Liam',
  'Amara',
  'Tariq',
  'Sofia',
  'Chidi',
  'Hana',
  'Daniel',
];

function extractGradeNum(gradeLevel: string): number {
  const m = /(\d+)/.exec(gradeLevel);
  if (m) return Number(m[1]);
  if (/adult\s*literacy|nursery|early/i.test(gradeLevel)) return 1;
  return 5;
}

function starMetaForDifficulty(difficulty: GeneratorParams['difficulty']): {
  starLevel: 1 | 2 | 3;
  starLabel: string;
} {
  if (difficulty === 'Foundation') return { starLevel: 1, starLabel: '★ Emerging · Foundation' };
  if (difficulty === 'Advanced') return { starLevel: 3, starLabel: '★★★ Greater Depth · Challenge' };
  return { starLevel: 2, starLabel: '★★ Expected · Core Standard' };
}

export function generateCurriculumWorksheet(params: GeneratorParams): GeneratedWorksheet {
  const {
    topic,
    subject,
    gradeLevel,
    difficulty,
    questionCount,
    pupilName,
    currencySymbol = '$',
    activityStyle = 'mixed',
  } = params;
  const name =
    pupilName && pupilName !== 'Pupil' && !pupilName.includes('@')
      ? pupilName.split(' ')[0]
      : randPick(GLOBAL_SCHOLARS);
  const cleanTopic = topic.trim() || `${subject} Practice`;
  const normalizedTopic = cleanTopic.toLowerCase();
  const normalizedSubj = (subject || '').toLowerCase();
  const gradeNum = extractGradeNum(gradeLevel);
  const isEarlyYears = gradeNum <= 3 || /adult\s*literacy/i.test(gradeLevel);
  const { starLevel, starLabel } = starMetaForDifficulty(difficulty);

  const questions: WorksheetQuestion[] = [];
  const answerKey: string[] = [];

  // =========================================================================
  // 1. MATHEMATICS (Subtraction, Addition, Multiplication, Division, Fractions)
  // =========================================================================
  if (
    normalizedSubj.includes('math') ||
    /\b(multipli|fraction|divis|subtract|minus|take\s*away|addition|add|decimal|percent|algebra|geometry|area|perimeter|time|place\s*value)\b/i.test(
      normalizedTopic
    )
  ) {
    // A. Subtraction & Regrouping
    if (/\b(subtract|minus|take\s*away|borrow|regroup)\b/i.test(normalizedTopic)) {
      const drillCount = Math.ceil(questionCount / 2);
      const wordCount = questionCount - drillCount;

      for (let i = 0; i < drillCount; i++) {
        let top = 0;
        let bot = 0;
        if (difficulty === 'Foundation' || isEarlyYears) {
          top = randInt(16, 48);
          bot = randInt(5, top - 4);
        } else if (difficulty === 'Advanced') {
          top = randInt(420, 960);
          bot = randInt(135, top - 85);
        } else {
          top = randInt(52, 185);
          bot = randInt(14, Math.min(89, top - 12));
        }
        const diff = top - bot;
        const qNum = i + 1;
        questions.push({
          number: qNum,
          questionType: 'column_math',
          badge: 'Column Drill',
          question: `Subtract ${bot} from ${top}. Line up the Ones and Tens carefully and trade 1 Ten when needed.`,
          columnFormat: {
            topNumber: top.toLocaleString(),
            bottomNumber: bot.toLocaleString(),
            operator: '-',
          },
          hint: `Check the Ones digit first. If the top digit is smaller than the bottom digit, trade 1 Ten into 10 Ones. Verify with ${diff} + ${bot} = ${top}.`,
          answerSpaceLines: 3,
          answer: `${diff} (Check: ${diff} + ${bot} = ${top})`,
        });
        answerKey.push(`Q${qNum}: ${top} - ${bot} = ${diff}`);
      }

      const wordItems: Array<() => { q: string; opts?: string[]; ans: string; hint: string }> = [
        () => {
          const total = isEarlyYears ? randInt(14, 24) : randInt(45, 95);
          const taken = isEarlyYears ? randInt(4, 9) : randInt(15, 34);
          const ans = total - taken;
          return {
            q: `${name}'s school library shelf holds ${total} science books. Classmates borrow ${taken} books for weekend reading. How many books remain on the shelf?`,
            opts: [`${ans}`, `${ans + 2}`, `${ans - 1}`, `${total + taken}`],
            ans: `${ans} books (${total} - ${taken} = ${ans})`,
            hint: `Take away the borrowed books (${taken}) from the starting total (${total}).`,
          };
        },
        () => {
          const budget = isEarlyYears ? 20 : randInt(50, 100);
          const spent = isEarlyYears ? randInt(6, 13) : randInt(18, 42);
          const ans = budget - spent;
          return {
            q: `${name} goes to a market with ${currencySymbol}${budget} and buys healthy snacks and notebooks costing ${currencySymbol}${spent}. How much change should ${name} receive?`,
            opts: [
              `${currencySymbol}${ans}`,
              `${currencySymbol}${ans + 5}`,
              `${currencySymbol}${Math.max(1, ans - 4)}`,
              `${currencySymbol}${budget + spent}`,
            ],
            ans: `${currencySymbol}${ans} (${currencySymbol}${budget} - ${currencySymbol}${spent} = ${currencySymbol}${ans})`,
            hint: `Subtract the amount spent (${currencySymbol}${spent}) from ${currencySymbol}${budget}.`,
          };
        },
        () => {
          const goal = isEarlyYears ? 30 : randInt(120, 240);
          const done = isEarlyYears ? randInt(12, 22) : randInt(45, 98);
          const ans = goal - done;
          return {
            q: `A bicycle club plans a ${goal}-kilometre charity ride. By midday, riders have completed ${done} kilometres. How many kilometres are still left to ride?`,
            ans: `${ans} km (${goal} - ${done} = ${ans})`,
            hint: `Find the difference between the goal (${goal}) and distance covered (${done}).`,
          };
        },
      ];

      for (let j = 0; j < wordCount; j++) {
        const w = wordItems[j % wordItems.length]();
        const qNum = drillCount + j + 1;
        questions.push({
          number: qNum,
          questionType: w.opts ? 'mcq' : 'short_answer',
          badge: w.opts ? 'Quick Check' : 'Word Problem',
          question: w.q,
          options: w.opts,
          hint: w.hint,
          answerSpaceLines: w.opts ? 1 : 3,
          answer: w.ans,
        });
        answerKey.push(`Q${qNum}: ${w.ans}`);
      }

      return {
        title: `${cleanTopic} · Guided Practice Worksheet`,
        subject: 'Mathematics',
        grade: gradeLevel,
        starLevel,
        starLabel,
        learningObjective: `I can subtract whole numbers accurately across place-value columns and check my answer using addition.`,
        instructions: 'Start with the worked example below. Show every regrouping mark clearly, then test your answer backwards with addition!',
        workedExample: {
          title: isEarlyYears ? 'How To Subtract 23 - 8' : 'How To Regroup Across Columns (54 - 27)',
          steps: isEarlyYears
            ? [
                'Start at 23 and count back 3 ones to reach the friendly ten (20).',
                'You still have 5 more ones left to subtract from 20 -> 20 - 5 = 15.',
                'Quick Check: 15 + 8 = 23!',
              ]
            : [
                'Look at the Ones column: 4 is smaller than 7, so trade 1 Ten from the 5 Tens -> Tens drops to 4, Ones rises to 14.',
                'Subtract Ones: 14 - 7 = 7. Subtract Tens: 4 - 2 = 2.',
                'Combine columns: 27. Reverse Check: 27 + 27 = 54!',
              ],
          tip: 'Never flip the digits bottom-minus-top! Always trade 1 bundle from the left column.',
        },
        diagramKind: 'place_value',
        handwritingLines: isEarlyYears,
        matchingPairs: [
          { left: '40 - 15', right: '25' },
          { left: '54 - 27', right: '27' },
          { left: '100 - 35', right: '65' },
          { left: '19 - 7', right: '12' },
        ],
        questions,
        bonusChallenge: isEarlyYears
          ? 'Bonus Challenge: Think of two numbers whose difference is 9 (for example: 15 - 6 = 9). Write one of your own!'
          : 'Bonus Brain Stretcher: A train departs with 185 passengers. At Station A, 48 get off and 29 get on. How many passengers remain on board? (Answer: 166 passengers)',
        answerKey,
      };
    }

    // B. Multiplication & Column Drills
    if (normalizedTopic.includes('multipli') || normalizedTopic.includes('product') || normalizedTopic.includes('times')) {
      const calcCount = Math.ceil(questionCount / 2);
      const wordCount = questionCount - calcCount;

      for (let i = 0; i < calcCount; i++) {
        let num1 = 0;
        let num2 = 0;
        if (difficulty === 'Foundation' || isEarlyYears) {
          num1 = randInt(12, 45);
          num2 = randInt(2, 9);
        } else if (difficulty === 'Advanced') {
          num1 = randInt(350, 980);
          num2 = randInt(35, 88);
        } else {
          num1 = randInt(125, 650);
          num2 = randInt(16, 45);
        }

        const product = num1 * num2;
        const qNum = i + 1;
        questions.push({
          number: qNum,
          questionType: 'column_math',
          badge: 'Column Drill',
          question: `Calculate ${num1.toLocaleString()} x ${num2}. Show your column multiplication steps clearly.`,
          columnFormat: {
            topNumber: num1.toLocaleString(),
            bottomNumber: num2.toString(),
            operator: 'x',
          },
          hint: `Multiply by the units digit first (${num1} x ${num2 % 10}), then the tens digit (${num1} x ${Math.floor(num2 / 10) * 10}), then add.`,
          answerSpaceLines: 4,
          answer: `${product.toLocaleString()}`,
        });
        answerKey.push(`Q${qNum}: ${num1} x ${num2} = ${product.toLocaleString()}`);
      }

      const wordTemplates = [
        () => {
          const boxes = isEarlyYears ? randInt(3, 8) : randInt(15, 38);
          const perBox = isEarlyYears ? randInt(4, 10) : randInt(24, 60);
          const total = boxes * perBox;
          return {
            q: `A school ordered ${boxes} boxes of reading notebooks. Each box contains ${perBox} notebooks. How many notebooks arrived in total?`,
            hint: `Multiply boxes (${boxes}) by books per box (${perBox}).`,
            ans: `${total.toLocaleString()} notebooks (${boxes} x ${perBox} = ${total.toLocaleString()})`,
          };
        },
        () => {
          const weeks = isEarlyYears ? randInt(3, 7) : randInt(12, 26);
          const weekly = isEarlyYears ? randInt(5, 12) : randInt(25, 95);
          const total = weeks * weekly;
          return {
            q: `${name} saves ${currencySymbol}${weekly} every week toward a robotics kit. How much will ${name} save after ${weeks} weeks?`,
            hint: `Total = weekly amount (${currencySymbol}${weekly}) x weeks (${weeks}).`,
            ans: `${currencySymbol}${total.toLocaleString()} (${currencySymbol}${weekly} x ${weeks})`,
          };
        },
        () => {
          const rows = randInt(14, 32);
          const seats = randInt(18, 42);
          const total = rows * seats;
          return {
            q: `A school auditorium has ${rows} rows with ${seats} seats in each row. How many scholars can sit altogether?`,
            hint: `Capacity = ${rows} x ${seats}.`,
            ans: `${total.toLocaleString()} seats`,
          };
        },
      ];

      for (let j = 0; j < wordCount; j++) {
        const template = wordTemplates[j % wordTemplates.length]();
        const qNum = calcCount + j + 1;
        questions.push({
          number: qNum,
          questionType: 'short_answer',
          badge: 'Word Problem',
          question: template.q,
          hint: template.hint,
          answerSpaceLines: 4,
          answer: template.ans,
        });
        answerKey.push(`Q${qNum}: ${template.ans}`);
      }

      return {
        title: `${cleanTopic} · Multiplication Studio Sheet`,
        subject: 'Mathematics',
        grade: gradeLevel,
        starLevel,
        starLabel,
        learningObjective: `I can multiply multi-digit numbers accurately and solve equal-group real-world problems.`,
        instructions: 'Review the worked steps below, then line up place values carefully in every grid.',
        workedExample: {
          title: 'How To Multiply 24 x 13',
          steps: [
            'Multiply 24 by the 3 Ones -> 72.',
            'Multiply 24 by 1 Ten (10) -> 240 (always place the placeholder zero!).',
            'Add both partial products: 72 + 240 = 312.',
          ],
          tip: 'Never forget the zero placeholder in the second row when multiplying by Tens!',
        },
        diagramKind: 'place_value',
        questions,
        bonusChallenge: `Bonus Challenge: A farmer plants 28 rows of corn with 45 seeds in each row. How many seeds did the farmer plant? (Answer: 1,260 seeds)`,
        answerKey,
      };
    }

    // C. Fractions & Decimals
    if (normalizedTopic.includes('fraction') || normalizedTopic.includes('decimal') || normalizedTopic.includes('percent')) {
      const fractionBank: Array<{
        q: string;
        ans: string;
        hint: string;
        opts?: string[];
      }> = isEarlyYears
        ? [
            { q: `A pizza is cut into 4 equal slices and Zara eats 1 slice. What fraction of the pizza did Zara eat?`, opts: ['1/4', '1/2', '3/4', '4/1'], ans: '1/4', hint: 'Top = slices eaten (1), Bottom = total equal slices (4).' },
            { q: `Look at a bar split into 2 equal halves. How many halves make 1 whole?`, opts: ['2', '1', '4', '3'], ans: '2', hint: '2 out of 2 equal parts (2/2) = 1 whole.' },
            { q: `Which fraction is equivalent to 1/2?`, opts: ['2/4', '1/4', '3/4', '2/3'], ans: '2/4', hint: 'Shade 2 out of 4 equal parts — it covers exactly half!' },
            { q: `Compute 1/4 + 2/4 = ?`, opts: ['3/4', '3/8', '1/4', '4/4'], ans: '3/4', hint: 'Keep the bottom number (4) and add the top numbers (1 + 2).' },
            { q: `Find 1/2 of 12 marbles.`, ans: `6 marbles (12 ÷ 2 = 6)`, hint: 'Split 12 evenly into 2 groups.' },
            { q: `Maya colours 3 out of 5 equal squares on her grid. Write the uncoloured fraction too!`, ans: `3/5 coloured; 2/5 uncoloured`, hint: '5/5 total minus 3/5 coloured = 2/5.' },
          ]
        : [
            { q: `Calculate: 2/5 + 1/3. Give your answer as a single fraction.`, opts: ['11/15', '3/8', '7/15', '2/8'], ans: `11/15`, hint: 'Lowest common denominator of 5 and 3 is 15 (6/15 + 5/15).' },
            { q: `Calculate: 3/4 - 2/7. Show your common denominator working.`, ans: `13/28 (21/28 - 8/28 = 13/28)`, hint: 'Convert both fractions to 28ths.' },
            { q: `Find 3/8 of ${currencySymbol}240. Show step-by-step division and multiplication.`, ans: `${currencySymbol}90 (${currencySymbol}240 ÷ 8 = ${currencySymbol}30; ${currencySymbol}30 x 3 = ${currencySymbol}90)`, hint: 'Divide by denominator (8), then multiply by numerator (3).' },
            { q: `Convert 7/20 into both a decimal and a percentage.`, opts: ['0.35 and 35%', '0.70 and 70%', '0.07 and 7%', '0.35 and 3.5%'], ans: `0.35 and 35%`, hint: 'Multiply top and bottom by 5 so the denominator is 100.' },
            { q: `${name} has 4 1/2 metres of ribbon and cuts 1 3/4 metres for an art model. How much ribbon remains?`, ans: `2 3/4 metres`, hint: 'Rewrite 4 1/2 as 4 2/4 = 3 6/4, then subtract 1 3/4.' },
            { q: `In a class of 30 scholars, 2/5 walk and 1/3 cycle. How many travel by bus?`, ans: `8 scholars (Walk: 12, Cycle: 10; Remainder: 30 - 22 = 8)`, hint: 'Find 2/5 of 30 and 1/3 of 30 first.' },
          ];

      for (let i = 0; i < Math.min(questionCount, fractionBank.length); i++) {
        const item = fractionBank[i];
        const qNum = i + 1;
        questions.push({
          number: qNum,
          questionType: item.opts ? 'mcq' : 'short_answer',
          badge: item.opts ? 'Fraction Check' : 'Worked Problem',
          question: item.q,
          options: item.opts,
          hint: item.hint,
          answerSpaceLines: item.opts ? 1 : 3,
          answer: item.ans,
        });
        answerKey.push(`Q${qNum}: ${item.ans}`);
      }

      return {
        title: `${cleanTopic} · Fractions & Equivalence Lab`,
        subject: 'Mathematics',
        grade: gradeLevel,
        starLevel,
        starLabel,
        learningObjective: `I can identify equivalent fractions, match denominators before adding or subtracting, and find fractions of amounts.`,
        instructions: 'Inspect the fraction bar diagram and worked rule before answering each question.',
        workedExample: {
          title: 'How To Add Unlike Fractions (1/2 + 1/4)',
          steps: [
            'Never add bottom numbers straight across! Slice sizes must match first.',
            'Convert 1/2 into quarters -> 2/4.',
            'Add the numerators over the same denominator: 2/4 + 1/4 = 3/4.',
          ],
          tip: 'Think of pizza slices: 1 half pizza + 1 quarter slice = 3 quarter slices (3/4)!',
        },
        diagramKind: 'fractions',
        wordBank: ['Numerator', 'Denominator', 'Equivalent', 'Whole', 'Simplify'],
        matchingPairs: [
          { left: '1/2', right: '50% (0.5)' },
          { left: '1/4', right: '25% (0.25)' },
          { left: '3/4', right: '75% (0.75)' },
          { left: '1/5', right: '20% (0.2)' },
        ],
        questions,
        bonusChallenge: `Bonus Challenge: Explain in one sentence why 1/2 of a large watermelon is larger than 1/2 of an apple even though both fractions equal 1/2.`,
        answerKey,
      };
    }

    // D. General Mathematics Mix
    const generalMath = [
      { q: `Solve: 548 + 389. Show your column addition with carrying.`, ans: `937`, badge: 'Addition', opts: undefined },
      { q: `Calculate: 800 - 347. Show your regrouping across zeros.`, ans: `453`, badge: 'Subtraction', opts: ['453', '543', '463', '553'] },
      { q: `A train departs at 09:45 and arrives at 12:20. How long was the journey?`, ans: `2 hours 35 minutes`, badge: 'Time', opts: ['2 hours 35 minutes', '3 hours 25 minutes', '2 hours 25 minutes', '1 hour 45 minutes'] },
      { q: `A rectangular courtyard is 24m long and 15m wide. Calculate: (a) Perimeter (b) Area.`, ans: `Perimeter = 78m; Area = 360m²`, badge: 'Geometry', opts: undefined },
      { q: `${name} bought 4 books at ${currencySymbol}7.50 each and a pen case for ${currencySymbol}4.25. Change from ${currencySymbol}50?`, ans: `${currencySymbol}15.75`, badge: 'Money', opts: undefined },
      { q: `Find x in the equation: 3x + 14 = 41.`, ans: `x = 9`, badge: 'Algebra', opts: ['x = 9', 'x = 7', 'x = 11', 'x = 8'] },
    ];
    for (let i = 0; i < Math.min(questionCount, generalMath.length); i++) {
      const item = generalMath[i];
      const qNum = i + 1;
      questions.push({
        number: qNum,
        questionType: item.opts ? 'mcq' : 'short_answer',
        badge: item.badge,
        question: item.q,
        options: item.opts,
        answerSpaceLines: item.opts ? 1 : 3,
        answer: item.ans,
      });
      answerKey.push(`Q${qNum}: ${item.ans}`);
    }

    return {
      title: `${cleanTopic} · Mixed Mastery Sheet`,
      subject: 'Mathematics',
      grade: gradeLevel,
      starLevel,
      starLabel,
      learningObjective: `I can apply core arithmetic, geometry, and problem-solving rules accurately.`,
      instructions: 'Read every problem carefully. Circle multiple-choice options or show full written steps.',
      workedExample: {
        title: '3-Step Word Problem Method',
        steps: [
          'Underline the key numbers and question target.',
          'Choose the matching operation (+, -, x, ÷).',
          'Check if your final number makes everyday sense with units.',
        ],
        tip: 'Always include units (m, km, minutes, or currency) in your final answer.',
      },
      diagramKind: 'geometry',
      questions,
      bonusChallenge: `Bonus Challenge: Create a 2-step money story using items around your desk that equals ${currencySymbol}25 exactly.`,
      answerKey,
    };
  }

  // =========================================================================
  // 2. PHONICS, EARLY READING & WORD FORMATION (Grades 1–3 & Adult Literacy)
  // =========================================================================
  if (
    activityStyle === 'phonics_trace' ||
    /\b(phonic|vowel|digraph|blend|alphabet|syllable|spelling|word\s*formation|2\s*letter|3\s*letter)\b/i.test(
      normalizedTopic
    )
  ) {
    const phonicsQs: Array<{
      q: string;
      ans: string;
      opts?: string[];
      type: WorksheetQuestion['questionType'];
      badge: string;
    }> = [
      {
        type: 'mcq',
        badge: 'Sound Match',
        q: `Blend these 2-letter sounds together: /b/ + /a/ + /t/. Which real word do you hear?`,
        opts: ['bat', 'bit', 'but', 'pat'],
        ans: 'bat',
      },
      {
        type: 'fill_blank',
        badge: 'Word Builder',
        q: `Use the Word Bank to fill the missing vowel digraph ("ea" or "oa"):\n(a) r ___ d (to look at words in a book)\n(b) b ___ t (a vessel on water)`,
        ans: '(a) read (ea); (b) boat (oa)',
      },
      {
        type: 'trace',
        badge: 'Trace & Write',
        q: `Read aloud slowly and trace/copy neatly three times on the guide lines:\n"SUN"   •   "BAG"   •   "STAR"`,
        ans: 'SUN, BAG, STAR written cleanly on guide lines.',
      },
      {
        type: 'mcq',
        badge: 'Syllable Count',
        q: `Clap out the syllables in the word "BAS-KET-BALL". How many syllables are there?`,
        opts: ['3 syllables', '2 syllables', '1 syllable', '4 syllables'],
        ans: '3 syllables',
      },
      {
        type: 'fill_blank',
        badge: 'Sentence Read',
        q: `Complete the sentence using a word from the Word Bank:\n"${name} opened a bright yellow __________ to read today."`,
        ans: 'book',
      },
      {
        type: 'short_answer',
        badge: 'Real-Life Read',
        q: `Write one short 4-word sentence using a 3-letter word like "mat", "pen", or "cup".`,
        ans: 'Example: "My pen is blue."',
      },
    ];

    for (let i = 0; i < Math.min(questionCount, phonicsQs.length); i++) {
      const p = phonicsQs[i];
      questions.push({
        number: i + 1,
        questionType: p.type,
        badge: p.badge,
        question: p.q,
        options: p.opts,
        answerSpaceLines: p.type === 'trace' ? 3 : p.opts ? 1 : 2,
        answer: p.ans,
      });
      answerKey.push(`Q${i + 1}: ${p.ans}`);
    }

    return {
      title: `${cleanTopic} · Phonics & Word Building Studio`,
      subject: 'English & Phonics',
      grade: gradeLevel,
      starLevel,
      starLabel,
      learningObjective: `I can blend 2-letter and 3-letter sounds smoothly to read, spell, and write everyday words.`,
      instructions: 'Say each letter sound aloud before blending them together smoothly from left to right.',
      workedExample: {
        title: 'How To Blend Sounds: S - T - A - R',
        steps: [
          'Sound each letter clearly: /s/ · /t/ · /ah/ · /r/.',
          'Slide the first two sounds together: "st-".',
          'Blend all the way through -> STAR!',
        ],
        tip: 'Point under each letter with your finger as you voice the sound slowly.',
      },
      diagramKind: 'phonics_tiles',
      handwritingLines: true,
      wordBank: ['read', 'boat', 'book', 'star', 'mat', 'sun'],
      matchingPairs: [
        { left: 'b + ag', right: 'BAG' },
        { left: 'c + up', right: 'CUP' },
        { left: 'p + en', right: 'PEN' },
        { left: 's + un', right: 'SUN' },
      ],
      questions,
      bonusChallenge: `Bonus Reading Win: Read a shop sign, recipe label, or book cover near you and write down two 3-letter words you spotted!`,
      answerKey,
    };
  }

  // =========================================================================
  // 3. ENGLISH, GRAMMAR & NOUNS / COMPREHENSION
  // =========================================================================
  if (
    normalizedSubj.includes('english') ||
    normalizedSubj.includes('literacy') ||
    normalizedTopic.includes('noun') ||
    normalizedTopic.includes('verb') ||
    normalizedTopic.includes('grammar') ||
    normalizedTopic.includes('comprehension')
  ) {
    const englishQuestions: Array<{
      badge: string;
      q: string;
      ans: string;
      opts?: string[];
      type: WorksheetQuestion['questionType'];
    }> = [
      {
        type: 'mcq',
        badge: 'Spot the Noun',
        q: `Which word in this sentence is an ABSTRACT NOUN (an idea you cannot touch)?\n"Her honesty helped the whole team win fairly."`,
        opts: ['honesty', 'team', 'helped', 'whole'],
        ans: 'honesty',
      },
      {
        type: 'fill_blank',
        badge: 'Word Bank Cloze',
        q: `Fill in the missing Proper Nouns (remember Capital Letters!):\n"Last Tuesday, ________ travelled to ________ for the International Robotics Fair."`,
        ans: `Example: "${name} travelled to London / Tokyo..." (Capitalize specific names and cities!)`,
      },
      {
        type: 'mcq',
        badge: 'Word Job Check',
        q: `In the sentence "Swimming strengthens your lungs," what grammar job is "Swimming" doing?`,
        opts: ['Noun (Gerund naming the activity)', 'Adjective', 'Preposition', 'Pronoun'],
        ans: 'Noun (Gerund naming the activity)',
      },
      {
        type: 'short_answer',
        badge: 'Punctuation Fix',
        q: `Rewrite with accurate quotation marks and capitals:\n"${name.toLowerCase()} asked did you finish reading the science book"`,
        ans: `${name} asked, "Did you finish reading the science book?"`,
      },
      {
        type: 'short_answer',
        badge: 'Prefix Builder',
        q: `Add 'un-', 'dis-', or 'mis-' to form opposites:\n(a) agree -> ________   (b) lead -> ________   (c) fair -> ________`,
        ans: `(a) disagree; (b) mislead; (c) unfair.`,
      },
      {
        type: 'short_answer',
        badge: 'Sentence Craft',
        q: `Write one vivid sentence containing at least 1 Proper Noun, 1 Common Noun, and 1 strong Action Verb.`,
        ans: `Example: "${name} sketched a glowing volcano in Tokyo."`,
      },
    ];

    for (let i = 0; i < Math.min(questionCount, englishQuestions.length); i++) {
      const item = englishQuestions[i];
      questions.push({
        number: i + 1,
        questionType: item.type,
        badge: item.badge,
        question: item.q,
        options: item.opts,
        answerSpaceLines: item.opts ? 1 : 3,
        answer: item.ans,
      });
      answerKey.push(`Q${i + 1}: ${item.ans}`);
    }

    return {
      title: `${cleanTopic} · Grammar & Language Studio`,
      subject: 'English Studies',
      grade: gradeLevel,
      starLevel,
      starLabel,
      learningObjective: `I can classify naming words accurately, apply proper capitalization, and craft vivid sentences.`,
      instructions: 'Check the visual Noun Map and Word Bank before filling blanks or circling options.',
      workedExample: {
        title: 'How To Test Any Word in a Sentence',
        steps: [
          'Ask: Is this word naming a Person, Place, Animal, Thing, or Idea? -> Noun.',
          'Check capitalization: Specific names (London, Maya, Monday) are Proper Nouns.',
          'Check if it names an activity (-ing subject like "Reading builds skill") -> Gerund Noun.',
        ],
        tip: 'Always judge a word by the exact job it performs inside the sentence!',
      },
      diagramKind: 'parts_of_speech',
      handwritingLines: isEarlyYears,
      wordBank: ['London', 'Maya', 'Courage', 'Library', 'Notebook', 'Eagle'],
      matchingPairs: [
        { left: 'Person / Title', right: 'Doctor / Scholar' },
        { left: 'Proper Place', right: 'Tokyo / Toronto' },
        { left: 'Concrete Thing', right: 'Compass / Book' },
        { left: 'Abstract Idea', right: 'Courage / Wisdom' },
      ],
      questions,
      bonusChallenge: `Bonus Language Quest: Use "PERSEVERANCE" (an abstract noun) in a sentence encouraging a classmate.`,
      answerKey,
    };
  }

  // =========================================================================
  // 4. SCIENCE, ECOSYSTEMS & HABITATS
  // =========================================================================
  if (
    normalizedSubj.includes('science') ||
    normalizedSubj.includes('biology') ||
    /\b(ecosystem|habitat|food\s*chain|photosynthesis|matter|force|electric|planet)\b/i.test(
      normalizedTopic
    )
  ) {
    const isEco = /\b(ecosystem|habitat|food\s*chain|biome)\b/i.test(normalizedTopic);
    const sciBank: Array<{
      badge: string;
      q: string;
      ans: string;
      opts?: string[];
      type: WorksheetQuestion['questionType'];
    }> = isEco
      ? [
          {
            type: 'mcq',
            badge: 'Food Chain Role',
            badge2: '',
            q: `Why are green plants and algae called PRODUCERS in an ecosystem?`,
            opts: [
              'They convert sunlight into food energy through photosynthesis',
              'They hunt smaller insects for protein',
              'They break down fallen dead leaves into minerals',
              'They sleep during winter months',
            ],
            ans: 'They convert sunlight into food energy through photosynthesis',
          } as never,
          {
            type: 'mcq',
            badge: 'Abiotic Check',
            q: `Which group lists ONLY abiotic (non-living) factors inside a desert or pond ecosystem?`,
            opts: [
              'Sunlight, water, temperature, and mineral soil',
              'Cacti, snakes, sunlight, and sand',
              'Earthworms, bacteria, fungi, and roots',
              'Frogs, lily pads, tadpoles, and air',
            ],
            ans: 'Sunlight, water, temperature, and mineral soil',
          },
          {
            type: 'fill_blank',
            badge: 'Word Bank Cloze',
            q: `Complete the sentence using words from the Word Bank:\n"A pond is a frog's natural __________, while fungi and earthworms act as __________ that recycle nutrients into soil."`,
            ans: `habitat; decomposers`,
          },
          {
            type: 'short_answer',
            badge: 'Energy Flow',
            q: `Draw or write a 4-step Food Chain starting with Sunlight / Grass and ending with a Decomposer. Explain what the arrows show.`,
            ans: `Grass (Producer) -> Grasshopper (Herbivore) -> Frog (Carnivore) -> Mushroom (Decomposer). Arrows show the direction energy flows.`,
          },
          {
            type: 'short_answer',
            badge: 'Ecosystem Reasoning',
            q: `Predict what happens to pond fish if fertilizers wash into the water and trigger thick surface algae growth blocking sunlight.`,
            ans: `Underwater plants cannot photosynthesize, oxygen levels drop, and fish populations decline.`,
          },
        ]
      : [
          {
            type: 'mcq',
            badge: 'States of Matter',
            q: `In which state of matter are particles closely packed together in a fixed vibrating pattern?`,
            opts: ['Solid', 'Liquid', 'Gas', 'Plasma'],
            ans: 'Solid',
          },
          {
            type: 'mcq',
            badge: 'Forces & Motion',
            q: `Why do rubber-soled trainers grip concrete better than smooth ice?`,
            opts: [
              'Higher friction between rubber and rough concrete',
              'Zero gravity on concrete',
              'Magnetic pull inside concrete',
              'Ice pushes air upwards',
            ],
            ans: 'Higher friction between rubber and rough concrete',
          },
          {
            type: 'fill_blank',
            badge: 'Plant Science',
            q: `Fill the blank: Green leaves contain __________, which absorbs sunlight energy to make glucose and release __________ gas.`,
            ans: `chlorophyll; oxygen`,
          },
          {
            type: 'short_answer',
            badge: 'Circuits',
            q: `Explain the role of (a) the battery and (b) a closed switch in a simple series circuit.`,
            ans: `(a) Battery supplies electrical energy/push; (b) Closed switch completes the path so current flows continuously.`,
          },
          {
            type: 'short_answer',
            badge: 'Inquiry Lab',
            q: `Give one everyday example of evaporation at home and explain why warm wind speeds it up.`,
            ans: `Drying wet laundry outdoors; warm moving air increases particle escape from the liquid surface.`,
          },
        ];

    for (let i = 0; i < Math.min(questionCount, sciBank.length); i++) {
      const s = sciBank[i];
      questions.push({
        number: i + 1,
        questionType: s.type,
        badge: s.badge,
        question: s.q,
        options: s.opts,
        answerSpaceLines: s.opts ? 1 : 3,
        answer: s.ans,
      });
      answerKey.push(`Q${i + 1}: ${s.ans}`);
    }

    return {
      title: `${cleanTopic} · Science Investigation Sheet`,
      subject: subject || 'Science',
      grade: gradeLevel,
      starLevel,
      starLabel,
      learningObjective: `I can connect living organisms with non-living factors and explain cause-and-effect in science.`,
      instructions: 'Inspect the visual diagram below and answer using clear scientific vocabulary.',
      workedExample: {
        title: isEco ? 'Biotic vs. Abiotic Detective Rule' : 'Scientific Explanation Rule (C-E-R)',
        steps: isEco
          ? [
              'Biotic = Living organisms (plants, animals, fungi, bacteria).',
              'Abiotic = Non-living supports (sunlight, water, soil, temperature).',
              'Ecosystem = Both interacting together continuously!',
            ]
          : [
              'Claim: State the scientific fact directly.',
              'Evidence: Point to what you observe in real life.',
              'Reasoning: Explain WHY using energy, particles, or forces.',
            ],
        tip: 'In food chains, arrows always point INTO the organism receiving the energy!',
      },
      diagramKind: isEco ? 'food_chain' : null,
      wordBank: isEco
        ? ['habitat', 'producer', 'decomposer', 'abiotic', 'biotic', 'consumer']
        : ['evaporation', 'chlorophyll', 'friction', 'oxygen', 'circuit'],
      matchingPairs: isEco
        ? [
            { left: 'Producer', right: 'Makes food from sunlight' },
            { left: 'Herbivore', right: 'Eats plants only' },
            { left: 'Decomposer', right: 'Recycles dead matter' },
            { left: 'Habitat', right: "Organism's natural home" },
          ]
        : [
            { left: 'Solid', right: 'Fixed shape & tight particles' },
            { left: 'Evaporation', right: 'Liquid turning to vapour' },
            { left: 'Friction', right: 'Grip opposing sliding motion' },
            { left: 'Switch', right: 'Opens or closes a circuit' },
          ],
      questions,
      bonusChallenge: `Scientist's Challenge: Design a miniature ecosystem inside a sealed glass jar (terrarium). List 3 biotic and 2 abiotic parts it needs to survive!`,
      answerKey,
    };
  }

  // =========================================================================
  // 5. UNIVERSAL FALLBACK FOR REASONING, HUMANITIES, EXAM PREP & COMPUTING
  // =========================================================================
  const universalItems: Array<{
    badge: string;
    q: string;
    ans: string;
    opts?: string[];
    type: WorksheetQuestion['questionType'];
  }> = [
    {
      type: 'short_answer',
      badge: 'Core Definition',
      q: `In 2 clear everyday sentences, define "${cleanTopic}" as if explaining it to a younger classmate.`,
      ans: `Clear definition naming the core rule/purpose of ${cleanTopic} plus one concrete example.`,
    },
    {
      type: 'mcq',
      badge: 'Concept Check',
      q: `When solving an unfamiliar question on ${cleanTopic}, which first habit gives the strongest accuracy?`,
      opts: [
        'Identify the core principle and test it on a tiny everyday example',
        'Guess quickly from the longest option without checking',
        'Ignore the units and context clues in the question',
        'Skip checking your reasoning against the prompt',
      ],
      ans: 'Identify the core principle and test it on a tiny everyday example',
    },
    {
      type: 'short_answer',
      badge: 'Real-World Link',
      q: `Describe one practical real-world situation (at school, in a community, or in science/business) where ${cleanTopic} is directly applied.`,
      ans: `Specific concrete scenario showing how ${cleanTopic} solves a practical task or explains an event.`,
    },
    {
      type: 'short_answer',
      badge: 'Spot the Mistake',
      q: `What is one common misconception learners make about ${cleanTopic}, and how would you correct it?`,
      ans: `Identifies confusion with surface traits and demonstrates the underlying rule clearly.`,
    },
    {
      type: 'short_answer',
      badge: 'Structured Practice',
      q: `${name} needs to present a 3-point summary of ${cleanTopic} to the class. Write the 3 bullet takeaways below.`,
      ans: `1. Core meaning; 2. Key mechanism/rule; 3. Verified example.`,
    },
  ];

  for (let i = 0; i < Math.min(questionCount, universalItems.length); i++) {
    const u = universalItems[i];
    questions.push({
      number: i + 1,
      questionType: u.type,
      badge: u.badge,
      question: u.q,
      options: u.opts,
      answerSpaceLines: u.opts ? 1 : 3,
      answer: u.ans,
    });
    answerKey.push(`Q${i + 1}: ${u.ans}`);
  }

  return {
    title: `${cleanTopic} · Mastery Worksheet`,
    subject: subject || 'General Studies',
    grade: gradeLevel,
    starLevel,
    starLabel,
    learningObjective: `I can explain ${cleanTopic} clearly, avoid common traps, and apply it in structured tasks.`,
    instructions: 'Follow the worked guide below and write complete, neat responses.',
    workedExample: {
      title: `How To Master ${cleanTopic}`,
      steps: [
        'State the clear definition first (Who / What / Why).',
        'Verify the key rule or mechanism step by step.',
        'Attach one concrete real-world example you can picture.',
      ],
      tip: 'Always double-check your final answer against the exact question asked.',
    },
    handwritingLines: isEarlyYears,
    questions,
    bonusChallenge: `Bonus Extension: Write one exam-style question of your own on ${cleanTopic} and provide its full marking answer!`,
    answerKey,
  };
}

/**
 * Generates a full 3-Star Differentiated Pack (★ Emerging, ★★ Expected, ★★★ Greater Depth)
 * matching Twinkl's signature tiered classroom differentiation model.
 */
export function generateThreeStarWorksheetPack(
  params: Omit<GeneratorParams, 'difficulty'>
): GeneratedWorksheet[] {
  return (['Foundation', 'Standard', 'Advanced'] as const).map((difficulty) =>
    generateCurriculumWorksheet({
      ...params,
      difficulty,
    })
  );
}
