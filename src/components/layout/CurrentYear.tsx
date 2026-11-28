import { cacheLife } from "next/cache";

/**
 * Cached on the server and refreshed daily, so the prerendered shell never
 * shows a stale year for long and no client JavaScript is needed.
 */
export default async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
