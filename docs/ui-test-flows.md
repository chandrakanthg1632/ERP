# ERP: UI test flows

Manual end-to-end test flows, from sign-in through every module.

## Before you start

1. Run the app with `npm run dev` and open http://localhost:3000, or open the hosted website.
2. Use a fresh browser profile or private window, so you start from the demo data.
3. To return to clean demo data at any time: **Settings → Data → Reset demo data**.
4. Demo login: username **`user`**, password **`user`**.

Notes:
- There is no database: all data, including the sign-in, is stored in the browser's localStorage. Another browser, device or profile has its own separate copy.
- Record pages use the address form `/sales-orders/view/?id=5`.
- Dates in the demo data are relative to today, so dates shown on screen differ from day to day.
- "✅" marks the expected result to check.

---

## 1. Home page and sign-in

| ID | Steps | Expected result |
|---|---|---|
| A1 | Open `/` while signed out. | ✅ Home page with headline, **Get started**, **Learn more** and the 3D image. No module names are visible on the image. |
| A2 | Hover over the delivery truck in the 3D image. | ✅ The tile lifts, gets an indigo outline, and shows "SALES · New sales order →". Only that one label shows. |
| A3 | Press Tab until a 3D module is focused. | ✅ The focused module shows its label, same as hover. |
| A4 | Click the coins (Finance) tile while signed out. | ✅ Goes to the login page (the address bar includes `next=` pointing at the New invoice page). |
| A5 | Sign in with `user` / `wrong`. | ✅ Error "Invalid username or password." Username stays filled in. |
| A6 | Submit with empty fields. | ✅ Browser asks for the required fields; nothing is sent. |
| A7 | Sign in with `user` / `user` (still on the URL from A4). | ✅ Lands on **New invoice** (the page you originally clicked). |
| A8 | Open `/login` while signed in. | ✅ Redirects to `/dashboard`. |
| A9 | Sign out, then open `/sales-orders` directly. | ✅ Redirects to the login page. After signing in, lands on Sales orders. |
| A10 | Signed in, click each 3D tile on the home page. | ✅ Each opens its page (see table below). |

| 3D tile | Opens |
|---|---|
| Truck (Sales) | New sales order |
| Funnel (CRM) | New lead |
| People (Customers) | Add customer |
| Basket (Purchasing) | New purchase order |
| Cartons (Products) | Add product |
| ERP cube (Core) | Dashboard |
| Chart (Reports) | Reports |
| Factory (Suppliers) | Add supplier |
| Store (Inventory) | Inventory |
| Racking & forklift (Warehouse) | Stock by location |
| Coins (Finance) | New invoice |
| Robot arm (Manufacturing) | New work order |
| Server room (Settings) | Company settings |
| Crane (Projects) | New project |
| Office desk (HR & Payroll) | Add employee |
| Park | Nothing (decoration, not clickable) |

## 2. Navigation and dashboard

| ID | Steps | Expected result |
|---|---|---|
| B1 | Look at the sidebar. | ✅ Sections: Overview, Sales, Purchasing, Operations, Finance & people, Admin. The current page is highlighted. |
| B2 | Open **Dashboard**. | ✅ Eight stat cards (revenue, open orders, pending purchases, low stock, pipeline, owed by customers, work orders, employees), a 6-month revenue chart and recent orders. |
| B3 | Click the "Owed by customers" card. | ✅ Opens invoices filtered to Overdue. |
| B4 | Reload any page. | ✅ Data you entered is still there. |

## 3. Customers and suppliers

| ID | Steps | Expected result |
|---|---|---|
| C1 | **Customers → New**. Submit with an empty name. | ✅ "Name is required". |
| C2 | Enter name "Test Co", email "bad-email". Save. | ✅ "Enter a valid email address". |
| C3 | Fix the email and save. | ✅ Back on the list; "Test Co" appears. |
| C4 | Search "test". | ✅ Only matching customers show. |
| C5 | Edit "Test Co", change phone, save. | ✅ Change shows in the list. |
| C6 | Try to delete **Acme Retail Pvt Ltd** (it has orders). | ✅ "Can't delete: this record has orders linked to it." |
| C7 | Delete "Test Co". | ✅ Removed from the list. |
| C8 | Repeat C1–C7 under **Suppliers**. | ✅ Same behaviour. |

