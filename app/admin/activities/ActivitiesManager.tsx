"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { buttonClasses } from "@/components/ui/Button";
import { AdminToast, type AdminToastValue } from "@/components/admin/AdminToast";
import { ACTIVITY_META_ICONS, getActivityMetaIcon } from "@/lib/activity-icons";

type ActivityType = "BUSINESS" | "SOCIAL";

export interface AdminActivity {
  id: string;
  title: string;
  description: string;
  type: ActivityType;
  metaLine: string | null;
  metaIcon: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface FormState {
  title: string;
  description: string;
  type: ActivityType;
  metaLine: string;
  metaIcon: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = { title: "", description: "", type: "BUSINESS", metaLine: "", metaIcon: "", isActive: true };

const COLUMNS: { type: ActivityType; label: string }[] = [
  { type: "BUSINESS", label: "Business Activities" },
  { type: "SOCIAL", label: "Social Activities" },
];

const inputClass =
  "w-full rounded-sm border border-ink bg-paper px-3 py-2 text-sm text-ink placeholder:text-stone focus:outline-none focus:ring-1 focus:ring-signalOrange";

const ICON_KEYS = Object.keys(ACTIVITY_META_ICONS).sort();

function sortActivities(list: AdminActivity[]) {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
}

// Admin UI for the home page "Our Activities" section. Styled with the
// legacy admin tokens like the other managers.
export function ActivitiesManager({ initialActivities }: { initialActivities: AdminActivity[] }) {
  const [activities, setActivities] = useState(initialActivities);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminActivity | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<AdminToastValue | null>(null);

  function openAdd(type: ActivityType) {
    setEditing(null);
    setForm({ ...EMPTY_FORM, type });
    setFormOpen(true);
  }

  function openEdit(activity: AdminActivity) {
    setEditing(activity);
    setForm({
      title: activity.title,
      description: activity.description,
      type: activity.type,
      metaLine: activity.metaLine ?? "",
      metaIcon: activity.metaIcon ?? "",
      isActive: activity.isActive,
    });
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  async function request(url: string, init: RequestInit) {
    const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? "Something went wrong.");
    return data;
  }

  async function saveForm(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setToast(null);
    const payload = { ...form, metaLine: form.metaLine || null, metaIcon: form.metaIcon || null };
    try {
      if (editing) {
        const { activity } = await request(`/api/admin/activities/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setActivities((prev) => prev.map((a) => (a.id === activity.id ? activity : a)));
        setToast({ tone: "success", message: `Updated "${activity.title}".` });
      } else {
        const { activity } = await request("/api/admin/activities", { method: "POST", body: JSON.stringify(payload) });
        setActivities((prev) => [...prev, activity]);
        setToast({ tone: "success", message: `Added "${activity.title}".` });
      }
      closeForm();
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Failed to save." });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(activity: AdminActivity) {
    setBusyId(activity.id);
    setToast(null);
    try {
      const { activity: updated } = await request(`/api/admin/activities/${activity.id}`, {
        method: "PUT",
        body: JSON.stringify({ ...activity, isActive: !activity.isActive }),
      });
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Failed to update." });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(activity: AdminActivity) {
    if (!window.confirm(`Delete "${activity.title}"? This can't be undone. (To hide it instead, untick Active.)`)) return;
    setBusyId(activity.id);
    setToast(null);
    try {
      await request(`/api/admin/activities/${activity.id}`, { method: "DELETE" });
      setActivities((prev) => prev.filter((a) => a.id !== activity.id));
      setToast({ tone: "success", message: `Deleted "${activity.title}".` });
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Failed to delete." });
    } finally {
      setBusyId(null);
    }
  }

  async function move(type: ActivityType, index: number, direction: -1 | 1) {
    const column = sortActivities(activities.filter((a) => a.type === type));
    const target = index + direction;
    if (target < 0 || target >= column.length) return;
    const reordered = [...column];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const orderedIds = reordered.map((a) => a.id);

    const previous = activities;
    setActivities((prev) =>
      prev.map((a) => (a.type === type ? { ...a, sortOrder: orderedIds.indexOf(a.id) } : a))
    );
    try {
      await request("/api/admin/activities/reorder", { method: "POST", body: JSON.stringify({ orderedIds }) });
    } catch (error) {
      setActivities(previous);
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Failed to reorder." });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {toast && <AdminToast toast={toast} onDismiss={() => setToast(null)} />}

      <div className="grid gap-8 lg:grid-cols-2">
        {COLUMNS.map((col) => {
          const items = sortActivities(activities.filter((a) => a.type === col.type));
          return (
            <section key={col.type}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-sm font-bold uppercase tracking-widest text-stone">
                  {col.label} ({items.length})
                </h2>
                <button type="button" onClick={() => openAdd(col.type)} className={buttonClasses("primary", "gap-1.5")}>
                  <Plus className="h-4 w-4" strokeWidth={2} />
                  Add
                </button>
              </div>

              {items.length === 0 ? (
                <p className="mt-3 text-sm text-stone">
                  None yet. This column is hidden on the home page until it has an active item.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {items.map((activity, index) => {
                    const MetaIcon = getActivityMetaIcon(activity.metaIcon);
                    return (
                      <li
                        key={activity.id}
                        className={cn(
                          "rounded-sm border border-sand bg-paper p-3",
                          !activity.isActive && "opacity-60"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex flex-col">
                            <button
                              type="button"
                              aria-label={`Move "${activity.title}" up`}
                              disabled={index === 0}
                              onClick={() => move(col.type, index, -1)}
                              className="rounded-sm p-1 text-stone hover:bg-sand disabled:opacity-30"
                            >
                              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move "${activity.title}" down`}
                              disabled={index === items.length - 1}
                              onClick={() => move(col.type, index, 1)}
                              className="rounded-sm p-1 text-stone hover:bg-sand disabled:opacity-30"
                            >
                              <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
                            </button>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-ink">
                              {activity.title}
                              {!activity.isActive && <span className="ml-2 text-xs text-stone">(hidden)</span>}
                            </p>
                            <p className="mt-1 text-sm text-stone">{activity.description}</p>
                            {activity.metaLine && (
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-stone">
                                <MetaIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                                {activity.metaLine}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-stone">
                              <input
                                type="checkbox"
                                checked={activity.isActive}
                                disabled={busyId === activity.id}
                                onChange={() => toggleActive(activity)}
                                className="h-4 w-4 border-ink text-signalOrange focus:ring-signalOrange"
                              />
                              Active
                            </label>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                aria-label={`Edit "${activity.title}"`}
                                onClick={() => openEdit(activity)}
                                className="rounded-sm p-1.5 text-ink hover:bg-sand"
                              >
                                <Pencil className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete "${activity.title}"`}
                                disabled={busyId === activity.id}
                                onClick={() => remove(activity)}
                                className="rounded-sm p-1.5 text-rejectedRed hover:bg-sand disabled:opacity-40"
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <Modal open={formOpen} onClose={closeForm} title={editing ? "Edit activity" : "Add activity"}>
        <form onSubmit={saveForm} className="flex flex-col gap-4">
          <div>
            <label htmlFor="activity-title" className="text-sm font-medium text-ink">
              Title
            </label>
            <input
              id="activity-title"
              required
              maxLength={80}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={cn(inputClass, "mt-1")}
            />
          </div>

          <div>
            <label htmlFor="activity-description" className="text-sm font-medium text-ink">
              Description
            </label>
            <textarea
              id="activity-description"
              required
              maxLength={300}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={cn(inputClass, "mt-1")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="activity-type" className="text-sm font-medium text-ink">
                Type
              </label>
              <select
                id="activity-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ActivityType })}
                className={cn(inputClass, "mt-1")}
              >
                <option value="BUSINESS">Business</option>
                <option value="SOCIAL">Social</option>
              </select>
            </div>
            <div>
              <label htmlFor="activity-icon" className="text-sm font-medium text-ink">
                Meta line icon
              </label>
              <select
                id="activity-icon"
                value={form.metaIcon}
                onChange={(e) => setForm({ ...form, metaIcon: e.target.value })}
                className={cn(inputClass, "mt-1")}
              >
                <option value="">Default (star)</option>
                {ICON_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="activity-meta" className="text-sm font-medium text-ink">
              Meta line <span className="font-normal text-stone">(optional, e.g. &quot;2 hours every week&quot;)</span>
            </label>
            <input
              id="activity-meta"
              maxLength={120}
              value={form.metaLine}
              onChange={(e) => setForm({ ...form, metaLine: e.target.value })}
              className={cn(inputClass, "mt-1")}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 border-ink text-signalOrange focus:ring-signalOrange"
            />
            Active (shown on the home page)
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={closeForm} className={buttonClasses("ghost")}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={buttonClasses("primary", "disabled:opacity-50")}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add activity"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
