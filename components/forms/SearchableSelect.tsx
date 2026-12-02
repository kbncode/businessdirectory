"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldError, FieldHelp, FieldLabel, inputClasses, useFieldIds } from "@/components/forms/TextField";
import { Sheet } from "@/components/forms/Sheet";
import { PHONE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import type { SelectOption } from "@/components/forms/SelectField";

export interface SearchableSelectProps {
  id?: string;
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  // Options are being fetched: shows a spinner and "Loading…".
  loading?: boolean;
  help?: ReactNode;
  error?: ReactNode;
  // Shown when nothing matches the typed text.
  noMatchText?: string;
  // Long lists: at most this many options are rendered at once.
  maxVisible?: number;
  // Browser autofill hint, e.g. "address-level2" for a city.
  autoComplete?: string;
}

function norm(s: string) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// Matches first, then words starting with the text, then anywhere.
function filterOptions(options: SelectOption[], query: string) {
  const q = norm(query);
  if (!q) return options;
  const starts: SelectOption[] = [];
  const wordStarts: SelectOption[] = [];
  const contains: SelectOption[] = [];
  for (const o of options) {
    const l = norm(o.label);
    const at = l.indexOf(q);
    if (at === 0) starts.push(o);
    else if (at > 0 && /[\s\-(/&]/.test(l[at - 1])) wordStarts.push(o);
    else if (at > 0) contains.push(o);
  }
  return [...starts, ...wordStarts, ...contains];
}

// Shared list behaviour for the inline (desktop) and sheet (phone) modes.
function useOptionList(options: SelectOption[], maxVisible: number) {
  const [query, setQuery] = useState("");
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(() => (typed ? filterOptions(options, query) : options), [options, query, typed]);
  const shown = matches.slice(0, maxVisible);
  return { query, setQuery, typed, setTyped, active, setActive, matches, shown };
}

// Searchable single choice (WAI-ARIA combobox, list autocomplete).
// - Desktop: type in the field to filter; ↓/↑ move, Enter picks, Escape
//   closes; leaving the field restores the chosen option.
// - Phones (<640px): the field is a button that opens a full-screen sheet
//   with a search box and a large-target list.
// Long lists render only the first `maxVisible` matches.
export function SearchableSelect(props: SearchableSelectProps) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  return isPhone ? <SheetSelect {...props} /> : <InlineSelect {...props} />;
}

// ---------- Option list (both modes) ----------

function OptionList({
  listId,
  labelId,
  shown,
  matches,
  value,
  active,
  setActive,
  onPick,
  noMatchText,
  className,
  hidden,
}: {
  listId: string;
  labelId: string;
  shown: SelectOption[];
  matches: SelectOption[];
  value: string;
  active: number;
  setActive: (i: number) => void;
  onPick: (o: SelectOption) => void;
  noMatchText: string;
  className: string;
  hidden?: boolean;
}) {
  return (
    <ul id={listId} role="listbox" aria-labelledby={labelId} hidden={hidden} className={className}>
      {shown.map((option, i) => {
        const isSelected = option.value === value;
        return (
          <li
            key={option.value}
            id={`${listId}-opt-${i}`}
            role="option"
            aria-selected={isSelected}
            // Keep focus in the search input so typing continues.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(option)}
            onMouseMove={() => i !== active && setActive(i)}
            className={cn(
              "flex min-h-tap cursor-pointer items-center justify-between gap-3 px-4 text-base",
              i === active ? "bg-primary-soft text-primary-hover" : "text-fg",
              isSelected && "font-semibold"
            )}
          >
            <span className="min-w-0 truncate">{option.label}</span>
            {isSelected && <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
          </li>
        );
      })}
      {shown.length === 0 && (
        <li role="presentation" className="px-4 py-3 text-sm text-muted">
          {noMatchText}
        </li>
      )}
      {matches.length > shown.length && (
        <li role="presentation" className="border-t border-line px-4 py-2 text-[13px] text-muted">
          Showing {shown.length} of {matches.length.toLocaleString("en-IN")}. Keep typing to narrow it down.
        </li>
      )}
    </ul>
  );
}

function listKeys(
  e: KeyboardEvent<HTMLInputElement>,
  list: ReturnType<typeof useOptionList>,
  onPick: (o: SelectOption) => void
) {
  const { shown, setActive, active } = list;
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault();
      setActive(Math.min(active + 1, shown.length - 1));
      return true;
    case "ArrowUp":
      e.preventDefault();
      setActive(Math.max(active - 1, 0));
      return true;
    case "PageDown":
      e.preventDefault();
      setActive(Math.min(active + 10, shown.length - 1));
      return true;
    case "PageUp":
      e.preventDefault();
      setActive(Math.max(active - 10, 0));
      return true;
    case "Enter":
      e.preventDefault();
      if (shown[active]) onPick(shown[active]);
      return true;
  }
  return false;
}

// ---------- Desktop: inline combobox ----------

function InlineSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = "Type to search",
  required,
  disabled,
  loading = false,
  help,
  error,
  noMatchText = "No matches",
  maxVisible = 100,
  autoComplete = "off",
}: SearchableSelectProps) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);
  const listId = useId();
  const labelId = `${inputId}-label`;
  const selected = options.find((o) => o.value === value) ?? null;
  const [open, setOpen] = useState(false);
  const list = useOptionList(options, maxVisible);
  const { query, setQuery, typed, setTyped, active, setActive, matches, shown } = list;

  useEffect(() => {
    if (open) document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, listId]);

  function openList() {
    if (disabled || loading) return;
    const index = selected ? Math.max(0, options.indexOf(selected)) : 0;
    setTyped(false);
    setActive(Math.min(index, maxVisible - 1));
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setTyped(false);
    setQuery("");
  }

  function pick(option: SelectOption) {
    onChange(option.value);
    close();
  }

  function onInput(e: ChangeEvent<HTMLInputElement>) {
    const text = e.target.value;
    // Browser autofill (e.g. a saved address's city): pick an exact match.
    const native = e.nativeEvent as InputEvent;
    const autofilled = document.activeElement !== e.target || !native.inputType || native.inputType === "insertReplacementText";
    const exact = options.find((o) => norm(o.label) === norm(text));
    if (autofilled && exact) {
      pick(exact);
      return;
    }
    setQuery(text);
    setTyped(true);
    setActive(0);
    if (!open) setOpen(true);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      close();
      return;
    }
    listKeys(e, list, pick);
  }

  return (
    <div>
      <div className="mb-2">
        <span id={labelId}>
          <FieldLabel htmlFor={inputId} required={required}>
            {label}
          </FieldLabel>
        </span>
      </div>
      <div className="relative">
        <input
          id={inputId}
          type="text"
          role="combobox"
          autoComplete={autoComplete}
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && shown[active] ? `${listId}-opt-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-busy={loading || undefined}
          required={required}
          disabled={disabled || loading}
          placeholder={loading ? "Loading…" : placeholder}
          value={open && typed ? query : (selected?.label ?? "")}
          onChange={onInput}
          onClick={() => (open ? undefined : openList())}
          onKeyDown={onKeyDown}
          onBlur={() => {
            // Text cleared on purpose = no selection.
            if (typed && query.trim() === "" && value) onChange("");
            close();
          }}
          className={inputClasses(Boolean(error), "pr-11")}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" strokeWidth={2} />
          ) : (
            <ChevronDown className={cn("h-5 w-5 transition-transform duration-fast", open && "rotate-180")} strokeWidth={2} />
          )}
        </span>
        <OptionList
          listId={listId}
          labelId={labelId}
          shown={shown}
          matches={matches}
          value={value}
          active={active}
          setActive={setActive}
          onPick={pick}
          noMatchText={noMatchText}
          hidden={!open}
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-btn border border-[#D9D0C3] bg-surface py-1 shadow-lg"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {open && typed ? (matches.length === 0 ? noMatchText : `${matches.length} result${matches.length === 1 ? "" : "s"}`) : ""}
      </p>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
    </div>
  );
}

// ---------- Phones: button + full-screen sheet ----------

function SheetSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = "Choose",
  required,
  disabled,
  loading = false,
  help,
  error,
  noMatchText = "No matches",
  maxVisible = 100,
}: SearchableSelectProps) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);
  const listId = useId();
  const labelId = `${inputId}-label`;
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = options.find((o) => o.value === value) ?? null;
  const [open, setOpen] = useState(false);
  const list = useOptionList(options, maxVisible);
  const { query, setQuery, setTyped, active, setActive, matches, shown } = list;

  useEffect(() => {
    if (open) document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, listId]);

  function openSheet() {
    if (disabled || loading) return;
    setQuery("");
    setTyped(false);
    setActive(selected ? Math.max(0, Math.min(options.indexOf(selected), maxVisible - 1)) : 0);
    setOpen(true);
  }

  function pick(option: SelectOption) {
    onChange(option.value);
    setOpen(false);
  }

  return (
    <div>
      <div className="mb-2">
        <span id={labelId}>
          <FieldLabel htmlFor={inputId} required={required}>
            {label}
          </FieldLabel>
        </span>
      </div>
      <button
        id={inputId}
        type="button"
        // A select-only combobox that opens a dialog (lets it carry
        // aria-invalid / aria-required, which a plain button can't).
        role="combobox"
        aria-haspopup="dialog"
        aria-controls={`${listId}-sheet`}
        aria-expanded={open}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        aria-busy={loading || undefined}
        disabled={disabled || loading}
        onClick={openSheet}
        className={inputClasses(Boolean(error), "relative pr-11 text-left")}
      >
        <span className={cn("block truncate", !selected && "text-muted")}>
          {loading ? "Loading…" : (selected?.label ?? placeholder)}
        </span>
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" strokeWidth={2} />
          ) : (
            <ChevronDown className="h-5 w-5" strokeWidth={2} />
          )}
        </span>
      </button>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}

      <Sheet id={`${listId}-sheet`} open={open} onClose={() => setOpen(false)} title={label} variant="full" initialFocusRef={searchRef}>
        <div className="shrink-0 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" strokeWidth={2} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              role="combobox"
              aria-label={`Search ${label.toLowerCase()}`}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={shown[active] ? `${listId}-opt-${active}` : undefined}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Type to search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setTyped(true);
                setActive(0);
              }}
              onKeyDown={(e) => listKeys(e, list, pick)}
              className={inputClasses(false, "pl-11")}
            />
          </div>
        </div>
        <OptionList
          listId={listId}
          labelId={labelId}
          shown={shown}
          matches={matches}
          value={value}
          active={active}
          setActive={setActive}
          onPick={pick}
          noMatchText={noMatchText}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line py-1"
        />
        <p className="sr-only" aria-live="polite">
          {query ? (matches.length === 0 ? noMatchText : `${matches.length} result${matches.length === 1 ? "" : "s"}`) : ""}
        </p>
      </Sheet>
    </div>
  );
}
