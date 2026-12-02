// Skeleton for the first load of /browse (navigating here from another
// page). Filter changes on /browse itself keep the current page visible
// while new results load, so this doesn't flash on every checkbox.

function Bar({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-btn bg-line motion-reduce:animate-none ${className}`} />;
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="aspect-[16/10] w-full animate-pulse bg-line motion-reduce:animate-none" />
      <div className="flex flex-col gap-3 p-4">
        <Bar className="h-6 w-1/2" />
        <Bar className="h-5 w-3/4" />
        <Bar className="h-4 w-1/3" />
      </div>
    </div>
  );
}

export default function BrowseLoading() {
  return (
    <div aria-busy="true" aria-label="Loading businesses">
      <div className="border-b border-line bg-surface px-4 pb-6 pt-10">
        <div className="mx-auto max-w-page">
          <Bar className="h-4 w-40" />
          <Bar className="mt-4 h-10 w-72" />
          <Bar className="mt-3 h-5 w-96 max-w-full" />
          <Bar className="mt-6 h-14 w-full max-w-3xl" />
          <div className="mt-6 flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <Bar key={i} className="h-11 w-28 shrink-0 rounded-chip" />
            ))}
          </div>
        </div>
      </div>

      <div className="bg-canvas px-4 py-10">
        <div className="mx-auto grid max-w-page grid-cols-1 gap-8 min-[900px]:grid-cols-[272px_1fr]">
          <div className="hidden h-[560px] rounded-card border border-line bg-surface min-[900px]:block" />
          <div>
            <Bar className="h-7 w-56" />
            <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
