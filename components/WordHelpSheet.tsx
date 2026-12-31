"use client";

import { useEffect, useRef, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Check, PencilSimple, SpeakerHigh } from "@phosphor-icons/react";
import type { HelpDepth } from "@/lib/literacy/engine";

const HELP_CHOICES: Array<{ depth: HelpDepth; label: string }> = [
  { depth: "tell", label: "Tell me" },
  { depth: "clue", label: "Give me a clue" },
  { depth: "together", label: "Let's work it out" },
];

type HelpDepthChoicesProps = {
  value: HelpDepth;
  onChange: (depth: HelpDepth) => void;
};

export function HelpDepthChoices({ value, onChange }: HelpDepthChoicesProps) {
  return (
    <div className="depth-control" role="group" aria-label="Choose how Buddy helps">
      {HELP_CHOICES.map(({ depth, label }) => (
        <button
          key={depth}
          type="button"
          className={value === depth ? "active" : ""}
          aria-pressed={value === depth}
          onClick={() => onChange(depth)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

type WordHelpSheetProps = {
  word: string;
  /** Identifies this selection, so choosing another word moves focus again. */
  selectionKey: string;
  chunks: string[];
  kicker: string | null;
  help: string | null;
  loading: boolean;
  uncertain: boolean;
  possibleSpelling: string | null;
  helpDepth: HelpDepth;
  onHelpDepthChange: (depth: HelpDepth) => void;
  onSay: () => void;
  onDone: () => void;
  onRetry: () => void;
  onCheckAnyway: () => void;
  onAcceptSpelling: (word: string) => void;
  correction: null | {
    open: boolean;
    draft: string;
    note: string;
    onOpen: () => void;
    onDraftChange: (value: string) => void;
    onSubmit: () => void;
  };
  /** Extra detail that stays folded away until the child wants it. */
  children?: ReactNode;
};

export function WordHelpSheet({
  word,
  selectionKey,
  chunks,
  kicker,
  help,
  loading,
  uncertain,
  possibleSpelling,
  helpDepth,
  onHelpDepthChange,
  onSay,
  onDone,
  onRetry,
  onCheckAnyway,
  onAcceptSpelling,
  correction,
  children,
}: WordHelpSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const correctionOpen = correction?.open ?? false;
  const splitWord = helpDepth === "together" && !uncertain && chunks.length > 1 && chunks.join("") === word;

  // Move focus to the help for keyboard and screen-reader users, and give it
  // back to the word on the page once they are done.
  useEffect(() => {
    const sheet = sheetRef.current;
    const previous = document.activeElement as HTMLElement | null;
    sheet?.focus({ preventScroll: true });
    return () => {
      const active = document.activeElement;
      const focusIsOurs = !active || active === document.body || sheet?.contains(active);
      if (focusIsOurs && previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [selectionKey]);

  // On smaller screens the sheet covers the bottom of the page. Keep the word
  // the child touched in view above it.
  useEffect(() => {
    const sheet = sheetRef.current;
    const chosen = document.querySelector<HTMLElement>(".ocr-word.selected");
    if (!sheet || !chosen || getComputedStyle(sheet).position !== "fixed") return;

    const gap = 28;
    const box = chosen.getBoundingClientRect();
    // offset* ignores the sheet's opening animation.
    const besideSheet = box.right <= sheet.offsetLeft || box.left >= sheet.offsetLeft + sheet.offsetWidth;
    const sheetTop = besideSheet ? window.innerHeight : sheet.offsetTop;
    const hiddenBelow = box.bottom + gap - sheetTop;
    const hiddenAbove = box.top - gap;
    const distance = hiddenBelow > 0 ? hiddenBelow : Math.min(0, hiddenAbove);
    if (!distance) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: distance, behavior: reduceMotion ? "auto" : "smooth" });
  }, [selectionKey, loading, uncertain, helpDepth, correctionOpen]);

  function submitCorrection(event: FormEvent) {
    event.preventDefault();
    correction?.onSubmit();
  }

  return (
    <section
      ref={sheetRef}
      className={`selected-word-card word-sheet${uncertain ? " word-uncertain" : ""}`}
      aria-labelledby="word-sheet-title"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onDone();
      }}
    >
      <span className="word-sheet-buddy" aria-hidden="true"><i /><i /><b /></span>

      <div className="word-sheet-heading">
        {kicker && <span className="selected-kicker">{kicker}</span>}
        <h2
          id="word-sheet-title"
          key={selectionKey}
          aria-label={word}
          style={{ "--word-length": word.length + (splitWord ? chunks.length : 0) } as CSSProperties}
        >
          {splitWord
            ? chunks.map((chunk, index) => <span className="word-chunk" key={`${chunk}-${index}`}>{chunk}</span>)
            : word}
        </h2>
      </div>

      <p className="word-help" aria-live="polite">
        {help}
        {loading && <span className="lookup-note"> Finding out more…</span>}
      </p>

      {uncertain ? (
        <div className="word-correction">
          {possibleSpelling && (
            <button type="button" className="tactile-button dark" onClick={() => onAcceptSpelling(possibleSpelling)}>
              Yes, {possibleSpelling}
            </button>
          )}
          <button type="button" className="tactile-button" onClick={onRetry}>Tap it again</button>
          <button type="button" className="tactile-button" onClick={onCheckAnyway}>Check this word anyway</button>
        </div>
      ) : (
        <>
          <HelpDepthChoices value={helpDepth} onChange={onHelpDepthChange} />
          <div className="word-actions">
            <button type="button" className="tactile-button dark" onClick={onSay}>
              <SpeakerHigh size={22} /> Say it
            </button>
            <button type="button" className="tactile-button" onClick={onDone}>
              <Check size={20} /> Got it
            </button>
          </div>
        </>
      )}

      <div className="word-sheet-extras">
        {correction && !correction.open && (
          <button type="button" className="word-correct-button" onClick={correction.onOpen}>
            <PencilSimple size={17} /> Not the right word?
          </button>
        )}
        {uncertain && (
          <button type="button" className="word-correct-button" onClick={onDone}>Leave it</button>
        )}
      </div>

      {correction?.open && (
        <form className="reader-correction-form" onSubmit={submitCorrection}>
          <label htmlFor="buddy-word-correction">What does the book say?</label>
          <div>
            <input
              id="buddy-word-correction"
              value={correction.draft}
              onChange={(event) => correction.onDraftChange(event.target.value)}
              autoCapitalize="sentences"
              autoComplete="off"
              spellCheck
              autoFocus
            />
            <button
              type="submit"
              className="round-control compact"
              disabled={!correction.draft.trim() || correction.draft.trim() === word}
              aria-label="Use corrected word"
            >
              <Check size={18} />
            </button>
          </div>
          <small>{correction.note}</small>
        </form>
      )}

      {!uncertain && children && (
        <details className="word-sheet-more" key={`more-${selectionKey}`}>
          <summary>More about this word</summary>
          <div>{children}</div>
        </details>
      )}
    </section>
  );
}
