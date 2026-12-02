"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  ChevronUp,
  Check,
  CircleAlert,
  Crop,
  History,
  FileText,
  FileUp,
  ImagePlus,
  LayoutGrid,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  Phone,
  Plus,
} from "lucide-react";
import { Honeypot } from "@/components/ui/Honeypot";
import { cn } from "@/lib/utils";
import { ShowRequiredMarks, TextField } from "@/components/forms/TextField";
import { SelectField } from "@/components/forms/SelectField";
import { PrefixField } from "@/components/forms/PrefixField";
import { TextareaField } from "@/components/forms/TextareaField";
import { SearchableSelect } from "@/components/forms/SearchableSelect";
import { ChipCheckboxGroup, ChipRadioGroup } from "@/components/forms/ChipGroup";
import { FileDropzone, type FileDropzoneHandle } from "@/components/forms/FileDropzone";
import { ImageCropDialog } from "@/components/forms/ImageCropDialog";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { FieldGrid, FormSection } from "@/components/register/FormSection";
import { FormSidebar, type ProgressItem } from "@/components/register/FormSidebar";
import { Sheet } from "@/components/forms/Sheet";
import { PHONE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import type { BusinessCardData } from "@/components/business/BusinessCard";
import { formatBytes } from "@/lib/format";
import { validateUploadFile } from "@/lib/file-validation";
import { ALLOWED_IMAGE_TYPES, ALLOWED_DOCUMENT_TYPES, friendlyUploadError } from "@/lib/upload-constants";
import {
  TEXT_LIMITS,
  validateBusinessForm,
  websiteForInput,
  type BusinessFormValues,
  type BusinessFormErrors,
} from "@/lib/business-form-validation";
import { MAX_SUB_CATEGORIES, dependentKey, type BusinessFormOptions, type FormOption } from "@/lib/business-form-shared";

interface RegisterFormProps {
  // Every choice field's options, from Master Data only
  // (lib/business-form-options.ts → getBusinessFormOptions()). States,
  // cities and sub-categories load from /api/business-form-options when
  // their parent changes; the ones for the initial values come preloaded.
  options: BusinessFormOptions;
  /** "edit" (admin) and "owner-edit" (the listing's own submitter, via
   * /my-listings) both pre-fill the form and PATCH an existing listing
   * instead of creating a new PENDING one — they only differ in which
   * endpoint they hit and where they redirect afterward. Defaults to the
   * public registration flow. */
  mode?: "create" | "edit" | "owner-edit";
  businessId?: string;
  initialValues?: BusinessFormValues;
  initialPhotoUrl?: string | null;
  initialBrochureUrl?: string | null;
  // Progress + preview sidebar on desktop (off in the narrower admin panel).
  showSidebar?: boolean;
}

type ErrorKey = keyof BusinessFormErrors;

// The 7 sections, their fields (in page order) and whether they have
// required fields. Drives the progress sidebar and the error summary.
const SECTIONS: { id: string; number: number; title: string; fields: ErrorKey[]; optional?: boolean }[] = [
  { id: "section-basics", number: 1, title: "Business basics", fields: ["ownerName", "businessName", "establishedYear", "entityId", "typeId"] },
  { id: "section-contact", number: 2, title: "Contact", fields: ["businessPhone", "personalPhone", "email", "website"] },
  { id: "section-category", number: 3, title: "Category", fields: ["mainCategoryId", "subCategoryIds"] },
  { id: "section-location", number: 4, title: "Location", fields: ["countryId", "stateId", "cityId", "area", "nativePlace", "address"] },
  { id: "section-about", number: 5, title: "About the business", fields: ["about", "productsServices", "experience", "socialLinks"] },
  { id: "section-uploads", number: 6, title: "Photos & documents", fields: ["photo", "brochure", "imageType"], optional: true },
  { id: "section-note", number: 7, title: "Additional note", fields: ["additionalNote"], optional: true },
];

const FIELD_ORDER: ErrorKey[] = SECTIONS.flatMap((s) => s.fields);

const FIELD_LABELS: Record<ErrorKey, string> = {
  ownerName: "Your name",
  businessName: "Business name",
  establishedYear: "Established year",
  entityId: "Business entity",
  typeId: "Business type",
  businessPhone: "Business phone",
  personalPhone: "Personal phone",
  email: "Email",
  website: "Website",
  mainCategoryId: "Main category",
  subCategoryIds: "Sub-categories",
  countryId: "Country / region",
  stateId: "State",
  cityId: "City",
  area: "Area",
  nativePlace: "Native place",
  address: "Business address",
  about: "About business",
  productsServices: "Products / services",
  experience: "Work / project experience",
  socialLinks: "Social media links",
  additionalNote: "Anything else?",
  imageType: "This image is a…",
  photo: "Photo / logo",
  brochure: "Brochure / document",
};

// ---- Auto-save (this device only) ----
// Typed values (not files) are kept in localStorage so a closed tab or a
// lost connection doesn't lose them. Cleared after a successful submit.
const AUTOSAVE_MS = 4000;
const AUTOSAVE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface Snapshot {
  v: 1;
  savedAt: number;
  values: BusinessFormValues;
}

function storageKey(mode: string, businessId?: string) {
  return mode === "create" ? "kbn:business-form:new" : `kbn:business-form:${mode}:${businessId}`;
}

function readSnapshot(key: string): Snapshot | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const snap = JSON.parse(raw) as Snapshot;
    if (snap?.v !== 1 || !snap.values || Date.now() - snap.savedAt > AUTOSAVE_MAX_AGE_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    return snap;
  } catch {
    return null;
  }
}

function removeSnapshot(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage unavailable (private mode, blocked): nothing to clear.
  }
}

function timeAgo(ms: number) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

