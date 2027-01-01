# buddy

**A calm learning companion.**

Buddy is a child-centred learning companion, initially focused on helping a dyslexic child with reading while gradually learning which kinds of support work for them and helping them discover how they learn.

It is designed as a **multi-surface companion**, not a mobile app: phone, tablet and web first; tactile Android/R1-like devices and future dedicated hardware later. The intelligence, learning memory, language and visual semantics belong to Buddy rather than to any one device.

## Product direction

The progression is:

> Help me read this.
>
> Help me understand this.
>
> Help me work out how I learn this.
>
> Help me understand what helps me and what I am good at.

Core product modes:

- **Read** — help at the moment it is needed without destroying the flow of reading.
- **Practice** — short, useful revisiting based on patterns rather than mistakes.
- **Discover** — explore interests, strategies and ways of thinking without turning them into tests.
- **Do** — scaffold schoolwork and other tasks without doing the thinking for the child.

## Design is infrastructure

Buddy's visual and verbal language is part of the product architecture.

It should feel like a beautiful, tactile object with a calm digital layer — not school software, a medical product, a generic chatbot, or a gamified learning app.

Key principles:

- calm, warm and age-respectful;
- capability rather than deficit;
- child-controlled help depth;
- “say the smallest useful thing first”;
- no failure language, streaks, scores or reward inflation;
- abstract Buddy presence rather than an infantilising mascot;
- child-visible and rejectable learning inferences;
- shared semantic design/language tokens across every surface.

See:

- [`docs/DESIGN.md`](docs/DESIGN.md) — full product and interaction design.
- [`docs/BRAND.md`](docs/BRAND.md) — visual and verbal language system.
- [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) — current implementation architecture and next slice.
- [`docs/LEXICAL_CORPUS.md`](docs/LEXICAL_CORPUS.md) — local-first Word Library and corpus architecture.

## Current alpha

The first useful reading-and-learning loop now exists:

1. open the device camera;
2. capture a page;
3. run OCR locally in the browser;
4. tap a recognised word directly on the captured page, or tap an unboxed word for a tighter second OCR pass;
5. choose **Tell me**, **Give me a clue**, or **Let's work it out**;
6. resolve the printed form into its likely lemma and grammatical form where useful;
7. choose the likely meaning from the surrounding line rather than treating the spelling as an isolated dictionary headword;
8. get broad pronunciation, syllable and sound-pattern support for the printed word;
9. hear the word, reading line or example with browser speech;
10. ask simple voice requests using press-to-talk;
11. record the encounter in a local Learning Map;
12. see encountered words in **Words we've met**;
13. revisit three useful words at a time in **Let's play with words**;
14. photograph a word list or add words manually, check/edit what Buddy found, and use that as one source for Play;
15. turn every word explored in Play — however it arrived — into material for one shared coaster world, then arrange pieces into a ride and watch it run;
16. let word structure influence the suggested starting piece while keeping every track shape available to every explored word;
17. allow Buddy to surface tentative, rejectable observations in **Me** after repeated evidence.

### Word Library v2

Buddy's lexical layer is deliberately separate from the child-facing UI. A selected token moves through:

> printed form → morphology / lemma → contextual part of speech → candidate senses → simple meaning → pronunciation-aware sound guidance

This matters for forms such as `sold`: Buddy understands that the printed word can be the past tense or past participle of `sell`, uses that grammatical evidence to choose the correct sense in the sentence, but still pronounces and explains the spelling of the actual printed word `sold`.

The resolver is now **local first** across both meaning and pronunciation:

- a versioned `en-GB` corpus provides reviewed child-friendly meanings, lemma links and context-sensitive pronunciation for important regression vocabulary;
- Buddy-curated literacy meanings provide deliberately simple explanations for words such as `because`, `through`, `enough` and `friend`;
- packaged **Princeton WordNet 3.1** provides broad local semantic coverage and sense-order priors for nouns, verbs, adjectives and adverbs;
- the full **Britfone 3.0.1** pronunciation dictionary provides broad server-side British-English IPA evidence;
- reviewed Buddy evidence wins over generic corpus evidence;
- broad Britfone pronunciation is used only when the headword has one unambiguous variant;
- Wiktionary, DictionaryAPI.dev and Datamuse remain long-tail and incomplete-evidence fallbacks rather than the normal route for common content words;
- an optional tightly scoped model can simplify or disambiguate lexical evidence, but it does not invent canonical pronunciation or phonics guidance.

WordNet is deliberately treated as **semantic evidence rather than child-facing authority**: children only ever see meanings written for Buddy, in `data/lexicon/story-words.en-GB.tsv`. Its broad coverage makes common meanings local, while Buddy's reviewed and curated layers stay responsible for important context failures and for making explanations genuinely useful to a child.

Wiktionary-derived text is attributed as **Wiktionary / CC BY-SA** in resolver metadata. WordNet and Britfone notices are retained in `data/lexicon/THIRD_PARTY_NOTICES.md`.

