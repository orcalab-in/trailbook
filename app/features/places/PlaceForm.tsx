import { Controller, useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  LOCATION_CATEGORIES,
  LOCATION_CATEGORY_LABELS,
} from "~/features/shared/location-category";

import {
  PLACE_STATUSES,
  type PlaceFormData,
  type PlaceFormValues,
  placeFormSchema,
} from "./schema";

const PLACE_STATUS_LABELS: Record<(typeof PLACE_STATUSES)[number], string> = {
  saved: "Saved",
  planned: "Planned",
  visited: "Visited",
  dismissed: "Dismissed",
};

const PRICE_RANGE_LABELS: Record<string, string> = {
  "1": "$",
  "2": "$$",
  "3": "$$$",
  "4": "$$$$",
};

const emptyDefaults: PlaceFormValues = {
  name: "",
  category: "other",
  description: "",
  address: "",
  city: "",
  region: "",
  country: "",
  latitude: "",
  longitude: "",
  url: "",
  status: "saved",
  personal_rating: "",
  price_range: "",
  opening_hours_text: "",
  must_try: false,
  tags: [],
  source_url: "",
  trip_id: "",
};

export function PlaceForm({
  defaultValues,
  submitLabel,
  serverError,
  trips,
}: {
  defaultValues?: Partial<PlaceFormValues>;
  submitLabel: string;
  serverError?: string;
  trips: { id: string; name: string }[];
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<PlaceFormValues, unknown, PlaceFormData>({
    resolver: zodResolver(placeFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: PlaceFormData) => {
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
        <Input id="name" {...form.register("name")} placeholder="Leh Palace" />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...form.register("category")}>
            {LOCATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {LOCATION_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {PLACE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PLACE_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="trip_id">Trip</Label>
        <Select id="trip_id" {...form.register("trip_id")}>
          <option value="">No trip (global)</option>
          {trips.map((trip) => (
            <option key={trip.id} value={trip.id}>
              {trip.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={3}
          {...form.register("description")}
          placeholder="What makes this place worth visiting?"
        />
      </div>

      <div>
        <Label htmlFor="address">Address</Label>
        <Input id="address" {...form.register("address")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="city">City</Label>
          <Input id="city" {...form.register("city")} />
        </div>
        <div>
          <Label htmlFor="region">Region</Label>
          <Input id="region" {...form.register("region")} />
        </div>
        <div>
          <Label htmlFor="country">Country</Label>
          <Input id="country" {...form.register("country")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="latitude">Latitude</Label>
          <Input
            id="latitude"
            type="number"
            step="any"
            {...form.register("latitude")}
            placeholder="34.1526"
          />
          {form.formState.errors.latitude && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.latitude.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="longitude">Longitude</Label>
          <Input
            id="longitude"
            type="number"
            step="any"
            {...form.register("longitude")}
            placeholder="77.5771"
          />
          {form.formState.errors.longitude && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.longitude.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="url">Website</Label>
        <Input id="url" {...form.register("url")} placeholder="https://…" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="personal_rating">Your rating</Label>
          <Select id="personal_rating" {...form.register("personal_rating")}>
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} / 5
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="price_range">Price range</Label>
          <Select id="price_range" {...form.register("price_range")}>
            <option value="">Not set</option>
            {["1", "2", "3", "4"].map((n) => (
              <option key={n} value={n}>
                {PRICE_RANGE_LABELS[n]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="opening_hours_text">Opening hours</Label>
        <Input
          id="opening_hours_text"
          {...form.register("opening_hours_text")}
          placeholder="Daily 9am–6pm"
        />
      </div>

      <div>
        <Label htmlFor="source_url">Source</Label>
        <Input
          id="source_url"
          {...form.register("source_url")}
          placeholder="Where this idea came from (optional link)"
        />
      </div>

      <div>
        <Label htmlFor="tags">Tags</Label>
        <Controller
          control={form.control}
          name="tags"
          render={({ field }) => (
            <Input
              id="tags"
              value={(field.value ?? []).join(", ")}
              onChange={(e) =>
                field.onChange(
                  e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                )
              }
              placeholder="viewpoint, free, local favorite"
            />
          )}
        />
        <p className="text-muted-foreground mt-1 text-xs">Comma-separated.</p>
      </div>

      <label className="text-foreground flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" {...form.register("must_try")} />
        Mark as must-try
      </label>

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
          to="/explore"
          className="text-muted-foreground hover:text-foreground text-sm font-medium"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
