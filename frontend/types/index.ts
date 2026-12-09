// ─── Kids ────────────────────────────────────────────────────────────────────

export interface KidProfile {
  id: string;
  family_id: string;
  member_id: string | null;
  name: string;
  gender: string;
  birth_date: string;
  avatar_url: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface GrowthRecord {
  id: string;
  kid_id: string;
  date: string;
  height_cm: number | null;
  weight_kg: number | null;
  head_circumference_cm: number | null;
  notes: string;
  created_at: string;
}

export type VaccineStatus = "scheduled" | "given" | "overdue";

export interface VaccineRecord {
  id: string;
  kid_id: string;
  vaccine_name: string;
  scheduled_date: string;
  given_date: string | null;
  given_by: string;
  notes: string;
  status: VaccineStatus;
  created_at: string;
}

export interface Milestone {
  id: string;
  kid_id: string;
  title: string;
  category: string;
  achieved_at: string | null;
  notes: string;
  is_achieved: boolean;
  created_at: string;
}

export interface HealthRecord {
  id: string;
  kid_id: string;
  type: string;
  description: string;
  date: string;
  doctor: string;
  medication: string;
  notes: string;
  created_at: string;
}

// ─── Documents ────────────────────────────────────────────────────────────────

export interface Document {
  file_name: string;
  content_type: string;
  storage_delete_pending: boolean;
  id: string;
  title: string;
  type: string;
  file_size: number;
  is_encrypted: boolean;
  tags: string;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}

export interface ApiListResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  message: string;
}

