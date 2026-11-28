/** Fallback for detail pages while URL-specific content streams in. */
export default function DetailSkeleton() {
  return (
    <div className="page-top pb-24" aria-busy="true" aria-label="Loading">
      <div className="site-container animate-pulse">
        <div className="h-3 w-32 rounded bg-surface" />
        <div className="mt-6 h-12 w-2/3 max-w-xl rounded bg-surface" />
        <div className="mt-5 h-4 w-full max-w-2xl rounded bg-surface" />
        <div className="mt-2 h-4 w-4/5 max-w-xl rounded bg-surface" />
        <div className="mt-14 aspect-[16/7] max-w-5xl rounded-2xl bg-surface/70" />
      </div>
    </div>
  );
}
