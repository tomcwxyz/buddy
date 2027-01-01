/**
 * Buddy's reviewed meanings for common story words.
 *
 * The words live in data/lexicon/story-words.en-GB.tsv so that anyone can read
 * and correct them. This file only decides which word and which meaning fits.
 * It has no imports, so the tests can load it on its own.
 */

export type StorySense = {
  word: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  hints: string[];
};

export type StoryLemmaProposal = {
  lemma: string;
  form: string | null;
  reason: string;
};

export type StoryMatch = {
  lemma: string;
  form: string | null;
  sense: StorySense;
};

const IGNORED = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "from", "had", "has", "have", "he", "her", "him", "his", "i", "in", "into", "is", "it", "its", "me", "my", "not", "of", "on", "or", "our", "out", "she", "so", "that", "the", "their", "them", "they", "this", "to", "up", "was", "we", "were", "when", "with", "you", "your",
  "someone", "something", "thing", "things", "very", "used",
]);

const DESCRIBES = new Set(["am", "are", "be", "been", "being", "felt", "is", "looked", "seemed", "was", "were"]);

// “It made her gasp”: here “her” is a person, not the start of “her gasp”.
const CAUSES = new Set(["hear", "heard", "help", "helped", "let", "made", "make", "makes", "saw", "see", "watched"]);

// Words that can follow a noun but do not follow an adjective: “the giant was”.
const AFTER_NOUN = new Set([
  "a", "an", "and", "are", "as", "at", "but", "by", "can", "could", "did", "for", "from", "had", "has", "he", "in", "into", "is", "it", "of", "on", "or", "over", "said", "she", "so", "that", "the", "they", "to", "under", "was", "went", "were", "when", "who", "will", "with", "would",
]);

// Words that start a new thing, so the word before them is often a preposition:
// “round the tree”, “past our house”.
const STARTS_A_THING = new Set(["a", "an", "the", "his", "her", "its", "my", "our", "their", "your", "this", "that", "them", "him", "it", "us", "me", "you"]);

// After “since”, these begin a whole idea: “since it is your birthday”.
const STARTS_A_SENTENCE = new Set(["it", "you"]);

// “I don’t feel well”: the word describes someone, not how a thing is done.
const SENSES = new Set(["feel", "feels", "feeling", "felt", "look", "looks", "looked", "seem", "seems", "get", "got"]);

// A few printed words are two different words. Most sentences show which.
const LOOKALIKES: Array<{ word: string; pattern: RegExp; lemma: string; partOfSpeech?: string }> = [
  { word: "left", pattern: /\bleft (?:hand|foot|side|arm|leg|ear|eye|shoulder|or right|and right)\b/, lemma: "left", partOfSpeech: "adjective" },
  { word: "left", pattern: /\b(?:turn|turns|turned|turning|go|bear|keep|look|looked|looking|right and|right or|the|your|my|his|her|their|to) left\b/, lemma: "left", partOfSpeech: "noun" },
  { word: "left", pattern: /\bleft\b/, lemma: "leave" },
  { word: "leaves", pattern: /^(?!.*\b(?:the|these|those|some|its|their|of|and|\w+(?:en|y|own|ed)) (?:\w+ )?leaves\b).*\bleaves (?:the|his|her|my|me|him|it|us|them|home|early|at|for|a)\b/, lemma: "leave" },
  { word: "lives", pattern: /\b(?:their|our|your|nine|own) (?:\w+ )?lives\b/, lemma: "life" },
  { word: "lay", pattern: /\blay (?:(?:an?|her|his|its|the|their|some|more|two|three) )?(?:\w+ )?(?:eggs?|down the|down his|down her)\b/, lemma: "lay" },
  { word: "lay", pattern: /\blay (?:the|his|her|it|them|your|my) (?:\w+ ){0,2}(?:on|in|down|by|beside)\b/, lemma: "lay" },
  { word: "thought", pattern: /\b(?:a|the|another|this|that) (?:(?:funny|happy|sad|sudden|new|terrible|horrible|good|nice|scary|strange|clever|lovely) )?thought\b/, lemma: "thought" },
  { word: "work", pattern: /\b(?:at|from|for|her|his|their|my|your|hard) work\b|\b(?:go|goes|going|went|off|walks?|walked|drives?|drove|back|late) to work\b/, lemma: "work", partOfSpeech: "noun" },
  { word: "hope", pattern: /\b(?:had|have|no|some|of|still|was|lost|any) hope\b/, lemma: "hope", partOfSpeech: "noun" },
  { word: "wound", pattern: /\bwound (?:up|down|around|round|through|its|along|across|between|his|her|the)\b/, lemma: "wind" },
  { word: "used", pattern: /\bused to\b/, lemma: "used" },
  { word: "used", pattern: /\bused\b/, lemma: "use" },
  { word: "close", pattern: /\bclose (?:to|by|behind|together|enough|friends?)\b/, lemma: "close", partOfSpeech: "adjective" },
  { word: "that", pattern: /\bthat (?:he|she|they|it|we|i|you|the|there|nobody|everyone)\b/, lemma: "that", partOfSpeech: "conjunction" },
  { word: "rose", pattern: /\b(?:red|white|pink|yellow|wild|single|black|golden|beautiful|dried) rose\b/, lemma: "rose" },
  { word: "orange", pattern: /\borange (?!(?:and|is|was|in|on|from|juice|tree|trees|peel|for|to|with|the|a|fell|rolled|or|had|as|at|but|then)\b)[a-z]+/, lemma: "orange", partOfSpeech: "adjective" },
  { word: "right", pattern: /\bright (?:across|over|through|into|up|down|round|around|behind|beside|next|in front|under|past|to the|at the|off|out|away|now|here|there)\b/, lemma: "right", partOfSpeech: "adverb" },
  { word: "felt", pattern: /\b(?:of|with) (?:\w+ )?felt\b/, lemma: "felt" },
  { word: "bit", pattern: /\b(?:little|tiny|small|a|every) bit\b/, lemma: "bit" },
];

