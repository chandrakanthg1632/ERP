export type Party = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  created_at: string; // ISO timestamp
};

export type PartyKind = "customers" | "suppliers";

export type Product = {
  id: number;
  sku: string;
  name: string;
  category: string | null;
  unit: string;
  cost_price: number;
  sale_price: number;
  stock_qty: number;
  reorder_level: number;
  supplier_id: number | null;
};

export const SALES_STATUSES = ["confirmed", "shipped", "delivered", "cancelled"] as const;
export type SalesStatus = (typeof SALES_STATUSES)[number];

export const PURCHASE_STATUSES = ["ordered", "received", "cancelled"] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

export type OrderKind = "sales" | "purchase";

export type OrderItem = {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type Order = {
  id: number;
  order_no: string;
  party_id: number; // customer for sales, supplier for purchase
  order_date: string; // YYYY-MM-DD
  status: SalesStatus | PurchaseStatus;
  total: number;
  notes: string | null;
  created_at: string;
  items: OrderItem[];
};

export type StockMovement = {
  id: number;
  product_id: number;
  quantity: number; // signed
  reason: "opening" | "sale" | "sale_cancel" | "purchase" | "adjustment" | "production_in" | "production_out";
  reference: string | null;
  note: string | null;
  created_at: string;
};

// ---------- Finance ----------

/** receivable = invoice to a customer (from a sales order); payable = bill from a supplier (from a purchase order). */
export type InvoiceKind = "receivable" | "payable";

export type Invoice = {
  id: number;
  kind: InvoiceKind;
  invoice_no: string;
  party_id: number;
  order_id: number;
  issue_date: string; // YYYY-MM-DD
  due_date: string; // YYYY-MM-DD
  subtotal: number;
  tax_rate: number; // percent
  tax: number;
  total: number;
  notes: string | null;
  voided: boolean;
  created_at: string;
};

export const PAYMENT_METHODS = ["bank", "cash", "card", "cheque"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type Payment = {
  id: number;
  invoice_id: number;
  date: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  created_at: string;
};

export const EXPENSE_CATEGORIES = ["Rent", "Utilities", "Salaries", "Transport", "Marketing", "Software", "Office", "Other"] as const;

export type Expense = {
  id: number;
  date: string; // YYYY-MM-DD
  category: string;
  description: string;
  amount: number;
  method: PaymentMethod;
  created_at: string;
};

// ---------- CRM ----------

export const LEAD_STAGES = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];
export const LEAD_SOURCES = ["Website", "Referral", "Trade show", "Cold call", "Email campaign", "Other"] as const;

export type Lead = {
  id: number;
  name: string; // contact person
  company: string;
  email: string | null;
  phone: string | null;
  source: string;
  stage: LeadStage;
  value: number; // estimated deal value
  owner: string | null;
  next_follow_up: string | null; // YYYY-MM-DD
  notes: string | null;
  customer_id: number | null; // set when converted
  created_at: string;
};

export const ACTIVITY_TYPES = ["call", "email", "meeting", "note"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export type Activity = {
  id: number;
  lead_id: number;
  type: ActivityType;
  date: string; // YYYY-MM-DD
  summary: string;
  created_at: string;
};

// ---------- HR & Payroll ----------

export const DEPARTMENTS = ["Management", "Sales", "Operations", "Warehouse", "Finance", "Production"] as const;

export type Employee = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  department: string;
  job_title: string;
  join_date: string; // YYYY-MM-DD
  salary: number; // monthly gross
  active: boolean;
  created_at: string;
};

export const LEAVE_TYPES = ["Annual", "Sick", "Unpaid", "Other"] as const;
export const LEAVE_STATUSES = ["pending", "approved", "rejected"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export type LeaveRequest = {
  id: number;
  employee_id: number;
  type: string;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  reason: string | null;
  status: LeaveStatus;
  created_at: string;
};

export type Payslip = { employee_id: number; gross: number; tax: number; net: number };

export type PayrollRun = {
  id: number;
  period: string; // YYYY-MM
  tax_rate: number; // percent withheld
  status: "draft" | "paid";
  paid_date: string | null;
  expense_id: number | null; // finance expense recorded when paid
  payslips: Payslip[];
  created_at: string;
};

// ---------- Manufacturing ----------

export type BomLine = { product_id: number; quantity: number };

export type Bom = {
  id: number;
  name: string;
  product_id: number; // finished product
  output_qty: number; // units produced per batch
  lines: BomLine[]; // components per batch
  created_at: string;
};

export const WORK_ORDER_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export type WorkOrder = {
  id: number;
  wo_no: string;
  bom_id: number;
  batches: number;
  status: WorkOrderStatus;
  due_date: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
};

// ---------- Warehouse ----------

export type Location = {
  id: number;
  code: string;
  name: string;
  address: string | null;
  is_main: boolean; // main location holds whatever stock isn't assigned elsewhere
};

/** Stock held at a non-main location. Main location stock = product total - sum of these. */
export type LocationStock = { location_id: number; product_id: number; quantity: number };

export type Transfer = {
  id: number;
  product_id: number;
  from_id: number;
  to_id: number;
  quantity: number;
  note: string | null;
  created_at: string;
};

// ---------- Projects ----------

export const PROJECT_STATUSES = ["active", "on_hold", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const TASK_STATUSES = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type Project = {
  id: number;
  name: string;
  customer_id: number | null;
  start_date: string;
  due_date: string | null;
  budget: number;
  status: ProjectStatus;
  description: string | null;
  created_at: string;
};

export type Task = {
  id: number;
  project_id: number;
  title: string;
  assignee_id: number | null; // employee
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
};

export type TimeEntry = {
  id: number;
  project_id: number;
  employee_id: number;
  date: string;
  hours: number;
  note: string | null;
  created_at: string;
};

// ---------- Settings & users ----------

export type CompanySettings = {
  company_name: string;
  address: string | null;
  email: string | null;
  phone: string | null;
  tax_id: string | null;
  default_tax_rate: number; // percent, used for new invoices
  payment_terms_days: number; // used for invoice due dates
};

export const USER_ROLES = ["admin", "manager", "staff"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type AppUser = {
  id: number;
  name: string;
  username: string;
  email: string | null;
  role: UserRole;
  active: boolean;
  created_at: string;
};

export type ErpState = {
  customers: Party[];
  suppliers: Party[];
  products: Product[];
  salesOrders: Order[];
  purchaseOrders: Order[];
  movements: StockMovement[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  leads: Lead[];
  activities: Activity[];
  employees: Employee[];
  leaves: LeaveRequest[];
  payrollRuns: PayrollRun[];
  boms: Bom[];
  workOrders: WorkOrder[];
  locations: Location[];
  locationStock: LocationStock[];
  transfers: Transfer[];
  projects: Project[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  settings: CompanySettings;
  users: AppUser[];
};

/** State returned by form actions (used with useActionState). */
export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  ok?: boolean;
  /** Where to navigate after a successful save. */
  href?: string;
};
