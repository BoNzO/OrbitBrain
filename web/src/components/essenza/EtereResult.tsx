import type { EtereSearchResult } from "@/lib/types";

interface Props {
  result: EtereSearchResult;
  index: number;
}

const SOURCE_LABELS: Record<string, string> = {
  capture: "cattura",
  apple_notes: "Apple Notes",
  manual: "manuale",
};

export function EtereResult({ result, index }: Props) {
  const pct = Math.round(result.similarity * 100);
  const date = new Date(result.created_at).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className="px-4 py-4 rounded-20 border border-line/15 bg-card flex flex-col gap-2"
      style={{ opacity: 1 - index * 0.06 }}
    >
      <p className="text-sm leading-relaxed text-ink-hi/90">{result.content}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-mid font-semibold">
            {result.planet_name}
          </span>
          <span className="text-xs text-ink-low">·</span>
          <span className="text-xs text-ink-mid">{date}</span>
          <span className="text-xs text-ink-low">·</span>
          <span className="text-xs text-ink-low">
            {SOURCE_LABELS[result.source] ?? result.source}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-12 h-0.5 bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-violet-mid/60"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs text-ink-mid">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
