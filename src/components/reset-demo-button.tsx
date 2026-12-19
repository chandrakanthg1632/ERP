"use client";

import { resetDemoData } from "@/lib/store";

export function ResetDemoButton() {
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm("Reset all data to the demo set? Your changes in this browser will be lost.")) resetDemoData();
      }}
      className="text-xs text-slate-400 hover:text-slate-700 hover:underline"
    >
      Reset demo data
    </button>
  );
}