const EMPTY_VALUES: BusinessFormValues = {
  ownerName: "",
  businessName: "",
  establishedYear: "",
  entityId: "",
  typeId: "",
  businessPhone: "",
  personalPhone: "",
  email: "",
  website: "",
  mainCategoryId: "",
  subCategoryIds: [],
  countryId: "",
  stateId: "",
  cityId: "",
  area: "",
  nativePlace: "",
  address: "",
  about: "",
  productsServices: "",
  experience: "",
  socialLinks: "",
  additionalNote: "",
  imageType: "",
};

// Main categories shown before "Show all categories".
const TOP_CATEGORIES = 8;

// "image/*" lets phones offer the camera and the gallery; the allowed types
// (JPG, PNG, WebP) are still checked on selection and on the server.
const IMAGE_ACCEPT = "image/*";
const DOCUMENT_ACCEPT = ".pdf,.doc,.docx," + ALLOWED_IMAGE_TYPES.join(",");

const smallButton =
  "focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary";

export function RegisterForm({
  options,
  mode = "create",
  businessId,
  initialValues,
  initialPhotoUrl,
  initialBrochureUrl,
  showSidebar = true,
}: RegisterFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" || mode === "owner-edit";

  // New listings default to India; edits start from the saved values.
  const [values, setValues] = useState<BusinessFormValues>(
    initialValues ?? { ...EMPTY_VALUES, countryId: options.defaultCountryId ?? "" }
  );
  const [errors, setErrors] = useState<BusinessFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  // Error summary at the top, shown after a submit attempt.
  const [showSummary, setShowSummary] = useState(false);
  // Blocks a second submit while one is in flight (state updates are async).
  const submittingRef = useRef(false);

  // ---- Phones ----
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [categorySheet, setCategorySheet] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState("");
  const categorySearchRef = useRef<HTMLInputElement>(null);
  // A text field has focus: on small screens the bottom bar steps aside
  // for the on-screen keyboard.
  const [typing, setTyping] = useState(false);

  function openCategorySheet() {
    setCategoryQuery("");
    setCategorySheet(true);
  }

  // While the form is on screen: hide the site's mobile bottom nav (the form
  // has its own submit bar) and pad scrolling so a focused field is never
  // under the sticky top/bottom bars (see .business-form-scroll in globals.css).
  useEffect(() => {
    if (!showSidebar) return;
    document.body.setAttribute("data-business-form", "");
    document.documentElement.classList.add("business-form-scroll");
    return () => {
      document.body.removeAttribute("data-business-form");
      document.documentElement.classList.remove("business-form-scroll");
    };
  }, [showSidebar]);

  useEffect(() => {
    if (!showSidebar) return;
    const isTextEntry = (el: Element | null) =>
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLInputElement && !["checkbox", "radio", "file", "button", "submit"].includes(el.type));
    const onFocusIn = (e: FocusEvent) => setTyping(isTextEntry(e.target as Element));
    const onFocusOut = () => window.setTimeout(() => setTyping(isTextEntry(document.activeElement)), 0);
    // The keyboard opening shrinks the visual viewport: keep the field in view.
    const onViewportResize = () => {
      const el = document.activeElement;
      if (isTextEntry(el)) (el as HTMLElement).scrollIntoView({ block: "nearest" });
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", onViewportResize);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
    };
  }, [showSidebar]);

  // ---- Progress (sidebar) ----
  const [activeId, setActiveId] = useState<string | null>(SECTIONS[0].id);
  const [visited, setVisited] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!showSidebar || typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, boolean>();
    // The section crossing the upper-middle band of the viewport is "in view".
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const current = SECTIONS.find((s) => visible.get(s.id));
        if (!current) return;
        setActiveId(current.id);
        setVisited((prev) => (prev.has(current.id) ? prev : new Set(prev).add(current.id)));
      },
      { rootMargin: "-25% 0px -55% 0px" }
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [showSidebar]);

  // ---- Auto-save to this device ----
  const key = storageKey(mode, businessId);
  const initialJson = useRef(JSON.stringify(values));
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const lastSaved = useRef(initialJson.current);
  const autosaveOff = useRef(false);
  const [restore, setRestore] = useState<Snapshot | null>(null);

  // On arrival: offer details saved earlier on this device.
  useEffect(() => {
    const snap = readSnapshot(key);
    if (snap && JSON.stringify(snap.values) !== initialJson.current) setRestore(snap);
  }, [key]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (autosaveOff.current) return;
      const json = JSON.stringify(valuesRef.current);
      // Nothing typed yet, or nothing new since the last save.
      if (json === lastSaved.current || json === initialJson.current) return;
      try {
        window.localStorage.setItem(key, JSON.stringify({ v: 1, savedAt: Date.now(), values: valuesRef.current }));
        lastSaved.current = json;
      } catch {
        // Storage full or blocked: auto-save is a convenience, skip it.
      }
    }, AUTOSAVE_MS);
    return () => window.clearInterval(timer);
  }, [key]);

  function restoreSnapshot() {
    if (!restore) return;
    setValues({ ...EMPTY_VALUES, ...restore.values });
    setErrors({});
    setShowSummary(false);
    setRestore(null);
  }

  function discardSnapshot() {
    removeSnapshot(key);
    lastSaved.current = initialJson.current;
    setRestore(null);
  }

  // ---- Uploads ----
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  // The chosen file before cropping (for "Adjust"), and the file being cropped.
  const [photoOriginal, setPhotoOriginal] = useState<File | null>(null);
  const [cropSource, setCropSource] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [brochureFile, setBrochureFile] = useState<File | null>(null);
  const [brochureRemoved, setBrochureRemoved] = useState(false);
  const photoZone = useRef<FileDropzoneHandle>(null);

  // Free the preview's object URL when it's replaced or the form unmounts.
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  // ---- Dependent lists (states, cities, sub-categories) ----
  // Loaded lists by dependentKey; seeded with the server-preloaded ones.
  const [lists, setLists] = useState<Record<string, FormOption[]>>(options.preloaded);
  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const inFlight = useRef(new Set<string>());

  const country = options.countries.find((c) => c.id === values.countryId);
  const hasStates = country?.hasStates ?? false;
  const statesKey = values.countryId && hasStates ? dependentKey("states", values.countryId) : null;
  // Cities: per state, or per country when the country has no states.
  const citiesKey = !values.countryId
    ? null
    : hasStates
      ? values.stateId
        ? dependentKey("cities", values.stateId)
        : null
      : dependentKey("cities", values.countryId, true);
  const subsKey = values.mainCategoryId ? dependentKey("sub-categories", values.mainCategoryId) : null;

  const loadList = useCallback(async (key: string) => {
    if (inFlight.current.has(key)) return;
    inFlight.current.add(key);
    setFailedKeys((prev) => ({ ...prev, [key]: false }));
    const [kind, ...rest] = key.split(":");
    const byCountry = rest[0] === "country";
    const parentId = byCountry ? rest.slice(1).join(":") : rest.join(":");
    try {
      const query = new URLSearchParams({ kind, parentId, ...(byCountry ? { byCountry: "1" } : {}) });
      const res = await fetch(`/api/business-form-options?${query}`);
      if (!res.ok) throw new Error(String(res.status));
      const data: { options: FormOption[] } = await res.json();
      setLists((prev) => ({ ...prev, [key]: data.options }));
    } catch {
      setFailedKeys((prev) => ({ ...prev, [key]: true }));
    } finally {
      inFlight.current.delete(key);
    }
  }, []);

  useEffect(() => {
    for (const key of [statesKey, citiesKey, subsKey]) {
      if (key && !(key in lists) && !failedKeys[key]) loadList(key);
    }
  }, [statesKey, citiesKey, subsKey, lists, failedKeys, loadList]);

  const listState = (key: string | null) => ({
    items: key ? (lists[key] ?? []) : [],
    loading: Boolean(key && !(key in lists) && !failedKeys[key]),
    failed: Boolean(key && failedKeys[key]),
  });
  const states = listState(statesKey);
  const cities = listState(citiesKey);
  const subs = listState(subsKey);

  const stateRequired = hasStates;
  // City / sub-categories are required whenever their list has entries (and
  // while it's still loading, so a quick submit can't skip them).
  const cityRequired = Boolean(citiesKey) && (cities.loading || cities.items.length > 0);
  const subCategoriesRequired = Boolean(subsKey) && (subs.loading || subs.items.length > 0);

  // ---- Field helpers ----
  function setField<K extends keyof BusinessFormValues>(name: K, value: BusinessFormValues[K]) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleTextChange(name: keyof BusinessFormValues) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setField(name, event.target.value);
  }

  // Cascading: a new parent clears everything that depended on the old one.
  function handleCountryChange(event: ChangeEvent<HTMLSelectElement>) {
    setField("countryId", event.target.value);
    setField("stateId", "");
    setField("cityId", "");
  }

  function handleStateChange(event: ChangeEvent<HTMLSelectElement>) {
    setField("stateId", event.target.value);
    setField("cityId", "");
  }

  function handleMainCategoryChange(id: string) {
    if (id === values.mainCategoryId) return;
    setField("mainCategoryId", id);
    setField("subCategoryIds", []);
  }

  // ---- Uploads (checked here and again on the server) ----
  function selectPhoto(file: File) {
    const error = validateUploadFile(file, ALLOWED_IMAGE_TYPES);
    if (error) {
      setErrors((prev) => ({ ...prev, photo: friendlyUploadError(error, "photo") }));
      return;
    }
    setErrors((prev) => ({ ...prev, photo: undefined }));
    // Every photo/logo is framed to the card's 16:10 image area first.
    setCropSource(file);
  }

  function handleCropped(cropped: File, previewUrl: string) {
    setPhotoOriginal(cropSource);
    setPhotoFile(cropped);
    setPhotoPreview(previewUrl);
    setPhotoRemoved(false);
    setCropSource(null);
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoOriginal(null);
    if (initialPhotoUrl) setPhotoRemoved(true);
    setErrors((prev) => ({ ...prev, photo: undefined }));
  }

  function selectBrochure(file: File) {
    const error = validateUploadFile(file, ALLOWED_DOCUMENT_TYPES);
    if (error) {
      setErrors((prev) => ({ ...prev, brochure: friendlyUploadError(error, "brochure") }));
      return;
    }
    setErrors((prev) => ({ ...prev, brochure: undefined }));
    setBrochureFile(file);
    setBrochureRemoved(false);
  }

  function removeBrochure() {
    setBrochureFile(null);
    if (initialBrochureUrl) setBrochureRemoved(true);
    setErrors((prev) => ({ ...prev, brochure: undefined }));
  }

  const currentPhotoUrl = photoPreview ?? (initialPhotoUrl && !photoRemoved ? initialPhotoUrl : null);
  const hasBrochure = Boolean(brochureFile) || Boolean(initialBrochureUrl && !brochureRemoved);

  // ---- Focus / scroll helpers ----
  const reducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scrolls a field into view and focuses it. Chip groups and drop zones
  // scroll by their visible box (the input itself may be visually hidden).
  function focusField(fieldKey: string) {
    const el = document.getElementById(fieldKey);
    if (!el) return;
    const box = el.closest("fieldset") ?? el.closest("label") ?? el;
    box.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    el.focus({ preventScroll: true });
  }

  // Sidebar: scroll to a section and focus its first field.
  function jumpToSection(sectionId: string) {
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    const field = section.querySelector<HTMLElement>(
      "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])"
    );
    field?.focus({ preventScroll: true });
    setActiveId(sectionId);
  }

  // First invalid field in page order.
  function firstErrorKey(errs: BusinessFormErrors) {
    return FIELD_ORDER.find((k) => errs[k]);
  }

  // ---- Submit ----
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validateBusinessForm(values, { stateRequired, cityRequired, subCategoriesRequired });
    // An upload rejected on selection still blocks the submit.
    const pending = { ...validationErrors, ...(errors.photo ? { photo: errors.photo } : {}), ...(errors.brochure ? { brochure: errors.brochure } : {}) };
    const first = firstErrorKey(pending);
    if (first) {
      setErrors(pending);
      setSubmitError(null);
      setShowSummary(true);
      focusField(first);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setShowSummary(false);

    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) {
      if (key === "subCategoryIds") continue;
      formData.set(key, String(value ?? ""));
    }
    for (const id of values.subCategoryIds) formData.append("subCategoryIds", id);
    if (photoFile) formData.set("photo", photoFile);
    if (brochureFile) formData.set("brochure", brochureFile);
    if (photoRemoved && !photoFile) formData.set("removePhoto", "true");
    if (brochureRemoved && !brochureFile) formData.set("removeBrochure", "true");

    // The honeypot isn't part of `values` (it's never a real field), so it's
    // read off the DOM; a bot filling it is then caught by the server.
    const rawFormData = new FormData(event.currentTarget as HTMLFormElement);
    formData.set("website_url", String(rawFormData.get("website_url") ?? ""));

    const endpoint =
      mode === "owner-edit"
        ? `/api/my-listings/${businessId}`
        : mode === "edit"
          ? `/api/admin/businesses/${businessId}`
          : "/api/businesses";
    const redirectTo = mode === "owner-edit" ? "/my-listings" : mode === "edit" ? "/admin/listings" : "/register/success";

    let succeeded = false;
    try {
      const res = await fetch(endpoint, { method: isEdit ? "PATCH" : "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        // The server re-checks every field (choices, lengths, uploads) and
        // returns per-field messages, shown next to their fields.
        const serverFirst = data.fieldErrors ? firstErrorKey(data.fieldErrors) : undefined;
        if (serverFirst) {
          setErrors(data.fieldErrors);
          setShowSummary(true);
          focusField(serverFirst);
        } else {
          setSubmitError(data.error ?? "Something went wrong. Please try again.");
        }
        return;
      }

      // Saved: forget the auto-saved copy so it isn't offered again. The
      // button stays disabled while the next page loads (no second submit).
      autosaveOff.current = true;
      removeSnapshot(key);
      succeeded = true;
      router.push(redirectTo);
      router.refresh();
    } catch {
      setSubmitError("Something went wrong. Please check your connection and try again.");
    } finally {
      if (!succeeded) {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  }

  // ---- Category chips: top 8 by display order, plus the selected one ----
  const allCategories = options.mainCategories.map((c) => ({ value: c.id, label: c.label }));
  const visibleCategories = showAllCategories
    ? allCategories
    : allCategories.filter((c, i) => i < TOP_CATEGORIES || c.value === values.mainCategoryId);
  const mainCategoryLabel = options.mainCategories.find((c) => c.id === values.mainCategoryId)?.label ?? "";
  const subCount = values.subCategoryIds.length;

  const cityHelp = !values.countryId
    ? "Pick a country first to see its cities"
    : hasStates && !values.stateId
      ? "Pick a state first to see its cities"
      : !cities.loading && !cities.failed && cities.items.length === 0
        ? `No cities are listed for this ${hasStates ? "state" : "country"} yet. You can leave City empty.`
        : undefined;

  // ---- Progress: a section is done when its fields pass the same checks
  // as submit. Sections without required fields count once they've been seen.
  const liveErrors: BusinessFormErrors = {
    ...validateBusinessForm(values, { stateRequired, cityRequired, subCategoriesRequired }),
    photo: errors.photo,
    brochure: errors.brochure,
  };
  const progressItems: ProgressItem[] = SECTIONS.map((s) => ({
    id: s.id,
    number: s.number,
    title: s.title,
    optional: Boolean(s.optional),
    done: s.fields.every((f) => !liveErrors[f]) && (!s.optional || visited.has(s.id)),
  }));
  const doneCount = progressItems.filter((i) => i.done).length;

  // ---- Live card preview ----
  const selectedCategory = options.mainCategories.find((c) => c.id === values.mainCategoryId);
  const cityLabel = cities.items.find((c) => c.id === values.cityId)?.label;
  const regionLabel = hasStates ? states.items.find((s) => s.id === values.stateId)?.label : country?.label;
  const preview: BusinessCardData = {
    slug: "",
    name: values.businessName.trim() || "Your business name",
    location: [cityLabel, regionLabel].filter(Boolean).join(", ") || "City, State",
    category: selectedCategory
      ? { name: selectedCategory.label, icon: selectedCategory.icon, color: selectedCategory.color }
      : { name: "Your category" },
    imageUrl: currentPhotoUrl,
    imageFit: values.imageType === "LOGO" ? "contain" : "cover",
    verified: false,
  };

  // ---- Error summary (current errors, in page order) ----
  const summaryItems = showSummary
    ? FIELD_ORDER.filter((k) => errors[k]).map((k) => ({ key: k, label: FIELD_LABELS[k], message: errors[k] as string }))
    : [];

  const submitButtonClass =
    "focus-ring inline-flex min-h-[48px] items-center justify-center gap-2 rounded-btn bg-primary px-6 text-base font-semibold text-white transition-colors duration-base hover:bg-primary-hover disabled:cursor-wait disabled:bg-primary-hover";
  const submitLabel = submitting ? (
    <>
      <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" strokeWidth={2.5} aria-hidden="true" />
      {isEdit ? "Saving…" : "Submitting…"}
    </>
  ) : (
    <>
      {isEdit ? "Save changes" : "Submit for review"}
      <ArrowRight className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
    </>
  );

  const form = (
    <ShowRequiredMarks>
      <form onSubmit={handleSubmit} noValidate aria-busy={submitting || undefined} className="flex flex-col gap-6">
        <Honeypot />

        {restore && (
          <section
            aria-labelledby="restore-title"
            className="flex flex-col gap-4 rounded-[18px] border border-primary/30 bg-primary-soft p-[18px] sm:flex-row sm:items-center sm:justify-between sm:p-6"
          >
            <div className="flex gap-3">
              <History className="mt-0.5 h-5 w-5 shrink-0 text-primary-hover" strokeWidth={2} aria-hidden="true" />
              <div>
                <h2 id="restore-title" className="font-heading text-base font-semibold text-fg">
                  Restore your unsaved details?
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Saved on this device {timeAgo(restore.savedAt)}. Photos and documents aren&apos;t saved, so add them again.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={restoreSnapshot}
                className="focus-ring inline-flex min-h-tap items-center justify-center rounded-btn bg-primary px-5 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
              >
                Restore
              </button>
              <button type="button" onClick={discardSnapshot} className={smallButton}>
                Discard
              </button>
            </div>
          </section>
        )}

        {summaryItems.length > 0 && (
          <div role="alert" className="rounded-[18px] border border-[#FCA5A5] bg-[#FEF2F2] p-[18px] text-[#991B1B] sm:p-6">
            <p className="flex items-center gap-2 font-heading text-base font-semibold">
              <CircleAlert className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              {summaryItems.length === 1 ? "1 field needs your attention" : `${summaryItems.length} fields need your attention`}
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {summaryItems.map((item) => (
                <li key={item.key}>
                  <a
                    href={`#${item.key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      focusField(item.key);
                    }}
                    className="focus-ring flex min-h-tap items-center rounded-btn text-sm"
                  >
                    <span>
                      <span className="font-semibold underline underline-offset-2">{item.label}</span>: {item.message}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {submitError && <FormErrorBanner message={submitError} />}

        {/* 1. Business basics */}
        <FormSection
          id="section-basics"
          number={1}
          title="Business basics"
          description="Who runs the business and how it's set up."
          icon={Building2}
        >
          <div className="flex flex-col gap-[18px]">
            <FieldGrid>
              <TextField
                id="ownerName"
                label="Your name"
                required
                autoComplete="name"
                maxLength={TEXT_LIMITS.ownerName}
                value={values.ownerName}
                onChange={handleTextChange("ownerName")}
                error={errors.ownerName}
              />
              <TextField
                id="businessName"
                label="Business name"
                required
                autoComplete="organization"
                maxLength={TEXT_LIMITS.businessName}
                value={values.businessName}
                onChange={handleTextChange("businessName")}
                error={errors.businessName}
              />
            </FieldGrid>
            <FieldGrid>
              <TextField
                id="establishedYear"
                label="Established year"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 2015"
                value={values.establishedYear}
                // Digits only, at most 4.
                onChange={(e) => setField("establishedYear", e.target.value.replace(/\D/g, "").slice(0, 4))}
                help="Optional. 4 digits, not in the future."
                error={errors.establishedYear}
              />
              <SelectField
                id="entityId"
                label="Business entity"
                required
                placeholder="Select an entity"
                options={options.entities.map((o) => ({ value: o.id, label: o.label }))}
                value={values.entityId}
                onChange={handleTextChange("entityId")}
                error={errors.entityId}
              />
              <SelectField
                id="typeId"
                label="Business type"
                required
                placeholder="Select a business type"
                options={options.types.map((o) => ({ value: o.id, label: o.label }))}
                value={values.typeId}
                onChange={handleTextChange("typeId")}
                error={errors.typeId}
              />
            </FieldGrid>
          </div>
        </FormSection>

        {/* 2. Contact */}
        <FormSection
          id="section-contact"
          number={2}
          title="Contact"
          description="How customers and the KBN team can reach you."
          icon={Phone}
        >
          <div className="flex flex-col gap-[18px]">
            <FieldGrid>
              <PrefixField
                id="businessPhone"
                label="Business phone"
                prefix="+91"
                required
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="98765 43210"
                value={values.businessPhone}
                onChange={(e) => setField("businessPhone", withoutIndiaCode(e.target.value))}
                help="Shown on your profile"
                error={errors.businessPhone}
              />
              <PrefixField
                id="personalPhone"
                label="Personal phone"
                prefix="+91"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="98765 43210"
                value={values.personalPhone}
                onChange={(e) => setField("personalPhone", withoutIndiaCode(e.target.value))}
                help="Only visible to the KBN team"
                error={errors.personalPhone}
              />
            </FieldGrid>
            <FieldGrid>
              <TextField
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={values.email}
                onChange={handleTextChange("email")}
                error={errors.email}
              />
              <PrefixField
                id="website"
                label="Website"
                prefix="https://"
                type="text"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="example.com"
                value={values.website}
                onChange={handleTextChange("website")}
                // "https://example.com" pasted in full: the box already says https://.
                onBlur={() => setField("website", websiteForInput(values.website))}
                help="We add https:// for you."
                error={errors.website}
              />
            </FieldGrid>
          </div>
        </FormSection>

        {/* 3. Category */}
        <FormSection
          id="section-category"
          number={3}
          title="Category"
          description="Pick the one that fits best, then the services you offer within it."
          icon={LayoutGrid}
        >
          <ChipRadioGroup
            id="mainCategoryId"
            name="mainCategoryId"
            legend="Main category"
            required
            options={visibleCategories}
            value={values.mainCategoryId}
            onChange={handleMainCategoryChange}
            error={errors.mainCategoryId}
          />
          {allCategories.length > TOP_CATEGORIES && (
            <button
              type="button"
              aria-expanded={isPhone ? categorySheet : showAllCategories}
              aria-controls={isPhone ? undefined : "mainCategoryId"}
              aria-haspopup={isPhone ? "dialog" : undefined}
              onClick={() => (isPhone ? openCategorySheet() : setShowAllCategories((v) => !v))}
              className="focus-ring mt-3 inline-flex min-h-tap items-center gap-1.5 rounded-btn text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
            >
              {showAllCategories && !isPhone ? (
                <>
                  <ChevronUp className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  Show fewer categories
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  Show all categories ({allCategories.length})
                </>
              )}
            </button>
          )}

          {/* Phones: all categories in a bottom sheet with search. */}
          <Sheet
            open={categorySheet}
            onClose={() => setCategorySheet(false)}
            title="Main category"
            variant="bottom"
            initialFocusRef={categorySearchRef}
          >
            <div className="shrink-0 px-4 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" strokeWidth={2} aria-hidden="true" />
                <input
                  ref={categorySearchRef}
                  type="search"
                  aria-label="Search categories"
                  placeholder="Search categories"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={categoryQuery}
                  onChange={(e) => setCategoryQuery(e.target.value)}
                  className="block h-12 w-full rounded-btn border border-[#D9D0C3] bg-surface pl-11 pr-4 text-base text-fg placeholder:text-muted focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-[rgba(194,65,12,0.15)]"
                />
              </div>
            </div>
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 pb-3">
              {allCategories
                .filter((c) => c.label.toLowerCase().includes(categoryQuery.trim().toLowerCase()))
                .map((c) => {
                  const selected = c.value === values.mainCategoryId;
                  return (
                    <li key={c.value}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          handleMainCategoryChange(c.value);
                          setCategorySheet(false);
                        }}
                        className={cn(
                          "focus-ring flex min-h-[48px] w-full items-center justify-between gap-3 rounded-btn border px-4 text-left text-base transition-colors duration-fast",
                          selected
                            ? "border-primary bg-primary-soft font-semibold text-primary-hover shadow-[inset_0_0_0_1px_#C2410C]"
                            : "border-line bg-surface text-fg"
                        )}
                      >
                        {c.label}
                        {selected && <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              {!allCategories.some((c) => c.label.toLowerCase().includes(categoryQuery.trim().toLowerCase())) && (
                <li className="py-3 text-sm text-muted">No category matches “{categoryQuery}”.</li>
              )}
            </ul>
          </Sheet>

          {/* Sub-categories: hidden until a main category is chosen, and when
              that category has none. */}
          {subsKey && (subs.loading || subs.failed || subs.items.length > 0) && (
            <div className="mt-6 border-t border-line pt-6">
              {subs.loading ? (
                <p role="status" className="flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />
                  Loading sub-categories…
                </p>
              ) : subs.failed ? (
                <LoadFailed what="sub-categories" onRetry={() => loadList(subsKey)} />
              ) : (
                <ChipCheckboxGroup
                  id="subCategoryIds"
                  name="subCategoryIds"
                  legend={`Sub-categories · for ${mainCategoryLabel}`}
                  required
                  options={subs.items.map((s) => ({ value: s.id, label: s.label }))}
                  values={values.subCategoryIds}
                  onChange={(next) => setField("subCategoryIds", next)}
                  max={MAX_SUB_CATEGORIES}
                  status={
                    subCount > MAX_SUB_CATEGORIES
                      ? `Choose up to ${MAX_SUB_CATEGORIES} · ${subCount} selected: remove ${subCount - MAX_SUB_CATEGORIES}`
                      : `Choose up to ${MAX_SUB_CATEGORIES} · ${subCount} selected`
                  }
                  error={errors.subCategoryIds}
                />
              )}
            </div>
          )}
        </FormSection>

        {/* 4. Location */}
        <FormSection
          id="section-location"
          number={4}
          title="Location"
          description="Where your business is based."
          icon={MapPin}
        >
          <div className="flex flex-col gap-[18px]">
            <FieldGrid narrow>
              <SelectField
                id="countryId"
                label="Country / region"
                autoComplete="country-name"
                required
                placeholder="Select a country"
                options={options.countries.map((c) => ({ value: c.id, label: c.label }))}
                value={values.countryId}
                onChange={handleCountryChange}
                error={errors.countryId}
              />
              {/* State only for countries that have states in Master Data. */}
              {hasStates &&
                (states.failed ? (
                  <div>
                    <p className="mb-2 text-sm font-semibold text-fg">State</p>
                    <LoadFailed what="states" onRetry={() => statesKey && loadList(statesKey)} />
                  </div>
                ) : (
                  <SelectField
                    id="stateId"
                    label="State"
                    autoComplete="address-level1"
                    required
                    placeholder={states.loading ? "Loading states…" : "Select a state"}
                    disabled={states.loading}
                    aria-busy={states.loading || undefined}
                    options={states.items.map((s) => ({ value: s.id, label: s.label }))}
                    value={values.stateId}
                    onChange={handleStateChange}
                    error={errors.stateId}
                  />
                ))}
              {cities.failed ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-fg">City</p>
                  <LoadFailed what="cities" onRetry={() => citiesKey && loadList(citiesKey)} />
                </div>
              ) : (
                <SearchableSelect
                  id="cityId"
                  label="City"
                  autoComplete="address-level2"
                  required={cityRequired}
                  options={cities.items.map((c) => ({ value: c.id, label: c.label }))}
                  value={values.cityId}
                  onChange={(id) => setField("cityId", id)}
                  placeholder={citiesKey && cities.items.length > 0 ? "Type to search" : "No cities to choose"}
                  disabled={!citiesKey || (!cities.loading && cities.items.length === 0)}
                  loading={cities.loading}
                  noMatchText="No city matches. Check the spelling."
                  help={cityHelp}
                  error={errors.cityId}
                />
              )}
            </FieldGrid>
            <FieldGrid>
              <TextField
                id="area"
                label="Area"
                maxLength={TEXT_LIMITS.area}
                placeholder="e.g. Adajan"
                value={values.area}
                onChange={handleTextChange("area")}
                error={errors.area}
              />
              <TextField
                id="nativePlace"
                label="Native place"
                maxLength={TEXT_LIMITS.nativePlace}
                value={values.nativePlace}
                onChange={handleTextChange("nativePlace")}
                help="Helps community members connect with you"
                error={errors.nativePlace}
              />
            </FieldGrid>
            <TextareaField
              id="address"
              label="Business address"
              rows={3}
              maxLength={TEXT_LIMITS.address}
              autoComplete="street-address"
              placeholder="Shop / office no., building, street, landmark, pincode"
              value={values.address}
              onChange={handleTextChange("address")}
              error={errors.address}
            />
          </div>
        </FormSection>

        {/* 5. About the business */}
        <FormSection
          id="section-about"
          number={5}
          title="About the business"
          description="What you do, for whom, and where people can follow you."
          icon={FileText}
        >
          <div className="flex flex-col gap-[18px]">
            <FieldGrid>
              <TextareaField
                id="about"
                label="About business"
                required
                rows={5}
                maxLength={TEXT_LIMITS.about}
                showCounter
                value={values.about}
                onChange={handleTextChange("about")}
                help="Tip: 2–4 short lines work best."
                error={errors.about}
              />
              <TextareaField
                id="productsServices"
                label="Products / services"
                required
                rows={5}
                maxLength={TEXT_LIMITS.productsServices}
                placeholder="e.g. Tax filing, GST registration, Audit"
                value={values.productsServices}
                onChange={handleTextChange("productsServices")}
                help="Comma or new line separated — each becomes a tag on your profile"
                error={errors.productsServices}
              />
            </FieldGrid>
            <FieldGrid>
              <TextareaField
                id="experience"
                label="Work / project experience"
                rows={4}
                maxLength={TEXT_LIMITS.experience}
                value={values.experience}
                onChange={handleTextChange("experience")}
                error={errors.experience}
              />
              <TextareaField
                id="socialLinks"
                label="Social media links"
                rows={4}
                maxLength={TEXT_LIMITS.socialLinks}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={"instagram.com/yourpage\nfacebook.com/yourpage"}
                value={values.socialLinks}
                onChange={handleTextChange("socialLinks")}
                help="One link per line or comma separated."
                error={errors.socialLinks}
              />
            </FieldGrid>
          </div>
        </FormSection>

        {/* 6. Photos & documents */}
        <FormSection
          id="section-uploads"
          number={6}
          title="Photos & documents"
          description="A logo or photo makes your listing stand out. Images are resized for you."
          icon={ImagePlus}
        >
          <div className="flex flex-col gap-[18px]">
            <FieldGrid>
              <div>
                <FileDropzone
                  ref={photoZone}
                  id="photo"
                  label="Photo / logo"
                  accept={IMAGE_ACCEPT}
                  formats="JPG, PNG or WebP · max 5 MB · you'll fit it to the card next"
                  icon={ImagePlus}
                  onSelect={selectPhoto}
                  error={errors.photo}
                  preview={
                    currentPhotoUrl ? (
                      <div className="flex items-center gap-4">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local preview or uploaded file */}
                        <img
                          src={currentPhotoUrl}
                          alt={photoFile ? `Preview of ${photoFile.name}` : "Current photo"}
                          className={`aspect-[16/10] w-32 shrink-0 rounded-btn border border-line bg-white ${values.imageType === "LOGO" && !photoFile ? "object-contain p-1" : "object-cover"}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-fg">{photoFile ? photoFile.name : "Current photo"}</p>
                          {photoFile && <p className="text-[13px] text-muted">{formatBytes(photoFile.size)}</p>}
                          <div className="mt-2 flex flex-wrap gap-2">
                            {photoOriginal && (
                              <button type="button" className={smallButton} onClick={() => setCropSource(photoOriginal)}>
                                <Crop className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                                Adjust
                              </button>
                            )}
                            <button type="button" className={smallButton} onClick={() => photoZone.current?.open()}>
                              Replace
                            </button>
                            <button type="button" className={smallButton} onClick={removePhoto}>
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : undefined
                  }
                />
                {photoRemoved && !photoFile && (
                  <p className="mt-2 text-[13px] text-muted">
                    The current photo will be removed when you save.{" "}
                    <button
                      type="button"
                      onClick={() => setPhotoRemoved(false)}
                      className="focus-ring inline-flex min-h-tap items-center rounded-btn font-semibold text-primary underline underline-offset-2"
                    >
                      Undo
                    </button>
                  </p>
                )}
              </div>
              <div>
                <FileDropzone
                  id="brochure"
                  label="Brochure / document"
                  accept={DOCUMENT_ACCEPT}
                  formats="PDF, DOC, DOCX, JPG, PNG or WebP · max 5 MB"
                  icon={FileUp}
                  onSelect={selectBrochure}
                  error={errors.brochure}
                  preview={
                    hasBrochure ? (
                      <div className="flex items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-btn bg-primary-soft text-primary-hover" aria-hidden="true">
                          <FileText className="h-6 w-6" strokeWidth={2} />
                        </span>
                        <div className="min-w-0 flex-1">
                          {brochureFile ? (
                            <>
                              <p className="truncate text-sm font-semibold text-fg">{brochureFile.name}</p>
                              <p className="text-[13px] text-muted">{formatBytes(brochureFile.size)}</p>
                            </>
                          ) : (
                            <a
                              href={initialBrochureUrl ?? "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="focus-ring inline-flex min-h-tap items-center rounded-btn text-sm font-semibold text-primary underline underline-offset-2"
                            >
                              Current document
                            </a>
                          )}
                          <div className="mt-2">
                            <button type="button" className={smallButton} onClick={removeBrochure}>
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : undefined
                  }
                />
                {brochureRemoved && !brochureFile && (
                  <p className="mt-2 text-[13px] text-muted">
                    The current document will be removed when you save.{" "}
                    <button
                      type="button"
                      onClick={() => setBrochureRemoved(false)}
                      className="focus-ring inline-flex min-h-tap items-center rounded-btn font-semibold text-primary underline underline-offset-2"
                    >
                      Undo
                    </button>
                  </p>
                )}
              </div>
            </FieldGrid>

            {currentPhotoUrl && (
              <ChipRadioGroup
                id="imageType"
                name="imageType"
                legend="This image is a…"
                options={[
                  { value: "LOGO", label: "Logo" },
                  { value: "PHOTO", label: "Photo (shop, team, product)" },
                ]}
                value={values.imageType}
                onChange={(v) => setField("imageType", v)}
                help="Logos are shown whole; photos fill the frame."
                error={errors.imageType}
              />
            )}
          </div>
        </FormSection>

        <ImageCropDialog
          file={cropSource}
          title="Fit your image to the listing card"
          onCancel={() => setCropSource(null)}
          onDone={handleCropped}
        />

        {/* 7. Additional note */}
        <FormSection
          id="section-note"
          number={7}
          title="Additional note"
          description="Anything the admin team should know before reviewing."
          icon={MessageSquare}
        >
          <TextareaField
            id="additionalNote"
            label="Anything else?"
            rows={3}
            maxLength={TEXT_LIMITS.additionalNote}
            value={values.additionalNote}
            onChange={handleTextChange("additionalNote")}
            help="Optional — only the KBN admin team sees this."
            error={errors.additionalNote}
          />
        </FormSection>

        {/* Submit panel. "Save as draft" is not offered yet (drafts would
            need incomplete listings in the database). */}
        <div
          className={cn(
            "flex-col gap-5 rounded-[18px] bg-navy p-[18px] text-white sm:flex-row sm:items-center sm:justify-between sm:p-[28px]",
            showSidebar ? "hidden lg:flex" : "flex"
          )}
        >
          <div>
            <p className="font-heading text-lg font-semibold">{isEdit ? "Ready to save?" : "Ready to submit?"}</p>
            <p className="mt-1 text-sm text-white/80">
              {mode === "create"
                ? "You can edit your listing later from My listings."
                : mode === "owner-edit"
                  ? "Your changes go to the admin team for review."
                  : "Changes are saved to the listing straight away."}
            </p>
          </div>
          <button type="submit" disabled={submitting} className={`${submitButtonClass} shrink-0`}>
            {submitLabel}
          </button>
        </div>

        {/* Phones and tablets: sticky submit bar (the sidebar and the navy
            panel are desktop only). Steps aside while the keyboard is open;
            the page has bottom padding so it never hides the last field. */}
        {showSidebar && (
          <div
            className={cn(
              "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden",
              typing && "hidden"
            )}
          >
            <button type="submit" disabled={submitting} className={`${submitButtonClass} w-full`}>
              {submitLabel}
            </button>
          </div>
        )}
      </form>
    </ShowRequiredMarks>
  );

  if (!showSidebar) return form;

  // Two columns from 1024px: form (≥560px) + 300–340px sidebar, 28px apart.
  // The sidebar is hidden on smaller screens.
  return (
    <div className="grid grid-cols-1 gap-[28px] lg:grid-cols-[minmax(560px,1fr)_minmax(300px,340px)]">
      <div className="min-w-0 pb-28 lg:pb-0">
        <MobileProgressBar step={mode === "create" ? 2 : undefined} done={doneCount} total={SECTIONS.length} />
        {form}
      </div>
      <aside aria-label="Your progress and listing preview" className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-2">
          <FormSidebar items={progressItems} activeId={activeId} onJump={jumpToSection} preview={preview} mode={mode} />
        </div>
      </aside>
    </div>
  );
}

// An autofilled or pasted "+91 98765 43210" loses its +91 (it has its own
// box). Only a leading +91 is removed, so typed spaces stay.
function withoutIndiaCode(value: string) {
  return value.replace(/^\s*\+91[\s-]*/, "");
}

// Phones/tablets: compact progress line that stays under the site header
// (64px, 72px from 900px). Scroll padding keeps focused fields below it.
function MobileProgressBar({ step, done, total }: { step?: number; done: number; total: number }) {
  return (
    <div className="sticky top-16 z-30 -mx-4 mb-4 border-b border-line bg-canvas/95 px-4 py-2 backdrop-blur min-[900px]:top-[72px] lg:hidden">
      <p className="text-sm font-semibold text-fg">
        {step !== undefined && <>Step {step} of 3 · </>}
        {done} of {total} sections done
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-chip bg-line" aria-hidden="true">
        <div
          className="h-full rounded-chip bg-primary transition-[width] duration-slow motion-reduce:transition-none"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <p role="alert" className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-[#B91C1C]">
      Couldn&apos;t load {what}.
      <button type="button" onClick={onRetry} className="focus-ring inline-flex min-h-tap items-center rounded-btn underline">
        Try again
      </button>
    </p>
  );
}