// “hoped” cannot come from hop, because its last letter would have doubled.
const NEEDS_DOUBLING = /^[^aeiou]*[aeiou][^aeiouwxy]$/;

function tokensIn(value: string): string[] {
  return value.toLocaleLowerCase("en-GB").replaceAll("’", "'").match(/[a-z]+(?:['-][a-z]+)*/g) ?? [];
}

function stem(token: string) {
  return token.replace(/'s$/, "").replace(/(?<=\w{3})(?:ing|ed|es|s)$/, "");
}

export function parseStoryWords(table: string) {
  const words = new Map<string, StorySense[]>();
  for (const line of table.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [word, partOfSpeech, definition, example, hints = ""] = line.split("\t");
    const senses = words.get(word) ?? [];
    senses.push({ word, partOfSpeech, definition, example, hints: hints.split(" ").filter(Boolean) });
    words.set(word, senses);
  }
  return words;
}

function proposalFits(form: string | null, senses: StorySense[], reason: string) {
  if (reason === "irregular" || !form) return senses;
  if (/past|participle/.test(form)) return senses.filter((sense) => sense.partOfSpeech === "verb");
  return senses.filter((sense) => sense.partOfSpeech === "verb" || sense.partOfSpeech === "noun");
}

/** “braver”, “bravest”, “happier” and “the fox's” are the same word underneath. */
function extraProposals(word: string): Array<StoryLemmaProposal & { kind: "adjective" | "any" }> {
  const possessive = word.match(/^(.+)'s$/)?.[1];
  if (possessive) return [{ lemma: possessive, form: null, reason: "suffix", kind: "any" }];

  // “loudly” is loud, and “easily” is easy.
  const manner = word.match(/^(.{3,})ly$/)?.[1];
  if (manner) {
    return [manner.replace(/i$/, "y"), manner, `${manner}e`, `${manner}le`]
      .map((lemma) => ({ lemma, form: null, reason: "suffix", kind: "adjective" as const }));
  }

  const comparison = word.match(/^(.+?)(er|est)$/);
  if (!comparison) return [];
  const [, base, ending] = comparison;
  const lemmas = [`${base}e`, base];
  if (base.endsWith("i")) lemmas.unshift(`${base.slice(0, -1)}y`);
  if (base.at(-1) === base.at(-2)) lemmas.push(base.slice(0, -1));
  const form = ending === "er" ? "comparative" : "superlative";
  return lemmas.map((lemma) => ({ lemma, form, reason: "suffix", kind: "adjective" as const }));
}

function narrow(senses: StorySense[], partOfSpeech: string | null) {
  if (!partOfSpeech) return senses;
  const matching = senses.filter((sense) => sense.partOfSpeech === partOfSpeech);
  return matching.length > 0 ? matching : senses;
}

function chooseSense(senses: StorySense[], word: string, tokens: string[]) {
  const nearby = new Set(tokens.filter((token) => token !== word && !IGNORED.has(token)).map(stem));
  let best = senses[0];
  let bestScore = -Infinity;
  senses.forEach((sense, order) => {
    const hints = new Set(sense.hints.map(stem));
    const words = new Set(tokensIn(`${sense.definition} ${sense.example}`).filter((token) => !IGNORED.has(token)).map(stem));
    let score = -order;
    for (const token of nearby) score += hints.has(token) ? 4 : words.has(token) ? 1.5 : 0;
    if (score > bestScore) {
      best = sense;
      bestScore = score;
    }
  });
  return best;
}

/**
 * Find the reviewed meaning for a printed word, or null when Buddy has not
 * reviewed it. `partOfSpeech` is what the sentence around the word suggests.
 */
export function findStoryWord(
  words: Map<string, StorySense[]>,
  word: string,
  context: string,
  proposals: StoryLemmaProposal[],
  partOfSpeech: string | null,
): StoryMatch | null {
  const tokens = tokensIn(context);
  const plain = tokens.join(" ");
  const index = tokens.indexOf(word);
  const before = index > 0 ? tokens[index - 1] : null;
  const after = index >= 0 ? tokens[index + 1] ?? null : null;
  const own = words.get(word) ?? [];
  if (own.some((sense) => sense.partOfSpeech === "interjection") && new RegExp(`(?:^|[.!?“‘"])\\s*${word},`, "i").test(context)) {
    return { lemma: word, form: null, sense: own.find((sense) => sense.partOfSpeech === "interjection")! };
  }
  const pick = (lemma: string, form: string | null, senses: StorySense[], kind: string | null): StoryMatch => ({
    lemma,
    form,
    sense: chooseSense(narrow(senses, kind), word, tokens),
  });

  const lookalike = LOOKALIKES.find((item) => item.word === word && item.pattern.test(plain));
  if (lookalike) {
    const senses = words.get(lookalike.lemma);
    const form = proposals.find((item) => item.lemma === lookalike.lemma)?.form ?? null;
    if (senses) return pick(lookalike.lemma, form, senses, lookalike.partOfSpeech ?? (lookalike.lemma === word ? null : "verb"));
  }

  // “was” and “are” have meanings of their own, clearer than the one for “be”.
  const irregular = proposals.find((item) => item.reason === "irregular" && words.has(item.lemma) && !(item.lemma === "be" && own.length > 0));
  if (irregular) {
    const describes = Boolean(before && DESCRIBES.has(before)) && own.some((sense) => sense.partOfSpeech === "adjective");
    if (own.length === 0 || (partOfSpeech !== "noun" && !describes)) {
      const kind = /plural/.test(irregular.form ?? "") ? "noun" : "verb";
      return pick(irregular.lemma, irregular.form, words.get(irregular.lemma)!, kind);
    }
  }

  if (own.length > 0) {
    const has = (kind: string) => own.some((sense) => sense.partOfSpeech === kind);
    let kind = partOfSpeech;
    if (before === "her" && index > 1 && CAUSES.has(tokens[index - 2]) && has("verb")) kind = "verb";
    else if (has("adjective") && partOfSpeech === "noun" && after && !AFTER_NOUN.has(after) && !after.endsWith("ed")) kind = "adjective";
    else if (has("adjective") && before && ((DESCRIBES.has(before) && tokens[index - 2] !== "there") || (["so", "too", "very"].includes(before) && !has("adverb")))) kind = "adjective";
    if (!partOfSpeech) {
      if (has("preposition") && after && STARTS_A_THING.has(after) && !(has("conjunction") && STARTS_A_SENTENCE.has(after))) kind = "preposition";
      else if (has("adverb") && has("adjective") && kind !== "adjective" && !(before && SENSES.has(before)) && (!after || AFTER_NOUN.has(after))) kind = "adverb";
    }
    if (has("pronoun") && has("determiner")) kind = !after || AFTER_NOUN.has(after) ? "pronoun" : "determiner";

    // “She was building a den” is build, not a building.
    const doing = partOfSpeech === "verb" && word.endsWith("ing") && !has("verb") && !has("adjective")
      ? proposals.find((item) => item.reason === "suffix" && words.get(item.lemma)?.some((sense) => sense.partOfSpeech === "verb"))
      : undefined;
    if (doing) return pick(doing.lemma, doing.form, words.get(doing.lemma)!, "verb");
    return pick(word, null, own, kind);
  }

  const known = proposals
    .filter((item) => item.reason === "suffix")
    .filter((item) => !(NEEDS_DOUBLING.test(item.lemma) && /^(?:ed|ing)$/.test(word.slice(item.lemma.length))))
    .map((item) => ({ item, senses: proposalFits(item.form, words.get(item.lemma) ?? [], item.reason) }))
    .filter(({ senses }) => senses.length > 0);
  const regular = known.find(({ item }) => item.lemma.endsWith("e")) ?? known[0];
  if (regular) return pick(regular.item.lemma, regular.item.form, regular.senses, partOfSpeech);

  for (const extra of extraProposals(word)) {
    const senses = (words.get(extra.lemma) ?? []).filter((sense) => extra.kind === "any" ? ["noun", "pronoun"].includes(sense.partOfSpeech) : ["adjective", "adverb"].includes(sense.partOfSpeech));
    if (senses.length > 0) return pick(extra.lemma, extra.form, senses, null);
  }

  return null;
}
