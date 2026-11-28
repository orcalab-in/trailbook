export const DOCUMENT_CATEGORIES = [
  "passport",
  "insurance",
  "ticket",
  "visa",
  "receipt",
  "booking_pdf",
  "emergency_details",
  "other",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  passport: "Passport",
  insurance: "Insurance",
  ticket: "Ticket",
  visa: "Visa",
  receipt: "Receipt",
  booking_pdf: "Booking confirmation (PDF)",
  emergency_details: "Emergency details",
  other: "Other",
};

/** Mirrors the "documents" Storage bucket's allowed_mime_types (see
 * the Milestone 5 migration) — kept in sync by hand since Postgres
 * doesn't expose bucket config to the client at runtime. */
export const DOCUMENT_ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/heic";

export const DOCUMENT_MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
