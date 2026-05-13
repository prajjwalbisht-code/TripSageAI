/**
 * @fileoverview Dashboard widget showing the user's recent AI generations (itinerary, budget, route) for Overview.
 */

import { CalendarIcon } from "lucide-react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RecentGenerationActivityItem } from "@/features/dashboard/components/recent-generation-activity-item";
import { listRecentGenerations } from "@/lib/generations/actions";
import { ROUTES } from "@/lib/routes";

function FormatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3600_000);
  const diffDays = Math.floor(diffMs / 86400_000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

interface RecentGenerationsProps {
  limit?: number;
}

export async function RecentGenerations({ limit = 10 }: RecentGenerationsProps) {
  const items = await listRecentGenerations(limit);
  if (items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIconPlaceholder />
            Recent activity
          </CardTitle>
          <CardDescription>
            Your recent itineraries, budgets, and routes will appear here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Use{" "}
            <Link href={ROUTES.userItinerary} className="underline">
              Itinerary
            </Link>
            ,{" "}
            <Link href={ROUTES.userBudget} className="underline">
              Budget
            </Link>
            , or{" "}
            <Link href={ROUTES.userRoutes} className="underline">
              Route planner
            </Link>{" "}
            to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <SparklesIconPlaceholder />
          Recent activity
        </CardTitle>
        <CardDescription>
          Click an item to expand a short summary of what was saved.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.map((gen) => (
            <RecentGenerationActivityItem
              key={gen.id}
              createdAtLabel={FormatRelativeTime(gen.created_at)}
              generation={{
                id: gen.id,
                payload: gen.payload,
                title: gen.title,
                type: gen.type,
              }}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function SparklesIconPlaceholder() {
  return (
    <span className="grid size-8 place-items-center rounded-lg border bg-muted/50 text-primary">
      <CalendarIcon className="size-4" />
    </span>
  );
}
