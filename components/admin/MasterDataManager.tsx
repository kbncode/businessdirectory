"use client";

import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { buttonClasses } from "@/components/ui/Button";
import { AdminToast, type AdminToastValue } from "@/components/admin/AdminToast";
import { IconPicker } from "@/components/admin/IconPicker";
import { ColorPicker } from "@/components/admin/ColorPicker";
import { categorySlug } from "@/lib/browse-params";
import { iconForKey, resolveCategoryStyle } from "@/lib/category-style";
import type { MasterDataTableSlug } from "@/lib/master-data-registry";
import type { MasterDataRow } from "@/lib/queries/admin-master-data";

export type MasterDataItem = MasterDataRow;

export interface MasterDataParentOption {
  id: string;
  name: string;
}

interface MasterDataManagerProps {
  tableSlug: MasterDataTableSlug;
  entityLabel: string;
  items: MasterDataItem[];
  parentOptions?: MasterDataParentOption[];
  parentLabel?: string;
  // Shown under the parent picker in the add/edit form.
  parentHint?: string;
  // What the child records are called, for the delete-blocked tooltip.
  childLabel?: string;
  searchable?: boolean;
  paginated?: boolean;
  // Optional look fields. "category": slug + icon + colour (empty icon/colour
  // = automatic, from the name). "city": icon only (empty = map pin).
  look?: "category" | "city";
}

const PAGE_SIZE = 20;

