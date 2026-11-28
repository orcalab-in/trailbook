export const BOOKING_CATEGORIES = [
  "flight",
  "train",
  "bus",
  "ferry",
  "hotel",
  "activity",
  "rental_vehicle",
  "transfer",
  "insurance",
  "visa",
  "other",
] as const;
export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

export const BOOKING_CATEGORY_LABELS: Record<BookingCategory, string> = {
  flight: "Flight",
  train: "Train",
  bus: "Bus",
  ferry: "Ferry",
  hotel: "Hotel",
  activity: "Activity",
  rental_vehicle: "Rental vehicle",
  transfer: "Transfer",
  insurance: "Insurance",
  visa: "Visa",
  other: "Other",
};

export const BOOKING_STATUSES = [
  "researching",
  "reserved",
  "confirmed",
  "cancelled",
  "refunded",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  researching: "Researching",
  reserved: "Reserved",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

// Spec 7.10 doesn't enumerate a payment-status domain the way it does
// for booking status — this is our own reasonable definition.
export const BOOKING_PAYMENT_STATUSES = [
  "unpaid",
  "partially_paid",
  "paid",
  "refunded",
] as const;
export type BookingPaymentStatus = (typeof BOOKING_PAYMENT_STATUSES)[number];

export const BOOKING_PAYMENT_STATUS_LABELS: Record<BookingPaymentStatus, string> = {
  unpaid: "Unpaid",
  partially_paid: "Partially paid",
  paid: "Paid",
  refunded: "Refunded",
};
