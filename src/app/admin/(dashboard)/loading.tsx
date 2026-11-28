import { Loader2 } from "lucide-react";

/** Segment boundary: dashboard pages read the database per request, so navigation shows this instantly. */
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl items-center gap-2 py-10 text-sm text-muted" aria-busy="true">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
    </div>
  );
}
