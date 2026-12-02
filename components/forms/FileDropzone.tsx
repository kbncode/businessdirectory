"use client";

import { forwardRef, useId, useImperativeHandle, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Upload, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldError, FieldHelp, RequiredMark } from "@/components/forms/TextField";

export interface FileDropzoneHandle {
  // Opens the file picker (for a "Replace" button).
  open: () => void;
}

export interface FileDropzoneProps {
  id: string;
  label: string;
  required?: boolean;
  // <input accept>, e.g. "image/jpeg,image/png,image/webp".
  accept: string;
  // Allowed types and size, shown in the zone ("JPG, PNG or WebP · max 5 MB").
  formats: string;
  icon?: LucideIcon;
  // Called with the picked or dropped file; the parent validates it.
  onSelect: (file: File) => void;
  // When set, shown instead of the empty zone (thumbnail, file name, buttons).
  preview?: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
}

// Drag-and-drop upload zone (dashed #E2C7AE, #FFFBF7, 16px radius). A real
// <input type="file"> sits inside the <label>, so it also works by tap,
// click and keyboard (Tab to it, Enter/Space opens the picker).
export const FileDropzone = forwardRef<FileDropzoneHandle, FileDropzoneProps>(function FileDropzone(
  { id, label, required, accept, formats, icon: Icon = Upload, onSelect, preview, help, error },
  ref
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const labelId = `${id}-label`;
  const promptId = useId();
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const describedBy = [error ? errorId : null, help ? helpId : null].filter(Boolean).join(" ") || undefined;

  useImperativeHandle(ref, () => ({ open: () => inputRef.current?.click() }));

  function take(files: FileList | null) {
    const file = files?.[0];
    if (file) onSelect(file);
  }

  const dragHandlers = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      take(e.dataTransfer.files);
    },
  };

  const input = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={accept}
      required={required && !preview}
      aria-labelledby={`${labelId} ${promptId}`}
      aria-describedby={describedBy}
      aria-invalid={error ? true : undefined}
      onChange={(e) => {
        take(e.target.files);
        // Picking the same file again still fires onChange.
        e.target.value = "";
      }}
      className="sr-only"
    />
  );

  const zoneClass = cn(
    "rounded-[16px] border-2 border-dashed bg-[#FFFBF7] transition-colors duration-fast",
    dragging ? "border-primary bg-primary-soft" : error ? "border-[#B91C1C]" : "border-[#E2C7AE]"
  );

  return (
    <div>
      <p id={labelId} className="mb-2 text-sm font-semibold text-fg">
        {label}
        <RequiredMark required={required} />
      </p>

      {preview ? (
        // Selected / current file. Dropping a new file here replaces it.
        <div className={cn(zoneClass, "p-4")} {...dragHandlers}>
          {input}
          <span id={promptId} className="sr-only">
            Choose a new file to replace the current one
          </span>
          {preview}
        </div>
      ) : (
        <label
          className={cn(
            zoneClass,
            "flex min-h-[148px] cursor-pointer flex-col items-center justify-center gap-2 px-6 py-6 text-center hover:border-primary",
            "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          )}
          {...dragHandlers}
        >
          {input}
          <span className="flex h-11 w-11 items-center justify-center rounded-chip bg-primary-soft text-primary-hover" aria-hidden="true">
            <Icon className="h-5 w-5" strokeWidth={2} />
          </span>
          <span id={promptId} className="text-base text-fg">
            <span className="font-semibold text-primary underline underline-offset-2">Choose a file</span> or drag it here
          </span>
          <span className="text-[13px] text-muted">{formats}</span>
        </label>
      )}

      <div aria-live="polite">{error && <FieldError id={errorId}>{error}</FieldError>}</div>
      {help && <FieldHelp id={helpId}>{help}</FieldHelp>}
    </div>
  );
});
