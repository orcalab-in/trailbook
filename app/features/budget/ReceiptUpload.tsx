import { Download, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useRevalidator } from "react-router";

import { Button } from "~/components/ui/Button";
import { useSupabaseBrowserClient } from "~/lib/supabase/browser";

/** Uploads/removes a receipt directly against Supabase Storage from the
 * browser (same RLS as the server — see the "receipts" bucket policies
 * in supabase/migrations), then asks React Router to re-run the route's
 * loader so the new `receipt_path` shows up without a page reload. */
export function ReceiptUpload({
  userId,
  expenseId,
  receiptPath,
}: {
  userId: string;
  expenseId: string;
  receiptPath: string | null;
}) {
  const supabase = useSupabaseBrowserClient();
  const revalidator = useRevalidator();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(file: File) {
    setBusy(true);
    setError(null);
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "bin";
    const path = `${userId}/${expenseId}/receipt.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(path, file, { upsert: true });
    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { error: updateError } = await supabase
      .from("expenses")
      .update({ receipt_path: path })
      .eq("id", expenseId);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    revalidator.revalidate();
  }

  async function handleRemove() {
    if (!receiptPath) return;
    if (!confirm("Remove this receipt? This cannot be undone.")) return;

    setBusy(true);
    setError(null);
    await supabase.storage.from("receipts").remove([receiptPath]);
    const { error: updateError } = await supabase
      .from("expenses")
      .update({ receipt_path: null })
      .eq("id", expenseId);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    revalidator.revalidate();
  }

  async function handleView() {
    if (!receiptPath) return;
    const { data, error: signError } = await supabase.storage
      .from("receipts")
      .createSignedUrl(receiptPath, 60);
    if (signError || !data) {
      setError(signError?.message ?? "Could not open the receipt.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-2">
      {receiptPath ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleView()}
            disabled={busy}
          >
            <Download aria-hidden="true" className="size-4" />
            View receipt
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleRemove()}
            disabled={busy}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Remove
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUpload(file);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {busy ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Upload aria-hidden="true" className="size-4" />
            )}
            Upload receipt
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