The model fallback is disabled by default and never supplies canonical phonics/pronunciation guidance. See `.env.example` and `docs/IMPLEMENTATION.md`.

## Current alpha surfaces

- `/` — action-first home.
- `/read` — live camera capture, local OCR, selectable words, spoken help and child-controlled scaffolding. Browser-native voice choice and pace are shared with Play and remembered on the device.
- `/practice` — **Words** inside Play: three useful words at a time, drawn from encountered words or an active list, with whichever support the child chooses. Every explored word feeds the same world.
- `/practice/add-spellings` — **Add words** inside Play: local photo/OCR or manual entry for word lists, with mandatory human review before saving.
- `/practice/coaster` — **World** inside Play: the shared build-and-ride world for every explored Play word, now including connected banked/sweeping turns, half-pipes, wall rides, speed-dependent stunt jumps and airborne flips: direct visual track selection per explored word, separate Build and Ride modes, persistent placeable park scenery, three freely chosen cart styles, cumulative lift/drop terrain, loops/corkscrews/tunnels, reactive ride effects, station launch speed, boosts/brakes, descriptive ride character, a cart-following camera and a momentum-based animated ride.
- `/words` — “Words we've met”, derived from local learning events.
- `/me` — tentative child-visible observations derived from repeated interactions.
- `/discover` — **Explore**: playful worlds for real/broken physics, strange creature design, spatial block-building and semantic arcade word play. Launch compares experiments with a ghost run; Creature can be tested against unexpected world events; Block supports whole-build transformations and Buddy moves; Word Invaders mixes in the child’s own words and lets meaning-driven words alter the arcade rules. The worlds are built around changing, predicting, explaining, making and trying another way rather than scores, lives or right/wrong progression.
- `/lab/words` — internal lexical, morphology, local-semantics, corpus coverage, sense and pronunciation regression surface.

## Stack

- Next.js 15
- React 19
- TypeScript
- Framer Motion
- Phosphor Icons
- Atkinson Hyperlegible
- Tesseract.js 7 for local browser OCR, served from Buddy itself (`scripts/prepare-ocr-assets.mjs`)
- versioned reviewed `en-GB` lexical/pronunciation corpus
- Princeton WordNet 3.1 for broad local semantic evidence
- full Britfone 3.0.1 server-side runtime for British-English IPA evidence
- Wiktionary + DictionaryAPI.dev + Datamuse as layered lexical fallbacks
- optional OpenAI Responses API structured fallback for narrowly scoped word explanations

Shared product primitives live in:

- `lib/buddy-design.ts`
- `lib/buddy-language.ts`
- `lib/literacy/morphology.ts`
- `lib/literacy/britfone.ts`
- `lib/literacy/wordnet.ts`
- `lib/literacy/local-corpus.ts`
- `lib/literacy/lexicon.ts`
- `lib/literacy/lexical-providers.ts`
- `lib/literacy/sound-map.ts`
- `lib/literacy/grapheme-phoneme.ts`
- `lib/learning/*`
- `lib/ai/word-explainer.ts`
- `lib/device/contract.ts`

## Multi-surface contract

`lib/device/contract.ts` defines device-neutral Buddy input/output semantics. A phone, tablet, Rabbit R1-style surface or future tactile Android device should translate its physical inputs into the same Buddy events rather than owning a separate learning model or personality.

Initial common states are:

- idle;
- listening;
- thinking;
- speaking.

Initial physical semantics include:

- select/point to a word;
- talk;
- look;
- stop;
- got it;
- change help depth.

## Run locally

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

Camera access requires a secure context outside localhost, so real phone/tablet testing should use an HTTPS deployment.

Optional model fallback configuration is documented in `.env.example`.

To build the pinned Britfone pronunciation index for corpus work or future offline packs:

```bash
npm run lexicon:britfone
```

## Immediate roadmap

1. Grow the lexical evaluation set from real reading failures and make them permanent regressions.
2. Measure high-frequency/common words whose local WordNet sense is wrong, too adult or incomplete and promote those cases into reviewed Buddy evidence.
3. Add a reviewed resolver for common multi-pronunciation/heteronym words so broad Britfone variants can be selected safely from context.
4. Improve sound analysis towards a validated grapheme/phoneme representation.
5. Improve capture quality, crop/deskew and OCR confidence handling.
6. Add a provider-neutral companion agent layer without giving it unrestricted access to the child's Learning Map.
7. Upgrade voice where browser speech recognition is unreliable.
8. Expand `Me` from reading-support observations into explicit strategies and later strengths discovery.
9. Define child/parent identity, consent and privacy boundaries before cloud synchronisation or broader model use.
10. Implement the first R1/Android tactile adapter using the shared device contract.

## Product constraint

Buddy should help a child increasingly be able to say:

> I know how I learn. I know what helps. I know what to do when something is difficult.
