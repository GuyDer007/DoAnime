export function AnimeGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-lg border border-[#282828] bg-[#1a1a1a] animate-pulse"
        >
          <div className="border-b border-[#252525] bg-[#161616] px-3 py-3 space-y-2">
            <div className="h-4 w-3/4 rounded bg-[#2a2a2e]" />
            <div className="flex gap-1.5">
              <div className="h-3.5 w-12 rounded bg-[#26262a]" />
              <div className="h-3.5 w-14 rounded bg-[#26262a]" />
              <div className="h-3.5 w-14 rounded bg-[#26262a]" />
            </div>
          </div>
          <div className="flex gap-3 p-3">
            <div className="h-[208px] w-[138px] shrink-0 rounded bg-[#242428]" />
            <div className="flex flex-1 flex-col space-y-2.5">
              <div className="h-3.5 w-1/2 rounded bg-[#2a2a2e]" />
              <div className="h-3 w-2/3 rounded bg-[#242428]" />
              <div className="h-3 w-full rounded bg-[#242428]" />
              <div className="h-3 w-full rounded bg-[#242428]" />
              <div className="h-3 w-5/6 rounded bg-[#242428]" />
              <div className="mt-auto h-3.5 w-28 rounded bg-[#2a2a2e]" />
            </div>
          </div>
          <div className="flex gap-2 border-t border-[#252525] bg-[#161616] px-3 py-2.5">
            <div className="h-5 w-16 rounded bg-[#252529]" />
            <div className="h-5 w-20 rounded bg-[#252529]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AnimeDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-36 rounded-md bg-[#222226]" />
        <div className="h-6 w-40 rounded-full bg-[#222226]" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#181818]">
        <div className="h-48 w-full bg-[#222226] sm:h-64" />
        <div className="-mt-28 px-4 pb-6 sm:-mt-32 sm:px-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="mx-auto aspect-[2/3] w-40 shrink-0 rounded-xl bg-[#2a2a2e] sm:mx-0 sm:w-48" />
            <div className="flex-1 space-y-3">
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded bg-[#2a2a2e]" />
                <div className="h-5 w-24 rounded bg-[#2a2a2e]" />
              </div>
              <div className="h-8 w-2/3 rounded bg-[#2c2c32]" />
              <div className="h-4 w-1/3 rounded bg-[#26262b]" />
              <div className="flex gap-2 pt-1">
                <div className="h-8 w-32 rounded-lg bg-[#2a2a2e]" />
                <div className="h-8 w-28 rounded-lg bg-[#242428]" />
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[#292929] pt-5 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 rounded-lg bg-[#202024]" />
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-96 rounded-xl bg-[#1a1a1e] lg:col-span-4" />
        <div className="space-y-6 lg:col-span-8">
          <div className="h-48 rounded-xl bg-[#1a1a1e]" />
          <div className="h-36 rounded-xl bg-[#1a1a1e]" />
        </div>
      </div>
    </div>
  );
}