// Small icon tile for the table and the form preview.
function LookPreview({ look, name, icon, color }: { look: "category" | "city"; name: string; icon?: string | null; color?: string | null }) {
  if (look === "category") {
    const style = resolveCategoryStyle({ name, icon, color });
    return (
      <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-sm", style.tileClass)} title={`${style.iconKey}, ${style.colorKey}`}>
        <style.Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
    );
  }
  const Icon = iconForKey(icon) ?? MapPin;
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-sm bg-orange-50 text-orange-800" title={icon ?? "map pin (default)"}>
      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

const inputClass =
  "rounded-sm border border-ink bg-paper px-3 py-2 text-sm text-ink placeholder:text-stone focus:outline-none focus:ring-1 focus:ring-signalOrange";

// Same order as the business form: display order, then name.
function sortRows(rows: MasterDataItem[]) {
  return [...rows].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

// "City" → "cities", "Business entity" → "business entities".
function plural(label: string) {
  const l = label.toLowerCase();
  return /[^aeiou]y$/.test(l) ? `${l.slice(0, -1)}ies` : `${l}s`;
}

function listingCount(n: number) {
  return `${n} listing${n === 1 ? "" : "s"}`;
}

export function MasterDataManager({
  tableSlug,
  entityLabel,
  items: initialItems,
  parentOptions,
  parentLabel,
  parentHint,
  childLabel = "child records",
  searchable = false,
  paginated = false,
  look,
}: MasterDataManagerProps) {
  const [items, setItems] = useState(() => sortRows(initialItems));
  const [search, setSearch] = useState("");
  const [filterParentId, setFilterParentId] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | "active" | "inactive">("");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterDataItem | null>(null);
  const [formName, setFormName] = useState("");
  const [formParentId, setFormParentId] = useState("");
  const [formOrder, setFormOrder] = useState("0");
  const [formActive, setFormActive] = useState(true);
  const [formSlug, setFormSlug] = useState("");
  const [formIcon, setFormIcon] = useState<string | null>(null);
  const [formColor, setFormColor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [toast, setToast] = useState<AdminToastValue | null>(null);

  const parentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of parentOptions ?? []) map.set(p.id, p.name);
    return map;
  }, [parentOptions]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterParentId && item.parentId !== filterParentId) return false;
      if (filterStatus === "active" && !item.isActive) return false;
      if (filterStatus === "inactive" && item.isActive) return false;
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, filterParentId, filterStatus, search]);

  const pageCount = paginated ? Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)) : 1;
  const currentPage = Math.min(page, pageCount);
  const visible = paginated ? filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) : filtered;
  const columnCount = 5 + (parentOptions ? 1 : 0) + (look ? 1 : 0) + (look === "category" ? 1 : 0);

  function openAddForm() {
    setEditingItem(null);
    setFormName("");
    setFormParentId("");
    setFormOrder("0");
    setFormActive(true);
    setFormSlug("");
    setFormIcon(null);
    setFormColor(null);
    setFormOpen(true);
  }

  function openEditForm(item: MasterDataItem) {
    setEditingItem(item);
    setFormName(item.name);
    setFormParentId(item.parentId ?? "");
    setFormOrder(String(item.displayOrder));
    setFormActive(item.isActive);
    setFormSlug(item.slug ?? "");
    setFormIcon(item.icon ?? null);
    setFormColor(item.color ?? null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingItem(null);
  }

  async function send(url: string, method: "POST" | "PATCH", body: Record<string, unknown>) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  async function handleSave() {
    const name = formName.trim();
    if (!name) {
      setToast({ message: `Enter a ${entityLabel.toLowerCase()} name.`, tone: "error" });
      return;
    }
    if (parentOptions && !formParentId) {
      setToast({ message: `Select a ${parentLabel?.toLowerCase() ?? "parent"}.`, tone: "error" });
      return;
    }
    const displayOrder = Number(formOrder || "0");
    if (!Number.isInteger(displayOrder) || displayOrder < 0) {
      setToast({ message: "Display order must be a whole number, 0 or more.", tone: "error" });
      return;
    }

    setSaving(true);
    try {
      const body = {
        name,
        displayOrder,
        isActive: formActive,
        ...(parentOptions ? { parentId: formParentId } : {}),
        ...(look ? { icon: formIcon } : {}),
        ...(look === "category" ? { color: formColor, slug: formSlug.trim() } : {}),
      };
      const { ok, data } = editingItem
        ? await send(`/api/admin/master-data/${tableSlug}/${editingItem.id}`, "PATCH", body)
        : await send(`/api/admin/master-data/${tableSlug}`, "POST", body);
      if (!ok) {
        setToast({ message: data.error ?? "Failed to save changes.", tone: "error" });
        return;
      }

      const parentId = parentOptions ? formParentId : undefined;
      // The server's copy has the final slug (generated when left blank).
      const lookFields = look
        ? { icon: data.item.icon ?? null, color: data.item.color ?? null, slug: data.item.slug ?? undefined }
        : {};
      if (editingItem) {
        setItems((prev) =>
          sortRows(
            prev.map((i) =>
              i.id === editingItem.id ? { ...i, name, parentId, displayOrder, isActive: formActive, ...lookFields } : i
            )
          )
        );
        setToast({ message: `Saved "${name}".`, tone: "success" });
      } else {
        setItems((prev) =>
          sortRows([
            ...prev,
            { id: data.item.id, name, parentId, displayOrder, isActive: formActive, usedBy: 0, children: 0, ...lookFields },
          ])
        );
        setToast({ message: `Added "${name}".`, tone: "success" });
      }
      closeForm();
    } catch {
      setToast({ message: "Failed to save changes.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: MasterDataItem) {
    setBusyId(item.id);
    try {
      const { ok, data } = await send(`/api/admin/master-data/${tableSlug}/${item.id}`, "PATCH", {
        isActive: !item.isActive,
      });
      if (!ok) {
        setToast({ message: data.error ?? "Failed to save changes.", tone: "error" });
        return;
      }
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isActive: !item.isActive } : i)));
      setToast({
        message: item.isActive
          ? `Deactivated "${item.name}". It's hidden from the business form; listings that use it keep it.`
          : `Activated "${item.name}".`,
        tone: "success",
      });
    } catch {
      setToast({ message: "Failed to save changes.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: MasterDataItem) {
    if (!window.confirm(`Delete "${item.name}"? This can't be undone.`)) return;

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/master-data/${tableSlug}/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setToast({ message: data.error ?? "Unable to delete this row.", tone: "error" });
        return;
      }
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast({ message: `Deleted "${item.name}".`, tone: "success" });
    } catch {
      setToast({ message: "Unable to delete this row.", tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  function deleteBlockedReason(item: MasterDataItem) {
    if (item.usedBy > 0) return `Used by ${listingCount(item.usedBy)}. Deactivate it instead.`;
    if (item.children > 0) return `Has ${item.children} ${childLabel}. Move or delete them first.`;
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      {toast && <AdminToast toast={toast} onDismiss={() => setToast(null)} />}

      <div className="flex flex-wrap items-center gap-3">
        {searchable && (
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Search ${plural(entityLabel)}`}
            aria-label={`Search ${plural(entityLabel)}`}
            className={cn(inputClass, "w-64")}
          />
        )}
        {parentOptions && (
          <select
            value={filterParentId}
            onChange={(e) => {
              setFilterParentId(e.target.value);
              setPage(1);
            }}
            aria-label={`Filter by ${parentLabel?.toLowerCase()}`}
            className={inputClass}
          >
            <option value="">Any {parentLabel?.toLowerCase()}</option>
            {parentOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value as typeof filterStatus);
            setPage(1);
          }}
          aria-label="Filter by status"
          className={inputClass}
        >
          <option value="">Active and inactive</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>
        <span className="text-xs text-stone">{filtered.length} total</span>

        <button
          type="button"
          onClick={openAddForm}
          className={cn(buttonClasses("primary"), "ml-auto items-center gap-1.5")}
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          Add {entityLabel.toLowerCase()}
        </button>
      </div>

      <p className="text-xs text-stone">
        The business form shows active records only, sorted by order (lowest first), then name. Records used by
        listings can&apos;t be deleted; deactivate them instead.
      </p>

      <div className="overflow-x-auto rounded-sm border border-sand">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-sand text-xs uppercase tracking-wide text-stone">
              {look && <th className="py-2 pl-4 pr-1">Icon</th>}
              <th className={cn("py-2 pr-3", look ? "pl-2" : "pl-4")}>Name</th>
              {look === "category" && <th className="py-2 pr-3">Slug</th>}
              {parentOptions && <th className="py-2 pr-3">{parentLabel}</th>}
              <th className="py-2 pr-3">Order</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Used by</th>
              <th className="py-2 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="py-4 pl-4 text-sm text-stone">
                  No {plural(entityLabel)} found.
                </td>
              </tr>
            ) : (
              visible.map((item) => {
                const blocked = deleteBlockedReason(item);
                return (
                  <tr key={item.id} className="border-t border-sand bg-paper transition-colors hover:bg-sand/40">
                    {look && (
                      <td className="py-2 pl-4 pr-1">
                        <LookPreview look={look} name={item.name} icon={item.icon} color={item.color} />
                      </td>
                    )}
                    <td className={cn("py-2 pr-3", look ? "pl-2" : "pl-4", item.isActive ? "text-ink" : "text-stone line-through")}>
                      {item.name}
                    </td>
                    {look === "category" && <td className="py-2 pr-3 font-mono text-xs text-stone">{item.slug}</td>}
                    {parentOptions && (
                      <td className="py-2 pr-3 text-stone">
                        {item.parentId ? parentNameById.get(item.parentId) ?? "—" : "—"}
                      </td>
                    )}
                    <td className="py-2 pr-3 text-stone">{item.displayOrder}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={cn(
                          "rounded-sm px-2 py-0.5 text-xs font-medium",
                          item.isActive ? "bg-green-100 text-green-800" : "bg-sand text-ink"
                        )}
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-stone">{item.usedBy > 0 ? listingCount(item.usedBy) : "—"}</td>
                    <td className="py-2 pr-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          title={item.isActive ? `Deactivate ${item.name}` : `Activate ${item.name}`}
                          aria-label={item.isActive ? `Deactivate ${item.name}` : `Activate ${item.name}`}
                          disabled={busyId === item.id}
                          onClick={() => toggleActive(item)}
                          className="rounded-sm p-1.5 text-stone transition-colors hover:bg-sand hover:text-ink disabled:opacity-40"
                        >
                          {item.isActive ? (
                            <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                          ) : (
                            <Eye className="h-4 w-4" strokeWidth={1.75} />
                          )}
                        </button>
                        <button
                          type="button"
                          title={`Edit ${item.name}`}
                          aria-label={`Edit ${item.name}`}
                          onClick={() => openEditForm(item)}
                          className="rounded-sm p-1.5 text-stone transition-colors hover:bg-sand hover:text-ink"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          title={blocked ?? `Delete ${item.name}`}
                          aria-label={blocked ? `Can't delete ${item.name}: ${blocked}` : `Delete ${item.name}`}
                          disabled={busyId === item.id || Boolean(blocked)}
                          onClick={() => handleDelete(item)}
                          className="rounded-sm p-1.5 text-rejectedRed transition-colors hover:bg-rejectedRed/10 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {paginated && pageCount > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-sm border border-ink px-3 py-1.5 text-ink disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-stone">
            Page {currentPage} of {pageCount}
          </span>
          <button
            type="button"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="rounded-sm border border-ink px-3 py-1.5 text-ink disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      <Modal open={formOpen} onClose={closeForm} title={editingItem ? `Edit ${entityLabel.toLowerCase()}` : `Add ${entityLabel.toLowerCase()}`}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-stone" htmlFor="master-data-name">
              {entityLabel} name
            </label>
            <input
              id="master-data-name"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={`${entityLabel} name`}
              className={cn(inputClass, "mt-1 w-full")}
            />
          </div>

          {look === "category" && (
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-stone" htmlFor="master-data-slug">
                Slug
              </label>
              <input
                id="master-data-slug"
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value.toLowerCase())}
                placeholder={categorySlug(formName) || "e.g. retail-trade"}
                className={cn(inputClass, "mt-1 w-full font-mono")}
              />
              <p className="mt-1 text-xs text-stone">
                Used in browse links: /browse?category={formSlug || categorySlug(formName) || "…"}.{" "}
                {editingItem
                  ? "Changing it breaks links that use the old slug."
                  : "Leave blank to generate it from the name."}
              </p>
            </div>
          )}

          {look && (
            <div>
              <div className="flex items-center gap-3">
                <label className="block text-xs font-medium uppercase tracking-wide text-stone" htmlFor="master-data-icon">
                  Icon
                </label>
                <LookPreview look={look} name={formName} icon={formIcon} color={formColor} />
              </div>
              <div className="mt-1">
                <IconPicker
                  id="master-data-icon"
                  value={formIcon}
                  onChange={setFormIcon}
                  emptyLabel={
                    look === "category"
                      ? `Automatic (${resolveCategoryStyle({ name: formName }).iconKey.replace(/-/g, " ")})`
                      : "None (map pin, or the uploaded image)"
                  }
                  tileClass={look === "category" ? resolveCategoryStyle({ name: formName, color: formColor }).tileClass : undefined}
                />
              </div>
            </div>
          )}

          {look === "category" && (
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-stone">Colour</span>
              <div className="mt-1">
                <ColorPicker
                  value={formColor}
                  onChange={setFormColor}
                  emptyLabel={`Automatic (${resolveCategoryStyle({ name: formName }).colorKey})`}
                />
              </div>
            </div>
          )}

          {parentOptions && (
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-stone" htmlFor="master-data-parent">
                {parentLabel}
              </label>
              <select
                id="master-data-parent"
                value={formParentId}
                onChange={(e) => setFormParentId(e.target.value)}
                className={cn(inputClass, "mt-1 w-full")}
              >
                <option value="">Select {parentLabel?.toLowerCase()}</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {parentHint && <p className="mt-1 text-xs text-stone">{parentHint}</p>}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-stone" htmlFor="master-data-order">
              Display order
            </label>
            <input
              id="master-data-order"
              type="number"
              min={0}
              step={1}
              value={formOrder}
              onChange={(e) => setFormOrder(e.target.value)}
              className={cn(inputClass, "mt-1 w-32")}
            />
            <p className="mt-1 text-xs text-stone">Lower numbers come first. Same number: sorted by name.</p>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={formActive}
              onChange={(e) => setFormActive(e.target.checked)}
              className="h-4 w-4 rounded-sm border-ink text-signalOrange focus:ring-signalOrange"
            />
            Active (offered in the business form, and shown on the home page and /browse)
          </label>
          {editingItem && !formActive && editingItem.usedBy > 0 && (
            <p className="text-xs text-stone">
              {listingCount(editingItem.usedBy)} keep this value; it just won&apos;t be offered for new choices.
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={cn(buttonClasses("primary"), "disabled:opacity-60")}
            >
              {saving ? "Saving..." : "Save"}
            </button>
            <button type="button" onClick={closeForm} className={buttonClasses("ghost")}>
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
