/**
 * @fileoverview AI itinerary builder demo page – wired to ROUTES.userItinerary.
 * Describe the vibe, constraints, and must‑dos. TripSage turns it into an itinerary you can refine.
 */

"use client";

import {
  BookOpenIcon,
  CalendarIcon,
  CoffeeIcon,
  CompassIcon,
  MapIcon,
  MapPinIcon,
  MartiniIcon,
  MountainIcon,
  PalmtreeIcon,
  SparklesIcon,
  TowerControlIcon,
  ZapIcon,
} from "lucide-react";
import type { FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ItineraryCard,
  type ItineraryJson,
} from "@/components/ai-elements/itinerary-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAIN_CONTENT_ID } from "@/lib/a11y/landmarks";
import { saveGeneration } from "@/lib/generations/actions";
import { cn } from "@/lib/utils";

const SIDE_NAV_ITEMS = [
  { active: true, icon: CompassIcon, label: "Explore" },
  { active: false, icon: MapIcon, label: "Map" },
  { active: false, icon: BookOpenIcon, label: "Journal" },
];

const VIBE_CHIPS = [
  { icon: MartiniIcon, label: "Tokyo Nightlife" },
  { icon: CoffeeIcon, label: "Parisian Cafes" },
  { icon: MountainIcon, label: "Alpine Serenity" },
  { icon: PalmtreeIcon, label: "Amalfi Coastal" },
  { icon: TowerControlIcon, label: "Berlin Brutalism" },
];

