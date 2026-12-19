import Link from "next/link";
import { Logo } from "@/components/logo";
import { ErpScene } from "@/components/erp-scene";

const FEATURES = [
  { title: "Sales & CRM", body: "Track leads through your pipeline, then quote, confirm and ship orders." },
  { title: "Purchasing", body: "Raise purchase orders and receive goods straight into stock." },
  { title: "Inventory & warehouse", body: "Stock levels, reorder alerts and stock across every location." },
  { title: "Manufacturing", body: "Bills of materials and work orders that turn parts into products." },
  { title: "Finance", body: "Invoices, supplier bills, payments, expenses and profit & loss." },
  { title: "HR & payroll", body: "Employees, leave approvals and monthly payroll runs." },
  { title: "Projects", body: "Tasks, time tracking and budget against labour cost." },
  { title: "Reports & settings", body: "Downloadable reports, company defaults, users and backups." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-white via-slate-50 to-indigo-50/60">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[96rem] items-center justify-between px-4 sm:px-6 lg:px-12 xl:px-16">
          <Link href="/" className="flex items-center gap-2">
            <Logo markClassName="size-8" textClassName="text-lg" />
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium text-slate-600">
            <a href="#features" className="hidden hover:text-slate-900 sm:block">
              Features
            </a>
            <Link href="/login" className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-white shadow-sm hover:bg-indigo-500">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Exactly one screen tall in every browser, so the features start only after scrolling.
            Laptop and up: pitch on the left, 3D module map filling the right. Phone and tablet: pitch first, map fills the rest. */}
        <section className="mx-auto grid min-h-[calc(100svh-3.5rem)] max-w-[96rem] grid-rows-[auto_1fr] items-center gap-4 px-6 pt-6 pb-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1 lg:py-0">
          <div className="text-center lg:pl-6 lg:text-left xl:pl-10">
            <p className="mb-4 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              All-in-one business management
            </p>
            <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:mx-0 xl:text-6xl">
              Run your whole business from one place.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 lg:mx-0 lg:max-w-xl">
              Sales, CRM, purchasing, inventory, manufacturing, finance, HR and projects, connected. See what is selling, what needs
              reordering and who owes you, without switching tools.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/login" className="rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">
                Get started
              </Link>
              <a href="#features" className="rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50">
                Learn more
              </a>
            </div>
          </div>
          <ErpScene className="min-h-[260px] self-stretch" />
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 pt-12 pb-24">
          <h2 className="text-2xl font-semibold tracking-tight">Everything you need to operate</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <h3 className="font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">© 2026 ERP. Demo application.</footer>
    </div>
  );
}
