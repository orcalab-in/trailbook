import { Download, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useRevalidator } from "react-router";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";

import { useSupabaseBrowserClient } from "~/lib/supabase/browser";
import type { Tables } from "~/lib/supabase/database.types";

import {
  DOCUMENT_ACCEPT,
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_MAX_FILE_SIZE_BYTES,
} from "./document-category";

type Document = Tables<"documents">;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Uploads/removes documents directly against Supabase Storage from the
 * browser (same RLS as the server — see the "documents" bucket policies
 * in supabase/migrations), then asks React Router to re-run the route's
 * loader so the list shows up without a page reload. Used both from a
 * booking's detail page (`fixedBookingId` set, no picker shown) and the
 * trip documents vault (`bookings` passed, so the upload can optionally
 * link to one). */
export function DocumentUpload({
  userId,
  tripId,
  fixedBookingId = null,
  bookings,
  documents,
}: {
  userId: string;
  tripId: string | null;
  fixedBookingId?: string | null;
  bookings?: { id: string; title: string }[];
  documents: Document[];
}) {
  const supabase = useSupabaseBrowserClient();
  const revalidator = useRevalidator();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(DOCUMENT_CATEGORIES[0]);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bookingId = bookings ? selectedBookingId || null : fixedBookingId;

  function handleFileChosen(file: File) {
    if (file.size > DOCUMENT_MAX_FILE_SIZE_BYTES) {
      setError("That file is larger than the 20 MB limit.");
      return;
    }
    setError(null);
    setPendingFile(file);
    setTitle(file.name.replace(/\.[^.]+$/, ""));
  }

  async function handleUpload() {
    if (!pendingFile) return;
    setBusy(true);
    setError(null);

    const id = crypto.randomUUID();
    const path = `${userId}/${id}/${pendingFile.name}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(path, pendingFile);
    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { error: insertError } = await supabase.from("documents").insert({
      id,
      user_id: userId,
      trip_id: tripId,
      booking_id: bookingId,
      title: title.trim() || pendingFile.name,
      category,
      storage_path: path,
      file_name: pendingFile.name,
      mime_type: pendingFile.type || "application/octet-stream",
      file_size: pendingFile.size,
    });

    if (insertError) {
      await supabase.storage.from("documents").remove([path]);
      setBusy(false);
      setError(insertError.message);
      return;
    }

    setBusy(false);
    setPendingFile(null);
    setTitle("");
    if (inputRef.current) inputRef.current.value = "";
    revalidator.revalidate();
  }

  async function handleRemove(doc: Document) {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    await supabase.storage.from("documents").remove([doc.storage_path]);
    const { error: deleteError } = await supabase
      .from("documents")
      .delete()
      .eq("id", doc.id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    revalidator.revalidate();
  }

  async function handleView(doc: Document) {
    const { data, error: signError } = await supabase.storage
      .from("documents")
      .createSignedUrl(doc.storage_path, 60);
    if (signError || !data) {
      setError(signError?.message ?? "Could not open the document.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-4">
      {documents.length > 0 && (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="border-border flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-foreground truncate text-sm font-medium">
                  {doc.title}
                </p>
                <p className="text-muted-foreground text-xs">
                  {DOCUMENT_CATEGORY_LABELS[
                    doc.category as keyof typeof DOCUMENT_CATEGORY_LABELS
                  ] ?? doc.category}{" "}
                  · {formatFileSize(doc.file_size)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => void handleView(doc)}
                  disabled={busy}
                  aria-label={`View ${doc.title}`}
                >
                  <Download aria-hidden="true" className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => void handleRemove(doc)}
                  disabled={busy}
                  aria-label={`Delete ${doc.title}`}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept={DOCUMENT_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileChosen(file);
          }}
        />
        {pendingFile ? (
          <div className="border-border flex flex-wrap items-end gap-2 rounded-lg border p-3">
            <div className="min-w-0 flex-1">
              <Label htmlFor="document_title">Title</Label>
              <Input
                id="document_title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="document_category">Category</Label>
              <Select
                id="document_category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {DOCUMENT_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </Select>
            </div>
            {bookings && (
              <div>
                <Label htmlFor="document_booking">Linked booking</Label>
                <Select
                  id="document_booking"
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                >
                  <option value="">Not linked to a booking</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <Button type="button" onClick={() => void handleUpload()} disabled={busy}>
              {busy ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setPendingFile(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              disabled={busy}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            <Upload aria-hidden="true" className="size-4" />
            Upload document
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
