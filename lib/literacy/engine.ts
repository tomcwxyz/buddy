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

const CURATED: Record<string, Omit<WordSupport, "word" | "source">> = {
  extraordinary: {
    chunks: ["extra", "ordinary"],
    clue: "Start with ‘extra’. Then look for ‘ordinary’ hiding inside it.",
    meaning: "Very unusual, special, or surprising.",
    example: "The view from the top was extraordinary.",
  },
  because: {
    chunks: ["be", "cause"],
    clue: "You can spot ‘cause’ at the end, even though the whole word sounds a little different.",
    meaning: "It tells us the reason something happened.",
    example: "We went inside because it started raining.",
  },
  through: {
    chunks: ["through"],
    clue: "This is one of those spellings that does not give many clues. Hearing it can help.",
    meaning: "From one side or end of something to the other.",
    example: "We walked through the woods.",
  },
  thought: {
    chunks: ["thought"],
    clue: "The middle spelling is sneaky. It rhymes with ‘bought’.",
    meaning: "An idea in your mind, or the past tense of think.",
    example: "I thought the puzzle was clever.",
  },
  enough: {
    chunks: ["enough"],
    clue: "The ending looks like it should sound different. In this word, ‘ough’ ends with an ‘f’ sound.",
    meaning: "As much as you need.",
    example: "We have enough time for one more chapter.",
  },
  friend: {
    chunks: ["friend"],
    clue: "The letters ‘ie’ are the part worth noticing here.",
    meaning: "Someone you know, like, and care about.",
    example: "My friend saved me a seat.",
  },
  people: {
    chunks: ["peo", "ple"],
    clue: "The letters ‘eo’ make one ‘ee’ sound here.",
    meaning: "More than one person.",
    example: "Lots of people came to the park.",
  },
  planet: {
    chunks: ["plan", "et"],
    clue: "You can see ‘plan’ at the start. Then add ‘et’.",
    meaning: "A large, round object in space that travels around a star. Earth is a planet.",
    example: "Mars is a planet that travels around the Sun.",
  },
  adventure: {
    chunks: ["ad", "venture"],
    clue: "The ending ‘venture’ is a useful chunk to spot.",
    meaning: "An exciting or unusual experience.",
    example: "The walk turned into an adventure.",
  },
};

const WORD_CLUES = parseWordClues(wordClueTable);

export function normaliseWord(value: string) {
  return value
    .toLocaleLowerCase("en-GB")
    .replace(/^[^a-z'-]+|[^a-z'-]+$/g, "");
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

export function helpText(support: WordSupport, depth: HelpDepth, checkedMeaning?: string | null) {
  const meaning = support.meaning ?? checkedMeaning ?? null;

  if (depth === "tell") {
    return meaning ?? "I’m finding a simple meaning for this one. You can still ask me to say it.";
  }

  if (depth === "clue") {
    return support.clue ?? "Let's hear the word, then look carefully at how the letters and sounds fit together.";
  }

  if (support.chunks.length > 1) {
    return `Let’s use chunks: ${support.chunks.join(" · ")}. Try each bit, then put them back together.`;
  }

  return support.clue ?? "Let’s hear the whole word once, then look at the letters from left to right.";
}
