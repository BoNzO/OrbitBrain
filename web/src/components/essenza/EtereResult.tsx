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
      className="px-4 py-4 rounded-xl border border-void-700/15 bg-void-800/20 flex flex-col gap-2"
      style={{ opacity: 1 - index * 0.06 }}
    >
      <p className="font-body text-blue-200/90 text-sm leading-relaxed">
        {result.content}
      </p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-display text-gray-500 text-xs">
            {result.planet_name}
          </span>
          <span className="text-gray-700 text-xs">·</span>
          <span className="font-body text-gray-600 text-xs">{date}</span>
          <span className="text-gray-700 text-xs">·</span>
          <span className="font-body text-gray-700 text-xs">
            {SOURCE_LABELS[result.source] ?? result.source}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-12 h-0.5 bg-void-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-700/60"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-body text-gray-600 text-xs">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
