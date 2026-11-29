import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Textarea } from "~/components/ui/Textarea";

import {
  type PackingTemplateFormData,
  type PackingTemplateFormValues,
  packingTemplateFormSchema,
} from "./schema";

const emptyDefaults: PackingTemplateFormValues = {
  name: "",
  description: "",
};

export function PackingTemplateForm({
  defaultValues,
  submitLabel,
  serverError,
  cancelTo,
}: {
  defaultValues?: Partial<PackingTemplateFormValues>;
  submitLabel: string;
  serverError?: string;
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<PackingTemplateFormValues, unknown, PackingTemplateFormData>({
    resolver: zodResolver(packingTemplateFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: PackingTemplateFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" {...form.register("name")} placeholder="My usual bag" />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={2}
          {...form.register("description")}
          placeholder="What this list is for"
        />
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
