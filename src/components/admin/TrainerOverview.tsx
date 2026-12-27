import { Clock, ListChecks } from "lucide-react";

export interface TrainerOverviewData {
  doel: string;
  stappen: string[];
  aandacht: string;
}

export function parseTrainerOverview(value: unknown): TrainerOverviewData | null {
  if (!value) return null;
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.doel !== "string" || !Array.isArray(candidate.stappen)) return null;
    const stappen = candidate.stappen.filter((step): step is string => typeof step === "string" && step.trim().length > 0);
    if (!candidate.doel.trim() || stappen.length < 2) return null;
    return {
      doel: candidate.doel,
      stappen: stappen.slice(0, 5),
      aandacht: typeof candidate.aandacht === "string" ? candidate.aandacht : "",
    };
  } catch {
    return null;
  }
}

interface TrainerOverviewProps {
  value: unknown;
  title: string;
  typeLabel: string;
  durationMinutes: number;
}

export default function TrainerOverview({ value, title, typeLabel, durationMinutes }: TrainerOverviewProps) {
  const overview = parseTrainerOverview(value);
  if (!overview) return null;

  return (
    <section
      className="mb-6 rounded-xl border border-sage-200 bg-sage-50/80 p-4 sm:p-5"
      aria-label={`Traineroverzicht: ${title}`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-900">
          <ListChecks className="h-4 w-4" />
          Voor de trainer · in één oogopslag
        </h4>
        <div className="flex flex-wrap items-center gap-2 text-xs text-sage-800">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1">
            <Clock className="h-3.5 w-3.5" />
            {durationMinutes > 0 ? `${durationMinutes} min` : "Duur volgens script"}
          </span>
          <span className="rounded-full bg-white/70 px-2.5 py-1">{typeLabel}</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] md:gap-6">
        <p className="text-sm leading-relaxed text-sage-950">
          <strong className="font-semibold">Doel:</strong> {overview.doel}
        </p>
        <ol className="space-y-2">
          {overview.stappen.map((step, index) => (
            <li key={`${index}-${step}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-sage-950">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-200 text-[11px] font-semibold text-sage-900">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {overview.aandacht && (
        <p className="mt-4 border-t border-sage-200 pt-3 text-sm leading-relaxed text-terracotta-900">
          <strong className="font-semibold">Let op:</strong> {overview.aandacht}
        </p>
      )}
    </section>
  );
}
