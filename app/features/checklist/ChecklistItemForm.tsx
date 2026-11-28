import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  CHECKLIST_CATEGORIES,
  CHECKLIST_CATEGORY_LABELS,
  CHECKLIST_STATUS_LABELS,
  CHECKLIST_STATUSES,
  PRIORITY_LABELS,
} from "./checklist-category";
import {
  type ChecklistItemFormData,
  type ChecklistItemFormValues,
  checklistItemFormSchema,
} from "./schema";

const emptyDefaults: ChecklistItemFormValues = {
  title: "",
  description: "",
  category: "other",
  priority: "2",
  status: "pending",
  due_date: "",
  notes: "",
  linked_booking_id: "",
  linked_document_id: "",
};

export function ChecklistItemForm({
  defaultValues,
  submitLabel,
  serverError,
  bookings,
  documents,
  cancelTo,
}: {
  defaultValues?: Partial<ChecklistItemFormValues>;
  submitLabel: string;
  serverError?: string;
  bookings: { id: string; title: string }[];
  documents: { id: string; title: string }[];
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<ChecklistItemFormValues, unknown, ChecklistItemFormData>({
    resolver: zodResolver(checklistItemFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: ChecklistItemFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="title">Task</Label>
        <Input
          id="title"
          {...form.register("title")}
          placeholder="Renew travel insurance"
        />
        {form.formState.errors.title && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.title.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="category">Group</Label>
          <Select id="category" {...form.register("category")}>
            {CHECKLIST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CHECKLIST_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="priority">Priority</Label>
          <Select id="priority" {...form.register("priority")}>
            {["1", "2", "3"].map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {CHECKLIST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CHECKLIST_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="due_date">Due date</Label>
        <Input id="due_date" type="date" {...form.register("due_date")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="linked_booking_id">Linked booking</Label>
          <Select id="linked_booking_id" {...form.register("linked_booking_id")}>
            <option value="">Not linked to a booking</option>
            {bookings.map((booking) => (
              <option key={booking.id} value={booking.id}>
                {booking.title}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="linked_document_id">Linked document</Label>
          <Select id="linked_document_id" {...form.register("linked_document_id")}>
            <option value="">Not linked to a document</option>
            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={2} {...form.register("description")} />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={2} {...form.register("notes")} />
      </div>

      {serverError && (
        <p role="alert" className="text-danger text-sm">
          {serverError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
        <Link
          to={cancelTo}
          className="text-muted-foreground hover:text-foreground text-sm font-medium"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
