"use client";

import { useSyncExternalStore } from "react";

// Demo sign-in kept entirely in the browser (the site is static, with no server).
// Anyone can bypass this by editing localStorage: it is a demo gate, not real security.
const DEMO_USERNAME = "user";
const DEMO_PASSWORD = "user";
const SESSION_KEY = "erp-session";

const listeners = new Set<() => void>();

function read() {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function signIn(username: string, password: string) {
  if (username.trim() !== DEMO_USERNAME || password !== DEMO_PASSWORD) return false;
  try {
    window.localStorage.setItem(SESSION_KEY, DEMO_USERNAME);
  } catch {
    // storage blocked: session lasts for this page only
  }
  listeners.forEach((l) => l());
  return true;
}

export function signOut() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === SESSION_KEY && listener();
  window.addEventListener("storage", onStorage); // sign-out in one tab signs out the others
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Signed-in username; undefined while rendering on the server / before hydration, null when signed out. */
export function useSession(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

/** Only allow same-site relative paths, to avoid open redirects. */
export function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
