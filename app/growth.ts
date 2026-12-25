import { useState, useEffect } from "react";
import { flowerKey, sharedFlowers } from "../lib/garden.mjs";

// Also called by Insights, so a shared day survives the seven-day sync window.
export function useSharedDays(
  days: Record<string, { steps: number }>,
  today: string,
  paired?: number[],
) {
  const [shared, remember] = useState<string[]>([]);
  const samples = paired?.join(",");
  useEffect(() => {
    if (!today || !Object.keys(days).length) return;
    const paired = samples?.split(",").map(Number);
    const sync = () => {
      try {
        const raw = localStorage.getItem(flowerKey);
        const next = sharedFlowers(raw, days, today, paired) as string[];
        remember(next);
        if (next.length && raw !== JSON.stringify(next))
          localStorage.setItem(flowerKey, JSON.stringify(next));
      } catch {
        remember(sharedFlowers("", days, today, paired) as string[]);
      }
    };
    const change = (e: StorageEvent) => {
      if (e.key === flowerKey) sync();
    };
    sync();
    window.addEventListener("storage", change);
    return () => window.removeEventListener("storage", change);
  }, [days, today, samples]);
  return shared;
}
