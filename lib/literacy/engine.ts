import wordClueTable from "@/data/lexicon/word-clues.en-GB.tsv";
import { findWordClue, parseWordClues, type WordEvidence } from "@/lib/literacy/word-clues";

export type HelpDepth = "tell" | "clue" | "together";

export type WordSupport = {
  word: string;
  chunks: string[];
  clue: string | null;
  meaning: string | null;
  example: string | null;
  source: "curated" | "pattern" | "fallback";
};

// The sample word on the Read screen, so that trying Buddy works at once.
// Every other word lives in the tables in data/lexicon.
const CURATED: Record<string, Omit<WordSupport, "word" | "source">> = {
  extraordinary: {
    chunks: ["extra", "ordinary"],
    clue: "Start with ‘extra’. Then look for ‘ordinary’ hiding inside it.",
    meaning: "Very unusual, special, or surprising.",
    example: "The view from the top was extraordinary.",
  },
};

const WORD_CLUES = parseWordClues(wordClueTable);

export function normaliseWord(value: string) {
  return value
    .toLocaleLowerCase("en-GB")
    .replace(/^[^a-z'-]+|[^a-z'-]+$/g, "")
    // Books print “don’t” with a curly mark. The word lists use a straight one.
    .replaceAll("’", "'");
}

export function getCuratedWordSupport(input: string): WordSupport | null {
  const word = normaliseWord(input);
  const curated = CURATED[word];
  return curated ? { word, ...curated, source: "curated" } : null;
}

/**
 * `evidence` is what a finished lookup knows about the word. Without it, Buddy
 * only gives a clue for words in the reviewed table and their endings. Letters
 * that happen to look like an ending (“ing” in “string”) are never a clue.
 */
export function getWordSupport(input: string, evidence?: WordEvidence): WordSupport {
  const word = normaliseWord(input);
  const curated = getCuratedWordSupport(word);
  if (curated) return curated;

  const found = findWordClue(WORD_CLUES, word, evidence);
  return {
    word,
    chunks: found?.chunks ?? [word],
    clue: found?.clue ?? null,
    meaning: null,
    example: null,
    source: found ? "pattern" : "fallback",
  };
}

export const NO_MEANING_YET = "I don’t have a good meaning for this one yet. I can still say it, or give you a clue.";

/** `searching` is false once a lookup has finished, with or without a meaning. */
export function helpText(
  support: WordSupport,
  depth: HelpDepth,
  checkedMeaning?: string | null,
  searching = true,
) {
  const meaning = support.meaning ?? checkedMeaning ?? null;

  if (depth === "tell") {
    return meaning ?? (searching ? "I’m finding a simple meaning for this one. You can still ask me to say it." : NO_MEANING_YET);
  }

  if (depth === "clue") {
    return support.clue ?? "Let's hear the word, then look carefully at how the letters and sounds fit together.";
  }

  if (support.chunks.length > 1) {
    return `Let’s use chunks: ${support.chunks.join(" · ")}. Try each bit, then put them back together.`;
  }

  return support.clue ?? "Let’s hear the whole word once, then look at the letters from left to right.";
}
