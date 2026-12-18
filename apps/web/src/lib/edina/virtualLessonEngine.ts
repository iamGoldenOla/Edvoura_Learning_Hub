import { detectTopicDomain } from './mathWorkingsEngine';

export type LearningStyleId = 'theorist' | 'builder' | 'practitioner';

export type LessonVisualTile = {
  category: string;
  items: Array<{
    label: string;
    detail: string;
    example: string;
  }>;
};

export type LessonSlide = {
  title: string;
  corePoint: string;
  bullets: string[];
  workedExample: string;
  spokenScript: string;
};

export type SlideQuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type PodcastTurn = {
  speaker: 'edina' | 'eddy';
  name: string;
  text: string;
};

export type NotebookLesson = {
  learningObjectives: string[];
  calloutHeading: string;
  calloutText: string;
  pages: Array<{
    heading: string;
    body: string[];
    exampleTitle: string;
    exampleBody: string;
  }>;
  readingQuizQuestions: SlideQuizQuestion[];
};

export type EdinaVirtualLesson = {
  topic: string;
  cleanConcept: string;
  subject: string;
  gradeLevel: string;
  introCards: string[];
  spokenWelcome: string;
  slides: LessonSlide[];
  slideQuizQuestions: SlideQuizQuestion[];
  visualBreakdown: LessonVisualTile[];
  shortRead: {
    title: string;
    passage: string[];
    checkQuestion: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  notebook: NotebookLesson;
  podcastTurns: PodcastTurn[];
  finalQuizQuestions: SlideQuizQuestion[];
  practicalLab: {
    title: string;
    instruction: string;
    hint: string;
    starterPrompt: string;
    sampleAnswer: string;
    expectedKeywords: string[];
  };
  roundUp: {
    takeaways: string[];
    closingSpoken: string;
  };
  directAnswer: string;
  directSpoken: string;
};

const STOP_PREFIXES = [
  /^please\s+/i,
  /^can you\s+/i,
  /^could you\s+/i,
  /^help me\s+/i,
  /^explain\s+(the\s+term\s+|what\s+(is|are)\s+(a|an|the)?\s*|about\s+|to\s+me\s+)?/i,
  /^what\s+(is|are)\s+(a|an|the|meant\s+by)?\s*/i,
  /^define\s+(the\s+term\s+|what\s+is\s+)?/i,
  /^meaning\s+of\s+(a|an|the)?\s*/i,
  /^teach\s+me\s+(about\s+)?/i,
  /^tell\s+me\s+(about\s+)?/i,
  /^how\s+do\s+i\s+understand\s+/i,
  /^how\s+does\s+/i,
  /^(complete|advanced|comprehensive|foundational|core|practical|essential|introductory)\s+(term-by-term\s+)?(primary|junior|senior|secondary|middle|high)?\s*(school\s+)?(science|mathematics|math|english|computing|curriculum|lesson\s+notes?)?\s*(covering|exploring|introducing|on|for)\s+/i,
];

export function extractCleanConceptTerm(rawQuestion: string): string {
  let clean = rawQuestion
    .trim()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const rx of STOP_PREFIXES) {
      const next = clean.replace(rx, '').trim();
      if (next && next !== clean) {
        clean = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  clean = clean.replace(/^["']+|["']+$/g, '').trim();
  return clean || rawQuestion.trim() || 'Core Learning Topic';
}

function titleCase(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function buildStyleToneLead(style: LearningStyleId, concept: string): string {
  if (style === 'theorist') {
    return `Since you learn best as a Theorist, let us start with why ${concept} works before jumping into examples.`;
  }
  if (style === 'builder') {
    return `Since you learn best as a Builder, we will jump straight into real building blocks and examples of ${concept}.`;
  }
  return `Since you learn best as a Practitioner, we will turn ${concept} into crisp habits you can spot and use instantly.`;
}

type CuratedSpec = {
  match: RegExp;
  topicTitle: string;
  subject: string;
  definition: string;
  everydayHook: string;
  slides: LessonSlide[];
  visualBreakdown: LessonVisualTile[];
  shortRead: EdinaVirtualLesson['shortRead'];
  practicalLab: EdinaVirtualLesson['practicalLab'];
  takeaways: string[];
};

const CURATED_CONCEPTS: CuratedSpec[] = [
  {
    match: /\bnouns?\b/i,
    topicTitle: 'Nouns — Naming Words',
    subject: 'English & Grammar',
    definition:
      'A noun is a naming word. It is the word we use to name a person, a place, an animal, a thing, or an idea.',
    everydayHook:
      'Look around you anywhere in the world: chair, book, sister, London, Tokyo, Lagos, joy. Without nouns, we could not name anything or anyone!',
    slides: [
      {
        title: '1. What Is a Noun?',
        corePoint:
          'A noun is a naming word for any person, place, animal, thing, or idea.',
        bullets: [
          'People: teacher, mother, doctor, Victoria, Oliver.',
          'Places: school, London, Tokyo, Lagos, library.',
          'Animals & Things: goat, eagle, pencil, laptop, desk.',
          'Ideas & Feelings: honesty, kindness, courage, wisdom.',
        ],
        workedExample:
          'In the sentence "Tutor Edina carried a blue book into the classroom," the nouns are Tutor Edina (person), book (thing), and classroom (place).',
        spokenScript:
          'Slide one: What is a noun? A noun is simply a naming word. Whenever you name a person like Victoria or Oliver, a place like school or London, an animal like an eagle, a thing like a pencil, or an idea like kindness, you are using a noun.',
      },
      {
        title: '2. Common Nouns vs. Proper Nouns',
        corePoint:
          'Common nouns name general things (boy, city); Proper nouns name exact special ones and ALWAYS start with a capital letter (Akinola, Toronto).',
        bullets: [
          'Common Nouns (lowercase unless starting a sentence): girl, country, river, month.',
          'Proper Nouns (ALWAYS capitalized): Chidinma, Japan, River Thames, December.',
          'Quick Test: Does this word belong to one specific name? Then capitalize it!',
        ],
        workedExample:
          '"city" is a common noun, while "London", "Tokyo", or "Lagos" is a proper noun naming one exact city.',
        spokenScript:
          'Slide two: Common nouns versus proper nouns. A common noun names an everyday group like city, girl, or country. A proper noun gives the exact special name, like London, Tokyo, or December, and proper nouns always begin with a capital letter.',
      },
      {
        title: '3. Concrete, Abstract & Collective Nouns',
        corePoint:
          'Some nouns you can touch (table), some live as ideas in your mind (honesty), and collective nouns name a whole group as one unit (a flock of birds).',
        bullets: [
          'Concrete Nouns: Seen or touched — apple, drum, blackboard, rain.',
          'Abstract Nouns: Ideas or qualities felt, not touched — honesty, speed, hope.',
          'Collective Nouns: One word for a group — team, class, herd, family.',
        ],
        workedExample:
          '"Our class (collective noun) showed great honesty (abstract noun) when returning the lost wallet (concrete noun)."',
        spokenScript:
          'Slide three: Concrete, abstract, and collective nouns. Concrete nouns can be touched like a drum or an apple. Abstract nouns are ideas or feelings like honesty or courage. Collective nouns name a whole group in one word, such as a class, team, or family.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Person & Place',
        items: [
          { label: 'Person', detail: 'Names who', example: 'mother, tailor, Victoria, Dr. Bello' },
          { label: 'Place', detail: 'Names where', example: 'classroom, market, Kano, Ghana' },
        ],
      },
      {
        category: 'Animal & Thing',
        items: [
          { label: 'Animal', detail: 'Living creatures', example: 'lion, butterfly, tilapia, puppy' },
          { label: 'Thing', detail: 'Objects & tools', example: 'notebook, clock, bicycle, mango' },
        ],
      },
      {
        category: 'Idea & Special Names',
        items: [
          { label: 'Abstract Idea', detail: 'Feelings & values', example: 'honesty, peace, patience, joy' },
          { label: 'Proper Noun', detail: 'Always capitalized', example: 'Edvoura, Monday, River Benue' },
        ],
      },
    ],
    shortRead: {
      title: 'How Nouns Hold Every Sentence Together',
      passage: [
        'Every clear sentence needs naming words so your listener knows who or what you are talking about. Imagine saying "gave to on Monday" without naming anyone or anything — nobody could picture the story! Nouns anchor the whole picture: Ada gave a notebook to Tunde on Monday.',
        'When you read a sentence carefully, ask two simple questions: "Who or what is doing the action?" and "What object or place is involved?" Almost every answer to those questions is a noun, whether it is a physical thing like a ruler or an invisible quality like bravery.',
      ],
      checkQuestion: 'Which option contains ONLY nouns?',
      options: [
        'teacher, Lagos, book, honesty',
        'run, happy, quickly, Lagos',
        'blue, jump, notebook, small',
      ],
      correctIndex: 0,
      explanation:
        '"teacher" (person), "Lagos" (place), "book" (thing), and "honesty" (idea) are all nouns! Words like run/jump are verbs and happy/blue are adjectives.',
    },
    practicalLab: {
      title: 'Spot & Build Nouns Challenge',
      instruction:
        'Write one short sentence naming a PERSON, a PLACE, and a THING (or underline the nouns from this sentence: "Chidinma carried water to the farm").',
      hint: 'Example: "My brother read a storybook in Abuja." Here brother, storybook, and Abuja are nouns.',
      starterPrompt: 'Write your sentence naming a person, place, and thing:',
      sampleAnswer: 'Amina carried her backpack to school with pride.',
      expectedKeywords: [],
    },
    takeaways: [
      'A noun is a naming word for a person, place, animal, thing, or idea.',
      'Common nouns are general (boy, school); Proper nouns are specific and always capitalized (Victoria, Abuja).',
      'Abstract nouns name qualities or feelings you cannot touch (kindness, wisdom, courage).',
    ],
  },
  {
    match: /\bverbs?\b/i,
    topicTitle: 'Verbs — Action & Being Words',
    subject: 'English & Grammar',
    definition:
      'A verb is an action word or a state-of-being word. It tells what the subject in a sentence is doing, thinking, or being.',
    everydayHook:
      'Without verbs, nothing moves or happens! A noun gives you the actor (the boy), and the verb brings the movie to life (runs, thinks, smiles, is).',
    slides: [
      {
        title: '1. Action Verbs (Physical & Mental)',
        corePoint: 'Action verbs tell us what someone or something does — either out loud or inside their mind.',
        bullets: [
          'Physical actions: run, clap, write, build, cook, jump.',
          'Mental actions: think, remember, believe, imagine, solve.',
        ],
        workedExample: 'In "Zainab solved the puzzle and smiled," the verbs are "solved" and "smiled."',
        spokenScript:
          'Slide one: Action verbs. Verbs bring life to every sentence. Physical verbs show movement like run, build, or write. Mental verbs show quiet actions in the mind like think, solve, or remember.',
      },
      {
        title: '2. Linking & Helping Verbs (Being Words)',
        corePoint: 'Not every verb looks like running! Words like am, is, are, was, were connect the noun to a description.',
        bullets: [
          'Present being verbs: am, is, are (She is brilliant. They are ready.)',
          'Past being verbs: was, were (The hall was quiet.)',
          'Helping verbs: can, will, has, have, must (We will succeed.)',
        ],
        workedExample: '"The soup smells delicious" uses "smells" as a linking verb connecting soup to delicious.',
        spokenScript:
          'Slide two: Being and helping verbs. Words like am, is, are, was, and were do not show running, yet they are vital verbs that show what someone is or help another verb show time, such as we will succeed.',
      },
      {
        title: '3. Verb Tense — Past, Present & Future',
        corePoint: 'Verbs change shape to show when an action happens: yesterday, right now, or tomorrow.',
        bullets: [
          'Present: I walk to class today.',
          'Past: I walked to class yesterday.',
          'Future: I will walk to class tomorrow.',
        ],
        workedExample: 'Notice how changing "reads" to "read" or "will read" shifts the timeline cleanly.',
        spokenScript:
          'Slide three: Verb tense. Changing the verb tells the listener when the action happened: walk for present, walked for past, and will walk for future.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Action Verbs',
        items: [
          { label: 'Physical', detail: 'Visible movement', example: 'kick, draw, sing, plant' },
          { label: 'Mental', detail: 'Thinking action', example: 'decide, wonder, learn' },
        ],
      },
      {
        category: 'Being & Time',
        items: [
          { label: 'Being / Linking', detail: 'Connects idea', example: 'is, am, are, was, were' },
          { label: 'Future Marker', detail: 'Shows tomorrow', example: 'will study, shall finish' },
        ],
      },
    ],
    shortRead: {
      title: 'The Engine Inside Every Sentence',
      passage: [
        'Every complete sentence in English must contain at least one verb. Even a tiny two-word sentence like "Birds fly" works because "Birds" is the noun and "fly" is the verb telling us what they do.',
        'Watch out for linking verbs like "is", "are", and "was": even when someone is sitting completely still, "Tomiwa is calm" still has a verb ("is").',
      ],
      checkQuestion: 'Identify the verb in: "The diligent student wrote three neat pages."',
      options: ['wrote', 'diligent', 'neat'],
      correctIndex: 0,
      explanation: '"wrote" tells us the action the student performed! "diligent" and "neat" are adjectives.',
    },
    practicalLab: {
      title: 'Verb Action Builder',
      instruction: 'Write one sentence using a strong action verb or future verb (for example: "Tomorrow I will read...").',
      hint: 'Pick one vivid action verb like built, discovered, explained, or solved.',
      starterPrompt: 'Type a sentence with your favourite strong verb:',
      sampleAnswer: 'Chinedu solved all five science riddles before lunchtime.',
      expectedKeywords: [],
    },
    takeaways: [
      'Verbs show physical action, mental action, or a state of being (is, am, are, was, were).',
      'Every complete sentence requires at least one verb.',
      'Verb tense signals past, present, or future time.',
    ],
  },
  {
    match: /\b(adjectives?|adverbs?)\b/i,
    topicTitle: 'Adjectives & Adverbs — Describing Words',
    subject: 'English & Grammar',
    definition:
      'An adjective describes a noun (tall tree, clever girl). An adverb describes a verb, adjective, or another adverb — often telling how, when, or where (ran quickly, arrived early).',
    everydayHook:
      'Think of plain writing as a black-and-white sketch: adjectives and adverbs add colour, speed, and exact detail to the picture!',
    slides: [
      {
        title: '1. Adjectives Paint Nouns',
        corePoint: 'An adjective answers What kind? Which one? or How many? about a noun.',
        bullets: [
          'Quality / Colour: golden sun, calm river, brave pupil.',
          'Quantity / Size: three notebooks, enormous library.',
        ],
        workedExample: 'Instead of "a dog," write "a playful brown puppy."',
        spokenScript:
          'Slide one: Adjectives describe nouns. They answer what kind, which one, or how many. Saying a playful brown puppy gives a much clearer picture than just saying a dog.',
      },
      {
        title: '2. Adverbs Tune Actions',
        corePoint: 'An adverb modifies a verb, adjective, or another adverb — answering How? When? Where? or How often?',
        bullets: [
          'Manner (often ends in -ly): spoke clearly, wrote neatly.',
          'Time & Place: arrived early, waited outside, always listens.',
        ],
        workedExample: '"Tutor Edina explained nouns clearly" — "clearly" tells HOW she explained.',
        spokenScript:
          'Slide two: Adverbs tune actions. They describe how, when, or where something happens, such as spoke clearly or arrived early.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Adjective vs. Adverb',
        items: [
          { label: 'Adjective → Noun', detail: 'Describes things/people', example: 'bright room, kind friend' },
          { label: 'Adverb → Verb', detail: 'Describes actions', example: 'read carefully, sang joyfully' },
        ],
      },
    ],
    shortRead: {
      title: 'Upgrading Plain Sentences',
      passage: [
        'Compare "The boy walked into the room" with "The cheerful boy walked quietly into the sunny room." Adding just one adjective and one adverb transforms the scene immediately.',
      ],
      checkQuestion: 'Which word is an ADVERB in: "Ada answered the tricky question calmly."',
      options: ['calmly', 'tricky', 'question'],
      correctIndex: 0,
      explanation: '"calmly" tells HOW Ada answered (so it modifies the verb "answered"). "tricky" describes the noun "question" (adjective).',
    },
    practicalLab: {
      title: 'Add Vivid Detail',
      instruction: 'Upgrade "The girl read a book" by adding at least one adjective and one adverb.',
      hint: 'Try: "The curious girl read an exciting book quietly."',
      starterPrompt: 'Write your upgraded sentence:',
      sampleAnswer: 'The curious girl read a colourful science book quietly.',
      expectedKeywords: [],
    },
    takeaways: [
      'Adjectives describe nouns and pronouns.',
      'Adverbs modify verbs, adjectives, or other adverbs (often telling how, when, or where).',
    ],
  },
  {
    match: /\b(fractions?|numerator|denominator)\b/i,
    topicTitle: 'Fractions — Equal Parts of a Whole',
    subject: 'Mathematics',
    definition:
      'A fraction names equal parts of one whole or one group. The bottom number (denominator) shows total equal parts; the top number (numerator) shows how many parts we have.',
    everydayHook:
      'Picture sharing one hot meat pie or pizza cut into 4 equal slices: picking 1 slice gives you 1/4, and picking 3 slices gives you 3/4!',
    slides: [
      {
        title: '1. Numerator vs. Denominator',
        corePoint: 'Top = how many equal parts are chosen (Numerator). Bottom = total equal parts in one whole (Denominator).',
        bullets: [
          '1/2 means 1 out of 2 equal halves.',
          '3/4 means 3 out of 4 equal quarters.',
          'Equal size matters: 4 unequal pieces are NOT fourths!',
        ],
        workedExample: 'If a chocolate bar has 8 equal squares and you eat 3, you ate 3/8 and 5/8 remains.',
        spokenScript:
          'Slide one: Numerator and denominator. Picture slicing a loaf of bread into eight equal pieces. Eight is the denominator at the bottom, showing the total slices in one whole. If you eat three slices, three is the numerator on top, giving three eighths.',
      },
      {
        title: '2. Equivalent Fractions',
        corePoint: 'Different numbers can represent the exact same amount when sliced finer.',
        bullets: [
          '1/2 = 2/4 = 4/8 (half of a cake is always half, whether in 2 slices or 8 slices!).',
          'Multiply or divide top and bottom by the SAME number to stay balanced.',
        ],
        workedExample: 'Multiply 2/3 top and bottom by 2 to get 4/6 — exact same value.',
        spokenScript:
          'Slide two: Equivalent fractions. Half of a cake cut into two pieces equals two out of four pieces, or four out of eight pieces. Multiply both top and bottom by the same whole number and the share stays identical.',
      },
      {
        title: '3. Adding Fractions Safely',
        corePoint: 'Never add bottom numbers! Only add numerators once denominators match.',
        bullets: [
          'Same denominator: 2/7 + 3/7 = 5/7.',
          'Different denominators: 1/2 + 1/4 becomes 2/4 + 1/4 = 3/4.',
        ],
        workedExample: '1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2.',
        spokenScript:
          'Slide three: Adding fractions safely. Never add the bottom numbers directly. Once the slice sizes match, add only the top numbers. One half plus one quarter becomes two quarters plus one quarter, which equals three quarters.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Parts of a Fraction',
        items: [
          { label: 'Numerator (Top)', detail: 'Parts counted', example: '3 in 3/5 = three slices picked' },
          { label: 'Denominator (Bottom)', detail: 'Equal slices in 1 whole', example: '5 in 3/5 = five equal pieces total' },
        ],
      },
      {
        category: 'Everyday Benchmarks',
        items: [
          { label: '1/2 = 50%', detail: 'Half of a whole', example: '30 minutes out of 60 minutes' },
          { label: '1/4 = 25%', detail: 'One quarter', example: '15 minutes out of 1 hour' },
        ],
      },
    ],
    shortRead: {
      title: 'Why Slice Sizes Must Match',
      passage: [
        'Imagine taking half a watermelon (1/2) and one quarter of the same watermelon (1/4). If someone carelessly added tops and bottoms to say "2/6", they would get less than half! Instead, split the half into 2 quarters so everything matches: 2/4 + 1/4 = 3/4 of the watermelon.',
      ],
      checkQuestion: 'What is 1/2 + 1/4?',
      options: ['3/4', '2/6', '2/4'],
      correctIndex: 0,
      explanation: 'Convert 1/2 to 2/4 so both pieces are quarters. Then 2/4 + 1/4 = 3/4!',
    },
    practicalLab: {
      title: 'Share & Add Fractions',
      instruction: 'If you eat 2/8 of a loaf in the morning and 3/8 in the afternoon, what fraction did you eat in total, and how much is left?',
      hint: 'Both fractions already have bottom number 8, so add 2 + 3 on top, then subtract from 8/8.',
      starterPrompt: 'Type your total eaten and remaining fraction:',
      sampleAnswer: 'Total eaten is 5/8, and 3/8 of the loaf is left.',
      expectedKeywords: ['5/8', '3/8'],
    },
    takeaways: [
      'Bottom number (denominator) = equal slices in one whole; top number (numerator) = slices counted.',
      'Equivalent fractions show the same size in smaller or larger cuts (1/2 = 2/4).',
      'Always match denominators before adding or subtracting fractions.',
    ],
  },
  {
    match: /\bphotosynthesis\b/i,
    topicTitle: 'Photosynthesis — How Green Plants Make Food',
    subject: 'Sciences',
    definition:
      'Photosynthesis is the process by which green plants use sunlight, water, and carbon dioxide inside chlorophyll to manufacture glucose (food) and release oxygen.',
    everydayHook:
      'A green leaf works like a silent solar-powered kitchen: sunlight is the stove, roots pipe up water, tiny leaf pores breathe in carbon dioxide, and out comes sugar plus fresh oxygen for us to breathe!',
    slides: [
      {
        title: '1. What Goes In (Raw Materials + Light)',
        corePoint: 'Three essentials meet inside the leaf: Water + Carbon Dioxide + Sunlight (captured by Chlorophyll).',
        bullets: [
          'Water (H2O) travels upward from soil through roots and xylem vessels.',
          'Carbon Dioxide (CO2) enters through tiny pores on leaves called stomata.',
          'Chlorophyll (the green pigment) traps sunlight energy.',
        ],
        workedExample: 'Keep a potted plant in a completely dark cupboard for days and its leaves turn pale because chlorophyll has no light energy.',
        spokenScript:
          'Slide one: What goes into photosynthesis. Think of a leaf as a tiny solar kitchen. Water climbs up from the roots, carbon dioxide enters through little leaf pores called stomata, and green chlorophyll traps sunlight.',
      },
      {
        title: '2. What Comes Out (Products)',
        corePoint: 'The plant builds Glucose (sugar for growth & stored starch) and releases Oxygen gas into the air.',
        bullets: [
          'Glucose: Plant food powering fruit, stems, and flowers (stored as starch).',
          'Oxygen (O2): Released back out through stomata so humans and animals can breathe!',
        ],
        workedExample: 'Word equation: Carbon dioxide + Water —(light + chlorophyll)—> Glucose + Oxygen.',
        spokenScript:
          'Slide two: What comes out. Using sunlight energy, the plant combines water and carbon dioxide to make glucose sugar for its own food, while releasing fresh oxygen gas back into our atmosphere.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Inputs (In)',
        items: [
          { label: 'Sunlight', detail: 'Energy source', example: 'Trapped by green chlorophyll' },
          { label: 'Water + CO2', detail: 'Raw ingredients', example: 'Roots + leaf stomata' },
        ],
      },
      {
        category: 'Outputs (Out)',
        items: [
          { label: 'Glucose', detail: 'Plant food', example: 'Powers growth & stored starch' },
          { label: 'Oxygen', detail: 'Life-giving gas', example: 'Supports human & animal breathing' },
        ],
      },
    ],
    shortRead: {
      title: 'Why Forests Are Called Earth’s Lungs',
      passage: [
        'Green plants do double duty for our planet. While feeding themselves with glucose made from sunlight, water, and carbon dioxide, they steadily pull extra carbon dioxide out of the air and replenish fresh oxygen all day long.',
      ],
      checkQuestion: 'Which gas do green plants release as a product of photosynthesis?',
      options: ['Oxygen', 'Nitrogen', 'Carbon monoxide'],
      correctIndex: 0,
      explanation: 'Plants take IN carbon dioxide and release OXYGEN during photosynthesis.',
    },
    practicalLab: {
      title: 'Leaf Kitchen Summary',
      instruction: 'In your own words, name the 2 raw ingredients a plant takes in and the 2 products it makes during photosynthesis.',
      hint: 'Inputs: water and carbon dioxide (with sunlight). Outputs: glucose and oxygen.',
      starterPrompt: 'Write the inputs and outputs:',
      sampleAnswer: 'Plants take in water and carbon dioxide using sunlight and chlorophyll to produce glucose and oxygen.',
      expectedKeywords: ['water', 'oxygen'],
    },
    takeaways: [
      'Inputs: Carbon dioxide + Water + Sunlight (trapped by chlorophyll).',
      'Outputs: Glucose (food/starch) + Oxygen gas.',
      'Leaf pores (stomata) let gases move in and out.',
    ],
  },
  {
    match: /\bosmosis\b/i,
    topicTitle: 'Osmosis — Water Movement Across Membranes',
    subject: 'Sciences',
    definition:
      'Osmosis is the net movement of water molecules from a region of higher water potential (dilute solution) to a region of lower water potential (more concentrated solution) across a partially permeable membrane.',
    everydayHook:
      'Have you noticed dry raisins swelling plump in clean water, or crisp lettuce turning crunchy again in cold water? That is osmosis at work!',
    slides: [
      {
        title: '1. Three Must-Mention Rules of Osmosis',
        corePoint: 'In exams, never miss these 3 keywords: WATER molecules, CONCENTRATION gradient, and PARTIALLY PERMEABLE MEMBRANE.',
        bullets: [
          'Only WATER moves across the membrane here — not salt or sugar.',
          'Moves from MORE water (dilute) toward LESS water (concentrated/salty/sugary).',
          'Requires a selectively / partially permeable membrane (like a cell membrane).',
        ],
        workedExample: 'Plant roots absorb soil water by osmosis because root hair sap is more concentrated than damp soil water.',
        spokenScript:
          'Slide one: Three rules of osmosis. First, osmosis only describes the movement of water. Second, water moves from a dilute area with plenty of water molecules to a more concentrated area across a partially permeable membrane.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Real-World Effects',
        items: [
          { label: 'Plump / Turgid', detail: 'Water enters cell', example: 'Fresh water plumps up plant cells' },
          { label: 'Shrunken / Plasmolysed', detail: 'Water leaves cell', example: 'Strong salty water pulls water out' },
        ],
      },
    ],
    shortRead: {
      title: 'Why Wilted Greens Crisp Up in Clean Water',
      passage: [
        'When vegetables lose water on a hot afternoon, their cells soften. Placing them in clean water surrounds them with a higher water concentration outside than inside, so water crosses each cell membrane by osmosis and restores crisp firmness.',
      ],
      checkQuestion: 'Which statement accurately defines osmosis?',
      options: [
        'Movement of water from dilute to concentrated solution across a partially permeable membrane',
        'Movement of solid salt crystals from high to low pressure without any membrane',
        'Breaking down glucose inside muscles with oxygen',
      ],
      correctIndex: 0,
      explanation: 'Osmosis always involves water crossing a partially permeable membrane from higher water potential (dilute) to lower water potential (concentrated).',
    },
    practicalLab: {
      title: 'Predict the Osmosis Direction',
      instruction: 'If a fresh potato strip is dropped into very salty water for 30 minutes, will it grow heavier or lighter, and why?',
      hint: 'Check where there is a higher concentration of free water molecules: inside the potato or in the strong salt solution.',
      starterPrompt: 'Explain what happens to the potato strip:',
      sampleAnswer: 'It becomes lighter and softer because water leaves the potato cells into the salty water by osmosis.',
      expectedKeywords: ['water'],
    },
    takeaways: [
      'Osmosis applies specifically to WATER moving across a partially permeable membrane.',
      'Water travels from a dilute solution toward a more concentrated solution.',
      'Plant turgidity keeps stems upright thanks to water entering cells by osmosis.',
    ],
  },
  {
    match: /\b(subtract|subtraction|minus|take away|borrowing|regrouping)\b/i,
    topicTitle: 'Subtraction — Take Away, Column Workings & Borrowing',
    subject: 'Mathematics',
    definition:
      'Subtraction means taking away a smaller amount from a larger total, or finding the exact difference between two numbers. When a top digit is smaller than the digit below it, we borrow 1 Ten (10 Ones) cleanly from the next column.',
    everydayHook:
      'Suppose you have $54 (or 54 tokens) at the school fair and spend $27 on books. Vertical column subtraction with borrowing tells you cleanly what remains: $27!',
    slides: [
      {
        title: '1. What Subtraction Means & Simple Working (18 − 5)',
        corePoint:
          'Subtraction (symbol: −) finds what is left after taking away, or the distance between two numbers on a number line.',
        bullets: [
          'Example A (No Borrowing): Solve 18 − 5.',
          'Line up Tens & Ones: Ones column is 8 − 5 = 3; Tens column stays 1.',
          'Final Answer: 18 − 5 = 13. Check by adding back: 13 + 5 = 18 ✓',
        ],
        workedExample:
          'Number Line Check: Start at 18 and hop backward 5 steps (17, 16, 15, 14, 13). Answer = 13!',
        spokenScript:
          'Slide one: What is subtraction? Subtraction means taking away or finding the difference between two numbers. Look at our first working: 18 minus 5. Subtract the ones first: 8 minus 5 equals 3, keep the 1 ten, and the answer is 13.',
      },
      {
        title: '2. Vertical Column Subtraction With Borrowing (54 − 27)',
        corePoint:
          'Always start on the right (Ones column). If top Ones < bottom Ones, borrow 1 Ten (= 10 Ones) from the Tens column.',
        bullets: [
          'Step 1 (Set up): Write 54 on top and − 27 directly below (Tens under Tens, Ones under Ones).',
          'Step 2 (Borrow): In Ones, 4 is smaller than 7! Borrow 1 Ten from 5 Tens -> 5 becomes 4, and 4 Ones becomes 14 Ones.',
          'Step 3 (Subtract Ones & Tens): Ones: 14 − 7 = 7. Tens: 4 − 2 = 2.',
        ],
        workedExample:
          'Worked Solution: 54 − 27 = 27. Quick Inverse Check: 27 + 27 = 54 ✓ (Exact match!)',
        spokenScript:
          'Slide two: Let us solve 54 minus 27 step by step. Always start in the ones column on the right. Four is smaller than seven, so we borrow one ten from five tens. Five becomes four, and four ones becomes fourteen ones. Fourteen minus seven is seven; four tens minus two tens is two. So 54 minus 27 equals 27!',
      },
      {
        title: '3. Everyday Word Problems & Inverse Checking (85 − 38)',
        corePoint:
          'Test your subtraction every single time using Inverse Addition: Difference + Number Subtracted = Starting Total.',
        bullets: [
          'Word Problem: A library shelf held 85 storybooks and pupils borrowed 38 books. How many books remain?',
          'Working: Ones (5 < 8 -> borrow 1 Ten from 8 Tens): 8 becomes 7, 5 becomes 15 -> 15 − 8 = 7.',
          'Tens: 7 − 3 = 4. Remaining Books = 47. Check: 47 + 38 = 85 ✓',
        ],
        workedExample:
          'Practice Working: Solve 70 − 24 -> Borrow 1 Ten so 7 becomes 6 and 0 becomes 10 -> 10 − 4 = 6, 6 − 2 = 4 -> Answer: 46.',
        spokenScript:
          'Slide three: Everyday word problem and checking. A library shelf has 85 storybooks and 38 are borrowed. Borrowing one ten turns 5 into 15 minus 8 equals 7, and 7 tens minus 3 tens equals 4. Remaining books: 47. Check by adding 47 plus 38 equals 85!',
      },
    ],
    visualBreakdown: [
      {
        category: 'Example 1 (Simple)',
        items: [
          { label: '18 − 5 = 13', detail: 'No borrowing needed', example: 'Ones: 8 − 5 = 3; Tens: 1 − 0 = 1' },
          { label: 'Inverse Check', detail: 'Verify with addition', example: '13 + 5 = 18 ✓' },
        ],
      },
      {
        category: 'Example 2 (Borrowing)',
        items: [
          { label: '54 − 27 = 27', detail: 'Borrow 1 Ten → 14 Ones', example: '14 − 7 = 7, then 4 − 2 = 2' },
          { label: '85 − 38 = 47', detail: 'Word problem working', example: '15 − 8 = 7, then 7 − 3 = 4' },
        ],
      },
    ],
    shortRead: {
      title: 'The Golden Rule of Borrowing in Subtraction',
      passage: [
        'When subtracting vertically, NEVER flip digits upside down just because a top digit is smaller (for example, 54 − 27 is NOT 33!). Instead, borrow 1 Ten worth 10 Ones from the Tens neighbour on the left.',
        'Once 5 Tens becomes 4 Tens and 4 Ones grows to 14 Ones, 14 − 7 = 7 and 4 − 2 = 2, giving the true answer 27. Always verify with addition: 27 + 27 = 54.',
      ],
      checkQuestion: 'When solving 54 − 27, what do the Ones and Tens become after borrowing?',
      options: [
        '4 Tens and 14 Ones -> 14 − 7 = 7, 4 − 2 = 2 (Answer: 27)',
        '5 Tens and 14 Ones -> Answer: 37',
        'Flip 7 − 4 = 3 -> Answer: 23',
      ],
      correctIndex: 0,
      explanation: 'Borrowing 1 Ten reduces 5 Tens to 4 Tens and increases 4 Ones to 14 Ones, yielding 27!',
    },
    practicalLab: {
      title: 'Show Your Subtraction Workings (+75 SP)',
      instruction: 'Solve 63 − 28 showing every column step (borrowing in Ones, Tens subtraction, and inverse addition check).',
      hint: 'Since 3 < 8, borrow 1 Ten from 6 Tens so 6 becomes 5 and 3 becomes 13. Then compute 13 − 8 and 5 − 2!',
      starterPrompt: 'Write your step-by-step subtraction working for 63 − 28:',
      sampleAnswer: 'Borrow 1 Ten: 6 becomes 5, 3 becomes 13. Ones: 13 − 8 = 5. Tens: 5 − 2 = 3. Answer = 35. Check: 35 + 28 = 63.',
      expectedKeywords: ['35'],
    },
    takeaways: [
      'Line up Tens and Ones vertically and ALWAYS start subtracting from the Ones column.',
      'When top Ones < bottom Ones, borrow 1 Ten (= 10 Ones) from the Tens column.',
      'Verify every answer by adding back: Difference + Subtrahend = Starting Number.',
    ],
  },
  {
    match: /\b(add|addition|plus|carrying)\b/i,
    topicTitle: 'Addition — Combining Quantities & Column Carrying',
    subject: 'Mathematics',
    definition:
      'Addition combines two or more numbers into one total sum (symbol: +). When digits in a column add up to 10 or more, write down the Ones digit and carry the extra Ten over to the next column left.',
    everydayHook:
      'Adding 48 + 37 sticker points from Monday and Tuesday? Add the Ones first (8 + 7 = 15: write 5, carry 1), then add Tens (4 + 3 + 1 = 8) to get 85!',
    slides: [
      {
        title: '1. Place Value Addition & Simple Sums (24 + 13)',
        corePoint: 'Line up Ones under Ones and Tens under Tens, working cleanly from right to left.',
        bullets: [
          'Ones: 4 + 3 = 7.',
          'Tens: 2 + 1 = 3.',
          'Worked Result: 24 + 13 = 37.',
        ],
        workedExample: 'Commutative Property Check: 24 + 13 = 37 AND 13 + 24 = 37!',
        spokenScript:
          'Slide one: Simple addition lines up ones under ones and tens under tens. For 24 plus 13, 4 plus 3 is 7 ones, and 2 plus 1 is 3 tens, making 37.',
      },
      {
        title: '2. Vertical Column Addition With Carrying (48 + 37)',
        corePoint: 'Whenever a column sums to 10 or more, write the right-hand digit below and carry 1 to the column on the left.',
        bullets: [
          'Step 1 (Ones): 8 + 7 = 15 (1 Ten + 5 Ones). Write 5 under Ones, carry +1 above Tens.',
          'Step 2 (Tens): 4 + 3 + 1 (carried) = 8 Tens.',
          'Step 3 (Final Sum & Check): 48 + 37 = 85. Inverse check: 85 − 37 = 48 ✓',
        ],
        workedExample: 'Worked Example 2: 67 + 29 -> 7 + 9 = 16 (write 6, carry 1) -> 6 + 2 + 1 = 9 -> Answer: 96.',
        spokenScript:
          'Slide two: Addition with carrying! Look at 48 plus 37. In the ones column, 8 plus 7 equals 15. Write 5 in ones and carry 1 ten to the tens column. Now add tens: 4 plus 3 plus 1 carried equals 8, giving 85!',
      },
    ],
    visualBreakdown: [
      {
        category: 'Column Carrying Steps',
        items: [
          { label: '48 + 37 = 85', detail: '8 + 7 = 15 (carry 1)', example: 'Tens: 4 + 3 + 1 = 8' },
          { label: 'Inverse Check', detail: 'Verify by subtracting', example: '85 − 37 = 48 ✓' },
        ],
      },
    ],
    shortRead: {
      title: 'Why Carrying Works in Base-Ten Addition',
      passage: [
        'Each column holds only single digits 0–9. Whenever 8 + 7 makes 15 Ones, 10 of those Ones bundle cleanly into 1 Ten (+1 carried left), leaving 5 in the Ones place.',
      ],
      checkQuestion: 'In 48 + 37, what happens in the Ones column first?',
      options: [
        '8 + 7 = 15, so write 5 and carry 1 Ten to Tens',
        'Write 15 both digits under Ones -> 715',
        'Subtract 8 − 7 = 1',
      ],
      correctIndex: 0,
      explanation: '8 + 7 = 15 bundles 10 Ones into 1 carried Ten, leaving 5 Ones -> 85 total!',
    },
    practicalLab: {
      title: 'Solve With Carrying (+75 SP)',
      instruction: 'Compute 59 + 36 showing your carried Ten and final inverse subtraction check.',
      hint: '9 + 6 = 15 (write 5, carry 1). Tens: 5 + 3 + 1 = 9.',
      starterPrompt: 'Type your column working for 59 + 36:',
      sampleAnswer: 'Ones: 9 + 6 = 15 (write 5, carry 1). Tens: 5 + 3 + 1 = 9. Answer = 95. Check: 95 − 36 = 59.',
      expectedKeywords: ['95'],
    },
    takeaways: [
      'Start from the Ones column on the right.',
      'When a column reaches 10 or above, carry the Tens digit left.',
    ],
  },
  {
    match: /\b(multiply|multiplication|times|divide|division)\b/i,
    topicTitle: 'Multiplication & Division — Arrays, Partial Products & Sharing',
    subject: 'Mathematics',
    definition:
      'Multiplication repeats equal groups rapidly (24 × 6 = 144), while Division splits a total equally into groups (144 ÷ 6 = 24). They are opposite inverse operations!',
    everydayHook:
      'Buying 6 boxes with 24 crayons each? Instead of counting 144 crayons one by one, multiply (20 × 6) + (4 × 6) = 120 + 24 = 144!',
    slides: [
      {
        title: '1. Multiplication by Partial Products (24 × 6)',
        corePoint: 'Split multi-digit numbers into Tens + Ones, multiply each part, and add them cleanly!',
        bullets: [
          'Split 24 into 20 + 4.',
          'Multiply Tens: 20 × 6 = 120.',
          'Multiply Ones: 4 × 6 = 24 -> Total: 120 + 24 = 144.',
        ],
        workedExample: 'Vertical Check: 6 × 4 = 24 (write 4, carry 2) -> 6 × 2 = 12 + 2 = 14 -> 144!',
        spokenScript:
          'Slide one: Multiplying 24 by 6 using place value. Split 24 into 20 plus 4. Twenty times 6 equals 120, and 4 times 6 equals 24. Add 120 plus 24 to get 144!',
      },
      {
        title: '2. Division & Long Division Check (84 ÷ 4)',
        corePoint: 'Divide digit-by-digit from left to right (Tens first, then Ones) and multiply back to check.',
        bullets: [
          'Tens: How many 4s fit in 8? 2 (since 4 × 2 = 8).',
          'Ones: How many 4s fit in 4? 1 (since 4 × 1 = 4).',
          'Answer: 84 ÷ 4 = 21. Check: 21 × 4 = 84 ✓',
        ],
        workedExample: 'With Remainder: 29 ÷ 4 -> 4 × 7 = 28, remainder 29 − 28 = 1 -> 7 R 1!',
        spokenScript:
          'Slide two: Division shares equally from left to right. For 84 divided by 4, 8 tens divided by 4 equals 2 tens, and 4 ones divided by 4 equals 1 one, giving 21. Multiply back 21 times 4 equals 84!',
      },
    ],
    visualBreakdown: [
      {
        category: 'Worked Operations',
        items: [
          { label: '24 × 6 = 144', detail: 'Partial products', example: '(20 × 6) + (4 × 6) = 120 + 24' },
          { label: '84 ÷ 4 = 21', detail: 'Equal sharing + check', example: '21 × 4 = 84 ✓' },
        ],
      },
    ],
    shortRead: {
      title: 'Multiplication & Division Fact Families',
      passage: [
        'Every multiplication fact gives two division checks automatically: if 12 × 7 = 84, then 84 ÷ 7 = 12 and 84 ÷ 12 = 7.',
      ],
      checkQuestion: 'Using partial products, what is (30 × 4) + (6 × 4) equal to for 36 × 4?',
      options: ['144', '126', '94'],
      correctIndex: 0,
      explanation: '30 × 4 = 120 and 6 × 4 = 24; 120 + 24 = 144!',
    },
    practicalLab: {
      title: 'Compute & Check (+75 SP)',
      instruction: 'Work out 32 × 5 step by step using Tens and Ones, then write its inverse division check.',
      hint: '(30 × 5) + (2 × 5) = 150 + 10.',
      starterPrompt: 'Write your step-by-step working for 32 × 5:',
      sampleAnswer: '30 × 5 = 150, 2 × 5 = 10 -> 150 + 10 = 160. Check: 160 ÷ 5 = 32.',
      expectedKeywords: ['160'],
    },
    takeaways: [
      'Split large numbers into Tens + Ones for fast accurate multiplication.',
      'Check multiplication with division and division with multiplication.',
    ],
  },
  {
    match: /\b(spell|spelling|phonics|syllable|word formation|lexicore|vocabulary)\b/i,
    topicTitle: 'Spelling & Word Building — Syllables, Phonics & Patterns',
    subject: 'English & LexiCore',
    definition:
      'Accurate spelling combines hearing letter sounds (phonics), breaking long words into spoken beats (syllables), and spotting tricky English letter patterns (prefixes, suffixes, silent letters, and double consonants).',
    everydayHook:
      'Long words like "ed-u-ca-tion" or "un-believ-a-ble" feel intimidating only until you snap them into bite-sized syllable blocks!',
    slides: [
      {
        title: '1. Break Every Long Word Into Syllable Beats',
        corePoint: 'Every syllable contains at least one vowel sound (a, e, i, o, u, or y).',
        bullets: [
          'Example 1: ed · u · ca · tion (4 clear beats — spot "-tion" saying "shun").',
          'Example 2: to · mor · row (one m, double r — remember: 1 Tom, 2 r’s!).',
          'Example 3: nec · es · sar · y (1 collar "c", 2 sleeves "ss" — never mix them up!).',
        ],
        workedExample: '"environment" -> en · vi · ron · ment (4 beats — do not drop the silent-sounding "n" in iron!).',
        spokenScript:
          'Slide one: Smart spelling starts with breaking big words into syllable beats. Listen to education: ed, u, ca, tion. Remember necessary with one c for collar and two s’s for sleeves!',
      },
      {
        title: '2. Phonics Blends, Silent Letters & Word Families',
        corePoint: 'Root words + Prefixes (un-, re-, dis-) + Suffixes (-tion, -ment, -ful) keep predictable patterns.',
        bullets: [
          'Silent Letters: know (silent k), write (silent w), honest (silent h), island (silent s).',
          'Drop Silent-E before vowel suffixes: hope + ing = hoping (keep E before consonant: hopeful).',
          'I-before-E Rule: believe, friend (except after C: receive, ceiling).',
        ],
        workedExample: 'care + ful = careful (only ONE L in "-ful"); happy + ness = happiness (y -> i before -ness).',
        spokenScript:
          'Slide two: Prefixes, suffixes, and silent letters. When adding a suffix starting with a vowel like i-n-g to hope, drop the silent e to spell hoping. And remember i before e except after c, as in friend and receive!',
      },
    ],
    visualBreakdown: [
      {
        category: 'Syllable Chunking',
        items: [
          { label: 'ed · u · ca · tion', detail: 'Ending pattern -tion', example: 'celebration, station, nation' },
          { label: 'nec · es · sar · y', detail: '1 C, 2 S rule', example: 'Always double the S, single C' },
        ],
      },
      {
        category: 'Suffix Spelling Rules',
        items: [
          { label: 'hope → hoping', detail: 'Drop silent E + ing', example: 'make → making, write → writing' },
          { label: 'happy → happiness', detail: 'Change Y → I + ness', example: 'busy → business, carry → carried' },
        ],
      },
    ],
    shortRead: {
      title: 'The Four-Step Spelling Super-Check',
      passage: [
        'Champion spellers never guess randomly. Look at the word, Say it slowly in syllables, Cover it while spelling aloud, Write it cleanly, and Check each vowel team and double consonant!',
      ],
      checkQuestion: 'Which spelling applies the "change y to i before -ness" rule correctly?',
      options: ['happiness', 'happyness', 'happines'],
      correctIndex: 0,
      explanation: 'When a consonant precedes Y (hap-p-y), change Y to I before adding -ness -> happiness!',
    },
    practicalLab: {
      title: 'Break & Spell Correctly (+75 SP)',
      instruction: 'Break "beautiful" or "friend" into syllable/phonics parts and write one clean example sentence using it.',
      hint: 'beau · ti · ful (note: one L at the end "-ful").',
      starterPrompt: 'Write your syllable breakdown and sentence:',
      sampleAnswer: 'beau · ti · ful — Our classroom looks bright and beautiful today!',
      expectedKeywords: [],
    },
    takeaways: [
      'Chunk big words into vowel-led syllables before writing.',
      'Check silent letters, -tion endings, and Y -> I suffix changes.',
    ],
  },
  {
    match: /\b(ecosystems?|habitats?|food\s*chains?|food\s*webs?|biome|biotic|abiotic)\b/i,
    topicTitle: 'Ecosystems & Habitats — Living Communities',
    subject: 'Sciences',
    definition:
      'An ecosystem is a living community where plants, animals, and microscopic organisms interact closely with non-living surroundings like sunlight, water, air, soil, and rocks. A habitat is the exact natural home inside an ecosystem where an organism finds food, water, and shelter.',
    everydayHook:
      'Think of a freshwater pond or a tropical rainforest: frogs, reeds, fish, sunbeams, mud, and water all depend on each other every hour to stay in balance!',
    slides: [
      {
        title: '1. Living (Biotic) vs. Non-Living (Abiotic) Parts',
        corePoint:
          'Every healthy ecosystem connects two essential teams: Biotic (living things) + Abiotic (non-living physical factors).',
        bullets: [
          'Biotic Factors: Green plants, birds, fish, insects, worms, and fungi.',
          'Abiotic Factors: Sunlight, clean water, oxygen air, soil minerals, and temperature.',
          'Interdependence: Plants need sunlight & water; animals breathe oxygen from plants and eat plants or smaller animals.',
        ],
        workedExample:
          'In a freshwater pond ecosystem: reeds and fish are biotic; sunlight, pond water, and pebbles are abiotic.',
        spokenScript:
          'Slide one: Living and non-living parts of an ecosystem. Every ecosystem blends biotic living organisms—like plants, frogs, and fish—with abiotic non-living essentials like sunlight, water, air, and soil.',
      },
      {
        title: '2. Food Chains & Energy Flow (Producers to Decomposers)',
        corePoint:
          'Sunlight powers green Producers first; energy then travels step by step to Consumers and finally Decomposers recycle nutrients back into soil.',
        bullets: [
          'Producers: Green plants make their own food using sunlight (grass, oak leaves, pond algae).',
          'Consumers: Herbivores eat plants (rabbit, zebra); Carnivores eat animals (eagle, lion); Omnivores eat both.',
          'Decomposers: Fungi, earthworms, and bacteria break down dead leaves into rich soil nutrients.',
        ],
        workedExample:
          'Grass (Producer) → Grasshopper (Primary Consumer) → Frog (Secondary Consumer) → Eagle (Top Predator).',
        spokenScript:
          'Slide two: Food chains and energy flow. Energy enters through green plant producers trapping sunlight, passes to herbivores and carnivores along the food chain, and decomposers like fungi return nutrients to the soil.',
      },
      {
        title: '3. World Habitats & Protecting Balance',
        corePoint:
          'Different species adapt body features to survive inside specific habitats—from ocean coral reefs to dry deserts and cool forests.',
        bullets: [
          'Desert Habitat: Camels store fat reserves & cacti have waxy spines to save scarce water.',
          'Aquatic Habitat: Fish use streamlined fins and gills to extract oxygen underwater.',
          'Balance Matters: Polluting rivers or clearing forests removes shelter and breaks the food web.',
        ],
        workedExample:
          'Polar bears thrive in icy Arctic habitats thanks to thick blubber and warm fur; cactus plants thrive in deserts with deep roots.',
        spokenScript:
          'Slide three: World habitats and adaptation. Camels and cacti save water in deserts, fish breathe with gills in rivers and oceans, and protecting clean water and trees keeps every habitat alive and balanced.',
      },
    ],
    visualBreakdown: [
      {
        category: 'Ecosystem Roles',
        items: [
          { label: 'Producer', detail: 'Makes food using sun', example: 'Green grass, algae, oak tree' },
          { label: 'Consumer & Decomposer', detail: 'Transfers & recycles energy', example: 'Rabbit, eagle, fungi' },
        ],
      },
      {
        category: 'Habitats & Adaptation',
        items: [
          { label: 'Biotic vs Abiotic', detail: 'Living + Non-living', example: 'Fish + Clean water + Sunlight' },
          { label: 'Global Habitats', detail: 'Adapted homes', example: 'Ocean reef, Desert, Rainforest' },
        ],
      },
    ],
    shortRead: {
      title: 'How One Missing Link Shifts an Entire Food Web',
      passage: [
        'Every organism inside a habitat plays a vital job. If heavy pollution wipes out green water plants in a river, insects lose food, frogs starve next, and visiting herons must fly elsewhere.',
        'Conservation protects both living wildlife and clean abiotic water, air, and soil so entire ecosystems flourish together.',
      ],
      checkQuestion: 'Which organism acts as a PRODUCER starting almost every food chain?',
      options: ['Green plant capturing sunlight', 'Lion hunting prey', 'Eagle soaring above hills'],
      correctIndex: 0,
      explanation: 'Green plants capture sunlight energy by photosynthesis, starting the food chain as producers!',
    },
    practicalLab: {
      title: 'Build a 4-Step Food Chain',
      instruction: 'Write a 3 or 4-step food chain (Producer → Herbivore → Carnivore) and name the habitat it belongs to.',
      hint: 'Example: Clover → Rabbit → Fox (Temperate Woodland Habitat) or Algae → Small Fish → Heron (Freshwater Pond).',
      starterPrompt: 'Write your habitat & food chain below:',
      sampleAnswer: 'Freshwater Pond: Pondweed (Producer) -> Tadpole (Herbivore) -> Frog (Consumer) -> Heron (Carnivore).',
      expectedKeywords: [],
    },
    takeaways: [
      'Ecosystem = Biotic living community + Abiotic physical environment.',
      'Energy flows: Sunlight → Producers (plants) → Consumers → Decomposers.',
      'Protecting clean air, water, and habitats keeps food chains in balance.',
    ],
  },
];

function buildGenericConceptLesson(params: {
  concept: string;
  rawQuestion: string;
  subject: string;
  gradeLevel: string;
  style: LearningStyleId;
  wikiExtract?: string | null;
}): EdinaVirtualLesson {
  const cleanConcept = params.concept;
  const titled = titleCase(cleanConcept);
  const styleLead = buildStyleToneLead(params.style, cleanConcept);
  const domain = detectTopicDomain(params.rawQuestion, params.subject);
  const mathSol = domain.mathSolution;

  const safeWiki =
    params.wikiExtract && !/complete\s+term-by-term\s+lesson\s+notes/i.test(params.wikiExtract)
      ? params.wikiExtract.trim()
      : '';
  const coreDef = mathSol
    ? `${titled} — ${mathSol.expression}. Steps: ${mathSol.steps.join(' ')} (${mathSol.verification})`
    : domain.spellingInfo
    ? `${domain.spellingInfo.spellingTip}`
    : safeWiki
    ? safeWiki
    : `${titled} is a core concept in ${params.subject} explaining how key parts connect to solve real problems clearly and accurately.`;

  const introCards = [
    `Welcome to class, explorer! Today we are diving straight into ${titled} in ${params.subject}.`,
    styleLead,
    coreDef,
    `Next on the whiteboard, we will break ${titled} into clear parts, inspect concrete examples, and practise together step by step.`,
  ];

  const slides: LessonSlide[] = mathSol
    ? [
        {
          title: `1. ${mathSol.title}`,
          corePoint: `${mathSol.expression} — Verified Step-by-Step Solution`,
          bullets: mathSol.steps.slice(0, 4),
          workedExample: `Final Answer: ${mathSol.answer}  |  Check: ${mathSol.verification}`,
          spokenScript: `Slide one: Let us work through ${mathSol.expression} step by step. ${mathSol.steps.join(' ')} Final answer: ${mathSol.answer}.`,
        },
        {
          title: `2. How to Check & Practise (${titled})`,
          corePoint: mathSol.verification,
          bullets: [
            'Always align place values cleanly (Hundreds, Tens, Ones).',
            'Work systematically from right to left unless dividing.',
            'Test your answer using the opposite (inverse) operation!',
          ],
          workedExample: `Launch the Interactive MathMotion Studio below to adjust numbers live and watch the visual proof!`,
          spokenScript: `Slide two: Always verify your calculation using the inverse operation: ${mathSol.verification}. Open the MathMotion Studio below whenever you want to experiment with new numbers!`,
        },
      ]
    : [
        {
          title: `1. Core Meaning of ${titled}`,
          corePoint: coreDef,
          bullets: [
            `Target Concept: ${titled} (${params.subject} · ${params.gradeLevel}).`,
            `Ask First: What is the clearest one-sentence definition of ${titled}?`,
            `Connect to Life: Picture where ${titled} shows up outside the textbook.`,
          ],
          workedExample: `Start any explanation of ${titled} by giving its clear definition first, followed by one real-world example you can picture immediately.`,
          spokenScript: `Slide one: The core meaning of ${titled}. ${coreDef} Notice how starting with a clear picture makes every question about ${titled} much easier to handle.`,
        },
        {
          title: `2. How ${titled} Works Step by Step`,
          corePoint: `Break ${titled} into Cause -> Rule -> Real Example instead of trying to memorize everything at once.`,
          bullets: [
            `Identify the main parts or key terms inside ${titled}.`,
            `Trace how one change leads to the next result cleanly.`,
            `Check for common mistakes or look-alike terms students confuse with ${titled}.`,
          ],
          workedExample: `When answering a class or exam question about ${titled}, write: (1) Definition, (2) Key rule or feature, (3) Concrete example.`,
          spokenScript: `Slide two: How ${titled} works step by step. Break it into three steady beats: first define ${titled} cleanly, second state its main rule or feature, and third anchor it with one concrete example.`,
        },
      ];

  const directAnswer = mathSol
    ? [
        `Tutor Edina · ${mathSol.title}`,
        ``,
        `Solved Expression: ${mathSol.expression}`,
        ``,
        `Step-by-Step Workings:`,
        ...mathSol.steps.map((s, i) => `${i + 1}. ${s}`),
        ``,
        `Check: ${mathSol.verification}`,
      ].join('\n')
    : [
        `Tutor Edina · ${titled} (${params.subject})`,
        ``,
        `Clear Meaning: ${coreDef}`,
        ``,
        `How to Remember ${titled}:`,
        `1. State the exact meaning simply without hiding behind heavy words.`,
        `2. Picture one real-life situation or example where ${titled} appears.`,
        `3. Test yourself: Explain ${titled} in one clean sentence to a friend.`,
      ].join('\n');

  const baseLesson: Omit<EdinaVirtualLesson, 'slideQuizQuestions' | 'notebook' | 'podcastTurns' | 'finalQuizQuestions'> = {
    topic: titled,
    cleanConcept,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    introCards,
    spokenWelcome: introCards.join(' '),
    slides,
    visualBreakdown: [
      {
        category: `${titled} Anatomy`,
        items: [
          { label: 'Core Definition', detail: 'Exact meaning', example: coreDef.slice(0, 110) },
          { label: 'Key Check', detail: 'How to spot it', example: `Check how ${titled} behaves in a real example` },
        ],
      },
      {
        category: 'Mastery Checklist',
        items: [
          { label: 'Own Words', detail: 'Comprehension test', example: `Can you teach ${titled} in 15 seconds?` },
          { label: 'Real Example', detail: 'Practical proof', example: `Connect ${titled} to daily life or school work` },
        ],
      },
    ],
    shortRead: {
      title: `Understanding ${titled} Clearly`,
      passage: [
        coreDef,
        `Strong learners do not simply recite ${titled} word for word—they test their understanding by spotting ${titled} in everyday situations and explaining how it works in plain language.`,
      ],
      checkQuestion: `What is the strongest first step when explaining "${titled}"?`,
      options: [
        `Give its clear core meaning and attach one concrete example`,
        `Skip straight to guessing without checking what ${titled} means`,
        `Copy unrelated notes from a different topic`,
      ],
      correctIndex: 0,
      explanation: `Always open with the clear definition of ${titled}, then reinforce it with a real, recognizable example!`,
    },
    practicalLab: {
      title: `Explain ${titled} in Your Own Words`,
      instruction: `Write 1–2 sentences defining ${titled} in your own words and giving one clear example.`,
      hint: `Start with: "${titled} means..." and follow with "For example,..."`,
      starterPrompt: `Write your explanation & example of ${titled}:`,
      sampleAnswer: `${titled}: ${coreDef}`,
      expectedKeywords: [],
    },
    roundUp: {
      takeaways: [
        `You explored the clear core meaning of ${titled}.`,
        `Always pair definitions with one real-world example to lock understanding in.`,
        `Use the Ask Anything tab whenever you want extra examples of ${titled}.`,
      ],
      closingSpoken: `Wonderful focus today on ${titled}! Keep connecting big ideas to clear everyday examples, and ask me anything whenever you want more practice.`,
    },
    directAnswer,
    directSpoken: `Let us understand ${titled} clearly. ${coreDef} Remember to pair the meaning with one everyday example so it sticks right away.`,
  };

  return enrichLessonWithStudioModules(baseLesson);
}

export function enrichLessonWithStudioModules(
  base: Omit<EdinaVirtualLesson, 'slideQuizQuestions' | 'notebook' | 'podcastTurns' | 'finalQuizQuestions'> &
    Partial<Pick<EdinaVirtualLesson, 'slideQuizQuestions' | 'notebook' | 'podcastTurns' | 'finalQuizQuestions'>>
): EdinaVirtualLesson {
  const isNoun = /\bnouns?\b/i.test(base.topic) || /\bnouns?\b/i.test(base.cleanConcept);
  const isFraction = /\bfractions?\b/i.test(base.topic) || /\bfractions?\b/i.test(base.cleanConcept);
  const isPhoto = /\bphotosynthesis\b/i.test(base.topic) || /\bphotosynthesis\b/i.test(base.cleanConcept);

  const slideQuizQuestions: SlideQuizQuestion[] =
    base.slideQuizQuestions && base.slideQuizQuestions.length >= 3
      ? base.slideQuizQuestions
      : isNoun
      ? [
          {
            question: 'What is a noun?',
            options: [
              'An action word showing movement only',
              'A naming word for a person, place, animal, thing, or idea',
              'A punctuation mark placed at the end of a sentence',
              'A joining word like "because" or "and"',
            ],
            correctIndex: 1,
            explanation: 'Correct! A noun names a person, place, animal, thing, or abstract idea.',
          },
          {
            question: 'Which list contains ONLY Proper Nouns (specific names needing capitals)?',
            options: [
              'city, girl, river, school',
              'Victoria, London, Tokyo, December',
              'happy, quickly, tall, yellow',
              'run, jump, eat, write',
            ],
            correctIndex: 1,
            explanation: 'Spot on! Victoria, London, Tokyo, and December are exact proper nouns and always begin with capital letters.',
          },
          {
            question: 'Identify ALL nouns in: "Chidinma placed a red notebook on the desk."',
            options: [
              'placed, red',
              'Chidinma, notebook, desk',
              'on, the, red',
              'placed, on, desk',
            ],
            correctIndex: 1,
            explanation: 'Yes! Chidinma (person), notebook (thing), and desk (thing) are the three nouns in that sentence.',
          },
          {
            question: 'Which word is an Abstract Noun (an idea or quality you cannot physically touch)?',
            options: ['chalkboard', 'basket', 'honesty', 'bicycle'],
            correctIndex: 2,
            explanation: 'Brilliant! Honesty names an important idea/quality rather than a physical object.',
          },
          {
            question: 'Which word is a Collective Noun naming a group acting together?',
            options: ['team', 'spoon', 'blue', 'yesterday'],
            correctIndex: 0,
            explanation: 'Well done! "Team" is a collective noun naming a whole group of players as one unit.',
          },
        ]
      : isFraction
      ? [
          {
            question: 'In the fraction 3/8, what does the denominator (8) tell us?',
            options: [
              'How many slices are missing',
              'Total equal slices making one whole loaf',
              'Only the shaded slices eaten',
              'Multiply 3 by 8 first',
            ],
            correctIndex: 1,
            explanation: 'Right! The denominator on the bottom shows the total equal slices in one whole.',
          },
          {
            question: 'Which fraction equals 1/2?',
            options: ['1/3', '3/8', '4/8', '2/5'],
            correctIndex: 2,
            explanation: 'Exactly! 4 out of 8 equal slices is half of the whole (4/8 = 1/2).',
          },
          {
            question: 'What is 2/7 + 3/7?',
            options: ['5/14', '5/7', '6/7', '1/7'],
            correctIndex: 1,
            explanation: 'Correct! Never add denominators — match them and add the tops: 2 + 3 = 5 over 7.',
          },
          {
            question: 'What is 1/2 + 1/4?',
            options: ['2/6', '3/4', '2/4', '1/6'],
            correctIndex: 1,
            explanation: 'Convert 1/2 to 2/4 first, then 2/4 + 1/4 = 3/4!',
          },
        ]
      : isPhoto
      ? [
          {
            question: 'Which green pigment inside plant leaves captures sunlight for photosynthesis?',
            options: ['Haemoglobin', 'Chlorophyll', 'Starch', 'Glucose'],
            correctIndex: 1,
            explanation: 'Correct! Chlorophyll gives leaves their green colour and traps sunlight energy.',
          },
          {
            question: 'Which gas enters leaf stomata as a raw ingredient for photosynthesis?',
            options: ['Carbon dioxide', 'Oxygen', 'Helium', 'Neon'],
            correctIndex: 0,
            explanation: 'Yes! Leaves take in carbon dioxide from the air and water from the soil.',
          },
          {
            question: 'What two useful products come out of photosynthesis?',
            options: [
              'Salt and nitrogen',
              'Glucose (sugar) and oxygen',
              'Carbon dioxide and mud',
              'Ash and smoke',
            ],
            correctIndex: 1,
            explanation: 'Great job! Plants produce glucose food for growth and release oxygen into the air.',
          },
        ]
      : [
          {
            question: `What is the best one-line summary of ${base.topic}?`,
            options: [
              base.slides[0]?.corePoint || `${base.cleanConcept} helps explain real ideas cleanly.`,
              'Always skip the definition and guess randomly.',
              'None of the examples connect to real life.',
            ],
            correctIndex: 0,
            explanation: `Yes! ${base.slides[0]?.corePoint || base.topic}`,
          },
          {
            question: base.shortRead.checkQuestion,
            options: base.shortRead.options,
            correctIndex: base.shortRead.correctIndex,
            explanation: base.shortRead.explanation,
          },
          {
            question: `Which habit helps you master ${base.cleanConcept} fastest?`,
            options: [
              `Connect ${base.cleanConcept} to one real example and explain it in your own words`,
              'Memorize a sentence without checking what it means',
              'Ignore practice questions completely',
            ],
            correctIndex: 0,
            explanation: 'Paired definition + real example + quick practice makes every concept stick!',
          },
        ];

  const defaultNotebook: NotebookLesson = base.notebook ?? {
    learningObjectives: [
      `Define ${base.cleanConcept} clearly in plain everyday words`,
      `Distinguish key rules and patterns inside ${base.topic}`,
      `Spot real-world examples of ${base.cleanConcept} accurately`,
      `Apply ${base.cleanConcept} in short practice tasks and quizzes`,
    ],
    calloutHeading: `WHAT THIS CONCEPT MEANS IN DAILY LIFE`,
    calloutText:
      base.slides[0]?.workedExample ||
      base.introCards[3] ||
      `Seeing ${base.cleanConcept} in everyday speech, reading, and class tasks turns rules into clear understanding.`,
    pages: [
      {
        heading: base.topic,
        body: [
          base.slides[0]?.corePoint || base.shortRead.passage[0] || '',
          ...(base.shortRead.passage || []),
        ].filter(Boolean),
        exampleTitle: `Worked Example · ${base.topic}`,
        exampleBody:
          base.slides[1]?.workedExample ||
          base.slides[0]?.workedExample ||
          base.practicalLab.sampleAnswer,
      },
      {
        heading: `Key Patterns to Remember (${base.slides.length} Takeaways)`,
        body: base.roundUp.takeaways,
        exampleTitle: `Try Before Finishing`,
        exampleBody: `${base.practicalLab.instruction} Sample: ${base.practicalLab.sampleAnswer}`,
      },
    ],
    readingQuizQuestions: [
      {
        question: base.shortRead.checkQuestion,
        options: base.shortRead.options,
        correctIndex: base.shortRead.correctIndex,
        explanation: base.shortRead.explanation,
      },
      ...slideQuizQuestions.slice(0, 2),
    ],
  };

  const isEcosystem = /\b(ecosystem|habitat|food\s*chain|biome|producer|decomposer)\b/i.test(
    base.topic
  );
  const isSubtraction = /\b(subtract|subtraction|minus|take\s*away|borrow|regroup)\b/i.test(
    base.topic
  );

  const defaultPodcast: PodcastTurn[] =
    base.podcastTurns && base.podcastTurns.length >= 6
      ? base.podcastTurns
      : isNoun
      ? [
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Welcome back to the Edvoura Interview Desk! I'm Eddy, and today I'm interviewing Tutor Edina about Nouns. Tutor Edina, let's start from the ground up — if I'm explaining Nouns to a classmate from scratch, how should I picture them in everyday life?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Great opening question, Eddy! Every time you look around a room, walk down a street, or reflect on your feelings, your brain relies on naming words. A noun gives an identity to any person like a doctor, any place like Tokyo, any animal like an eagle, any physical thing like a notebook, or even an invisible idea like courage. Without nouns, sentences wouldn't know who or what the action belongs to!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `That really clicks! Okay, here is a tricky question students debate all the time: you taught us that verbs show action and nouns name things. So in the sentence "Swimming builds strong lungs," isn't swimming an action — how can it be a noun?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Ooh, what a sharp, thoughtful challenge, Eddy! Listen closely to the job the word is doing in that sentence. We aren't watching someone splash in a pool right now — we are naming the entire activity itself! When an -ing word acts as the subject or object naming an activity, grammarians call it a gerund, and it behaves completely like a noun. Always check what job a word performs inside that exact sentence!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Aha! What about "school bus" or "silence"? If "school" is a place, why does it sit in front of "bus" like a describing word, and can something invisible like "music" or "honesty" really be tested the same way?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Look how neatly both rules work together, Eddy. First, when "school" stands right before "bus," it narrows down which kind of bus we mean, so it acts as a noun modifier while "bus" stays the main noun. Second, use your five senses test: if you can hear, touch, taste, see, or smell it — like sound waves of music — it is a concrete noun; if it only exists in thoughts and values — like honesty or justice — it is an abstract noun!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Masterclass as always, Tutor Edina! Listeners, keep that five-senses test and word-job check locked in — let's take on our 10-question mastery quiz next!`,
          },
        ]
      : isEcosystem
      ? [
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Welcome to the Edvoura Science Interview Desk! I'm Eddy, sitting down with Tutor Edina to explore Ecosystems and Habitats. Tutor Edina, first question: if I look at a small puddle in a city park with grass, soil, and sunlight, does that count as an ecosystem, or does an ecosystem have to be as massive as the Amazon Rainforest?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Wonderful question, Eddy! Scale does not define an ecosystem — interaction does! An ecosystem is simply any community where living organisms (biotic factors like plants, microbes, insects, and birds) interact continuously with non-living elements (abiotic factors like sunlight, water, soil, temperature, and air). So yes, a pond, a backyard garden, a desert oasis, and an entire coral reef are all complete ecosystems because energy and nutrients cycle through them every second!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Whoa, that flips how I pictured it! Now let me push deeper on habitats and food chains: students often mix up "habitat" and "ecosystem," and also wonder what would actually happen if decomposers suddenly vanished from a forest. Break that down for us!`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Think of a habitat as a living thing's specific home address — for instance, a polar bear's snowy coast or a frog's lily pond — whereas the ecosystem is the whole neighbourhood connecting every living creature with water, weather, and energy. Now, if decomposers like fungi, earthworms, and soil bacteria disappeared, dead leaves and waste would pile up forever and essential minerals would stay locked away! Producers could not grow healthy soil food, and the entire food chain would collapse from the ground up.`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `So decomposers are literally nature's recyclers! Before we wrap up, what is the golden rule students should remember when tracing energy from the Sun through an ecosystem test question?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Follow the arrow carefully, Eddy! In every food chain, arrows point in the direction energy flows: starting from sunlight into green producers through photosynthesis, then to herbivores (primary consumers), then to carnivores or omnivores, and finally back through decomposers to enrich the soil. Always check both the living connections and non-living supports like water and light!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Crystal clear! Thank you, Tutor Edina — and learners, let's put our ecosystem detective skills to the test in the 10-question mastery quiz!`,
          },
        ]
      : isSubtraction
      ? [
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Welcome to the Edvoura Math Interview Studio! I'm Eddy, and I have Tutor Edina in the hot seat today talking Subtraction. Tutor Edina, why do students sometimes make mistakes on vertical subtraction even when they already know basic counting?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `I love that you asked that right away, Eddy! Most subtraction slips happen not from bad counting, but from losing track of place value — Ones, Tens, and Hundreds! Imagine buying groceries for 27 dollars with a 54-dollar budget: you cannot take 7 single coins away from 4 single coins without trading one 10-note into ten 1-coins first. Subtraction is never guessing — it is fair trading across place-value columns!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Ah — trading a ten for ten ones makes regrouping so visual! What about the classic trap when there is a zero in the top number, like subtracting 16 from 40? How should learners handle that cleanly?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Zero simply tells us that column currently holds nothing to give, Eddy! So in 40 minus 16, look at the Ones column: 0 cannot take away 6. Knock calmly next door on the 4 Tens — borrow 1 Ten so the Tens column drops from 4 to 3, and carry that bundle of 10 into the Ones column so 0 becomes 10! Now 10 minus 6 equals 4, and 3 Tens minus 1 Ten equals 2 Tens — giving 24 cleanly!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `And once a student finishes calculating 24, how can they check with 100% certainty in two seconds that their answer is right before submitting?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Use the Reverse-Addition Check! Because addition and subtraction are opposite partners, adding your answer back to the number you subtracted should rebuild your starting total: 24 plus 16 equals 40! If it matches, your answer is rock solid.`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Reverse-Addition Check — zero guesswork! Ready learners? Let's crush the 10-question mastery quiz next!`,
          },
        ]
      : isFraction
      ? [
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Welcome to the Edvoura Studio Interview! I'm Eddy, and today I'm grilling Tutor Edina on Fractions. Tutor Edina, here's puzzle number one: if Mia eats half a tiny cookie and Liam eats half of a giant birthday cake, both ate one half — so why aren't their portions equal?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Brilliant opening puzzle, Eddy! A fraction describes a ratio — "1 out of 2 equal shares" — NOT a fixed physical measurement by itself! For two fractions to match in actual size, both must be cut from the EXACT SAME whole. Half of a giant cake holds far more crumbs than half of a small cookie, even though both represent 1/2 of their own whole!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `That makes total sense! Next question: why do teachers insist we NEVER add the bottom numbers straight across — like why isn't 1/2 plus 1/4 equal to 2/6?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Think about sharing a pizza, Eddy! Look at 2/6 — if you simplify 2/6, it is only 1/3, which is actually SMALLER than the 1/2 you started with! The bottom number, the denominator, tells you the SIZE of each slice, while the top number, the numerator, counts HOW MANY slices you hold. You must convert both fractions into matching-size slices (2/4 plus 1/4) before adding numerators to get 3/4!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `You can't shrink food by adding more food — matching slice sizes keeps arithmetic honest! What is your golden rule for comparing two tricky fractions fast in an exam?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `First check the benchmark 1/2! Compare whether each fraction sits above or below half of its denominator. And when two fractions are close, find a common denominator (or cross-multiply upward) so you compare equal-sized parts accurately every time.`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Crystal clear as always, Tutor Edina! Listeners, let's head straight into our 10-question mastery quiz and test our fraction radar!`,
          },
        ]
      : [
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Welcome back to the Edvoura Interview Desk! I'm Eddy, and today I'm interviewing Master Educator Tutor Edina on ${base.cleanConcept}. Tutor Edina, let's open with the big picture — why does ${base.cleanConcept} matter outside the classroom, and what mental image helps a student grasp it immediately?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Great place to begin, Eddy! Whenever we study ${base.cleanConcept}, I always want learners to picture how it works in real life before memorizing textbook terms. At its heart: ${base.slides[0]?.corePoint || base.shortRead.passage[0]}. Take a moment to picture this concrete example right beside you: ${base.slides[0]?.workedExample || base.practicalLab.sampleAnswer}. That everyday link is what turns abstract facts into lasting understanding.`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `That everyday picture helps immediately! Now let me ask a tougher interview question: what is the #1 mistake or hidden trap students bump into when exams twist ${base.cleanConcept} inside an unfamiliar problem?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Such an insightful question, Eddy! Most slips happen when students rush straight to guessing a surface word instead of testing the core rule step by step. Notice the key working principle: ${base.slides[1]?.corePoint || base.roundUp.takeaways[0]}. Whenever an exam problem disguises ${base.cleanConcept}, pause and trace that mechanism on one small worked case: ${base.slides[1]?.workedExample || base.slides[0]?.workedExample || base.practicalLab.sampleAnswer}`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Ooh, slowing down to test the core rule first saves so many marks! Before we wrap up, what final checklist should learners run through in their head before answering questions on ${base.cleanConcept}?`,
          },
          {
            speaker: 'edina',
            name: 'Tutor Edina',
            text: `Use this clean three-step teacher check, Eddy: (1) State the core meaning in plain words, (2) verify the key rule against cause and effect (${base.roundUp.takeaways[0] || ''}), and (3) check your answer against a real-world boundary case (${base.roundUp.takeaways[1] || ''}). Do those three things and you are completely ready!`,
          },
          {
            speaker: 'eddy',
            name: 'Eddy',
            text: `Three crystal-clear checks from Tutor Edina! Listeners, the interview studio has done its job — let's prove our mastery on the 10-question quiz next!`,
          },
        ];

  // Build 10 capstone mastery questions combining concept recognition, real-life examples, reading, and transfer
  const nounCapstone: SlideQuizQuestion[] = isNoun
    ? [
        ...slideQuizQuestions,
        {
          question: 'Which sentence uses a Proper Noun correctly with a capital letter?',
          options: [
            'My cousin travelled to london on monday.',
            'My cousin travelled to London on Monday.',
            'my Cousin travelled to London on monday.',
            'My cousin travelled to LOndon on MonDay.',
          ],
          correctIndex: 1,
          explanation: '"London" (city) and "Monday" (day) are proper nouns and must begin with capital letters.',
        },
        {
          question: 'Which noun below names a PLACE?',
          options: ['library', 'smiling', 'clever', 'running'],
          correctIndex: 0,
          explanation: '"Library" is a noun naming a place where books are read.',
        },
        {
          question: 'Identify the Collective Noun in: "A pride of lions rested near the river."',
          options: ['rested', 'near', 'pride', 'river'],
          correctIndex: 2,
          explanation: '"Pride" is the collective noun naming a group of lions.',
        },
        {
          question: 'Which pair shows a Common Noun matched with a Proper Noun?',
          options: [
            'boy → happy',
            'country → Japan',
            'quickly → run',
            'blue → yellow',
          ],
          correctIndex: 1,
          explanation: '"country" is general (common noun) and "Japan" is its specific capitalized name (proper noun).',
        },
        {
          question: 'Why are nouns essential in every clear story or sentence?',
          options: [
            'They tell who or what the sentence is about',
            'They only add punctuation at the end',
            'They replace all verbs in a paragraph',
            'They are only used in mathematics',
          ],
          correctIndex: 0,
          explanation: 'Nouns name the people, places, things, animals, and ideas so readers can picture your message clearly.',
        },
      ]
    : /\b(subtract|subtraction|minus|take away)\b/i.test(`${base.topic} ${base.cleanConcept}`)
    ? [
        ...slideQuizQuestions,
        {
          question: 'What is 15 − 6?',
          options: ['8', '9', '10', '21'],
          correctIndex: 1,
          explanation: 'Count back 6 from 15: 14, 13, 12, 11, 10, 9. Check: 9 + 6 = 15!',
        },
        {
          question: 'When solving 54 − 27 vertically, why do we borrow 1 Ten?',
          options: [
            'Because 4 Ones is smaller than 7 Ones',
            'Because 5 Tens is even',
            'Because subtraction always goes left to right',
            'To multiply by 10',
          ],
          correctIndex: 0,
          explanation: 'When top Ones (4) < bottom Ones (7), borrow 1 Ten (= 10 Ones) so 14 − 7 = 7!',
        },
        {
          question: 'Solve 54 − 27:',
          options: ['33', '27', '37', '81'],
          correctIndex: 1,
          explanation: '14 − 7 = 7 Ones, 4 − 2 = 2 Tens -> Answer: 27! Check: 27 + 27 = 54.',
        },
        {
          question: 'Which addition equation checks whether 63 − 28 = 35 is correct?',
          options: ['35 + 28 = 63', '63 + 28 = 91', '35 − 28 = 7', '63 + 35 = 98'],
          correctIndex: 0,
          explanation: 'Inverse check always adds Difference + Subtrahend = Starting Total (35 + 28 = 63)!',
        },
        {
          question: 'What is 70 − 24?',
          options: ['54', '46', '56', '44'],
          correctIndex: 1,
          explanation: 'Borrow 1 Ten: 6 Tens & 10 Ones -> 10 − 4 = 6, 6 − 2 = 4 -> 46!',
        },
        {
          question: 'A library has 45 books and pupils borrow 19. How many books remain?',
          options: ['26', '34', '36', '64'],
          correctIndex: 0,
          explanation: '15 − 9 = 6 Ones and 3 − 1 = 2 Tens -> 26 books remaining!',
        },
        {
          question: 'Subtracting 0 from any number (e.g., 19 − 0) always gives:',
          options: ['0', 'The exact same number (19)', '1', '10'],
          correctIndex: 1,
          explanation: 'Taking away zero leaves the starting amount completely unchanged!',
        },
      ]
    : /\b(ecosystems?|habitats?|food\s*chains?)\b/i.test(`${base.topic} ${base.cleanConcept}`)
    ? [
        ...slideQuizQuestions,
        {
          question: 'Which group contains ONLY non-living (abiotic) ecosystem factors?',
          options: [
            'Frogs, reeds, insects',
            'Sunlight, water, air, rocks',
            'Oak trees, birds, mushrooms',
            'Lions, grass, soil worms',
          ],
          correctIndex: 1,
          explanation: 'Abiotic factors are the non-living physical parts: sunlight, water, air, temperature, and rocks.',
        },
        {
          question: 'In a food chain (Grass → Rabbit → Fox), what role does the Rabbit play?',
          options: ['Producer', 'Decomposer', 'Herbivore / Primary Consumer', 'Abiotic factor'],
          correctIndex: 2,
          explanation: 'Rabbits eat plant producers directly, making them plant-eating primary consumers (herbivores).',
        },
        {
          question: 'Which organisms act as Decomposers returning nutrients back to soil?',
          options: ['Eagles and hawks', 'Fungi, bacteria, and earthworms', 'Oak leaves and reeds', 'Sunlight and rain'],
          correctIndex: 1,
          explanation: 'Decomposers break down dead plant and animal matter cleanly back into soil nutrients!',
        },
        {
          question: 'What is a habitat?',
          options: [
            'The natural home where a plant or animal finds food, water, and shelter',
            'Only cold polar icebergs',
            'A plastic cage inside a shop',
            'A type of rock',
          ],
          correctIndex: 0,
          explanation: 'A habitat is the specific living home where an organism gets everything needed to survive.',
        },
        {
          question: 'How does a desert cactus survive months with very little rain?',
          options: [
            'Thin gills under water',
            'Thick water-storing stems and waxy spines',
            'Wide soft floating lily pads',
            'Migrating by wings',
          ],
          correctIndex: 1,
          explanation: 'Waxy spines prevent water evaporation and thick stems store precious desert rainwater!',
        },
        {
          question: 'What happens if river pollution removes green water plants from a pond?',
          options: [
            'Fish populations grow twice as fast',
            'The entire pond food chain loses its main producer and oxygen balance',
            'Sunlight stops shining anywhere',
            'Rocks melt immediately',
          ],
          correctIndex: 1,
          explanation: 'Without producers, herbivores and larger pond consumers lose food and dissolved oxygen!',
        },
      ]
    : [];

  const finalQuizPool: SlideQuizQuestion[] = base.finalQuizQuestions && base.finalQuizQuestions.length >= 10
    ? base.finalQuizQuestions.slice(0, 10)
    : nounCapstone.length >= 10
    ? nounCapstone.slice(0, 10)
    : [
        ...slideQuizQuestions,
        ...defaultNotebook.readingQuizQuestions,
        {
          question: `True or False: Linking ${base.cleanConcept} to a real-life example makes it easier to recall in tests.`,
          options: [
            'True — real examples anchor understanding',
            'False — only memorize without understanding',
            'False — examples confuse learners',
          ],
          correctIndex: 0,
          explanation: 'True! Pairing clear definitions with concrete examples builds lasting mastery.',
        },
        {
          question: `In Tutor Edina and Eddy's studio discussion on ${base.topic}, what was the golden habit?`,
          options: [
            `Understand the core rule first, then verify with one concrete example`,
            'Skip the reading and guess blindly',
            'Never check your final answer',
          ],
          correctIndex: 0,
          explanation: 'Start with the core rule and test it with one clear everyday example.',
        },
        {
          question: `Which takeaway from ${base.topic} should you review before an exam?`,
          options: [
            base.roundUp.takeaways[0] || `Review the core rule of ${base.cleanConcept}`,
            'Leave blank lines whenever unsure',
            'Mix unrelated subjects together',
          ],
          correctIndex: 0,
          explanation: base.roundUp.takeaways[0] || `Reviewing ${base.cleanConcept} regularly keeps it sharp!`,
        },
        {
          question: `What can you do if a question on ${base.cleanConcept} looks tricky?`,
          options: [
            'Break it into clear small steps and test one simple example',
            'Close your notebook immediately without checking',
            'Pick an answer before reading the prompt',
          ],
          correctIndex: 0,
          explanation: 'Calm step-by-step checking turns tricky problems into clear wins!',
        },
        {
          question: `Final Reflection: After completing slides, video, reading, and podcast on ${base.topic}, you are ready to:`,
          options: [
            `Explain ${base.cleanConcept} clearly and apply it to new exercises`,
            'Ignore all worked examples',
            'Skip practice completely',
          ],
          correctIndex: 0,
          explanation: `Well done! Explaining ${base.cleanConcept} in your own words proves genuine mastery.`,
        },
      ].slice(0, 10);

  return {
    ...base,
    slideQuizQuestions,
    notebook: defaultNotebook,
    podcastTurns: defaultPodcast,
    finalQuizQuestions: finalQuizPool,
  };
}

export function buildCuratedVirtualLesson(params: {
  question: string;
  subject: string;
  gradeLevel: string;
  style?: LearningStyleId;
  wikiExtract?: string | null;
}): EdinaVirtualLesson {
  const style = params.style || 'builder';
  const cleanConcept = extractCleanConceptTerm(params.question);

  for (const spec of CURATED_CONCEPTS) {
    if (spec.match.test(params.question) || spec.match.test(cleanConcept)) {
      const styleLead = buildStyleToneLead(style, cleanConcept);
      if (cleanConcept.toLowerCase().includes('subtract') && /\bgrade\s*[1-3]\b/i.test(params.gradeLevel)) {
        const earlySlides: LessonSlide[] = [
          {
            title: '1. Taking Away With Apples (8 − 3)',
            corePoint: 'Subtraction means taking some away and counting what is left!',
            bullets: [
              'Start with 8 red apples on the table.',
              'Take away 3 apples (cross them out: 7, 6, 5).',
              'Count what stays: 8 − 3 = 5 apples left! Check: 5 + 3 = 8 ✓',
            ],
            workedExample: '8 − 3 = 5 (Count back 3 steps from 8: 7, 6, 5!)',
            spokenScript:
              'Slide one: Taking away with apples. Suppose we have 8 red apples and eat 3 of them. Count back three steps from 8: 7, 6, 5. Eight minus three equals five apples left!',
          },
          {
            title: '2. Counting Back on a Number Line (14 − 5)',
            corePoint: 'Start on the bigger number and hop backward one step at a time.',
            bullets: [
              'Put your finger on 14 on the number line.',
              'Jump backward 5 gentle hops: 13, 12, 11, 10, 9.',
              'We land right on 9! So 14 − 5 = 9.',
            ],
            workedExample: 'Worked Check: 14 − 5 = 9, because 9 + 5 = 14 ✓',
            spokenScript:
              'Slide two: Counting back on a number line. Start on 14 and jump backward 5 steps: 13, 12, 11, 10, 9. So 14 minus 5 equals 9!',
          },
        ];
        const earlyIntro = [
          `Hello, young learner! Today we are exploring Taking Away (Subtraction) together.`,
          styleLead,
          `Subtraction simply means taking away from a group and counting how many remain.`,
          `Let us count apples and jump along our number line step by step!`,
        ];
        return enrichLessonWithStudioModules({
          topic: 'Subtraction — Taking Away Step by Step',
          cleanConcept,
          subject: 'Mathematics',
          gradeLevel: params.gradeLevel,
          introCards: earlyIntro,
          spokenWelcome: earlyIntro.join(' '),
          slides: earlySlides,
          visualBreakdown: [
            {
              category: 'Easy Subtraction',
              items: [
                { label: '8 − 3 = 5', detail: 'Take 3 away from 8', example: 'Check: 5 + 3 = 8 ✓' },
                { label: '14 − 5 = 9', detail: 'Count back 5 hops', example: 'Check: 9 + 5 = 14 ✓' },
              ],
            },
          ],
          shortRead: {
            title: 'Taking Away Is Fun and Easy',
            passage: [
              'You see subtraction every day! If 9 birds sit on a tree branch and 4 fly away, count back 4 steps from 9: 8, 7, 6, 5. Five birds remain on the branch!',
            ],
            checkQuestion: 'If 9 birds sit on a tree and 4 fly away, how many are left?',
            options: ['5 birds (9 − 4 = 5)', '13 birds', '4 birds'],
            correctIndex: 0,
            explanation: 'Counting back 4 from 9 gives 5!',
          },
          practicalLab: {
            title: 'Count Back and Solve',
            instruction: 'Try solving 12 − 4 by counting backward 4 steps from 12.',
            hint: '11, 10, 9, 8!',
            starterPrompt: 'Type your answer and check:',
            sampleAnswer: '12 − 4 = 8, because 8 + 4 = 12.',
            expectedKeywords: ['8'],
          },
          roundUp: {
            takeaways: [
              'Subtraction (take away) always makes the group smaller when taking away a positive amount.',
              'Count backward carefully on a number line.',
              'Check your answer by adding the two small numbers back together!',
            ],
            closingSpoken: 'Fantastic job! Always remember you can count back on your number line and check by adding!',
          },
          directAnswer: 'Tutor Edina · Easy Subtraction\n\n8 − 3 = 5 (take away 3 from 8 -> 5 left).\n14 − 5 = 9 (count back 5 steps from 14 -> 9). Check: 9 + 5 = 14 ✓',
          directSpoken: 'Subtraction means taking away! For 8 minus 3, take away 3 from 8 to get 5. For 14 minus 5, count back 5 steps to land on 9.',
        });
      }

      const introCards = [
        `Welcome to class! Today we are exploring ${spec.topicTitle}.`,
        styleLead,
        spec.definition,
        spec.everydayHook,
      ];

      const directAnswer = [
        `Tutor Edina · ${spec.topicTitle}`,
        ``,
        `Meaning: ${spec.definition}`,
        ``,
        `Everyday Picture: ${spec.everydayHook}`,
        ``,
        `Key Points:`,
        ...spec.slides[0].bullets.map((b, idx) => `${idx + 1}. ${b}`),
        ``,
        `Example: ${spec.slides[0].workedExample}`,
      ].join('\n');

      return enrichLessonWithStudioModules({
        topic: spec.topicTitle,
        cleanConcept,
        subject: spec.subject,
        gradeLevel: params.gradeLevel,
        introCards,
        spokenWelcome: introCards.join(' '),
        slides: spec.slides,
        visualBreakdown: spec.visualBreakdown,
        shortRead: spec.shortRead,
        practicalLab: spec.practicalLab,
        roundUp: {
          takeaways: spec.takeaways,
          closingSpoken: `Well done finishing ${spec.topicTitle}! You covered the definition, real examples, reading check, and practical challenge. Remember: ${spec.takeaways[0]}`,
        },
        directAnswer,
        directSpoken: `${spec.definition} ${spec.everydayHook} ${spec.slides[0].workedExample}`,
      });
    }
  }

  return buildGenericConceptLesson({
    concept: cleanConcept,
    rawQuestion: params.question,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    style,
    wikiExtract: params.wikiExtract,
  });
}

export async function lookupQuickConceptSummary(term: string): Promise<string | null> {
  const cleaned = term.replace(/[^a-zA-Z0-9\s-]/g, '').trim();
  if (!cleaned || cleaned.split(/\s+/).length > 4) return null;
  try {
    const slug = encodeURIComponent(cleaned.replace(/\s+/g, '_'));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    }).finally(() => clearTimeout(timer));
    if (!res.ok) return null;
    const json = (await res.json()) as { extract?: string; type?: string };
    if (json.type === 'disambiguation' || !json.extract) return null;
    const sentences = json.extract.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).slice(0, 2);
    return sentences.join(' ').trim() || null;
  } catch {
    return null;
  }
}
