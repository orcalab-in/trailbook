// Shared by budget_allocations and expenses, so an allocation's category
// lines up with the expenses it's meant to track. PROJECT_SPEC.md 7.11's
// suggested categories, plus "other".
export const EXPENSE_CATEGORIES = [
  "flights",
  "accommodation",
  "transport",
  "food",
  "activities",
  "gear",
  "shopping",
  "insurance",
  "visa",
  "connectivity",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  flights: "Flights",
  accommodation: "Accommodation",
  transport: "Transport",
  food: "Food",
  activities: "Activities",
  gear: "Gear",
  shopping: "Shopping",
  insurance: "Insurance",
  visa: "Visa",
  connectivity: "Connectivity",
  other: "Other",
};

export const PAYMENT_METHODS = ["cash", "card", "wallet", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  card: "Credit/debit card",
  wallet: "Wallet",
  other: "Other",
};

export const EXPENSE_STATUSES = ["actual", "planned", "reimbursable", "void"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  actual: "Actual",
  planned: "Planned",
  reimbursable: "Reimbursable",
  void: "Void",
};
