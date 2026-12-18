export type ConceptIllustrationParams = {
  topic: string;
  concept: string;
  slideTitle?: string;
  corePoint?: string;
  examples?: string[];
};

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars = 34, maxLines = 2): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    if ((curr ? `${curr} ${w}` : w).length <= maxChars) {
      curr = curr ? `${curr} ${w}` : w;
    } else {
      if (curr) lines.push(curr);
      curr = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (curr && lines.length < maxLines) lines.push(curr);
  return lines;
}

export function generateConceptIllustrationSvg(params: ConceptIllustrationParams): string {
  const combined = `${params.topic} ${params.concept} ${params.slideTitle || ''}`.toLowerCase();

  // 1. Noun Illustration Scene (Person, Place, Animal, Thing, Idea cards)
  if (/\bnouns?\b/.test(combined)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFDF5"/>
      <stop offset="100%" stop-color="#EFF6FF"/>
    </linearGradient>
  </defs>
  <rect width="760" height="400" rx="24" fill="url(#bg)"/>
  <rect x="16" y="16" width="728" height="368" rx="18" fill="none" stroke="#0F172A" stroke-width="3" stroke-dasharray="6 6" opacity="0.22"/>
  <text x="380" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#0F172A">${escXml(params.slideTitle || 'Nouns Name Everything Around Us')}</text>
  <text x="380" y="78" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#1D4ED8">Person  •  Place  •  Animal  •  Thing  •  Idea</text>

  <!-- Card 1: PERSON -->
  <g transform="translate(34, 102)">
    <rect width="128" height="190" rx="16" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="64" cy="48" r="22" fill="#FDBA74" stroke="#0F172A" stroke-width="2"/>
    <path d="M36 106 C36 82, 92 82, 92 106 Z" fill="#2563EB" stroke="#0F172A" stroke-width="2"/>
    <text x="64" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">PERSON</text>
    <text x="64" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#1E3A8A">Victoria, Doctor</text>
    <text x="64" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#1E3A8A">Mother, Tutor</text>
  </g>

  <!-- Card 2: PLACE -->
  <g transform="translate(176, 102)">
    <rect width="128" height="190" rx="16" fill="#DCFCE7" stroke="#0F172A" stroke-width="2.5"/>
    <polygon points="64,26 24,58 104,58" fill="#16A34A" stroke="#0F172A" stroke-width="2"/>
    <rect x="34" y="58" width="60" height="44" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <rect x="56" y="74" width="16" height="28" fill="#F59E0B" stroke="#0F172A" stroke-width="1.5"/>
    <text x="64" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">PLACE</text>
    <text x="64" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#14532D">School, London</text>
    <text x="64" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#14532D">Tokyo, Lagos</text>
  </g>

  <!-- Card 3: ANIMAL -->
  <g transform="translate(318, 102)">
    <rect width="128" height="190" rx="16" fill="#FEF3C7" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="44" cy="44" r="10" fill="#D97706" stroke="#0F172A" stroke-width="2"/>
    <circle cx="84" cy="44" r="10" fill="#D97706" stroke="#0F172A" stroke-width="2"/>
    <circle cx="64" cy="64" r="24" fill="#FBBF24" stroke="#0F172A" stroke-width="2"/>
    <circle cx="55" cy="60" r="3" fill="#0F172A"/>
    <circle cx="73" cy="60" r="3" fill="#0F172A"/>
    <polygon points="60,68 68,68 64,74" fill="#0F172A"/>
    <text x="64" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">ANIMAL</text>
    <text x="64" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#78350F">Lion, Puppy</text>
    <text x="64" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#78350F">Eagle, Goat</text>
  </g>

  <!-- Card 4: THING -->
  <g transform="translate(460, 102)">
    <rect width="128" height="190" rx="16" fill="#FCE7F3" stroke="#0F172A" stroke-width="2.5"/>
    <rect x="34" y="34" width="60" height="68" rx="6" fill="#EC4899" stroke="#0F172A" stroke-width="2"/>
    <rect x="42" y="42" width="44" height="16" rx="3" fill="#FFFFFF"/>
    <line x1="42" y1="68" x2="84" y2="68" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="42" y1="78" x2="76" y2="78" stroke="#FFFFFF" stroke-width="3"/>
    <text x="64" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">THING</text>
    <text x="64" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#831843">Book, Pencil</text>
    <text x="64" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#831843">Desk, Mango</text>
  </g>

  <!-- Card 5: IDEA -->
  <g transform="translate(602, 102)">
    <rect width="124" height="190" rx="16" fill="#EDE9FE" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="62" cy="58" r="20" fill="#FDE047" stroke="#0F172A" stroke-width="2"/>
    <rect x="53" y="79" width="18" height="10" rx="3" fill="#94A3B8" stroke="#0F172A" stroke-width="1.5"/>
    <text x="62" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">IDEA</text>
    <text x="62" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#4C1D95">Honesty, Joy</text>
    <text x="62" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#4C1D95">Courage, Peace</text>
  </g>

  <rect x="34" y="314" width="692" height="50" rx="12" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="380" y="344" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#0F172A">Proper Nouns (e.g., London, Tokyo, Victoria) ALWAYS begin with a Capital Letter!</text>
</svg>`;
  }

  // 2. Fractions Visual Pie/Slice Illustration
  if (/\b(fractions?|numerator|denominator)\b/.test(combined)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#FFFDF5"/>
  <text x="380" y="48" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#0F172A">${escXml(params.slideTitle || 'Visual Fractions: Equal Parts of One Whole')}</text>

  <!-- 1/2 Circle -->
  <g transform="translate(150, 175)">
    <circle r="76" fill="#E2E8F0" stroke="#0F172A" stroke-width="3"/>
    <path d="M0,0 L0,-76 A76,76 0 0,1 0,76 Z" fill="#3B82F6" stroke="#0F172A" stroke-width="2.5"/>
    <line x1="0" y1="-76" x2="0" y2="76" stroke="#0F172A" stroke-width="3"/>
    <text x="0" y="108" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="900" fill="#0F172A">1 / 2</text>
    <text x="0" y="130" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#1D4ED8">1 of 2 equal halves (50%)</text>
  </g>

  <!-- 3/4 Circle -->
  <g transform="translate(380, 175)">
    <circle r="76" fill="#E2E8F0" stroke="#0F172A" stroke-width="3"/>
    <path d="M0,0 L0,-76 A76,76 0 1,1 -76,0 Z" fill="#10B981" stroke="#0F172A" stroke-width="2.5"/>
    <line x1="0" y1="-76" x2="0" y2="76" stroke="#0F172A" stroke-width="3"/>
    <line x1="-76" y1="0" x2="76" y2="0" stroke="#0F172A" stroke-width="3"/>
    <text x="0" y="108" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="900" fill="#0F172A">3 / 4</text>
    <text x="0" y="130" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#047857">3 of 4 quarters (75%)</text>
  </g>

  <!-- 1/4 Circle -->
  <g transform="translate(610, 175)">
    <circle r="76" fill="#E2E8F0" stroke="#0F172A" stroke-width="3"/>
    <path d="M0,0 L0,-76 A76,76 0 0,1 76,0 Z" fill="#F59E0B" stroke="#0F172A" stroke-width="2.5"/>
    <line x1="0" y1="-76" x2="0" y2="76" stroke="#0F172A" stroke-width="3"/>
    <line x1="-76" y1="0" x2="76" y2="0" stroke="#0F172A" stroke-width="3"/>
    <text x="0" y="108" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="900" fill="#0F172A">1 / 4</text>
    <text x="0" y="130" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#B45309">1 of 4 quarters (25%)</text>
  </g>

  <rect x="60" y="330" width="640" height="44" rx="12" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="380" y="357" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#0F172A">Top = Numerator (Slices Picked)  |  Bottom = Denominator (Total Equal Slices)</text>
</svg>`;
  }

  // 3. Photosynthesis Visual Diagram
  if (/\bphotosynthesis\b/.test(combined)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#ECFEFF"/>
  <!-- Sun -->
  <circle cx="110" cy="86" r="44" fill="#FACC15" stroke="#0F172A" stroke-width="3"/>
  <text x="110" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">SUNLIGHT</text>
  <!-- Arrows to Leaf -->
  <line x1="164" y1="108" x2="290" y2="164" stroke="#EAB308" stroke-width="5"/>
  <!-- Green Leaf -->
  <ellipse cx="380" cy="200" rx="130" ry="74" fill="#22C55E" stroke="#0F172A" stroke-width="3"/>
  <line x1="250" y1="200" x2="510" y2="200" stroke="#14532D" stroke-width="4"/>
  <text x="380" y="188" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="900" fill="#FFFFFF">CHLOROPHYLL</text>
  <text x="380" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="800" fill="#FEF08A">Makes Glucose (Plant Food)</text>
  <!-- Inputs/Outputs -->
  <rect x="44" y="236" width="168" height="58" rx="12" fill="#DBEAFE" stroke="#0F172A" stroke-width="2"/>
  <text x="128" y="262" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#1E3A8A">WATER (H2O) + CO2</text>
  <text x="128" y="282" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#1E3A8A">Roots &amp; Leaf Pores</text>

  <rect x="546" y="166" width="174" height="72" rx="12" fill="#DCFCE7" stroke="#0F172A" stroke-width="2"/>
  <text x="633" y="196" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#14532D">OUTPUTS</text>
  <text x="633" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="800" fill="#14532D">Glucose + Oxygen (O2)</text>

  <rect x="60" y="330" width="640" height="44" rx="12" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="380" y="357" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#0F172A">Carbon Dioxide + Water + Sunlight  →  Glucose Sugar + Oxygen Gas</text>
</svg>`;
  }

  // 3B. Subtraction / Column Regrouping Diagram
  if (/\b(subtract|subtraction|minus|take away|borrowing|regrouping)\b/.test(combined)) {
    const match = `${params.topic} ${params.examples?.[0] || ''}`.match(/(\d{1,2})\s*[-−]\s*(\d{1,2})/);
    const a = match ? Math.max(Number.parseInt(match[1], 10), Number.parseInt(match[2], 10)) : 54;
    const b = match ? Math.min(Number.parseInt(match[1], 10), Number.parseInt(match[2], 10)) : 27;
    const diff = a - b;
    const aTens = Math.floor(a / 10);
    const aOnes = a % 10;
    const bTens = Math.floor(b / 10);
    const bOnes = b % 10;
    const borrow = aOnes < bOnes;
    const dTens = Math.floor(diff / 10);
    const dOnes = diff % 10;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#FFFDF7"/>
  <text x="380" y="46" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#1D4ED8">${escXml(params.slideTitle || 'Column Subtraction &amp; Borrowing')}</text>

  <!-- Vertical Column Workings Card -->
  <g transform="translate(46, 78)">
    <rect width="276" height="278" rx="18" fill="#EFF6FF" stroke="#0F172A" stroke-width="2.5"/>
    <text x="106" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#1D4ED8">TENS</text>
    <text x="184" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#DC2626">ONES</text>
    ${borrow ? `<text x="90" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#16A34A">${aTens - 1}</text>
    <text x="196" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#16A34A">1${aOnes}</text>
    <line x1="88" y1="118" x2="122" y2="82" stroke="#DC2626" stroke-width="3.5"/>
    <line x1="168" y1="118" x2="202" y2="82" stroke="#DC2626" stroke-width="3.5"/>` : ''}
    <text x="106" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="44" font-weight="900" fill="#0F172A">${aTens}</text>
    <text x="184" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="44" font-weight="900" fill="#0F172A">${aOnes}</text>
    <text x="54" y="168" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="900" fill="#DC2626">−</text>
    <text x="106" y="168" text-anchor="middle" font-family="Arial, sans-serif" font-size="44" font-weight="900" fill="#0F172A">${bTens > 0 ? bTens : ''}</text>
    <text x="184" y="168" text-anchor="middle" font-family="Arial, sans-serif" font-size="44" font-weight="900" fill="#0F172A">${bOnes}</text>
    <line x1="44" y1="184" x2="226" y2="184" stroke="#0F172A" stroke-width="4.5"/>
    <text x="106" y="238" text-anchor="middle" font-family="Arial, sans-serif" font-size="46" font-weight="900" fill="#1D4ED8">${dTens > 0 ? dTens : ''}</text>
    <text x="184" y="238" text-anchor="middle" font-family="Arial, sans-serif" font-size="46" font-weight="900" fill="#1D4ED8">${dOnes}</text>
  </g>

  <!-- Step-by-Step Solution Box -->
  <g transform="translate(348, 78)">
    <rect width="366" height="278" rx="18" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
    <rect width="366" height="46" rx="16" fill="#FEF08A"/>
    <text x="183" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="900" fill="#0F172A">HOW WE SOLVE ${a} − ${b}</text>
    <text x="22" y="84" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#1D4ED8">1. Always start in the ONES column (right).</text>
    <text x="22" y="122" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#DC2626">${borrow ? `2. ${aOnes} &lt; ${bOnes}, so borrow 1 Ten → ${10 + aOnes} − ${bOnes} = ${dOnes}` : `2. Subtract Ones cleanly: ${aOnes} − ${bOnes} = ${dOnes}`}</text>
    <text x="22" y="160" font-family="Arial, sans-serif" font-size="14" font-weight="800" fill="#047857">3. Subtract TENS: ${borrow ? aTens - 1 : aTens} − ${bTens} = ${dTens}</text>
    <rect x="22" y="192" width="322" height="62" rx="12" fill="#DCFCE7" stroke="#16A34A" stroke-width="2"/>
    <text x="183" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="900" fill="#14532D">Answer = ${diff}</text>
    <text x="183" y="240" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#166534">Inverse Check: ${diff} + ${b} = ${a} ✓</text>
  </g>
</svg>`;
  }

  // 3C. Spelling / Phonics Syllable Breakdown Diagram
  if (/\b(spell|spelling|phonics|syllable|vocabulary|vowel|consonant)\b/.test(combined)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#FFFDF5"/>
  <text x="380" y="48" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#0F172A">${escXml(params.slideTitle || 'LexiCore Syllable &amp; Spelling Strategy')}</text>
  <g transform="translate(56, 86)">
    <rect width="196" height="120" rx="16" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.5"/>
    <text x="98" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="900" fill="#1E3A8A">ed</text>
    <text x="98" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="800" fill="#1E40AF">1. Sound Chunk 1</text>
  </g>
  <g transform="translate(282, 86)">
    <rect width="196" height="120" rx="16" fill="#FEF3C7" stroke="#0F172A" stroke-width="2.5"/>
    <text x="98" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="900" fill="#78350F">u · ca</text>
    <text x="98" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="800" fill="#92400E">2. Vowel Team Core</text>
  </g>
  <g transform="translate(508, 86)">
    <rect width="196" height="120" rx="16" fill="#DCFCE7" stroke="#0F172A" stroke-width="2.5"/>
    <text x="98" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="900" fill="#14532D">tion</text>
    <text x="98" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="800" fill="#166534">3. Ending Pattern (-tion)</text>
  </g>
  <rect x="56" y="242" width="648" height="114" rx="16" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
  <text x="380" y="282" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="900" fill="#1D4ED8">Hear It → Break Syllables → Spot Silent / Vowel Letters → Spell It!</text>
  <text x="380" y="318" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#475569">Use the interactive LexiCore Word Tiles &amp; Spelling Bee check below!</text>
</svg>`;
  }

  // 3D. Ecosystems, Habitats & Food Chains Diagram
  if (/\b(ecosystems?|habitats?|food\s*chains?|food\s*webs?|biome|biotic|abiotic)\b/.test(combined)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#F0FDF4"/>
  <text x="380" y="46" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#14532D">${escXml(params.slideTitle || 'Ecosystems, Habitats &amp; Food Chains')}</text>
  <text x="380" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#047857">Living Organisms (Biotic) + Non-Living Environment (Abiotic)</text>

  <!-- Producer -->
  <g transform="translate(46, 102)">
    <rect width="152" height="170" rx="16" fill="#DCFCE7" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="76" cy="52" r="24" fill="#22C55E" stroke="#0F172A" stroke-width="2"/>
    <text x="76" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#14532D">PRODUCER</text>
    <text x="76" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#166534">Green Plants</text>
    <text x="76" y="146" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#166534">(Trap Sunlight)</text>
  </g>
  <line x1="202" y1="186" x2="226" y2="186" stroke="#0F172A" stroke-width="3.5"/>

  <!-- Primary Consumer -->
  <g transform="translate(228, 102)">
    <rect width="152" height="170" rx="16" fill="#FEF3C7" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="76" cy="52" r="24" fill="#F59E0B" stroke="#0F172A" stroke-width="2"/>
    <text x="76" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#78350F">HERBIVORE</text>
    <text x="76" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#92400E">Eats Plants</text>
    <text x="76" y="146" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#92400E">(Rabbit, Zebra)</text>
  </g>
  <line x1="384" y1="186" x2="408" y2="186" stroke="#0F172A" stroke-width="3.5"/>

  <!-- Secondary Consumer -->
  <g transform="translate(410, 102)">
    <rect width="152" height="170" rx="16" fill="#FEE2E2" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="76" cy="52" r="24" fill="#EF4444" stroke="#0F172A" stroke-width="2"/>
    <text x="76" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#7F1D1D">CARNIVORE</text>
    <text x="76" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#991B1B">Eats Animals</text>
    <text x="76" y="146" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#991B1B">(Eagle, Lion)</text>
  </g>
  <line x1="566" y1="186" x2="588" y2="186" stroke="#0F172A" stroke-width="3.5"/>

  <!-- Decomposer -->
  <g transform="translate(590, 102)">
    <rect width="128" height="170" rx="16" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.5"/>
    <circle cx="64" cy="52" r="24" fill="#3B82F6" stroke="#0F172A" stroke-width="2"/>
    <text x="64" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#1E3A8A">DECOMPOSER</text>
    <text x="64" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#1E40AF">Fungi, Bacteria</text>
    <text x="64" y="146" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#1E40AF">(Recycles Soil)</text>
  </g>

  <rect x="46" y="304" width="672" height="58" rx="14" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="382" y="330" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#0F172A">Habitat = The natural home where an organism finds food, water, air &amp; shelter</text>
  <text x="382" y="350" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#475569">Examples: Freshwater Pond  •  Rainforest  •  Desert  •  Ocean Reef  •  Grassland Savanna</text>
</svg>`;
  }

  // 4. Universal Dynamic Visual Poster (Hand-drawn sticky-note whiteboard visual matching Webbo3 Screenshot #3)
  const titleLines = wrapLines(params.slideTitle || params.topic, 40, 1);
  const coreLines = wrapLines(params.corePoint || params.concept, 46, 2);
  const ex1 = wrapLines(params.examples?.[0] || `Real Example: How ${params.concept} works in daily life`, 30, 2);
  const ex2 = wrapLines(params.examples?.[1] || `Rule to Remember: Always verify with 1 clear check`, 30, 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#F8FAFC"/>
  <rect x="28" y="24" width="704" height="352" rx="18" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>
  <text x="56" y="64" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#1D4ED8">${escXml(titleLines[0] || params.topic)}</text>
  <line x1="56" y1="78" x2="420" y2="78" stroke="#F59E0B" stroke-width="4"/>

  <!-- Core Sticky Note -->
  <rect x="56" y="98" width="648" height="86" rx="14" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="76" y="130" font-family="Arial, sans-serif" font-size="15" font-weight="800" fill="#0F172A">${escXml(coreLines[0] || '')}</text>
  <text x="76" y="156" font-family="Arial, sans-serif" font-size="15" font-weight="800" fill="#0F172A">${escXml(coreLines[1] || '')}</text>

  <!-- Two Visual Example Cards -->
  <g transform="translate(56, 206)">
    <rect width="312" height="142" rx="14" fill="#DBEAFE" stroke="#0F172A" stroke-width="2"/>
    <text x="20" y="34" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#1E40AF">EXAMPLE IN ACTION</text>
    <text x="20" y="68" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">${escXml(ex1[0] || '')}</text>
    <text x="20" y="92" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">${escXml(ex1[1] || '')}</text>
  </g>

  <g transform="translate(392, 206)">
    <rect width="312" height="142" rx="14" fill="#DCFCE7" stroke="#0F172A" stroke-width="2"/>
    <text x="20" y="34" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#166534">KEY TAKEAWAY</text>
    <text x="20" y="68" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">${escXml(ex2[0] || '')}</text>
    <text x="20" y="92" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">${escXml(ex2[1] || '')}</text>
  </g>
</svg>`;
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
