"use client";

import { useSyncExternalStore } from "react";
import { createFinanceSeed } from "./finance";
import { createSeedData } from "./mock-data";
import { createModuleSeed } from "./module-seed";
import type { ErpState } from "./types";

// Browser-only data store. State lives in memory and is saved to localStorage,
// so changes survive a reload. There is no backend.

const STORAGE_KEY = "erp-demo-data-v1";

let state: ErpState | null = null;
const listeners = new Set<() => void>();

function load(): ErpState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return upgrade(JSON.parse(raw));
  } catch {
    // Storage blocked or corrupt: fall back to demo data.
  }
  // First visit: save the demo data right away so localStorage always holds the full data set.
  const seed = createSeedData();
  save(seed);
  return seed;
}

/** Fill in modules added after the data was first saved, so existing browsers keep their records. */
function upgrade(saved: ErpState): ErpState {
  let next = saved;
  if (!next.invoices || !next.payments || !next.expenses) next = { ...next, ...createFinanceSeed(next) };
  const modules = createModuleSeed(next);
  const missing = (Object.keys(modules) as (keyof typeof modules)[]).filter((k) => next[k] === undefined);
  if (missing.length) next = { ...next, ...Object.fromEntries(missing.map((k) => [k, modules[k]])) };
  if (next !== saved) save(next);
  return next;
}

function save(next: ErpState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode, quota): keep working in memory.
  }
}

function getSnapshot() {
  if (!state) state = load();
  return state;
}

const getServerSnapshot = () => null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage); // keep other tabs in sync
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Current data, or null during server render / first hydration pass. */
export function useErpData() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function getState() {
  return getSnapshot();
}

/** Apply an immutable update and notify subscribers. */
export function setState(update: (s: ErpState) => ErpState) {
  state = update(getSnapshot());
  save(state);
  listeners.forEach((l) => l());
}

/** Replace all data with a previously exported backup. Returns an error message, or null on success. */
export function importData(raw: unknown): string | null {
  const required: (keyof ErpState)[] = ["customers", "suppliers", "products", "salesOrders", "purchaseOrders", "movements"];
  if (!raw || typeof raw !== "object") return "That file isn't an ERP backup.";
  const obj = raw as Record<string, unknown>;
  const missing = required.filter((k) => !Array.isArray(obj[k]));
  if (missing.length) return `That file isn't an ERP backup (missing ${missing.join(", ")}).`;
  setState(() => upgrade(obj as ErpState));
  return null;
}

export function resetDemoData() {
  setState(() => createSeedData());
}

export const nextId = (rows: { id: number }[]) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
