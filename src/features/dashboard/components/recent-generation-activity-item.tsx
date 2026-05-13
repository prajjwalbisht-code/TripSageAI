/**
 * @fileoverview Expandable dashboard row for a saved AI generation (itinerary, budget, route).
 */

"use client";

import { BanknoteIcon, ChevronDownIcon, CompassIcon, RouteIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export type DashboardGenerationType = "itinerary" | "budget" | "route";

export interface RecentGenerationActivityItemProps {
  generation: {
    id: number;
    type: DashboardGenerationType;
    title: string;
    payload: unknown;
  };
  createdAtLabel: string;
}

const TYPE_CONFIG: Record<DashboardGenerationType, { icon: ReactNode; label: string }> =
  {
    budget: {
      icon: <BanknoteIcon className="h-4 w-4" />,
      label: "Budget",
    },
    itinerary: {
      icon: <CompassIcon className="h-4 w-4" />,
      label: "Itinerary",
    },
    route: {
      icon: <RouteIcon className="h-4 w-4" />,
      label: "Route",
    },
  };

function BuildGenerationDetailLines(
  type: DashboardGenerationType,
  payload: unknown
): string[] {
  const clip = (s: string, max: number): string => {
    const t = s.trim();
    if (t.length <= max) return t;
    return `${t.slice(0, max - 1)}…`;
  };

  if (payload === null || payload === undefined) {
    return ["No extra details were stored for this run."];
  }
  if (typeof payload !== "object") {
    return ["Saved output is available; open the tool to view the full result."];
  }
  const p = payload as Record<string, unknown>;
  const lines: string[] = [];

  if (type === "itinerary") {
    if (typeof p.destination === "string" && p.destination.trim()) {
      lines.push(`Destination: ${p.destination.trim()}`);
    }
    if (Array.isArray(p.days)) {
      lines.push(`${p.days.length} day${p.days.length === 1 ? "" : "s"} in this plan`);
      const d0 = p.days[0] as Record<string, unknown> | undefined;
      if (d0 && typeof d0.title === "string" && d0.title.trim()) {
        lines.push(`Day 1: ${d0.title.trim()}`);
      }
    }
    if (typeof p.overview === "string" && p.overview.trim()) {
      lines.push(clip(p.overview.trim(), 160));
    }
    return lines.length > 0
      ? lines
      : ["Itinerary JSON saved — open Itinerary to view or edit."];
  }

  if (type === "budget") {
    const currency =
      typeof p.currency === "string" && p.currency.trim() ? p.currency.trim() : "USD";
    const allocations = Array.isArray(p.allocations) ? p.allocations : [];
    const sum = allocations.reduce((acc: number, row: unknown) => {
      if (!row || typeof row !== "object") return acc;
      const amt = (row as { amount?: unknown }).amount;
      return acc + (typeof amt === "number" && Number.isFinite(amt) ? amt : 0);
    }, 0);
    if (allocations.length > 0) {
      lines.push(
        `${allocations.length} budget categories · total allocated ${sum.toLocaleString(undefined, { currency, style: "currency" })}`
      );
      const preview = allocations.slice(0, 4) as Array<{
        category?: unknown;
        amount?: unknown;
      }>;
      for (const row of preview) {
        const cat = typeof row.category === "string" ? row.category : "Category";
        const amt =
          typeof row.amount === "number" && Number.isFinite(row.amount)
            ? row.amount.toLocaleString(undefined, { currency, style: "currency" })
            : "—";
        lines.push(`${cat}: ${amt}`);
      }
      if (allocations.length > 4) {
        lines.push(`…and ${allocations.length - 4} more line items`);
      }
    } else {
      lines.push(`Currency: ${currency}`);
    }
    const tips = Array.isArray(p.tips) ? p.tips : [];
    if (tips.length > 0) {
      const first = tips[0];
      if (typeof first === "string" && first.trim()) {
        lines.push(`Tip: ${clip(first.trim(), 140)}`);
      }
    }
    return lines.length > 0
      ? lines
      : ["Budget plan saved — open Budget for the full breakdown."];
  }

  if (type === "route") {
    if (typeof p.destination === "string" && p.destination.trim()) {
      lines.push(`Destination: ${p.destination.trim()}`);
    }
    const stops = Array.isArray(p.orderedStops) ? p.orderedStops : [];
    if (stops.length > 0) {
      lines.push(
        `${stops.length} stop${stops.length === 1 ? "" : "s"} in optimized order`
      );
      const s0 = stops[0] as Record<string, unknown> | undefined;
      const name = s0 && typeof s0.name === "string" ? s0.name.trim() : "";
      if (name) lines.push(`First stop: ${name}`);
    }
    if (typeof p.summary === "string" && p.summary.trim()) {
      lines.push(clip(p.summary.trim(), 180));
    }
    const groups = Array.isArray(p.neighborhoodGroups) ? p.neighborhoodGroups : [];
    if (groups.length > 0) {
      lines.push(
        `${groups.length} neighborhood group${groups.length === 1 ? "" : "s"}`
      );
    }
    return lines.length > 0
      ? lines
      : ["Route plan saved — open Route planner for the map and list."];
  }

  return ["Open the tool to see the full saved result."];
}

export function RecentGenerationActivityItem({
  generation,
  createdAtLabel,
}: RecentGenerationActivityItemProps) {
  const [open, setOpen] = useState(false);
  const config = TYPE_CONFIG[generation.type];
  const details = BuildGenerationDetailLines(generation.type, generation.payload);
  const contentId = `recent-gen-${generation.id}-details`;

  return (
    <li className="overflow-hidden rounded-lg border bg-card/40">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={open}
            aria-controls={contentId}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              {config.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{generation.title}</p>
              <p className="text-xs text-muted-foreground">
                {config.label} · {createdAtLabel}
              </p>
            </div>
            <ChevronDownIcon
              aria-hidden
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-180"
              )}
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent
          id={contentId}
          className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
        >
          <div className="border-t border-border/80 bg-muted/20 px-3 py-3">
            <ul className="space-y-1.5 text-muted-foreground">
              {details.map((line, i) => (
                <li
                  key={`${generation.id}-d-${i}`}
                  className="pl-0.5 text-xs leading-relaxed sm:text-sm"
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
