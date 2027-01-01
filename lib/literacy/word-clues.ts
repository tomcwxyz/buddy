/**
 * Buddy's reviewed spelling clues.
 *
 * The clues live in data/lexicon/word-clues.en-GB.tsv. In the “parts” column:
 *   gar·den    beats you can say one at a time
 *   sun+set    two whole words joined together
 *   care*~ful  a word (marked *) with a piece added before or after it
 * An empty clue is written from the parts. This file has no imports, so the
 * tests can load it on its own.
 */

export type WordClue = { chunks: string[]; clue: string };

/** What a checked lookup has told us about the printed word. */
export type WordEvidence = {
  lemma?: string | null;
  syllables?: number | null;
  sound?: { letters: string; note: string } | null;
};

/** Pick the facts a clue may use from a word lookup. */
export function evidenceFromLookup(lookup: {
  recognisedWord?: boolean;
  headword?: string | null;
  soundGuide?: { syllables?: number | null; features?: Array<{ letters: string; note: string }> };
} | null): WordEvidence | undefined {
  if (!lookup || lookup.recognisedWord === false) return undefined;
  return {
    lemma: lookup.headword,
    syllables: lookup.soundGuide?.syllables,
    sound: lookup.soundGuide?.features?.[0] ?? null,
  };
}

const NUMBER_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven"];

function clueFromParts(parts: string) {
  if (parts.includes("+")) {
    const chunks = parts.split("+");
    return { chunks, clue: `Two words are joined together here: ‘${chunks[0]}’ and ‘${chunks[1]}’.` };
  }

  if (parts.includes("~")) {
    const pieces = parts.split("~");
    const chunks = pieces.map((piece) => piece.replace("*", ""));
    const baseIsFirst = pieces[0].endsWith("*");
    return {
      chunks,
      clue: baseIsFirst
        ? `Find ‘${chunks[0]}’ first. Then add ‘${chunks[1]}’ at the end.`
        : `Find ‘${chunks[1]}’ first. Then put ‘${chunks[0]}’ at the start.`,
    };
  }

  const chunks = parts.split("·");
  return {
    chunks,
    clue: chunks.length === 2
      ? `It has two beats. Start with ‘${chunks[0]}’, then add ‘${chunks[1]}’.`
      : `It has ${NUMBER_WORDS[chunks.length] ?? chunks.length} beats. Start with ‘${chunks[0]}’, then ‘${chunks[1]}’.`,
  };
}

export function parseWordClues(table: string) {
  const clues = new Map<string, WordClue>();
  for (const line of table.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [word, parts, clue = ""] = line.split("\t");
    const written = clueFromParts(parts);
    clues.set(word, { chunks: written.chunks, clue: clue.trim() || written.clue });
  }
  return clues;
}

/** Explain how an ending was added to a word we know. Null if it does not fit. */
export function endingClue(word: string, lemma: string, baseClue?: string | null): WordClue | null {
  if (!lemma || lemma === word) return null;

  if (word.startsWith(lemma)) {
    const ending = word.slice(lemma.length);
    if (["s", "es", "ed", "ing", "er", "est", "'s", "ly", "d", "r", "st"].includes(ending)) {
      return {
        chunks: [lemma, ending],
        clue: `Find ‘${lemma}’ first.${baseClue ? ` ${baseClue}` : ""} Then add ‘${ending}’ at the end.`,
      };
    }
    const doubled = ending.match(/^(.)(ed|ing|er|est)$/);
    if (doubled && doubled[1] === lemma.at(-1)) {
      return { chunks: [`${lemma}${doubled[1]}`, doubled[2]], clue: `It comes from ‘${lemma}’. The ‘${doubled[1]}’ doubles before ‘${doubled[2]}’.` };
    }
  }

  const shorter = lemma.slice(0, -1);
  if (lemma.endsWith("e") && word === `${shorter}ing`) {
    return { chunks: [shorter, "ing"], clue: `It comes from ‘${lemma}’. The ‘e’ drops off before ‘ing’.` };
  }
  if (lemma.endsWith("y") && word.startsWith(`${shorter}i`) && ["es", "ed", "er", "est"].includes(word.slice(lemma.length))) {
    return { chunks: [word], clue: `It comes from ‘${lemma}’. The ‘y’ changes to ‘i’ before ‘${word.slice(lemma.length)}’.` };
  }
  if (/(?:f|fe)$/.test(lemma) && word === `${lemma.replace(/fe?$/, "")}ves`) {
    return { chunks: [word], clue: `It means more than one ‘${lemma}’. The ‘f’ changes to ‘v’.` };
  }
  if (word.length > 3 && word.slice(0, 2) === lemma.slice(0, 2)) {
    return { chunks: [word], clue: `It comes from ‘${lemma}’. Some of the letters have changed.` };
  }
  return null;
}

// “hoped” cannot come from hop, because its last letter would have doubled.
const NEEDS_DOUBLING = /^[^aeiou]*[aeiou][^aeiouwxy]$/;

function possibleLemmas(word: string) {
  const lemmas: string[] = [];
  const add = (value: string) => value.length > 2 && lemmas.push(value);
  if (word.endsWith("ves")) add(`${word.slice(0, -3)}f`);
  for (const ending of ["'s", "ing", "est", "ed", "er", "es", "s"]) {
    if (!word.endsWith(ending)) continue;
    const base = word.slice(0, -ending.length);
    if (ending !== "s" && ending !== "'s") add(`${base}e`);
    if (ending === "s" || ending === "'s" || !NEEDS_DOUBLING.test(base)) add(base);
    if (base.endsWith("i")) add(`${base.slice(0, -1)}y`);
    if (base.at(-1) === base.at(-2)) add(base.slice(0, -1));
  }
  return lemmas;
}

// “fox's” is not here: that ’s means something belongs to the fox.
const SHORT_FORMS = /^(?:\w+n't|\w+'(?:m|ll|ve|re|d)|(?:it|he|she|that|there|here|what|who|where|let)'s)$/;

export function findWordClue(
  clues: Map<string, WordClue>,
  word: string,
  evidence: WordEvidence = {},
): WordClue | null {
  const own = clues.get(word);
  if (own) return own;
  if (SHORT_FORMS.test(word)) {
    return { chunks: [word], clue: "Two words are pushed together here. The ’ shows where some letters are missing." };
  }

  const lemma = evidence.lemma || possibleLemmas(word).find((item) => clues.has(item));
  if (lemma) {
    const base = clues.get(lemma);
    // Only silent letters and surprises are worth repeating before an ending.
    const baseClue = base && base.chunks.length === 1 ? base.clue : null;
    const ending = endingClue(word, lemma, baseClue);
    if (ending) return ending;
  }

  if (evidence.sound) {
    const note = evidence.sound.note.trim().replace(/[.]$/, "");
    return { chunks: [word], clue: `${note.charAt(0).toUpperCase()}${note.slice(1)}.` };
  }
  if (evidence.syllables && evidence.syllables > 1) {
    return { chunks: [word], clue: `It has ${NUMBER_WORDS[evidence.syllables] ?? evidence.syllables} beats. Tap them as Buddy says it.` };
  }
  return null;
}
