export interface WorkedMathSolution {
  kind: 'subtraction' | 'addition' | 'multiplication' | 'division' | 'fraction' | 'general_math';
  title: string;
  expression: string;
  steps: string[];
  answer: string;
  verification: string;
  mathMotionPresetId: string;
  mathMotionDefaultParams?: Record<string, number>;
}

export interface SpellingAnalysis {
  word: string;
  syllables: string[];
  letters: string[];
  vowelCount: number;
  spellingTip: string;
}

export function detectTopicDomain(topicOrQuestion: string, subject = ''): {
  isMath: boolean;
  isSpellingOrLanguage: boolean;
  mathSolution: WorkedMathSolution | null;
  spellingInfo: SpellingAnalysis | null;
} {
  const combined = `${topicOrQuestion} ${subject}`.toLowerCase();

  const numericSub = topicOrQuestion.match(/(\d+)\s*[-−]\s*(\d+)/);
  const numericAdd = topicOrQuestion.match(/(\d+)\s*\+\s*(\d+)/);
  const numericMul = topicOrQuestion.match(/(\d+)\s*[×x*]\s*(\d+)/i);
  const numericDiv = topicOrQuestion.match(/(\d+)\s*[÷/]\s*(\d+)/);

  // 1. Subtraction solver (custom expression or default 54 - 27 regrouping demo)
  if (numericSub || /\b(subtract|subtraction|minus|take away|difference|borrowing|regrouping)\b/.test(combined)) {
    const a = numericSub ? Number.parseInt(numericSub[1], 10) : 54;
    const b = numericSub ? Number.parseInt(numericSub[2], 10) : 27;
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    const diff = big - small;
    const bigOnes = big % 10;
    const bigTens = Math.floor(big / 10);
    const smallOnes = small % 10;
    const smallTens = Math.floor(small / 10);
    const needsBorrow = bigOnes < smallOnes;

    const steps: string[] = [
      `Write vertically lining up Tens and Ones: ${big} on top, − ${small} underneath.`,
      needsBorrow
        ? `Ones column: ${bigOnes} is smaller than ${smallOnes}, so borrow 1 Ten (= 10 Ones) from ${bigTens} Tens -> Tens become ${bigTens - 1}, Ones become ${10 + bigOnes}.`
        : `Ones column: Subtract ${bigOnes} − ${smallOnes} = ${bigOnes - smallOnes}.`,
      needsBorrow
        ? `Now subtract Ones: ${10 + bigOnes} − ${smallOnes} = ${diff % 10}.`
        : `No regrouping needed in Ones column.`,
      `Tens column: ${needsBorrow ? bigTens - 1 : bigTens} − ${smallTens} = ${Math.floor(diff / 10)}.`,
      `Put digits together: Answer = ${diff}.`,
    ];

    return {
      isMath: true,
      isSpellingOrLanguage: false,
      mathSolution: {
        kind: 'subtraction',
        title: `Step-by-Step Subtraction (${big} − ${small})`,
        expression: `${big} − ${small} = ${diff}`,
        steps,
        answer: String(diff),
        verification: `${diff} + ${small} = ${big} ✓`,
        mathMotionPresetId: 'subtraction-borrowing',
        mathMotionDefaultParams: {
          topNum: Math.min(99, big),
          bottomNum: Math.min(89, small),
        },
      },
      spellingInfo: null,
    };
  }

  // 2. Addition solver
  if (numericAdd || /\b(add|addition|sum|plus|carrying|total)\b/.test(combined)) {
    const a = numericAdd ? Number.parseInt(numericAdd[1], 10) : 48;
    const b = numericAdd ? Number.parseInt(numericAdd[2], 10) : 37;
    const sum = a + b;
    const onesSum = (a % 10) + (b % 10);
    const carry = onesSum >= 10 ? 1 : 0;

    return {
      isMath: true,
      isSpellingOrLanguage: false,
      mathSolution: {
        kind: 'addition',
        title: `Step-by-Step Addition (${a} + ${b})`,
        expression: `${a} + ${b} = ${sum}`,
        steps: [
          `Line up Tens under Tens and Ones under Ones: ${a} + ${b}.`,
          `Ones column: ${a % 10} + ${b % 10} = ${onesSum}. ${
            carry ? `Write ${onesSum % 10} in Ones and carry ${carry} Ten to the Tens column.` : `Write ${onesSum} cleanly.`
          }`,
          `Tens column: ${Math.floor(a / 10)} + ${Math.floor(b / 10)}${carry ? ` + ${carry} (carried)` : ''} = ${Math.floor(sum / 10)}.`,
          `Combined Answer = ${sum}.`,
        ],
        answer: String(sum),
        verification: `${sum} − ${b} = ${a} ✓`,
        mathMotionPresetId: 'number-line-frog',
      },
      spellingInfo: null,
    };
  }

  // 3. Multiplication solver
  if (numericMul || /\b(multiply|multiplication|times table|product|array)\b/.test(combined)) {
    const a = numericMul ? Math.max(1, Number.parseInt(numericMul[1], 10)) : 24;
    const b = numericMul ? Math.max(1, Number.parseInt(numericMul[2], 10)) : 6;
    const prod = a * b;
    const tensVal = Math.floor(a / 10) * 10;
    const onesVal = a % 10;

    return {
      isMath: true,
      isSpellingOrLanguage: false,
      mathSolution: {
        kind: 'multiplication',
        title: `Step-by-Step Multiplication (${a} × ${b})`,
        expression: `${a} × ${b} = ${prod}`,
        steps: [
          `Break ${a} into place values: ${tensVal} + ${onesVal}.`,
          `Multiply Ones: ${onesVal} × ${b} = ${onesVal * b}.`,
          `Multiply Tens: ${tensVal} × ${b} = ${tensVal * b}.`,
          `Add partial products together: ${tensVal * b} + ${onesVal * b} = ${prod}.`,
        ],
        answer: String(prod),
        verification: `${prod} ÷ ${b} = ${a} ✓`,
        mathMotionPresetId: 'multiplication-grid',
        mathMotionDefaultParams: {
          rows: Math.min(10, Math.max(1, b)),
          cols: Math.min(10, Math.max(1, a > 10 ? 6 : a)),
        },
      },
      spellingInfo: null,
    };
  }

  // 4. Division solver
  if (numericDiv || /\b(divide|division|quotient|remainder|sharing equally)\b/.test(combined)) {
    const dividend = numericDiv ? Math.max(1, Number.parseInt(numericDiv[1], 10)) : 84;
    const divisor = numericDiv ? Math.max(1, Number.parseInt(numericDiv[2], 10)) : 4;
    const q = Math.floor(dividend / divisor);
    const rem = dividend % divisor;

    return {
      isMath: true,
      isSpellingOrLanguage: false,
      mathSolution: {
        kind: 'division',
        title: `Step-by-Step Division (${dividend} ÷ ${divisor})`,
        expression: rem > 0 ? `${dividend} ÷ ${divisor} = ${q} R ${rem}` : `${dividend} ÷ ${divisor} = ${q}`,
        steps: [
          `Ask: how many equal groups of ${divisor} fit inside ${dividend}?`,
          `Test clean multiples: ${divisor} × ${q} = ${divisor * q}.`,
          rem > 0
            ? `Subtract to find remainder: ${dividend} − ${divisor * q} = ${rem}.`
            : `Subtract to check: ${dividend} − ${divisor * q} = 0 (exact division!).`,
        ],
        answer: rem > 0 ? `${q} remainder ${rem}` : String(q),
        verification: `(${q} × ${divisor}) + ${rem} = ${dividend} ✓`,
        mathMotionPresetId: 'multiplication-grid',
      },
      spellingInfo: null,
    };
  }

  // 5. Fractions / Geometry / Trigonometry / Algebra / Calculus / Physics matching MathMotion presets
  const isFraction = /\b(fractions?|numerator|denominator|halves|quarters)\b/.test(combined);
  const isTrig = /\b(trig|trigonometry|sine|cosine|sin|cos|unit circle|radians)\b/.test(combined);
  const isPythagoras = /\b(pythagoras|pythagorean|hypotenuse|right triangle)\b/.test(combined);
  const isAlgebra = /\b(algebra|quadratic|parabola|linear equation|simultaneous|solve for x|polynomial)\b/.test(combined);
  const isCalculus = /\b(calculus|derivative|integral|differentiation|integration|slope|tangent|limit)\b/.test(combined);
  const isAreaPerimeter = /\b(area|perimeter|rectangle|square|triangle area)\b/.test(combined);
  const isPhysicsMotion = /\b(projectile|kinematics|velocity|gravity|motion equation)\b/.test(combined);
  const isTimeClock = /\b(clock|telling time|hour hand|minute hand)\b/.test(combined);
  const isGeneralMath =
    isFraction || isTrig || isPythagoras || isAlgebra || isCalculus || isAreaPerimeter || isPhysicsMotion || isTimeClock || /\b(math|mathematics|arithmetic|percentage|ratio|decimal|geometry)\b/.test(combined);

  if (isGeneralMath) {
    const presetId = isFraction
      ? 'fraction-pizza'
      : isTrig
      ? 'unit-circle'
      : isPythagoras
      ? 'pythagorean-theorem'
      : isAlgebra
      ? 'algebra-quadratic'
      : isCalculus
      ? 'calculus-derivative'
      : isAreaPerimeter
      ? 'perimeter-area'
      : isPhysicsMotion
      ? 'physics-projectile'
      : isTimeClock
      ? 'clock-time'
      : 'fraction-pizza';

    return {
      isMath: true,
      isSpellingOrLanguage: false,
      mathSolution: {
        kind: isFraction ? 'fraction' : 'general_math',
        title: `Interactive MathMotion Visual (${topicOrQuestion})`,
        expression: isFraction ? '3/4 + 1/4 = 4/4 = 1 Whole' : 'Formula → Substitute → Solve → Check',
        steps: [
          'Write down the mathematical rule or relationship clearly first.',
          'Plug in concrete values cleanly step by step.',
          'Verify your final result visually on the MathMotion Canvas.',
        ],
        answer: 'Interactive MathMotion simulation ready below',
        verification: 'Open MathMotion Lab to test live sliders & values',
        mathMotionPresetId: presetId,
      },
      spellingInfo: null,
    };
  }

  // 6. Spelling / Phonics / LexiCore Vocabulary matching
  const isSpelling = /\b(spell|spelling|phonics|syllable|vowel|consonant|vocabulary|pronounce|pronunciation|lexicore|word atlas|homophone)\b/.test(
    combined
  );
  if (isSpelling) {
    const wordCandidateMatch = topicOrQuestion.match(/\b([a-zA-Z]{4,18})\b$/);
    const sampleWord =
      wordCandidateMatch && !/spelling|phonics|vocabulary|syllable/i.test(wordCandidateMatch[1])
        ? wordCandidateMatch[1].toLowerCase()
        : 'education';
    const syllables =
      sampleWord.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/gi) || [sampleWord];
    const vowels = (sampleWord.match(/[aeiou]/gi) || []).length;

    return {
      isMath: false,
      isSpellingOrLanguage: true,
      mathSolution: null,
      spellingInfo: {
        word: sampleWord,
        syllables,
        letters: sampleWord.toUpperCase().split(''),
        vowelCount: vowels,
        spellingTip: `Break "${sampleWord}" into ${syllables.length} sound chunk${syllables.length === 1 ? '' : 's'}: ${syllables.join(' · ')}. Spot vowels (${vowels}) before locking silent or double letters!`,
      },
    };
  }

  return {
    isMath: false,
    isSpellingOrLanguage: false,
    mathSolution: null,
    spellingInfo: null,
  };
}