## 4. Products and inventory

| ID | Steps | Expected result |
|---|---|---|
| D1 | **Products → New**. Use SKU `CMP-1001` (already used). | ✅ "SKU "CMP-1001" is already in use". |
| D2 | SKU `tst-1`, name "Test Widget", cost 2, price 5, opening stock 20, reorder level 5. Save. | ✅ Appears with SKU shown as `TST-1` and stock 20. |
| D3 | Open "Test Widget". | ✅ Movement history shows "Opening balance +20". |
| D4 | Tick **Low stock only** and search. | ✅ Only products at or below their reorder level. |
| D5 | **Inventory → Adjust stock**: Test Widget, quantity `-25`. | ✅ "Test Widget only has 20 in stock." |
| D6 | Quantity `-3`, reason "Damaged". | ✅ "Stock updated." Stock becomes 17; movement "Adjustment −3". |
| D7 | Quantity `0`. | ✅ "Quantity can't be zero". |
| D8 | Try to delete a product used on an order (e.g. Steel Bracket 40mm). | ✅ "Can't delete: this product appears on orders." |

## 5. Sales orders

| ID | Steps | Expected result |
|---|---|---|
| E1 | **Sales Orders → New**. Submit with no lines. | ✅ "Add at least one product line." |
| E2 | Customer Northwind, product Bubble Wrap Roll, quantity larger than its stock. | ✅ "Not enough stock for Bubble Wrap Roll 50m: N available, M ordered." |
| E3 | Customer Northwind, A4 Copy Paper × 10. Note A4 stock first. Save. | ✅ Opens the new order (status Confirmed). A4 stock is 10 lower straight away. |
| E4 | Click **Mark shipped**, then **Mark delivered**. | ✅ Status changes each time; no more status buttons after Delivered. |
| E5 | Create another order, then **Cancel order** and confirm. | ✅ Status Cancelled; stock goes back up; movement "Sale cancelled". |
| E6 | Use the status filter pills on the list. | ✅ List shows only that status; total in the header excludes cancelled. |

## 6. Purchase orders

| ID | Steps | Expected result |
|---|---|---|
| F1 | **Purchase Orders → New**: supplier Bluewave, Bubble Wrap × 10. Save. | ✅ Status Ordered. Stock does **not** change yet. |
| F2 | Click **Receive goods**, confirm. | ✅ Status Received; Bubble Wrap stock +10; movement "Purchase received". |
| F3 | Create another PO and **Cancel order**. | ✅ Status Cancelled; stock unchanged. |

## 7. Finance

| ID | Steps | Expected result |
|---|---|---|
| G1 | Open **Finance**. | ✅ Tabs Overview / Invoices / Bills / Expenses. Overview shows money owed both ways, cash in/out, 6-month profit & loss, receivables by age and recent money in/out. |
| G2 | Open sales order **SO-00005**. | ✅ "Invoice" row shows a **Create invoice** button. |
| G3 | Click it. | ✅ New invoice form with SO-00005 preselected, tax 10%, due date 30 days ahead. Summary: subtotal $287.50, tax $28.75, total $316.25. |
| G4 | Set due date before issue date and create. | ✅ "Due date can't be before the issue date". |
| G5 | Fix and create. | ✅ Invoice page, status Unpaid. SO-00005 now links to this invoice. |
| G6 | Try **New invoice** again. | ✅ SO-00005 is no longer offered (one invoice per order). |
| G7 | Record payment of `999999`. | ✅ "Only 316.25 is outstanding". |
| G8 | Record payment of `100`, reference "TEST-1". | ✅ "Payment recorded." Status Partial; balance $216.25. |
| G9 | Try to void the invoice. | ✅ No Void button while it has payments. Delete the payment → Void appears. |
| G10 | Void it and confirm. | ✅ Status Void; payment form gone; it no longer counts as owed. |
| G11 | **Bills → New bill** for an open purchase order. | ✅ Same flow, tax defaults to 0%. |
| G12 | **Expenses**: submit empty. | ✅ "Choose a category", "Description is required", "Amount must be more than zero". |
| G13 | Add Transport / "Fuel" / 45.50. | ✅ "Expense added." Row appears; "By category" totals update. |

