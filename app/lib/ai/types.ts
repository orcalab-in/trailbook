import type { ChecklistCategory } from "~/features/checklist/checklist-category";
import type { ExpenseCategory } from "~/features/budget/expense-category";
import type { LocationCategory } from "~/features/shared/location-category";

/** A draft the assistant proposed, previewed by the user before any
 * write happens (spec section 11: "Any writes should be previewed,
 * then confirmed by the user") — never written by the AI tool call
 * itself. See DECISIONS.md M9-02. */
export type AssistantDraft =
  | {
      type: "itinerary_items";
      tripId: string;
      tripName: string;
      items: {
        day: string | null;
        title: string;
        description: string | null;
        category: LocationCategory;
        start_time: string | null;
        end_time: string | null;
        location_text: string | null;
        cost_estimate: number | null;
        cost_currency: string | null;
      }[];
    }
  | {
      type: "checklist_items";
      tripId: string;
      tripName: string;
      items: {
        title: string;
        description: string | null;
        category: ChecklistCategory;
        due_date: string | null;
        notes: string | null;
      }[];
    }
  | {
      type: "budget_allocations";
      tripId: string;
      tripName: string;
      allocations: Partial<Record<ExpenseCategory, number>>;
    };

export interface AssistantTurnResult {
  reply: string;
  drafts: AssistantDraft[];
}
