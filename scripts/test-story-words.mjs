#!/usr/bin/env node
// Checks Buddy's reviewed meanings and clues, and that ordinary story sentences
// lead to the right meaning. The sentences are not the examples in the table.

import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { Buffer } from "node:buffer";
import ts from "typescript";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

async function importTs(path, replacements = {}) {
  let source = read(path);
  for (const [from, to] of Object.entries(replacements)) source = source.replaceAll(from, to);
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  });
  return `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
}

const engineStub = `data:text/javascript,${encodeURIComponent(
  `export const normaliseWord = (v) => v.toLowerCase().replace(/^[^a-z'-]+|[^a-z'-]+$/g, "").replaceAll("’", "'");`,
)}`;
const { parseStoryWords, findStoryWord } = await import(await importTs("../lib/literacy/story-words.ts"));
const { parseWordClues, findWordClue } = await import(await importTs("../lib/literacy/word-clues.ts"));
const morphology = await import(
  await importTs("../lib/literacy/morphology.ts", { "@/lib/literacy/engine": engineStub })
);

const storyTable = read("../data/lexicon/story-words.en-GB.tsv");
const clueTable = read("../data/lexicon/word-clues.en-GB.tsv");
const words = parseStoryWords(storyTable);
const clues = parseWordClues(clueTable);
const problems = [];
const report = (message) => problems.push(message);

// --- The meanings table ----------------------------------------------------
const KINDS = new Set(["noun", "verb", "adjective", "adverb", "preposition", "conjunction", "determiner", "pronoun", "interjection", "number"]);
const seen = new Set();
for (const [number, line] of storyTable.replace(/\n+$/, "").split("\n").entries()) {
  if (number === 0) continue;
  const cells = line.split("\t");
  const [word, kind, meaning] = cells;
  const example = (cells[3] ?? "").replaceAll("’", "'");
  const where = `story-words line ${number + 1} (${word})`;
  if (cells.length !== 5) report(`${where}: needs 5 columns, has ${cells.length}`);
  if (!/^[a-z']+$/.test(word)) report(`${where}: the word should be lower-case letters`);
  if (!KINDS.has(kind)) report(`${where}: unknown kind “${kind}”`);
  if (!/^[A-Z].*[.]$/.test(meaning)) report(`${where}: the meaning should be a sentence`);
  if (meaning.length > 100) report(`${where}: the meaning is long (${meaning.length} letters)`);
  if (new RegExp(`\\b${word}\\b`, "i").test(meaning)) report(`${where}: the meaning uses the word itself`);
  if (!new RegExp(`\\b${word.slice(0, 3)}`, "i").test(example)) report(`${where}: the example does not use the word`);
  if (example.length > 110) report(`${where}: the example is long`);
  if (seen.has(`${word}|${kind}|${meaning}`)) report(`${where}: repeated`);
  seen.add(`${word}|${kind}|${meaning}`);
}

// --- The clues table -------------------------------------------------------
const require = createRequire(import.meta.url);
const beats = new Map();
for (const line of fs.readFileSync(require("britfone").main, "utf8").split(/\r?\n/)) {
  const comma = line.indexOf(",");
  if (comma < 1) continue;
  const word = line.slice(0, comma).replace(/\(\d+\)$/, "").toLowerCase();
  const count = line.slice(comma + 1).trim().split(/\s+/).filter((sound) => /[aeiouæɑɒɔəɛɜɪʊɐ]/.test(sound)).length;
  beats.set(word, [...(beats.get(word) ?? []), count]);
}
// The dictionary counts a gliding vowel as one beat where children tap two.
const GLIDES = new Set(["curious", "furious", "idea", "immediately", "realise", "alien", "cereal", "experience", "material", "museum", "usual", "various", "mysterious", "vegetable", "actual", "audience", "champion", "desire", "earlier", "february", "january", "obviously", "previous", "require", "serious"]);
const clueLines = clueTable.replace(/\n+$/, "").split("\n").slice(1);
if (clues.size !== clueLines.length) report("word-clues: a word appears twice");
for (const line of clueLines) {
  const [word, parts, clue] = line.split("\t");
  if (line.split("\t").length !== 3) report(`word-clues (${word}): needs 3 columns`);
  if (parts.replace(/[·+~*]/g, "") !== word) report(`word-clues (${word}): the parts do not spell the word`);
  if (parts === word && !clue) report(`word-clues (${word}): needs a clue`);
  if (clue && !/[.]$/.test(clue)) report(`word-clues (${word}): the clue should be a sentence`);
  const counts = beats.get(word);
  if (parts.includes("·") && counts && !GLIDES.has(word) && !counts.includes(parts.split("·").length)) {
    report(`word-clues (${word}): ${parts} does not match its ${counts.join(" or ")} beats`);
  }
}

// --- Meanings only use words Buddy can also explain --------------------------
const NAMES_AND_LETTERS = new Set(["a", "b", "c", "e", "i", "o", "u", "x", "wales", "france", "december", "saturday", "sunday", "christians", "wee", "poo", "england", "scotland"]);
const unexplained = new Set();
for (const senses of words.values()) {
  for (const sense of senses) {
    for (const token of sense.definition.toLowerCase().replaceAll("’", "'").match(/[a-z]+(?:'[a-z]+)?/g) ?? []) {
      if (NAMES_AND_LETTERS.has(token) || token.endsWith("n't") || meaningIn(token, sense.definition)) continue;
      unexplained.add(`${token} (in the meaning of ${sense.word})`);
    }
  }
}
if (unexplained.size > 0) report(`Meanings use words Buddy cannot explain: ${[...unexplained].join(", ")}`);
assert.deepEqual(problems, [], problems.join("\n"));

// --- Ordinary sentences lead to the right meaning ---------------------------
function meaningIn(word, sentence) {
  const analysis = morphology.analyseMorphology(word, sentence);
  return findStoryWord(words, word, sentence, analysis.candidates, morphology.contextPartOfSpeech(word, sentence));
}

const sentences = [
  // word, sentence, base word, part of the expected meaning
  ["leaves", "The leaves were wide enough to sleep on.", "leaf", "part of a plant"],
  ["leaves", "Golden leaves covered the path.", "leaf", "part of a plant"],
  ["leaves", "She leaves the house at dawn.", "leave", "go away"],
  ["leaves", "Dad leaves for work before I wake up.", "leave", "go away"],
  ["left", "He turned left at the bridge.", "left", "opposite to your right"],
  ["left", "Her left boot was full of water.", "left", "opposite to your right"],
  ["left", "They left before the sun came up.", "leave", "go away"],
  ["saw", "Nia saw a light in the window.", "see", "with your eyes"],
  ["saw", "The saw cut through the plank.", "saw", "sharp teeth"],
  ["felt", "He felt sad when his friend moved away.", "feel", "way inside"],
  ["rose", "The balloon rose into the sky.", "rise", "go up"],
  ["rose", "She picked a red rose.", "rose", "flower"],
  ["bit", "The crocodile bit the stick in half.", "bite", "teeth"],
  ["bit", "I was a bit scared.", "bit", "small piece or amount"],
  ["trunk", "The elephant sprayed water from its trunk.", "trunk", "nose"],
  ["trunk", "She leaned against the trunk of the tree.", "trunk", "stem"],
  ["waves", "Huge waves crashed over the ship.", "wave", "line of water"],
  ["waved", "Grandma waved until the train was gone.", "wave", "move your hand"],
  ["chest", "They heaved the chest of gold onto the sand.", "chest", "box"],
  ["chest", "His heart pounded in his chest.", "chest", "front of your body"],
  ["palm", "Monkeys sat in the palm trees on the beach.", "palm", "tall tree"],
  ["bow", "The archer lifted her bow and shot an arrow.", "bow", "shooting arrows"],
  ["bow", "There was a ribbon tied in a bow.", "bow", "knot"],
  ["bowed", "The knight bowed to the queen.", "bow", "bend your body"],
  ["spell", "The wizard muttered a spell.", "spell", "magic"],
  ["spell", "I can spell my name.", "spell", "letters"],
  ["well", "He dropped the bucket down the well.", "well", "deep hole"],
  ["well", "You did very well.", "well", "good way"],
  ["boot", "Mum put the bags in the boot of the car.", "boot", "back of a car"],
  ["wood", "We followed the path through the dark wood.", "wood", "trees grow"],
  ["pack", "The wolf ran back to its pack.", "pack", "group of wolves"],
  ["giant", "A giant spider hung from the roof.", "giant", "very big"],
  ["giant", "The giant roared with laughter.", "giant", "very tall"],
  ["secret", "They crept along a secret tunnel.", "secret", "Known about"],
  ["stable", "The horse was asleep in its stable.", "stable", "horses"],
  ["cross", "Mum was very cross.", "cross", "angry"],
  ["cross", "We had to cross the river.", "cross", "one side"],
  ["lost", "The lost puppy whimpered.", "lost", "Not knowing where"],
  ["frozen", "The pond was frozen.", "frozen", "ice"],
  ["froze", "The noise came closer and they froze.", "freeze", "Stop moving"],
  ["crept", "Tom crept down the stairs.", "creep", "slowly and quietly"],
  ["fled", "The thieves fled into the night.", "flee", "run away"],
  ["thieves", "The thieves fled into the night.", "thief", "steals"],
  ["hoped", "He hoped it would snow.", "hope", "want something"],
  ["hopped", "She hopped over the log.", "hop", "one foot"],
  ["stared", "The owl stared at them.", "stare", "without looking away"],
  ["whispered", "“Follow me,” she whispered.", "whisper", "quietly"],
  ["buried", "The pirates buried the gold.", "bury", "ground"],
  ["glancing", "He kept glancing behind him.", "glance", "quickly"],
  ["braver", "She felt braver now.", "brave", "scary"],
  ["loneliest", "It was the loneliest house on the hill.", "lonely", "nobody"],
  ["fox's", "The fox's tail vanished under the hedge.", "fox", "wild animal"],
  ["strangest", "It was the strangest egg she had seen.", "strange", "Odd"],
  ["magic", "There was magic in the air.", "magic", "power"],
  ["lying", "He was lying on the grass.", "lie", "flat"],
  ["lay", "The dragon lay on a heap of gold.", "lie", "flat"],
  ["knives", "Its teeth were sharper than knives.", "knife", "blade"],
  ["light", "Light spilled through the crack in the door.", "light", "lets you see"],
  ["light", "The box was light enough to carry.", "light", "heavy"],
  ["lit", "Gran lit the candles.", "light", "burn"],
  ["rest", "They stopped to rest.", "rest", "stop and relax"],
  // Everyday words, and the little words that hold a sentence together.
  ["table", "Dad put the plates on the table.", "table", "furniture"],
  ["could", "She could hear the sea.", "could", "able to"],
  ["her", "The witch lost her hat.", "her", "Belonging"],
  ["her", "The dog barked at her.", "her", "already talked about"],
  ["his", "He dropped his spoon.", "his", "Belonging"],
  ["used", "There used to be a mill here.", "used", "often in the past"],
  ["used", "He used a stick to reach the ball.", "use", "job with something"],
  ["children", "The children raced to the gate.", "child", "young person"],
  ["mice", "Three mice ran under the cupboard.", "mouse", "small, furry"],
  ["mouse", "Click the mouse to open the game.", "mouse", "computer"],
  ["bat", "A bat hung upside down in the cave.", "bat", "flies at night"],
  ["bat", "Swing the bat and hit the ball.", "bat", "hit a ball"],
  ["bank", "We swam to the bank of the river.", "bank", "side of a river"],
  ["bark", "The dog began to bark.", "bark", "dog makes"],
  ["letter", "The postman brought a letter for Nan.", "letter", "message"],
  ["horse", "A brown horse stood by the fence.", "horse", "ride"],
  ["water", "They needed water for the journey.", "water", "drink"],
  ["old", "The old bridge shook.", "old", "Not"],
  ["little", "A little crab ran over my foot.", "little", "Small"],
  ["again", "He knocked again.", "again", "One more time"],
  ["tears", "Tears rolled down her cheeks.", "tear", "eye"],
  ["tore", "He tore the paper in two.", "tear", "comes apart"],
  ["work", "Mum was late for work.", "work", "job"],
  ["thought", "She thought about the dragon.", "think", "mind"],
  ["since", "It has rained since Tuesday.", "since", "From that time"],
  ["laid", "The hen laid three eggs.", "lay", "egg"],
  ["building", "They were building a raft.", "build", "make"],
  ["building", "The building was on fire.", "building", "walls and a roof"],
  ["past", "We ran past the shop.", "past", "Going by"],
  ["stuck", "She stuck the picture on the wall.", "stick", "glue"],
  ["wolves", "Wolves howled in the hills.", "wolf", "wild animal"],
  ["don't", "“Don’t open it!” she cried.", "don't", "do not"],
  ["loudly", "He knocked loudly.", "loud", "noise"],
  ["goes", "The road goes up the hill.", "go", "move from one place"],
  ["people", "I want to talk to people.", "person", "man, woman or child"],
  ["lead", "The dog pulled on its lead.", "lead", "strap"],
  ["ruler", "Use a ruler to draw a straight line.", "ruler", "measuring"],
  ["right", "They built roads right across the hills.", "right", "All the way"],
  ["right", "He raised his right hand.", "right", "opposite to your left"],
  ["leave", "Leave it on a sunny shelf.", "leave", "stay where it is"],
  ["leave", "We had to leave the house at dawn.", "leave", "go away"],
  ["orange", "They wore orange life jackets.", "orange", "colour"],
  ["was", "The lamp was broken.", "was", "describe"],
  // Not reviewed, so Buddy has nothing to say.
  ["string", "He tied it with string.", "string", "cord"],
  ["marnivorous", "The marnivorous plant grew.", null, null],
  ["winged", "The winged horse landed.", null, null],
];

let failed = 0;
for (const [word, sentence, lemma, fragment] of sentences) {
  const match = meaningIn(word, sentence);
  const ok = lemma === null
    ? match === null
    : match?.lemma === lemma && match.sense.definition.toLowerCase().includes(fragment.toLowerCase());
  if (ok) continue;
  failed += 1;
  console.error(`✗ ${word}: “${sentence}” gave ${match ? `${match.lemma}: ${match.sense.definition}` : "nothing"}`);
}

// Every example in the table should lead back to its own meaning.
for (const [word, senses] of words) {
  for (const sense of senses) {
    if (!new RegExp(`\\b${word}\\b`, "i").test(sense.example.replaceAll("’", "'"))) continue;
    const match = meaningIn(word, sense.example);
    if (match?.sense.definition === sense.definition) continue;
    failed += 1;
    console.error(`✗ ${word}: its own example “${sense.example}” gave “${match?.sense.definition}”`);
  }
}

// --- Clues only point at things that are really there -----------------------
const clueCases = [
  ["string", undefined, null],
  ["uncle", undefined, /^It has two beats/],
  ["bring", undefined, null],
  ["dangerous", undefined, /danger/],
  ["jumping", { lemma: "jump" }, /‘jump’ first.*‘ing’/],
  ["making", { lemma: "make" }, /‘e’ drops off/],
  ["hopped", { lemma: "hop" }, /‘p’ doubles/],
  ["hurried", { lemma: "hurry" }, /‘y’ changes to ‘i’/],
  ["leaves", undefined, /more than one ‘leaf’/],
  ["leaves", { lemma: "leave" }, /‘leave’ first/],
  ["knights", undefined, /‘k’ and the ‘gh’ are silent.*‘s’/],
  ["whispered", undefined, /‘whisper’ first/],
  ["went", { lemma: "go" }, null],
  ["don't", undefined, /letters are missing/],
  ["fox's", { lemma: "fox" }, /‘fox’ first/],
  ["fright", { sound: { letters: "igh", note: "‘igh’ spells the long ‘i’ sound here" } }, /^‘igh’ spells/],
];
for (const [word, evidence, expected] of clueCases) {
  const clue = findWordClue(clues, word, evidence);
  if (expected === null ? clue === null : expected.test(clue?.clue ?? "")) continue;
  failed += 1;
  console.error(`✗ clue for ${word}: ${clue?.clue ?? "nothing"}`);
}

assert.equal(failed, 0, `${failed} story word checks failed`);
console.log(`Story words: ${words.size} words, ${seen.size} meanings and ${clues.size} clues checked; ${sentences.length} new sentences and ${clueCases.length} clue cases passing.`);
