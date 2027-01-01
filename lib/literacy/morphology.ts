import { normaliseWord } from "@/lib/literacy/engine";

export type MorphologyConfidence = "high" | "medium" | "low";

export type MorphologyCandidate = {
  lemma: string;
  partOfSpeech: "verb" | "noun" | "adjective" | null;
  form: string | null;
  confidence: MorphologyConfidence;
  reason: "irregular" | "suffix" | "context" | "wiktionary";
};

export type MorphologyAnalysis = {
  surface: string;
  lemma: string;
  partOfSpeech: "verb" | "noun" | "adjective" | null;
  form: string | null;
  confidence: MorphologyConfidence;
  candidates: MorphologyCandidate[];
};

type IrregularForm = Omit<MorphologyCandidate, "reason">;

const IRREGULAR_FORMS: Record<string, IrregularForm> = {
  am: { lemma: "be", partOfSpeech: "verb", form: "present form", confidence: "high" },
  are: { lemma: "be", partOfSpeech: "verb", form: "present form", confidence: "high" },
  been: { lemma: "be", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  being: { lemma: "be", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  is: { lemma: "be", partOfSpeech: "verb", form: "present form", confidence: "high" },
  was: { lemma: "be", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  were: { lemma: "be", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  became: { lemma: "become", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  begun: { lemma: "begin", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  began: { lemma: "begin", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  bought: { lemma: "buy", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  brought: { lemma: "bring", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  built: { lemma: "build", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  came: { lemma: "come", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  caught: { lemma: "catch", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  chose: { lemma: "choose", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  chosen: { lemma: "choose", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  did: { lemma: "do", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  done: { lemma: "do", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  drank: { lemma: "drink", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  drunk: { lemma: "drink", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  drove: { lemma: "drive", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  driven: { lemma: "drive", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  ate: { lemma: "eat", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  eaten: { lemma: "eat", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  fell: { lemma: "fall", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  fallen: { lemma: "fall", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  felt: { lemma: "feel", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  found: { lemma: "find", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  flew: { lemma: "fly", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  flown: { lemma: "fly", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  forgot: { lemma: "forget", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  gave: { lemma: "give", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  given: { lemma: "give", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  gone: { lemma: "go", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  went: { lemma: "go", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  grew: { lemma: "grow", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  grown: { lemma: "grow", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  had: { lemma: "have", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  heard: { lemma: "hear", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  held: { lemma: "hold", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  kept: { lemma: "keep", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  knew: { lemma: "know", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  known: { lemma: "know", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  left: { lemma: "leave", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  lost: { lemma: "lose", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  made: { lemma: "make", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  meant: { lemma: "mean", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  met: { lemma: "meet", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  paid: { lemma: "pay", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  ran: { lemma: "run", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  said: { lemma: "say", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  saw: { lemma: "see", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  seen: { lemma: "see", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  sent: { lemma: "send", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  slept: { lemma: "sleep", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  sold: { lemma: "sell", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  spoke: { lemma: "speak", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  spoken: { lemma: "speak", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  stood: { lemma: "stand", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  swam: { lemma: "swim", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  swum: { lemma: "swim", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  took: { lemma: "take", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  taken: { lemma: "take", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  taught: { lemma: "teach", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  told: { lemma: "tell", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  thought: { lemma: "think", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  understood: { lemma: "understand", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  wore: { lemma: "wear", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  worn: { lemma: "wear", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  won: { lemma: "win", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  wrote: { lemma: "write", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  written: { lemma: "write", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  bit: { lemma: "bite", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  bitten: { lemma: "bite", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  broke: { lemma: "break", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  broken: { lemma: "break", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  blew: { lemma: "blow", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  blown: { lemma: "blow", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  lay: { lemma: "lie", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  lying: { lemma: "lie", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  lit: { lemma: "light", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  goes: { lemma: "go", partOfSpeech: "verb", form: "present form", confidence: "high" },
  going: { lemma: "go", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  doing: { lemma: "do", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  using: { lemma: "use", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  tied: { lemma: "tie", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  died: { lemma: "die", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  lied: { lemma: "lie", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  led: { lemma: "lead", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  has: { lemma: "have", partOfSpeech: "verb", form: "present form", confidence: "high" },
  does: { lemma: "do", partOfSpeech: "verb", form: "present form", confidence: "high" },
  sat: { lemma: "sit", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  got: { lemma: "get", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  sang: { lemma: "sing", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  sung: { lemma: "sing", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  rang: { lemma: "ring", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  rung: { lemma: "ring", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  stuck: { lemma: "stick", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  spent: { lemma: "spend", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  fed: { lemma: "feed", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  shot: { lemma: "shoot", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  drew: { lemma: "draw", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  drawn: { lemma: "draw", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  burnt: { lemma: "burn", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  learnt: { lemma: "learn", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  dreamt: { lemma: "dream", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  spilt: { lemma: "spill", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  smelt: { lemma: "smell", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  beaten: { lemma: "beat", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  shown: { lemma: "show", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  sewn: { lemma: "sew", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  laid: { lemma: "lay", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  forgotten: { lemma: "forget", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  tore: { lemma: "tear", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  torn: { lemma: "tear", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  wove: { lemma: "weave", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  woven: { lemma: "weave", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  halves: { lemma: "half", partOfSpeech: "noun", form: "plural", confidence: "high" },
  calves: { lemma: "calf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  elves: { lemma: "elf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  scarves: { lemma: "scarf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  wives: { lemma: "wife", partOfSpeech: "noun", form: "plural", confidence: "high" },
  loaves: { lemma: "loaf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  tying: { lemma: "tie", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  dying: { lemma: "die", partOfSpeech: "verb", form: "present participle", confidence: "high" },
  clung: { lemma: "cling", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  crept: { lemma: "creep", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  dug: { lemma: "dig", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  fought: { lemma: "fight", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  fled: { lemma: "flee", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  flung: { lemma: "fling", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  forgave: { lemma: "forgive", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  forgiven: { lemma: "forgive", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  froze: { lemma: "freeze", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  frozen: { lemma: "freeze", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  hung: { lemma: "hang", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  hid: { lemma: "hide", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  hidden: { lemma: "hide", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  knelt: { lemma: "kneel", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  leapt: { lemma: "leap", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  rode: { lemma: "ride", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  ridden: { lemma: "ride", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  rose: { lemma: "rise", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  risen: { lemma: "rise", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  sought: { lemma: "seek", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  shook: { lemma: "shake", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  shaken: { lemma: "shake", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  shone: { lemma: "shine", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  sank: { lemma: "sink", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  sunk: { lemma: "sink", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  slid: { lemma: "slide", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  spun: { lemma: "spin", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  stole: { lemma: "steal", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  stolen: { lemma: "steal", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  strode: { lemma: "stride", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  struck: { lemma: "strike", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  stung: { lemma: "sting", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  swept: { lemma: "sweep", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  swung: { lemma: "swing", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  threw: { lemma: "throw", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  thrown: { lemma: "throw", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  woke: { lemma: "wake", partOfSpeech: "verb", form: "past tense", confidence: "high" },
  woken: { lemma: "wake", partOfSpeech: "verb", form: "past participle", confidence: "high" },
  wept: { lemma: "weep", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  bent: { lemma: "bend", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  leant: { lemma: "lean", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },
  spelt: { lemma: "spell", partOfSpeech: "verb", form: "past tense / past participle", confidence: "high" },

  // Common irregular noun plurals are deterministic morphology, not a reason
  // to query the network. Keeping them here lets the same local lemma validator
  // used for regular suffixes resolve their meaning while pronunciation remains
  // attached to the printed plural form.
  children: { lemma: "child", partOfSpeech: "noun", form: "plural", confidence: "high" },
  feet: { lemma: "foot", partOfSpeech: "noun", form: "plural", confidence: "high" },
  geese: { lemma: "goose", partOfSpeech: "noun", form: "plural", confidence: "high" },
  men: { lemma: "man", partOfSpeech: "noun", form: "plural", confidence: "high" },
  mice: { lemma: "mouse", partOfSpeech: "noun", form: "plural", confidence: "high" },
  people: { lemma: "person", partOfSpeech: "noun", form: "plural", confidence: "high" },
  teeth: { lemma: "tooth", partOfSpeech: "noun", form: "plural", confidence: "high" },
  leaves: { lemma: "leaf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  shelves: { lemma: "shelf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  knives: { lemma: "knife", partOfSpeech: "noun", form: "plural", confidence: "high" },
  thieves: { lemma: "thief", partOfSpeech: "noun", form: "plural", confidence: "high" },
  wolves: { lemma: "wolf", partOfSpeech: "noun", form: "plural", confidence: "high" },
  women: { lemma: "woman", partOfSpeech: "noun", form: "plural", confidence: "high" },
};

// Copular forms of “be” are deliberately not treated as generic verb cues.
// In “the bag was light”, the following word is usually an adjective; in
// “the dog was running”, the -ing shape itself supplies the participle evidence.
// This avoids forcing ordinary adjectives and nouns into verb senses.
const VERB_AUXILIARIES = new Set([
  "can", "could", "did", "do", "does", "had", "has", "have", "may", "might", "must", "shall", "should", "will", "would",
]);

const COPULAR_BE = new Set([
  "am", "are", "be", "been", "being", "is", "was", "were",
]);

const DETERMINERS = new Set([
  "a", "an", "another", "any", "each", "every", "her", "his", "its", "my", "our", "some", "that", "the", "their", "these", "this", "those", "your",
]);

const PLURAL_NOUN_QUANTIFIERS = new Set([
  "all", "both", "few", "many", "most", "several",
]);

const PREPOSITIONS = new Set([
  "about", "across", "after", "against", "along", "around", "at", "before", "behind", "below", "beneath", "beside", "between", "by", "down", "for", "from", "in", "into", "near", "of", "off", "on", "onto", "over", "past", "through", "to", "towards", "under", "up", "with", "without",
]);

// A subject pronoun immediately before a lexical word is strong, ordinary
// sentence-structure evidence for a verb: “she carries”, “I object”, “they
// record”. Keeping this separate from possessive determiners avoids treating
// phrases such as “her record” as verbs.
const SUBJECT_PRONOUNS = new Set([
  "he", "i", "it", "she", "they", "we", "you",
]);

function looksLikeParticiple(word: string) {
  return (word.endsWith("ing") && word.length > 5)
    || (word.endsWith("ed") && word.length > 4);
}

function looksLikePluralForm(word: string) {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss");
}

function looksLikeFinitePastContext(word: string, tokens: string[], index: number) {
  if (!word.endsWith("ed") || word.length <= 4 || index < 2) return false;

  const left2 = normaliseWord(tokens[index - 2]);
  if (!DETERMINERS.has(left2)) return false;

  const right = index < tokens.length - 1 ? normaliseWord(tokens[index + 1]) : null;
  return !right
    || PREPOSITIONS.has(right)
    || DETERMINERS.has(right)
    || right.endsWith("ly");
}

export function contextPartOfSpeech(word: string, context: string) {
  const tokens = context.toLocaleLowerCase("en-GB").replaceAll("’", "'").match(/[a-z]+(?:['-][a-z]+)*/g) ?? [];
  const index = tokens.findIndex((token) => normaliseWord(token) === word);
  if (index < 0) return null;

  const left = index > 0 ? normaliseWord(tokens[index - 1]) : null;
  const right = index < tokens.length - 1 ? normaliseWord(tokens[index + 1]) : null;
  if (left?.endsWith("n't") || left === "please") return "verb" as const;
  if (left === "to" || (left && VERB_AUXILIARIES.has(left))) return "verb" as const;
  if (left && SUBJECT_PRONOUNS.has(left)) return "verb" as const;
  if (left && COPULAR_BE.has(left) && looksLikeParticiple(word)) return "verb" as const;
  if (left && PLURAL_NOUN_QUANTIFIERS.has(left) && looksLikePluralForm(word)) return "noun" as const;
  if (looksLikeFinitePastContext(word, tokens, index)) return "verb" as const;
  if (left && DETERMINERS.has(left)) {
    // A determiner usually signals a noun, but `the painted wall` and `the
    // running water` are common adjective/participle constructions. When an
    // -ed/-ing target is followed by another lexical token, leave POS open so
    // the surface dictionary evidence can decide rather than forcing a noun or
    // prematurely validating a verb lemma.
    if (right && looksLikeParticiple(word)) return null;
    return "noun" as const;
  }
  return null;
}

function dedupe(candidates: MorphologyCandidate[]) {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    if (!candidate.lemma || seen.has(candidate.lemma)) return false;
    seen.add(candidate.lemma);
    return true;
  });
}

function regularCandidates(word: string, contextPos: "verb" | "noun" | null): MorphologyCandidate[] {
  const candidates: MorphologyCandidate[] = [];
  const push = (lemma: string, partOfSpeech: "verb" | "noun" | null, form: string) => {
    if (lemma.length < 2 || lemma === word) return;
    candidates.push({ lemma, partOfSpeech, form, confidence: contextPos === partOfSpeech ? "medium" : "low", reason: "suffix" });
  };

  if (word.endsWith("ied") && word.length > 4) {
    push(`${word.slice(0, -3)}y`, "verb", "past tense / past participle");
  } else if (word.endsWith("ed") && word.length > 4) {
    const stem = word.slice(0, -2);
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) push(stem.slice(0, -1), "verb", "past tense / past participle");
    push(stem, "verb", "past tense / past participle");
    push(`${stem}e`, "verb", "past tense / past participle");
  }

  if (word.endsWith("ies") && word.length > 4) {
    push(`${word.slice(0, -3)}y`, contextPos === "verb" ? "verb" : "noun", contextPos === "verb" ? "present form" : "plural");
  } else if (word.endsWith("es") && word.length > 4) {
    const stem = word.slice(0, -2);
    push(stem, contextPos === "verb" ? "verb" : "noun", contextPos === "verb" ? "present form" : "plural");
    push(word.slice(0, -1), contextPos === "verb" ? "verb" : "noun", contextPos === "verb" ? "present form" : "plural");
  } else if (word.endsWith("s") && word.length > 3 && !word.endsWith("ss")) {
    push(word.slice(0, -1), contextPos === "verb" ? "verb" : "noun", contextPos === "verb" ? "present form" : "plural");
  }

  if (word.endsWith("ing") && word.length > 5) {
    const stem = word.slice(0, -3);
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) push(stem.slice(0, -1), "verb", "present participle");
    push(stem, "verb", "present participle");
    push(`${stem}e`, "verb", "present participle");
  }

  return candidates;
}

export function analyseMorphology(input: string, context = ""): MorphologyAnalysis {
  const surface = normaliseWord(input);
  const contextPos = contextPartOfSpeech(surface, context);
  const listed = IRREGULAR_FORMS[surface];
  // “She leaves the house” is the verb leave, not more than one leaf.
  const irregular = listed?.partOfSpeech === "noun" && surface.endsWith("ves") && contextPos === "verb" ? undefined : listed;
  const candidates: MorphologyCandidate[] = [];

  if (irregular) candidates.push({ ...irregular, reason: "irregular" });
  candidates.push(...regularCandidates(surface, contextPos));

  if (contextPos && !candidates.some((candidate) => candidate.partOfSpeech === contextPos)) {
    candidates.push({
      lemma: surface,
      partOfSpeech: contextPos,
      form: null,
      confidence: "low",
      reason: "context",
    });
  }

  const unique = dedupe(candidates);
  const mediumCandidates = unique.filter((candidate) => candidate.confidence === "medium");
  const preferred = unique.find((candidate) => candidate.confidence === "high")
    ?? (mediumCandidates.length === 1 ? mediumCandidates[0] : null)
    ?? unique.find((candidate) => candidate.reason === "context")
    ?? null;

  // A suffix shape is only a proposal until sentence structure or lexical
  // evidence supports it. Words such as “spring” and “morning” happen to end in
  // -ing but are commonly base-form nouns. Keeping low-confidence suffix guesses
  // out of the selected analysis prevents invented lemmas such as “spr”.
  return {
    surface,
    lemma: preferred?.lemma ?? surface,
    partOfSpeech: preferred?.partOfSpeech ?? contextPos,
    form: preferred?.form ?? null,
    confidence: preferred?.confidence ?? "low",
    candidates: unique,
  };
}

export function withDetectedLemma(
  analysis: MorphologyAnalysis,
  lemmaInput: string,
  partOfSpeech: "verb" | "noun" | "adjective" | null,
  form: string | null,
): MorphologyAnalysis {
  const lemma = normaliseWord(lemmaInput);
  if (!lemma || lemma === analysis.surface) return analysis;

  // Lexical evidence can validate one of the earlier suffix proposals. Preserve
  // the grammatical form attached to that exact proposal rather than only the
  // lemma. This lets conservative analysis keep `spring` as a base noun while a
  // reviewed headword can still confirm `running → run` as a present participle
  // and `stories → story` as a plural.
  const matchingProposal = analysis.candidates.find((candidate) => candidate.lemma === lemma) ?? null;
  const resolvedPartOfSpeech = partOfSpeech ?? matchingProposal?.partOfSpeech ?? analysis.partOfSpeech;
  const resolvedForm = form ?? matchingProposal?.form ?? analysis.form;

  const detected: MorphologyCandidate = {
    lemma,
    partOfSpeech: resolvedPartOfSpeech,
    form: resolvedForm,
    confidence: "high",
    reason: "wiktionary",
  };

  return {
    ...analysis,
    lemma,
    partOfSpeech: resolvedPartOfSpeech,
    form: resolvedForm,
    confidence: "high",
    candidates: dedupe([detected, ...analysis.candidates]),
  };
}