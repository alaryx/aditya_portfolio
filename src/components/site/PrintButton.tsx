"use client";

import { Printer } from "lucide-react";

import { track } from "@/components/site/AnalyticsTracker";
import { buttonClasses } from "@/components/ui/Button";

export default function PrintButton({ primary = false }: { primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        track("RESUME_DOWNLOAD", { label: "print" });
        window.print();
      }}
      className={buttonClasses(primary ? "primary" : "secondary", "md")}
    >
      <Printer className="size-4" aria-hidden="true" />
      Print / save as PDF
    </button>
  );
}