## 8. CRM

| ID | Steps | Expected result |
|---|---|---|
| H1 | Open **CRM**. | ✅ Pipeline board with columns New → Lost and stat cards (pipeline, won, win rate, follow-ups due). |
| H2 | **New lead**, submit empty. | ✅ "Company is required", "Contact name is required". |
| H3 | Company "Test Traders", contact "Ana Test", value 5000, follow-up yesterday. Create. | ✅ Lead page, stage New, follow-up shown in red as Overdue. |
| H4 | Log activity: Call, "Wants catalogue". | ✅ "Activity logged."; it appears in the timeline. |
| H5 | Click **Move to Contacted**. | ✅ Stage becomes Contacted. |
| H6 | Click **Convert to customer**, confirm. | ✅ Stage Won; "Customer" links to the new customer "Test Traders"; timeline note added. |
| H7 | Open **Customers**. | ✅ "Test Traders" is listed. |
| H8 | On another lead click **Mark lost**, then **Reopen**. | ✅ Goes to Lost, then back to New. |
| H9 | **Delete** a lead, confirm. | ✅ Back to the pipeline; lead gone. |

## 9. HR & Payroll

| ID | Steps | Expected result |
|---|---|---|
| I1 | **HR & Payroll → Add employee**, submit empty. | ✅ Name, job title errors. |
| I2 | Add "Test Person", Clerk, salary 3000, Active ticked. | ✅ Listed; "Monthly payroll" card goes up by $3,000. |
| I3 | Open an employee, untick Active, save. | ✅ Shows Inactive; filter "inactive" lists them. |
| I4 | **Leave**: request with end date before start. | ✅ "End date can't be before the start date". |
| I5 | Request leave for Daniel Okafor on a day inside his pending leave (6–10 days from today). | ✅ "This employee already has leave booked in those dates." |
| I6 | Request valid leave for another employee. | ✅ "Request submitted for approval."; status Pending. |
| I7 | Click **Approve** (or **Reject**). | ✅ Status changes; pending count in the header updates. |
| I8 | **Payroll**: create for a month that already has a run. | ✅ "Payroll for this month already exists". |
| I9 | Create for a new month, tax 10%. | ✅ Payroll page with one payslip per active employee; gross, tax and net totals. |
| I10 | **Mark as paid**, confirm. | ✅ "Paid on …"; Delete draft button gone. |
| I11 | **Finance → Expenses**. | ✅ New "Salaries" expense "Payroll YYYY-MM (N staff)" for the gross total. |

## 10. Manufacturing

Demo setup: "Shelf Bracket Kit" = 4 × Steel Bracket + 1 × Corrugated Box per kit.

| ID | Steps | Expected result |
|---|---|---|
| J1 | **Bills of materials → New**: choose the same product as finished product and as a component. | ✅ "The finished product can't also be one of its own components." |
| J2 | Open work order **WO-00002** (In progress, 10 kits). Note stock of the kit, brackets and boxes. | ✅ Components table shows needed vs in stock. |
| J3 | Click **Complete**, confirm. | ✅ Status Completed. Kits +10, Steel Brackets −40, Corrugated Boxes −10. |
| J4 | Open the kit product. | ✅ Movement "Produced +10" referencing WO-00002. |
| J5 | **New work order**, 500 batches. | ✅ Preview shows the shortages in red. |
| J6 | Create it, **Start production**, then **Complete**. | ✅ "Not enough Steel Bracket 40mm: N in stock, 2000 needed." Stock unchanged. |
| J7 | **Cancel** that work order. | ✅ Status Cancelled; no buttons left. |

## 11. Warehouse

