import type {
  Activity,
  AppUser,
  Bom,
  CompanySettings,
  Employee,
  ErpState,
  Lead,
  LeaveRequest,
  Location,
  LocationStock,
  PayrollRun,
  Project,
  Task,
  TimeEntry,
  Transfer,
  WorkOrder,
} from "./types";

const DAY = 86_400_000;
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY);
const iso = (daysAgo: number) => at(daysAgo).toISOString();
const date = (daysAgo: number) => iso(daysAgo).slice(0, 10);

export const DEFAULT_SETTINGS: CompanySettings = {
  company_name: "ERP Demo Co.",
  address: "200 Commerce Way, Springfield",
  email: "hello@erpsuite.example",
  phone: "+1 555 0100",
  tax_id: "TAX-0042-7781",
  default_tax_rate: 10,
  payment_terms_days: 30,
};

/** Demo data for CRM, HR, manufacturing, warehouse, projects and settings. Links only to records that exist in `s`. */
export function createModuleSeed(s: Pick<ErpState, "products" | "customers">) {
  const hasCustomer = (id: number) => s.customers.some((c) => c.id === id);
  const product = (id: number) => s.products.find((p) => p.id === id);

  // ----- CRM -----
  const leadRows: [string, string, string, Lead["stage"], number, string | null, number | null, number][] = [
    ["Hannah Cole", "Brightside Cafés", "Website", "new", 2400, "Mei Lin", -2, 3],
    ["Oscar Diaz", "Diaz Hardware", "Referral", "contacted", 5200, "Daniel Okafor", -1, 9],
    ["Fatima Noor", "Noor Logistics", "Trade show", "qualified", 12800, "Mei Lin", -4, 16],
    ["Ben Walsh", "Walsh & Sons Builders", "Cold call", "proposal", 9600, "Daniel Okafor", 1, 25],
    ["Yuki Tanaka", "Sakura Stationers", "Email campaign", "proposal", 4100, "Mei Lin", -6, 21],
    ["Grace Liu", "Globex Corporation", "Referral", "won", 7300, "Mei Lin", null, 40],
    ["Pete Novak", "Novak Print Shop", "Website", "lost", 1800, "Daniel Okafor", null, 33],
    ["Lena Fischer", "Fischer Packaging", "Trade show", "new", 3300, null, 0, 1],
  ];
  const leads: Lead[] = leadRows.map(([name, company, source, stage, value, owner, followIn, ago], i) => ({
    id: i + 1,
    name,
    company,
    email: `${name.split(" ")[0].toLowerCase()}@${company.split(" ")[0].toLowerCase()}.example`,
    phone: `+1 555 03${String(i + 10)}`,
    source,
    stage,
    value,
    owner,
    next_follow_up: followIn === null ? null : date(-followIn),
    notes: null,
    customer_id: stage === "won" && hasCustomer(3) ? 3 : null,
    created_at: iso(ago),
  }));
  const activities: Activity[] = [
    [2, "call", 7, "Intro call. Interested in bulk fasteners; send price list."],
    [3, "meeting", 12, "Met at the logistics expo. Needs packaging for 3 depots."],
    [3, "email", 5, "Sent volume pricing and samples schedule."],
    [4, "email", 18, "Quote Q-118 sent for brackets and bolts."],
    [4, "call", 3, "Follow-up: comparing with one other supplier, decision next week."],
    [5, "email", 9, "Proposal sent for office supply contract."],
    [6, "meeting", 30, "Contract signed. Converted to customer."],
    [7, "call", 28, "Chose a local supplier on price."],
  ].map(([lead_id, type, ago, summary], i) => ({
    id: i + 1,
    lead_id: lead_id as number,
    type: type as Activity["type"],
    date: date(ago as number),
    summary: summary as string,
    created_at: iso(ago as number),
  }));

  // ----- HR -----
  const staff: [string, string, string, number, number, boolean][] = [
    ["Priya Sharma", "Management", "General Manager", 6200, 900, true],
    ["Daniel Okafor", "Sales", "Sales Executive", 3800, 400, true],
    ["Mei Lin", "Sales", "Account Manager", 4100, 610, true],
    ["Carlos Rivera", "Warehouse", "Warehouse Supervisor", 3300, 720, true],
    ["Aisha Khan", "Finance", "Accountant", 4300, 300, true],
    ["Tom Becker", "Production", "Production Lead", 3600, 520, true],
    ["Sara Novak", "Operations", "Operations Coordinator", 3200, 150, true],
    ["Liam Ford", "Warehouse", "Picker", 2600, 800, false],
  ];
  const employees: Employee[] = staff.map(([name, department, job_title, salary, joined, active], i) => ({
    id: i + 1,
    name,
    email: `${name.split(" ")[0].toLowerCase()}@erpsuite.example`,
    phone: `+1 555 04${String(i + 10)}`,
    department,
    job_title,
    join_date: date(joined),
    salary,
    active,
    created_at: iso(joined),
  }));
  const leaves: LeaveRequest[] = [
    { id: 1, employee_id: 3, type: "Annual", from: date(40), to: date(36), reason: "Family trip", status: "approved", created_at: iso(55) },
    { id: 2, employee_id: 4, type: "Sick", from: date(12), to: date(11), reason: null, status: "approved", created_at: iso(12) },
    { id: 3, employee_id: 2, type: "Annual", from: date(-6), to: date(-10), reason: "Holiday", status: "pending", created_at: iso(2) },
    { id: 4, employee_id: 6, type: "Unpaid", from: date(-3), to: date(-3), reason: "Personal errand", status: "rejected", created_at: iso(5) },
  ];
  const lastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
  const period = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;
  const payrollRuns: PayrollRun[] = [
    {
      id: 1,
      period,
      tax_rate: 12,
      status: "draft",
      paid_date: null,
      expense_id: null,
      payslips: employees
        .filter((e) => e.active)
        .map((e) => {
          const tax = Math.round(e.salary * 12) / 100;
          return { employee_id: e.id, gross: e.salary, tax, net: Math.round((e.salary - tax) * 100) / 100 };
        }),
      created_at: iso(1),
    },
  ];

  // ----- Manufacturing (only if the kit and its parts exist) -----
  const boms: Bom[] =
    product(7) && product(1) && product(3)
      ? [{ id: 1, name: "Shelf Bracket Kit", product_id: 7, output_qty: 1, lines: [{ product_id: 1, quantity: 4 }, { product_id: 3, quantity: 1 }], created_at: iso(50) }]
      : [];
  const workOrders: WorkOrder[] = boms.length
    ? [
        { id: 1, wo_no: "WO-00001", bom_id: 1, batches: 20, status: "planned", due_date: date(-7), notes: "For Acme fit-out project", completed_at: null, created_at: iso(3) },
        { id: 2, wo_no: "WO-00002", bom_id: 1, batches: 10, status: "in_progress", due_date: date(-2), notes: null, completed_at: null, created_at: iso(6) },
      ]
    : [];

  // ----- Warehouse -----
  const locations: Location[] = [
    { id: 1, code: "MAIN", name: "Main warehouse", address: "5 Industrial Estate, Springfield", is_main: true },
    { id: 2, code: "SHOP", name: "Shop floor", address: "200 Commerce Way, Springfield", is_main: false },
    { id: 3, code: "OVR", name: "Overflow store", address: "Unit 9, Riverside Park", is_main: false },
  ];
  const allocations: [number, number, number, number][] = [
    // location, product, qty, days ago
    [2, 5, 40, 20],
    [2, 6, 20, 20],
    [3, 3, 300, 30],
    [3, 1, 100, 14],
  ];
  const locationStock: LocationStock[] = [];
  const transfers: Transfer[] = [];
  for (const [location_id, product_id, qty, ago] of allocations) {
    const p = product(product_id);
    const quantity = Math.min(qty, p?.stock_qty ?? 0);
    if (quantity <= 0) continue;
    locationStock.push({ location_id, product_id, quantity });
    transfers.push({ id: transfers.length + 1, product_id, from_id: 1, to_id: location_id, quantity, note: "Initial allocation", created_at: iso(ago) });
  }

  // ----- Projects -----
  const projects: Project[] = [
    { id: 1, name: "Acme store fit-out", customer_id: hasCustomer(1) ? 1 : null, start_date: date(30), due_date: date(-20), budget: 12000, status: "active", description: "Supply and install shelving for two Acme branches.", created_at: iso(30) },
    { id: 2, name: "Warehouse racking upgrade", customer_id: null, start_date: date(15), due_date: date(-45), budget: 5000, status: "active", description: "Internal: new pallet racking in the main warehouse.", created_at: iso(15) },
    { id: 3, name: "Initech onboarding", customer_id: hasCustomer(4) ? 4 : null, start_date: date(70), due_date: date(40), budget: 2500, status: "completed", description: "Set up recurring office-supply deliveries.", created_at: iso(70) },
  ];
  const taskRows: [number, string, number | null, Task["status"], number | null][] = [
    [1, "Site survey at both branches", 4, "done", 22],
    [1, "Confirm shelving layout with client", 3, "done", 15],
    [1, "Manufacture 30 bracket kits", 6, "doing", -7],
    [1, "Install branch 1", 4, "todo", -14],
    [1, "Install branch 2", 4, "todo", -20],
    [2, "Get racking quotes", 7, "done", 8],
    [2, "Clear aisle B", 8, "todo", -10],
    [2, "Install racking", 4, "todo", -40],
    [3, "Agree delivery schedule", 2, "done", 60],
    [3, "First delivery", 4, "done", 45],
  ];
  const tasks: Task[] = taskRows.map(([project_id, title, assignee_id, status, dueAgo], i) => ({
    id: i + 1,
    project_id,
    title,
    assignee_id,
    status,
    due_date: dueAgo === null ? null : date(dueAgo),
    created_at: iso(30),
  }));
  const timeEntries: TimeEntry[] = [
    [1, 4, 22, 6, "Survey branch 1 and 2"],
    [1, 3, 15, 2.5, "Layout review call"],
    [1, 6, 4, 7, "Kit production"],
    [1, 6, 3, 6.5, "Kit production"],
    [2, 7, 8, 3, "Collected three quotes"],
    [3, 2, 60, 2, "Schedule meeting"],
    [3, 4, 45, 5, "Delivery run"],
  ].map(([project_id, employee_id, ago, hours, note], i) => ({
    id: i + 1,
    project_id: project_id as number,
    employee_id: employee_id as number,
    date: date(ago as number),
    hours: hours as number,
    note: note as string,
    created_at: iso(ago as number),
  }));

  // ----- Users -----
  const users: AppUser[] = [
    { id: 1, name: "Demo User", username: "user", email: "user@erpsuite.example", role: "admin", active: true, created_at: iso(90) },
    { id: 2, name: "Mei Lin", username: "mei", email: "mei@erpsuite.example", role: "manager", active: true, created_at: iso(60) },
    { id: 3, name: "Carlos Rivera", username: "carlos", email: "carlos@erpsuite.example", role: "staff", active: true, created_at: iso(60) },
  ];

  return {
    leads,
    activities,
    employees,
    leaves,
    payrollRuns,
    boms,
    workOrders,
    locations,
    locationStock,
    transfers,
    projects,
    tasks,
    timeEntries,
    settings: DEFAULT_SETTINGS,
    users,
  };
}
