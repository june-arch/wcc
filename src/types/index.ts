// src/types/index.ts
export type BookingWithRelations = {
  id: string;
  clientName: string;
  hashtag: string | null;
  location: string | null;
  startDate: Date | string;
  endDate: Date | string | null;
  status: string;
  notes: string | null;
  isConfirmed: boolean;
  transport: number;
  discount: number;
  pricePackageId: string | null;
  pricePackage: PricePackage | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  payments: Payment[];
  bookingAddOns?: BookingAddOn[];
  bookingEventTypes?: BookingEventType[];
  bookingDates?: { id?: string; date: Date | string }[];
  createdBy?: { name: string; email: string } | null;
};

export type Payment = {
  id: string;
  bookingId: string;
  amount: number;
  note: string | null;
  receiptNumber: string | null;
  paidAt: Date | string;
};

export type CalendarDay = {
  date: Date;
  bookings: BookingWithRelations[];
  isCurrentMonth: boolean;
  isToday: boolean;
};

export type ViewMode = "list" | "calendar";
export type FilterStatus = "ALL" | "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type EventType = {
  id: string;
  name: string;
  label: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type PricePackage = {
  id: string;
  name: string;
  price: number;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  packageEventTypes?: PackageEventType[];
};

export type PackageEventType = {
  id: string;
  pricePackageId: string;
  eventTypeId: string;
  eventType: EventType;
  createdAt: Date | string;
};

export type BookingEventType = {
  id: string;
  bookingId: string;
  eventTypeId: string;
  eventType: EventType;
  createdAt: Date | string;
};

export type AddOn = {
  id: string;
  name: string;
  price: number;
  description: string | null;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type BookingAddOn = {
  id: string;
  bookingId: string;
  addOnId: string | null;
  customName?: string | null;
  price: number;
  addOn: AddOn | null;
};

export type BookingAddOnSelection = {
  id: string;
  name: string;
  price: number;
  addOnId: string | null;
  isCustom?: boolean;
};

// ─── Acrylic types ───────────────────────────────────────────────────────────

export type PanelType = {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type AcrylicPayment = {
  id: string;
  acrylicOrderId: string;
  amount: number;
  note: string | null;
  paidAt: Date | string;
};

export type AcrylicOrderWithRelations = {
  id: string;
  clientName: string;
  acrylicText: string;
  address: string;
  eventDate: Date | string;
  eventTime: string | null;
  panelTypes: string[];
  totalPrice: number;
  status: string;
  notes: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdById: string | null;
  createdBy?: { name: string; email: string } | null;
  payments: AcrylicPayment[];
};

// ─── Expense & Employee types ─────────────────────────────────────────────────

export type ExpenseCategory = "SALARY" | "FUEL" | "OTHER";

export type Employee = {
  id: string;
  name: string;
  position: string | null;
  phone: string | null;
  salary: number | null;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type Expense = {
  id: string;
  date: Date | string;
  workOrders: string[];
  amount: number;
  category: ExpenseCategory;
  employeeId: string | null;
  employee: Employee | null;
  note: string | null;
  receiptNumber?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type AvailableOrder = {
  id: string;
  clientName: string;
  label: string;
  type: "wcc" | "acrylic";
  date: number; // timestamp event (untuk sort terbaru → terlama)
};

export const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  SALARY: "Gaji Karyawan",
  FUEL: "Bensin Mobil",
  OTHER: "Lainnya",
};