export interface ApiError {
  message: string;
  code?: string;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthTokens {
  access_token: string;
}

// ─── Family ──────────────────────────────────────────────────────────────────

export type MemberRole = "admin" | "member" | "child" | "view_only";
export type AuthProvider = "email" | "google" | "both";

export interface Family {
  id: string;
  name: string;
  invite_code?: string;
  invite_expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  name: string;
  email: string;
  role: MemberRole;
  avatar_url: string | null;
  color: string;
  birth_date: string | null;
  auth_provider: AuthProvider;
  google_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthUser extends FamilyMember {
  family: Family | null;
}

// ─── Events ──────────────────────────────────────────────────────────────────

export type EventType =
  "general" | "school" | "medical" | "birthday" | "vacation";

export interface CalendarEvent {
  source?: string;
  source_id?: string;
  source_url?: string;
  source_status?: string;
  read_only?: boolean;
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  description: string;
  start_at: string;
  end_at: string;
  is_all_day: boolean;
  type: EventType;
  color: string;
  is_recurring: boolean;
  recurrence_rule: string | null;
  reminder_minutes: number;
  created_at: string;
  updated_at: string;
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

export type TaskStatus = "pending" | "in_progress" | "done";

export interface Task {
  completed_at?: string | null;
  id: string;
  family_id: string;
  assigned_to: string | null;
  created_by: string;
  title: string;
  description: string;
  points: number;
  status: TaskStatus;
  due_date: string | null;
  is_recurring: boolean;
  recurrence_rule: string | null;
  /** Diselesaikan anak, menunggu dicek orang tua (poin belum dihitung). */
  needs_approval?: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Bills (Tagihan Rutin) ───────────────────────────────────────────────────

export type BillCycle = "monthly" | "yearly";

export interface BillPayment {
  id: string;
  bill_id: string;
  due_date: string;
  paid_date: string;
  amount: number;
  expense_id: string | null;
  paid_by: string;
  payer_name?: string;
  note: string;
  created_at: string;
}

export interface Bill {
  id: string;
  family_id: string;
  created_by: string;
  name: string;
  category: string;
  amount: number;
  cycle: BillCycle;
  due_day: number;
  next_due_date: string;
  reminder_days: number;
  payer_id: string | null;
  notes: string;
  is_active: boolean;
  last_payment: BillPayment | null;
  /** Total pembayaran dengan tanggal bayar di bulan berjalan. */
  paid_this_month?: number;
  paid_this_month_count?: number;
  created_at: string;
  updated_at: string;
}

// ─── Financial Goals ─────────────────────────────────────────────────────────

export interface FinancialGoal {
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  notes: string;
  is_achieved: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinancialGoalEntry {
  id: string;
  goal_id: string;
  actor_id: string | null;
  actor_name: string;
  amount: number;
  balance_after: number;
  kind: "opening" | "deposit" | "adjustment";
  note: string;
  created_at: string;
}

// ─── Memories ────────────────────────────────────────────────────────────────

export interface MemoryPhoto {
  upload_pending?: boolean;
  id: string;
  memory_id: string;
  storage_delete_pending?: boolean;
  caption: string;
  order: number;
  url: string; // presigned / public URL — diisi oleh backend
  created_at: string;
  updated_at: string;
}

export interface Memory {
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  content: string;
  date: string;
  is_favorite: boolean;
  storage_delete_pending?: boolean;
  photos: MemoryPhoto[];
  created_at: string;
  updated_at: string;
}

// ─── Budget ───────────────────────────────────────────────────────────────────

export interface Expense {
  id: string;
  family_id: string;
  created_by: string;
  amount: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  receipt_url: string;
  /** Terisi bila pengeluaran dicatat dari pembayaran tagihan. */
  bill_id?: string | null;
  bill_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Income {
  id: string;
  family_id: string;
  created_by: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  family_id: string;
  category: string;
  amount: number;
  period: string;
  month: number;
  year: number;
  created_at: string;
  updated_at: string;
}

export interface ShoppingItem {
  expense_id?: string | null;
  id: string;
  family_id: string;
  added_by: string;
  name: string;
  quantity: string;
  unit: string;
  category: string;
  is_checked: boolean;
  checked_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategorySummary {
  category: string;
  total: number;
  count: number;
}

export interface MonthSummary {
  month: number;
  total: number;
}

export interface BudgetSummary {
  by_category: CategorySummary[];
  by_month: MonthSummary[];
  total: number;
}

// ─── WebSocket ───────────────────────────────────────────────────────────────

export interface WsMessage<T = unknown> {
  type: string;
  family_id: string;
  payload: T;
}

// ─── Meal Plan ────────────────────────────────────────────────────────────────

export type MealType = "breakfast" | "lunch" | "dinner";

export interface MealPlan {
  id: string;
  family_id: string;
  created_by: string;
  date: string; // YYYY-MM-DD
  meal_type: MealType;
  name: string;
  notes: string;
  recipe_url: string;
  created_at: string;
  updated_at: string;
}

// ─── Trips / Vacation Planner ─────────────────────────────────────────────────

export type TripStatus = "planning" | "ongoing" | "completed" | "cancelled";

export interface TripItineraryBudget {
  id: string;
  itinerary_id: string;
  label: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface TripItinerary {
  id: string;
  trip_id: string;
  day_number: number;
  date: string | null;
  time_start: string;
  time_end: string;
  title: string;
  location: string;
  location_url: string;
  notes: string;
  sort_order: number;
  budget_items?: TripItineraryBudget[];
  created_at: string;
  updated_at: string;
}

export interface TripPackingItem {
  id: string;
  trip_id: string;
  item_name: string;
  category: string;
  assigned_to: string | null;
  is_packed: boolean;
  packed_by: string | null;
  assignee?: FamilyMember;
  packer?: FamilyMember;
  created_at: string;
  updated_at: string;
}

export interface TripExpenseSplit {
  id: string;
  expense_id: string;
  member_id: string;
  amount: number;
  is_settled: boolean;
  member?: FamilyMember;
  created_at: string;
  updated_at: string;
}

export interface TripExpense {
  id: string;
  trip_id: string;
  family_id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  paid_by?: string | null;
  notes: string;
  split_type: "all" | "custom" | "none";
  payer?: FamilyMember;
  splits?: TripExpenseSplit[];
  created_at: string;
  updated_at: string;
}

export interface TripDocument {
  id: string;
  trip_id: string;
  family_id: string;
  uploaded_by: string;
  title: string;
  doc_type: "ticket" | "hotel" | "insurance" | "visa" | "other";
  file_path: string;
  file_name: string;
  file_size: number;
  file_type: string;
  notes: string;
  uploader?: FamilyMember;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  cover_image_url: string;
  budget_estimate: number;
  status: TripStatus;
  notes: string;
  creator?: FamilyMember;
  members?: FamilyMember[];
  itineraries?: TripItinerary[];
  packing_items?: TripPackingItem[];
  expenses?: TripExpense[];
  documents?: TripDocument[];
  created_at: string;
  updated_at: string;
}

export interface CreateTripPayload {
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  cover_image_url?: string;
  budget_estimate?: number;
  status?: TripStatus;
  notes?: string;
  member_ids?: string[];
}

export interface UpdateTripPayload {
  title?: string;
  destination?: string;
  start_date?: string;
  end_date?: string;
  cover_image_url?: string;
  budget_estimate?: number;
  status?: TripStatus;
  notes?: string;
  member_ids?: string[];
}

export interface CreateItineraryPayload {
  budget_items?: { id?: string; label: string; amount: number }[];
  day_number: number;
  date?: string | null;
  time_start?: string;
  time_end?: string;
  title: string;
  location?: string;
  location_url?: string;
  notes?: string;
  sort_order?: number;
}

export interface CreateItineraryBudgetPayload {
  label: string;
  amount: number;
}

export interface CreatePackingItemPayload {
  item_name: string;
  category?: string;
  assigned_to?: string | null;
}

export interface CreateTripExpensePayload {
  title: string;
  amount: number;
  category?: string;
  date?: string;
  paid_by?: string | null;
  notes?: string;
  split_type?: "all" | "custom" | "none";
  splits?: Array<{
    member_id: string;
    amount: number;
    is_settled?: boolean;
  }>;
}

export interface CreateMealPlanPayload {
  date: string;
  meal_type: MealType;
  name: string;
  notes?: string;
  recipe_url?: string;
}

export interface UpdateMealPlanPayload {
  date?: string;
  meal_type?: MealType;
  name: string;
  notes?: string;
  recipe_url?: string;
}

// ─── Ibadah ──────────────────────────────────────────────────────────────────

export type PrayerName = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";
export type ScheduleTimeName =
  | "imsak"
  | "subuh"
  | "terbit"
  | "dhuha"
  | "dzuhur"
  | "ashar"
  | "maghrib"
  | "isya";
export type IbadahTimezone = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

export interface IbadahSettings {
  configured: boolean;
  city: string;
  latitude: number;
  longitude: number;
  timezone: IbadahTimezone;
  zone_label: string;
  hijri_offset: number;
  adjustments: Record<PrayerName, number>;
  prayer_reminder: boolean;
  prayer_lead_minutes: number;
  dzikir_reminder: boolean;
  fasting_reminder: boolean;
  friday_reminder: boolean;
  qibla: number;
  today: string;
}

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  label: string;
}

export interface PrayerScheduleDay {
  date: string;
  hijri: HijriDate;
  times: Record<ScheduleTimeName, string>;
  fasting: { name: string; wajib: boolean } | null;
}

export interface IslamicDay {
  date: string;
  name: string;
  hijri: string;
  note?: string;
}

export interface IbadahLog {
  id?: string;
  family_id?: string;
  member_id: string;
  date: string;
  subuh: boolean;
  dzuhur: boolean;
  ashar: boolean;
  maghrib: boolean;
  isya: boolean;
  tahajud: boolean;
  dhuha: boolean;
  dzikir_pagi: boolean;
  dzikir_petang: boolean;
  puasa: boolean;
  sedekah: boolean;
  tilawah_pages: number;
}

export type IbadahLogPatch = Partial<Omit<IbadahLog, "id" | "family_id" | "member_id" | "date">>;