function ItineraryBuildingLoader() {
  const [step, setStep] = useState(0);
  const steps = [
    { icon: CompassIcon, label: "Understanding your preferences" },
    { icon: MapPinIcon, label: "Researching destinations" },
    { icon: CalendarIcon, label: "Building day-by-day plan" },
    { icon: SparklesIcon, label: "Adding hotels & activities" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((s) => (s + 1) % steps.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [steps.length]);

  return (
    <div className="glass-panel p-12 rounded-[40px] border-white/10 text-center space-y-8 animate-in fade-in zoom-in duration-700">
      <div className="relative size-24 mx-auto">
        <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
        <div className="relative size-full bg-surface-container rounded-full border border-primary/30 flex items-center justify-center">
          <CompassIcon className="size-10 text-primary animate-spin-slow" />
        </div>
      </div>
      <div className="space-y-4">
        <h3 className="text-3xl font-headline-lg tracking-tight">
          Crafting your masterpiece...
        </h3>
        <div className="flex flex-col gap-3 max-w-sm mx-auto">
          {steps.map((s, i) => (
            <div
              key={s.label}
              className={cn(
                "flex items-center gap-4 p-3 rounded-2xl border transition-all duration-500",
                i === step
                  ? "bg-primary/10 border-primary/30 translate-x-2"
                  : "bg-transparent border-transparent opacity-40"
              )}
            >
              <s.icon
                className={cn(
                  "size-5",
                  i === step ? "text-primary" : "text-on-surface-variant"
                )}
              />
              <span className="text-sm font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type ParseResult =
  | { kind: "itinerary"; data: ItineraryJson }
  | { kind: "notTravelRelated"; message: string }
  | { kind: "error" };

function parseItineraryResponse(raw: string): ParseResult {
  let text = raw.trim();
  if (!text) return { kind: "error" };
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) text = jsonMatch[1].trim();
  const startIdx = text.indexOf("{");
  if (startIdx >= 0) text = text.slice(startIdx);

  const tryParse = (str: string): ParseResult => {
    try {
      const parsed = JSON.parse(str);
      if (!parsed || typeof parsed !== "object") return { kind: "error" };
      if (parsed.notTravelRelated === true)
        return {
          kind: "notTravelRelated",
          message: parsed.message || "Not travel related",
        };
      if (Array.isArray(parsed.days) && parsed.days.length > 0)
        return { data: parsed, kind: "itinerary" };
    } catch {
      // Ignore parse errors for partial chunks
    }
    return { kind: "error" };
  };

  let res = tryParse(text);
  if (res.kind !== "error") return res;

  const daysIdx = text.indexOf('"days"');
  if (daysIdx >= 0) {
    let depth = 0;
    let lastClosed = -1;
    for (let i = daysIdx; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") {
        depth--;
        if (depth === 1) lastClosed = i;
      }
    }
    if (lastClosed > 0) {
      res = tryParse(`${text.slice(0, lastClosed + 1)}]}`);
      if (res.kind !== "error") return res;
    }
  }
  return { kind: "error" };
}

const ITINERARY_JSON_SCHEMA = `{
  "destination": "string",
  "overview": "string",
  "flightBookingUrls": ["string"],
  "days": [{
    "dayNumber": number,
    "title": "string",
    "activities": [{"time": "string", "title": "string", "description": "string", "location": "string"}],
    "hotel": {"name": "string", "bookingUrl": "string", "bookingUrls": ["string"]}
  }]
}`;

/** Caps output size from user-entered trip length (days) to avoid timeouts. */
function itineraryOutputBudgetFromDays(rawDays: number): {
  desiredMaxTokens: number;
  maxDays: number;
} {
  const n = Number.isFinite(rawDays) ? Math.floor(rawDays) : 7;
  const maxDays = Math.min(Math.max(1, n), 14);
  let desiredMaxTokens: number;
  if (maxDays <= 3) {
    desiredMaxTokens = 1600;
  } else if (maxDays <= 7) {
    desiredMaxTokens = 2600;
  } else {
    desiredMaxTokens = 3200;
  }
  return { desiredMaxTokens, maxDays };
}

function buildItineraryPrompt(userWords: string, maxDays: number): string {
  return `You are a luxury travel concierge. Produce ONE compact JSON itinerary (no markdown, no prose outside JSON).

Rules:
- Exactly ${maxDays} objects in "days" with dayNumber 1..${maxDays}.
- At most 4 activities per day; title ≤70 chars; description ≤100 chars; location ≤50 chars.
- overview ≤320 characters total.
- At most 2 entries in flightBookingUrls; hotel.bookingUrls at most 2 short URLs.
- Keep JSON minimal but valid; no trailing commentary.

Schema: ${ITINERARY_JSON_SCHEMA}

Input: ${userWords}`;
}

export default function UserItineraryPage() {
  const [input, setInput] = useState("");
  const [tripDays, setTripDays] = useState("7");
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSavedOutputRef = useRef<string>("");

  // Persist successful itinerary
  useEffect(() => {
    if (isLoading || !output) return;
    const parsed = parseItineraryResponse(output);
    if (parsed.kind !== "itinerary" || output === lastSavedOutputRef.current) return;
    lastSavedOutputRef.current = output;
    const title = `${parsed.data.destination?.trim() || "Trip"} Itinerary`;
    saveGeneration({ payload: parsed.data, title, type: "itinerary" }).catch(() => {
      // Non-critical background save failure
    });
  }, [output, isLoading]);

  const logTelemetry = useCallback((status: "success" | "error", detail?: string) => {
    (async () => {
      try {
        await fetch("/api/telemetry/ai-demo", {
          body: JSON.stringify({ detail, status }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
      } catch {
        // Telemetry failure is non-blocking
      }
    })();
  }, []);

  const handleSubmit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      const trimmed = input.trim();
      if (!trimmed && !isLoading) return;

      const parsedDays = Number.parseInt(tripDays.replace(/,/g, "").trim(), 10);
      const { desiredMaxTokens, maxDays } = itineraryOutputBudgetFromDays(parsedDays);
      const prompt = buildItineraryPrompt(
        `${trimmed}, Trip length: ${maxDays} day${maxDays === 1 ? "" : "s"}`,
        maxDays
      );
      setIsLoading(true);
      setOutput("");
      setError(null);
      let streamAborted = false;
      let abortReason: string | undefined;
      try {
        const res = await fetch("/api/ai/stream", {
          body: JSON.stringify({ desiredMaxTokens, prompt }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const reader = res.body?.getReader();
        if (!reader) throw new Error("No reader");
        const decoder = new TextDecoder();
        let buffer = "";
        let shouldStop = false;

        const processEventBlock = (evt: string): boolean => {
          for (const line of evt.split("\n")) {
            const trimmedLine = line.trim();
            if (!trimmedLine.startsWith("data:")) continue;
            const data = trimmedLine.slice(5).trim();
            if (data === "[DONE]") return true;
            if (!data) continue;
            try {
              const payload = JSON.parse(data) as {
                delta?: unknown;
                reason?: unknown;
                type?: string;
              };
              if (payload.type === "text-delta" && typeof payload.delta === "string") {
                setOutput((p) => p + payload.delta);
              } else if (payload.type === "abort") {
                streamAborted = true;
                abortReason =
                  typeof payload.reason === "string" ? payload.reason : undefined;
                return true;
              }
            } catch {
              // Skip malformed JSON in stream chunks
            }
          }
          return false;
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replaceAll("\r\n", "\n");
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";
          for (const evt of events) {
            if (processEventBlock(evt)) {
              shouldStop = true;
              break;
            }
          }
          if (shouldStop) break;
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const evt of buffer.split("\n\n")) {
            if (evt.trim() && processEventBlock(evt)) break;
          }
        }

        if (streamAborted) {
          setError(
            abortReason?.includes("timeout")
              ? "Generation timed out before the itinerary finished. Try a shorter duration or generate again."
              : "The model stopped before completing the itinerary. Please try again."
          );
          logTelemetry("error", abortReason);
        } else {
          logTelemetry("success");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error");
        logTelemetry("error");
      } finally {
        setIsLoading(false);
      }
    },
    [input, tripDays, logTelemetry, isLoading]
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans selection:bg-primary/30 selection:text-primary overflow-x-hidden">
      {/* Top Navigation */}
      <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-8 lg:px-16 py-4 bg-surface/80 backdrop-blur-3xl border-b border-white/5">
        <div className="font-headline-lg text-primary tracking-tighter text-2xl">
          TripSage AI
        </div>
        <div className="hidden md:flex items-center gap-10">
          {["Discover", "Itineraries", "Destinations", "About"].map((item) => (
            <button
              key={item}
              type="button"
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                item === "Itineraries"
                  ? "text-primary border-b border-primary pb-1"
                  : "text-on-surface-variant"
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          className="border-primary/30 text-primary rounded-full px-6 hover:bg-primary/10 transition-all"
        >
          Plan my trip
        </Button>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex w-64 flex-col fixed left-0 top-0 h-full pt-24 pb-8 px-6 z-40 bg-surface-container-low/40 backdrop-blur-2xl border-r border-white/5">
          <div className="mb-12 px-2 flex items-center gap-3">
            <Avatar className="size-10 border border-primary/20">
              <AvatarImage src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100" />
              <AvatarFallback className="bg-primary text-on-primary">AC</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold text-on-surface leading-none">
                Alex Chen
              </p>
              <p className="text-[10px] font-mono text-primary uppercase tracking-widest mt-1">
                Premium Tier
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-2">
            {SIDE_NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={cn(
                  "flex items-center gap-4 p-3 rounded-xl transition-all duration-300",
                  item.active
                    ? "bg-primary/10 text-primary font-bold translate-x-1"
                    : "text-on-surface-variant hover:text-primary hover:bg-white/5"
                )}
              >
                <item.icon className="size-5" />
                <span className="text-sm">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main
          id={MAIN_CONTENT_ID}
          className="flex-1 lg:ml-64 relative min-h-screen pt-24 pb-20 px-8 lg:px-16 overflow-hidden"
        >
          {/* Atmospheric Glows */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute top-1/4 left-1/4 size-[500px] bg-primary/10 rounded-full blur-[120px] animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 size-[400px] bg-secondary/5 rounded-full blur-[100px]" />
          </div>

          <div className="relative z-10 max-w-5xl mx-auto space-y-24">
            {/* Conditional Rendering: Search vs Results */}
            {!output && !isLoading && !error ? (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-12">
                <div className="space-y-6">
                  <h1 className="text-4xl lg:text-5xl font-light tracking-tight text-white">
                    Where should we <br />
                    <span className="font-serif italic text-primary/80">go next?</span>
                  </h1>
                  <p className="text-base text-on-surface-variant max-w-2xl mx-auto font-medium opacity-80">
                    Design your perfect journey with AI-driven insights tailored to your
                    unique travel style.
                  </p>
                </div>

                {/* Search Card */}
                <div className="w-full max-w-3xl glass-panel p-10 lg:p-12 rounded-[40px] border-white/5 bg-surface-container-low/20 shadow-2xl">
                  <div className="grid md:grid-cols-12 gap-8 items-start">
                    <div className="md:col-span-7 space-y-4 text-left">
                      <label
                        htmlFor="destination-input"
                        className="text-[11px] font-mono text-primary/80 uppercase tracking-[0.3em] block ml-1"
                      >
                        Destination
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                          <MapPinIcon className="size-5 text-on-surface-variant group-focus-within:text-primary transition-colors" />
                        </div>
                        <Input
                          id="destination-input"
                          className="bg-white/5 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-0 rounded-2xl h-14 pl-12 pr-4 text-lg placeholder:text-on-surface-variant/40 transition-all w-full"
                          placeholder="e.g. Kyoto, Japan"
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="md:col-span-5 space-y-4 text-left">
                      <label
                        htmlFor="trip-days-input"
                        className="text-[11px] font-mono text-primary/80 uppercase tracking-[0.3em] block ml-1"
                      >
                        Trip length (days)
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none z-10">
                          <CalendarIcon className="size-5 text-on-surface-variant group-focus-within:text-primary transition-colors" />
                        </div>
                        <Input
                          id="trip-days-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={14}
                          step={1}
                          className="bg-white/5 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-0 rounded-2xl h-14 pl-12 pr-4 text-lg placeholder:text-on-surface-variant/40 transition-all w-full [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          placeholder="e.g. 7"
                          value={tripDays}
                          onChange={(e) => setTripDays(e.target.value)}
                        />
                      </div>
                      <p className="text-[11px] text-on-surface-variant/70 ml-1">
                        1–14 days (longer trips are capped at 14 for reliable
                        generation).
                      </p>
                    </div>
                  </div>
                  <div className="mt-16 flex justify-center">
                    <Button
                      onClick={() => handleSubmit()}
                      className="bg-[#D3C1FF] text-[#1A0B2E] rounded-full px-14 py-8 text-lg font-bold hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_40px_rgba(211,193,255,0.2)] flex gap-4 border-none"
                    >
                      Generate Itinerary
                      <ZapIcon className="size-5 fill-current" />
                    </Button>
                  </div>
                </div>

                {/* Vibe Chips */}
                <div className="flex flex-col items-center gap-8 pt-12">
                  <p className="text-[11px] font-mono text-on-surface-variant uppercase tracking-[0.4em] opacity-70">
                    Popular Vibes
                  </p>
                  <div className="flex flex-wrap justify-center gap-4 max-w-2xl">
                    {VIBE_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => setInput(chip.label)}
                        className="px-6 py-2.5 rounded-full border border-primary/20 bg-primary/5 text-on-surface-variant text-xs font-mono tracking-wide hover:bg-primary/10 hover:text-primary transition-all flex items-center gap-3 group"
                      >
                        <chip.icon className="size-4 opacity-70 group-hover:opacity-100 transition-all" />
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-12">
                {isLoading ? (
                  <ItineraryBuildingLoader />
                ) : (
                  (() => {
                    const parsed = parseItineraryResponse(output);
                    if (parsed.kind === "itinerary") {
                      return (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-1000">
                          <div className="flex items-center gap-3 mb-12">
                            <div className="size-2 rounded-full bg-primary animate-pulse" />
                            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-primary">
                              AI Itinerary Ready
                            </span>
                          </div>
                          <ItineraryCard data={parsed.data} />
                        </div>
                      );
                    }
                    return (
                      <div className="glass-panel p-10 rounded-[32px] border-white/10 text-center space-y-6">
                        <CompassIcon className="size-12 mx-auto text-primary opacity-50" />
                        <h3 className="text-2xl font-headline-lg">Analysis Result</h3>
                        <p className="text-on-surface-variant max-w-md mx-auto">
                          {error
                            ? error
                            : parsed.kind === "notTravelRelated"
                              ? parsed.message
                              : "Something went wrong. Please try a different destination."}
                        </p>
                        <Button
                          onClick={() => {
                            setOutput("");
                            setError(null);
                          }}
                          variant="link"
                          className="text-primary"
                        >
                          Try another search
                        </Button>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* Featured Inspirations */}
            {!output && (
              <section className="pt-24 grid md:grid-cols-12 gap-8 animate-in fade-in duration-1000 delay-500">
                <div className="md:col-span-8 group cursor-pointer overflow-hidden rounded-[40px] relative h-[450px] glass-panel border-white/10">
                  <Image
                    fill
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBYFUaPWEnZtR2ZK_u8-uyrEVtxiraiOcI44POSyuzWGXDt0U6iaspTZc66qHmLwJm2oZXSEU0SPCpeVjuE7zpH7_epP_QfLUxf45UQcDuBO-E1C3GFi6zgkVa7CxhGXUZvmY6xZCWR6oDBNA5_Kpw3YQVq3X6Pbi_nGlsxndh-sOLgyTSWZ4RKgHvoBWNqZkk3QP34re1uUXo1nP4mNkB8Zf3TprfqpqPGFt1eySQ4mncToRWvkXKwu29-i_B0L89euKD5VUs7_Ls"
                    alt="Kyoto"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent p-10 flex flex-col justify-end">
                    <p className="text-[10px] font-mono text-primary uppercase tracking-[0.3em] mb-2">
                      Curated Collection
                    </p>
                    <h3 className="text-4xl font-headline-lg text-white">
                      The Hidden Temples of Kyoto
                    </h3>
                  </div>
                </div>
                <div className="md:col-span-4 group cursor-pointer overflow-hidden rounded-[40px] relative h-[450px] glass-panel border-white/10">
                  <Image
                    fill
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAbY3Bjq4hxrYTcJqwqOm1OgVgdLaIHoHGwr8ouWKfniCksXISdh7dqmrJ6AxQaCkVPnZOFHVAPG00ZfdLnG44PymeKB97-SaOIA1TlhwR63Mik1ffEieF7FBv6EO0HXNpDlGaSvM5bipt426VxhIxQFR8hXBBMZHXOEb7Tg75ZGYEo-nK93b8n1GdEHb4F-dYOhmq5LdLa5WuRL_YArYeOHQxKRAswTQnP_iPsyoBI4_xzMKlKDd3nv06bCCwZiKCRwVm3Sz3hB5o"
                    alt="Paris"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent p-10 flex flex-col justify-end">
                    <p className="text-[10px] font-mono text-primary uppercase tracking-[0.3em] mb-2">
                      Editor&apos;s Choice
                    </p>
                    <h3 className="text-4xl font-headline-lg text-white">
                      Midnight in Paris
                    </h3>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="w-full py-20 flex flex-col items-center justify-center bg-[#0c1324] border-t border-white/5 relative z-30">
        <div className="flex flex-col items-center gap-12 w-full max-w-7xl px-8">
          <div className="font-display-lg text-primary text-3xl tracking-tighter">
            TripSage AI
          </div>

          <div className="flex flex-wrap justify-center gap-x-12 gap-y-4 text-sm text-on-surface/60 font-medium tracking-wide lowercase">
            {["Privacy", "Terms", "Press", "Contact"].map((item) => (
              <button
                key={item}
                type="button"
                className="hover:text-primary transition-all"
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-8">
            <p className="text-[10px] font-mono text-on-surface/30 uppercase tracking-[0.4em]">
              © 2024 TRIPSAGE AI. ALL RIGHTS RESERVED.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