| ID | Steps | Expected result |
|---|---|---|
| K1 | Open **Warehouse**. | ✅ Table of every product by location (MAIN, OVR, SHOP) plus total. |
| K2 | Transfer A4 Copy Paper from Shop floor to Overflow, quantity 999. | ✅ "Only 40 ream at Shop floor". |
| K3 | Same location in From and To. | ✅ "Pick a different location". |
| K4 | Transfer 10 A4 from Main to Shop floor. | ✅ "Transfer recorded." MAIN −10, SHOP +10, total unchanged. |
| K5 | **Transfer history**. | ✅ The transfer is listed. |
| K6 | **Locations**: add code `MAIN`. | ✅ "Code MAIN is already used". |
| K7 | Add `NORTH` / "North depot". | ✅ Listed; new column appears on Stock by location. |
| K8 | Delete Shop floor (holds stock). | ✅ "Move its stock out before deleting it." Main warehouse has no Delete button. |

## 12. Projects

| ID | Steps | Expected result |
|---|---|---|
| L1 | **Projects → New**, due date before start. | ✅ "Due date can't be before the start". |
| L2 | Create "Test Project", budget 1000. | ✅ Project page; labour cost $0.00 / $1,000.00. |
| L3 | Add task "Do the thing", assign Carlos Rivera. | ✅ Appears under To do. |
| L4 | Click **→ In progress**, then **→ Done**. | ✅ Moves columns; header shows "1/1 done"; title struck through. |
| L5 | Log time: Carlos Rivera, 30 hours. | ✅ "At most 24 hours". |
| L6 | Log 8 hours. | ✅ "Time logged."; hours and labour cost go up. |
| L7 | Back on **Projects** list. | ✅ Card shows task progress and cost vs budget bars (red if over budget). |

## 13. Reports

| ID | Steps | Expected result |
|---|---|---|
| M1 | Open **Reports**. | ✅ Tabs: Sales, Purchasing, Inventory, Finance, HR, CRM, Projects. |
| M2 | Click each tab. | ✅ Each shows its tables with totals rows; no errors. |
| M3 | Change Period (This month / 3 / 12 months / All time). | ✅ Figures change accordingly; "Nothing in this period." where empty. |
| M4 | **Download CSV** on any table. | ✅ A `.csv` file downloads and opens in Excel with the same rows. |
| M5 | **Print**. | ✅ Print preview hides the sidebar and buttons. |

## 14. Settings

| ID | Steps | Expected result |
|---|---|---|
| N1 | **Settings → Company**: change name to "Acme Test Ltd", tax 15, terms 14. Save. | ✅ "Settings saved."; sidebar shows "Acme Test Ltd". |
| N2 | **Finance → New invoice**. | ✅ Tax defaults to 15%; due date hint "Default: 14 days". |
| N3 | **Users → Add user** with username `mei`. | ✅ ""mei" is taken". |
| N4 | Edit "Demo User" (the only admin), set role to Staff. | ✅ "Keep at least one active admin." |
| N5 | Add a staff user, then Remove them. | ✅ Added, then removed from the list. |
| N6 | **Data → Download backup**. | ✅ `erp-backup-YYYY-MM-DD.json` downloads. |
| N7 | Restore with a non-JSON file. | ✅ "That file isn't valid JSON." |
| N8 | Make a change, then restore the backup from N6. | ✅ "Restored from …"; the change is undone. |
| N9 | **Reset demo data**, confirm. | ✅ "Demo data restored."; company name back to "ERP Demo Co.". |

## 15. Sign out

| ID | Steps | Expected result |
|---|---|---|
| O1 | Click **Sign out**. | ✅ Goes to `/login`. |
| O2 | Press Back, or open `/dashboard`. | ✅ Redirects to login. |
| O3 | Sign in again. | ✅ Your data is still there (it's kept in the browser, not tied to the session). |

---

## Quick smoke test (about 10 minutes)

Run this after every change:

1. A4, A7 – sign in through a home-page tile.
2. E3 – create a sales order; stock drops.
3. G3, G8 – invoice it and take a part payment.
4. F1, F2 – receive a purchase order; stock rises.
5. H3, H6 – create a lead and convert it to a customer.
6. J3 – complete a work order; stock moves.
7. I9, I10, I11 – run and pay payroll; Salaries expense appears.
8. M2 – open every report tab.
9. N9, O1 – reset data and sign out.
