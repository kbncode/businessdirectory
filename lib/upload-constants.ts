export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ...ALLOWED_IMAGE_TYPES,
] as const;

// Listing photos/logos are resized to fit within 1600×1600 (WebP).
export const BUSINESS_PHOTO_MAX_WIDTH = 1600;

// Field messages for the business form's uploads (client and server).
export const PHOTO_TYPE_MESSAGE = "Use a JPG, PNG or WebP image.";
export const DOCUMENT_TYPE_MESSAGE = "Use a PDF, DOC, DOCX, JPG, PNG or WebP file.";

export function friendlyUploadError(error: string, kind: "photo" | "brochure") {
  return error === "Unsupported file type." ? (kind === "photo" ? PHOTO_TYPE_MESSAGE : DOCUMENT_TYPE_MESSAGE) : error;
}
