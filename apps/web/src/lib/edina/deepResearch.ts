import { OFFICIAL_CURRICULUM_DATABASE, type OfficialCurriculumNote } from '@/lib/curriculumNotes';
import { getLessonNoteBlueprint } from '@/lib/ai/lessonNoteBlueprints';
import { supabaseAdmin } from '@/utils/supabase/admin';

export type ConceptResearchBrief = {
  term: string;
  dictionaryDefinition: string | null;
  partOfSpeech: string | null;
  dictionaryExample: string | null;
  synonyms: string[];
  wikiSummary: string | null;
  ddgAbstract: string | null;
  relatedTopics: string[];
  curriculumMatches: Array<{
    title: string;
    subject: string;
    gradeName: string;
    description: string;
    fileUrl: string;
  }>;
  blueprintMustCover: string[];
  sourcesUsed: string[];
};

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 2000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function researchConceptDeeply(params: {
  term: string;
  subject: string;
  gradeLevel: string;
}): Promise<ConceptResearchBrief> {
  const cleanTerm = params.term
    .replace(/\([^)]*\)/g, ' ')
    .replace(
      /^(Complete|Advanced|Comprehensive|Foundational|Core|Practical|Essential|Introductory)\s+(term-by-term\s+)?(primary|junior|senior|secondary|middle|high)?\s*(school\s+)?(science|mathematics|math|english|computing|curriculum|lesson\s+notes?)?\s*(covering|exploring|introducing|on|for)\s+/i,
      ' '
    )
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lookupSlug = encodeURIComponent(cleanTerm.replace(/\s+/g, '_'));
  const singleWordToken = cleanTerm.split(/\s+/)[0]?.toLowerCase() || '';

  const sourcesUsed: string[] = [];

  // Run public academic knowledge lookups + internal Supabase curriculum query in parallel
  const [wikiData, dictData, ddgData, publishedNotesRes] = await Promise.all([
    cleanTerm
      ? fetchJsonWithTimeout<{ extract?: string; type?: string }>(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${lookupSlug}`,
          2200
        )
      : Promise.resolve(null),
    singleWordToken && cleanTerm.split(/\s+/).length <= 2
      ? fetchJsonWithTimeout<
          Array<{
            meanings?: Array<{
              partOfSpeech?: string;
              definitions?: Array<{ definition?: string; example?: string; synonyms?: string[] }>;
              synonyms?: string[];
            }>;
          }>
        >(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanTerm.toLowerCase())}`, 1800)
      : Promise.resolve(null),
    cleanTerm
      ? fetchJsonWithTimeout<{
          AbstractText?: string;
          RelatedTopics?: Array<{ Text?: string }>;
        }>(
          `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanTerm)}&format=json&no_html=1&skip_disambig=1`,
          1800
        )
      : Promise.resolve(null),
    supabaseAdmin
      .from('ai_generated_content')
      .select('title, subject, topic, content_json')
      .eq('status', 'PUBLISHED')
      .ilike('topic', `%${cleanTerm.slice(0, 40)}%`)
      .limit(3)
      .then((res) => res.data ?? [], () => []),
  ]);

  let wikiSummary: string | null = null;
  if (wikiData && wikiData.type !== 'disambiguation' && wikiData.extract) {
    wikiSummary = wikiData.extract.replace(/\s+/g, ' ').trim();
    sourcesUsed.push('Wikipedia Encyclopedia');
  }

  let dictionaryDefinition: string | null = null;
  let partOfSpeech: string | null = null;
  let dictionaryExample: string | null = null;
  const synonyms: string[] = [];

  if (Array.isArray(dictData) && dictData[0]?.meanings?.length) {
    const firstMeaning = dictData[0].meanings[0];
    partOfSpeech = firstMeaning.partOfSpeech || null;
    const firstDef = firstMeaning.definitions?.[0];
    dictionaryDefinition = firstDef?.definition || null;
    dictionaryExample = firstDef?.example || null;
    for (const m of dictData[0].meanings) {
      if (Array.isArray(m.synonyms)) synonyms.push(...m.synonyms.slice(0, 3));
    }
    if (dictionaryDefinition) sourcesUsed.push('Lexicon Dictionary API');
  }

  let ddgAbstract: string | null = null;
  const relatedTopics: string[] = [];
  if (ddgData?.AbstractText) {
    ddgAbstract = ddgData.AbstractText.trim();
    sourcesUsed.push('Knowledge Graph');
  }
  if (Array.isArray(ddgData?.RelatedTopics)) {
    for (const rt of ddgData.RelatedTopics) {
      if (rt?.Text && relatedTopics.length < 4) {
        relatedTopics.push(rt.Text.split(' - ')[0]?.slice(0, 80) || rt.Text.slice(0, 80));
      }
    }
  }

  // Search all 205+ official Edvoura curriculum notes + published notes
  const allNotes: OfficialCurriculumNote[] = Object.values(OFFICIAL_CURRICULUM_DATABASE).flat();
  const termWords = cleanTerm.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  const subjLower = params.subject.toLowerCase();

  const curriculumMatches = allNotes
    .filter((note) => {
      const hay = `${note.subjectName} ${note.title} ${note.description}`.toLowerCase();
      return (
        termWords.some((w) => hay.includes(w)) ||
        (subjLower !== 'general studies' && hay.includes(subjLower.split(' ')[0] || ''))
      );
    })
    .slice(0, 3)
    .map((n) => ({
      title: n.title,
      subject: n.subjectName,
      gradeName: n.gradeName,
      description: n.description,
      fileUrl: n.fileUrl,
    }));

  for (const pn of publishedNotesRes) {
    const cj = (pn.content_json ?? {}) as Record<string, unknown>;
    const summaryText =
      typeof cj.explanation === 'string'
        ? cj.explanation.slice(0, 220)
        : typeof cj.objective === 'string'
        ? cj.objective
        : `Tutor lesson note covering ${pn.topic || cleanTerm}`;
    curriculumMatches.unshift({
      title: pn.title || pn.topic || cleanTerm,
      subject: pn.subject || params.subject,
      gradeName: params.gradeLevel,
      description: summaryText,
      fileUrl: '',
    });
  }

  if (curriculumMatches.length > 0) {
    sourcesUsed.push('Edvoura Official 205+ Lesson Note Library');
  }

  const bp = getLessonNoteBlueprint(params.subject, cleanTerm);
  const blueprintMustCover = [
    ...(bp.topicBlueprint?.worked_examples || []),
    ...(bp.subjectBlueprint?.must_cover || []),
  ].slice(0, 5);

  return {
    term: cleanTerm,
    dictionaryDefinition,
    partOfSpeech,
    dictionaryExample,
    synonyms: [...new Set(synonyms)].slice(0, 5),
    wikiSummary,
    ddgAbstract,
    relatedTopics,
    curriculumMatches: curriculumMatches.slice(0, 4),
    blueprintMustCover,
    sourcesUsed,
  };
}
