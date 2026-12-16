"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { TimelineEvent } from "@/data/timeline";
import { cn } from "@/lib/utils";

const TYPE_LABELS: Record<TimelineEvent["type"], string> = {
  fondation: "Fondation",
  incident: "Incident",
  guerre: "Guerre",
  breach: "Brèche",
  faction: "Faction",
};

const TYPE_HEX: Record<TimelineEvent["type"], string> = {
  fondation: "#60a5fa",
  incident: "#facc15",
  guerre: "#f87171",
  breach: "#fb923c",
  faction: "#c084fc",
};

export function ChronologieCatalog({ events }: { events: TimelineEvent[] }) {
  const [activeType, setActiveType] = useState<TimelineEvent["type"] | null>(null);
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map = new Map<TimelineEvent["type"], number>();
    for (const e of events) map.set(e.type, (map.get(e.type) ?? 0) + 1);
    return map;
  }, [events]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (activeType && e.type !== activeType) return false;
      if (!q) return true;
      return e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.year.toLowerCase().includes(q);
    });
  }, [events, activeType, query]);

  const chip = (active: boolean) =>
    cn(
      "flex items-center gap-2 border px-3 py-1.5 text-sm transition-colors",
      active ? "border-white/60 bg-white/10 text-white" : "border-line text-gray-400 hover:border-line-strong hover:text-white",
    );

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <label className="relative block min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une date, un événement…"
            aria-label="Rechercher dans la chronologie"
            className="w-full border border-line bg-black/40 py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-gray-400"
          />
        </label>
        <div className="flex flex-wrap gap-2" aria-label="Type d'événement">
          <button type="button" onClick={() => setActiveType(null)} aria-pressed={activeType === null} className={chip(activeType === null)}>
            Tous <span className="tabular-nums text-gray-500">{events.length}</span>
          </button>
          {(Object.keys(TYPE_LABELS) as TimelineEvent["type"][])
            .filter((t) => (counts.get(t) ?? 0) > 0)
            .map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveType(activeType === t ? null : t)}
                aria-pressed={activeType === t}
                className={chip(activeType === t)}
              >
                {TYPE_LABELS[t]} <span className="tabular-nums text-gray-500">{counts.get(t)}</span>
              </button>
            ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="border-y border-line py-8 text-center text-gray-400">Aucun événement ne correspond à ce filtre.</div>
      ) : (
        <ol className="border-t border-line-strong">
          {visible.map((event) => (
            <li key={event.id} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-10">
              <p className="font-mono text-2xl tabular-nums leading-none text-[#ece8de]">{event.year}</p>
              <article className="min-w-0">
                <p className="font-mono text-xs text-gray-500">
                  <span style={{ color: TYPE_HEX[event.type] }}>{TYPE_LABELS[event.type]}</span> · Habilitation {event.clearance}
                </p>
                <h2 className="mt-1 font-sans text-lg font-semibold tracking-normal text-gray-100">{event.title}</h2>
                <p className="mt-1 max-w-[70ch] font-serif text-[1.02rem] leading-relaxed text-[#d6d2c8]">{event.description}</p>
              </article>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
