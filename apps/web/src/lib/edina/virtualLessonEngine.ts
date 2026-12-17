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

export type EdinaVirtualLesson = {
  topic: string;
  cleanConcept: string;
  subject: string;
  gradeLevel: string;
  introCards: string[];
  spokenWelcome: string;
  slides: LessonSlide[];
  visualBreakdown: LessonVisualTile[];
  shortRead: {
    title: string;
    passage: string[];
    checkQuestion: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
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
];

export function extractCleanConceptTerm(rawQuestion: string): string {
  let clean = rawQuestion.trim().replace(/[?!.]+$/g, '').trim();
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
      'Look around your room right now: chair, book, sister, Lagos, joy. Without nouns, we could not name anything or anyone we want to talk about!',
    slides: [
      {
        title: '1. What Is a Noun?',
        corePoint:
          'A noun is a naming word for any person, place, animal, thing, or idea.',
        bullets: [
          'People: teacher, mother, doctor, Victoria, Akinola.',
          'Places: school, Lagos, kitchen, market, library.',
          'Animals & Things: goat, eagle, pencil, laptop, desk.',
          'Ideas & Feelings: honesty, kindness, courage, wisdom.',
        ],
        workedExample:
          'In the sentence "Tutor Edina carried a blue book into the classroom," the nouns are Tutor Edina (person), book (thing), and classroom (place).',
        spokenScript:
          'Slide one: What is a noun? A noun is simply a naming word. Whenever you name a person like Victoria, a place like school or Lagos, an animal like a goat, a thing like a pencil, or an idea like kindness, you are using a noun.',
      },
      {
        title: '2. Common Nouns vs. Proper Nouns',
        corePoint:
          'Common nouns name general things (boy, city); Proper nouns name exact special ones and ALWAYS start with a capital letter (Akinola, Abuja).',
        bullets: [
          'Common Nouns (lowercase unless starting a sentence): girl, country, river, month.',
          'Proper Nouns (ALWAYS capitalized): Chidinma, Nigeria, River Niger, December.',
          'Quick Test: Does this word belong to one specific name? Then capitalize it!',
        ],
        workedExample:
          '"city" is a common noun, while "London" or "Lagos" is a proper noun naming one exact city.',
        spokenScript:
          'Slide two: Common nouns versus proper nouns. A common noun names an everyday group like city, girl, or country. A proper noun gives the exact special name, like Lagos, Chidinma, or Nigeria, and proper nouns always begin with a capital letter.',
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

  const coreDef = params.wikiExtract?.trim()
    ? params.wikiExtract.trim()
    : `${titled} is an important concept in ${params.subject}. At its heart, it names or explains a specific rule, structure, or relationship that helps us solve real problems clearly and accurately.`;

  const introCards = [
    `Welcome to class, explorer! Today we are diving straight into ${titled} in ${params.subject}.`,
    styleLead,
    coreDef,
    `Next on the whiteboard, we will break ${titled} into clear parts, inspect concrete examples, and practise together step by step.`,
  ];

  const slides: LessonSlide[] = [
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

  const directAnswer = [
    `Tutor Edina · ${titled} (${params.subject})`,
    ``,
    `Clear Meaning: ${coreDef}`,
    ``,
    `How to Remember ${titled}:`,
    `1. State the exact meaning simply without hiding behind heavy words.`,
    `2. Picture one real-life situation or example where ${titled} appears.`,
    `3. Test yourself: Explain ${titled} in one clean sentence to a friend.`,
  ].join('\n');

  return {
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

      return {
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
      };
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
