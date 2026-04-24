export function StreamingCard() {
  return (
    <div className="animate-pulse bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
      {/* Header row */}
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <div className="h-4 bg-slate-200 rounded w-28" />
          <div className="h-3 bg-slate-100 rounded w-16" />
        </div>
        <div className="space-y-2 text-right">
          <div className="h-7 bg-slate-200 rounded w-20 ml-auto" />
          <div className="h-3 bg-slate-100 rounded w-14 ml-auto" />
        </div>
      </div>

      {/* Route row */}
      <div className="flex items-center gap-3">
        <div className="space-y-1.5 text-center">
          <div className="h-6 bg-slate-200 rounded w-14" />
          <div className="h-3 bg-slate-100 rounded w-10" />
          <div className="h-4 bg-slate-200 rounded w-10" />
        </div>
        <div className="flex-1 flex flex-col items-center gap-2">
          <div className="h-3 bg-slate-100 rounded w-16" />
          <div className="h-px w-full bg-slate-200" />
          <div className="h-4 bg-slate-200 rounded-full w-14" />
        </div>
        <div className="space-y-1.5 text-center">
          <div className="h-6 bg-slate-200 rounded w-14" />
          <div className="h-3 bg-slate-100 rounded w-10" />
          <div className="h-4 bg-slate-200 rounded w-10" />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="h-6 bg-slate-100 rounded-full w-20" />
        <div className="h-8 bg-slate-200 rounded-lg w-24" />
      </div>
    </div>
  )
}
