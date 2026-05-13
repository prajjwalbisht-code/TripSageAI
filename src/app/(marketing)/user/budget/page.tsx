/**
 * @fileoverview High-fidelity Budget Guardrails interface.
 * Features a cinematic layout with a graphic vault, bento-lite inputs, and editorial insights.
 */

"use client";

import {
  ActivityIcon,
  BoltIcon,
  BookOpenIcon,
  CalendarIcon,
  CompassIcon,
  InfoIcon,
  LockIcon,
  MapIcon,
  MapPinIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  ShieldIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BudgetChart } from "@/components/ai-elements/budget-chart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MAIN_CONTENT_ID } from "@/lib/a11y/landmarks";
import { saveGeneration } from "@/lib/generations/actions";
import type { BudgetPlanResult } from "@schemas/agents";

const CURRENCIES = ["USD", "EUR", "JPY", "GBP", "INR", "AUD"] as const;

const INSIGHT_CARDS = [
  {
    icon: ActivityIcon,
    title: "Predictive Scaling",
    description:
      "AI models typical costs and seasonal patterns for your destination so category splits stay realistic.",
  },
  {
    icon: ReceiptTextIcon,
    title: "Smart Categorization",
    description:
      "Every expense is tagged automatically. Identify leakage before it affects your primary itinerary.",
  },
  {
    icon: ShieldIcon,
    title: "Emergency Vault",
    description:
      "Isolate 15% of your total budget for critical situations. Sage ensures these funds remain untouched.",
  },
];

type ParseResult =
  | { kind: "budget"; data: BudgetPlanResult }
  | { kind: "notPossible"; message: string }
  | { kind: "error" };

function parseBudgetResponse(raw: string): ParseResult {
  let text = raw.trim();
  if (!text) return { kind: "error" };
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) text = jsonMatch[1].trim();
  const startIdx = text.indexOf("{");
  if (startIdx >= 0) text = text.slice(startIdx);
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return { kind: "error" };
    if (parsed.notPossible === true && typeof parsed.message === "string") {
      return { kind: "notPossible", message: parsed.message };
    }
    if (
      Array.isArray(parsed.allocations) &&
      parsed.allocations.length > 0 &&
      typeof parsed.currency === "string"
    ) {
      return {
        data: {
          allocations: parsed.allocations as BudgetPlanResult["allocations"],
          currency: parsed.currency,
          schemaVersion: "budget.v1",
          sources: Array.isArray(parsed.sources) ? parsed.sources : [],
          tips: Array.isArray(parsed.tips) ? parsed.tips : undefined,
        },
        kind: "budget",
      };
    }
  } catch {
    // fall through
  }
  return { kind: "error" };
}

function buildBudgetAiPrompt(input: {
  amount: number;
  currency: string;
  destination: string;
  durationDays: number;
}): string {
  const days = input.durationDays;
  return `You are a travel budget planner for TripSage.

Trip location: ${input.destination.trim()}
Trip duration: ${days} day${days === 1 ? "" : "s"}
Total budget cap: ${input.amount} ${input.currency}

Return ONLY valid JSON (no markdown, no text before or after the object) with this shape:
{
  "schemaVersion": "budget.v1",
  "currency": "${input.currency}",
  "allocations": [
    { "amount": number, "category": string, "rationale": string }
  ],
  "sources": [ { "url": "https://example.com", "title": string } ],
  "tips": [ string ]
}

Rules:
- Include at least 4 allocations; amounts are non-negative numbers in ${input.currency}; total should not exceed the budget cap.
- Tailor categories, amounts, and tips to the destination and to a ${days}-day trip (scale lodging, meals, and local transport for that trip length—not a single-day snapshot).
- Keep sources minimal (0–3 entries) with valid https URLs if included.`;
}

export default function UserBudgetPage() {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [destination, setDestination] = useState("");
  const [tripDays, setTripDays] = useState("7");
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSavedOutputRef = useRef<string>("");

  useEffect(() => {
    if (isLoading || !output) return;
    const parsed = parseBudgetResponse(output);
    if (parsed.kind !== "budget" || output === lastSavedOutputRef.current) return;
    lastSavedOutputRef.current = output;
    const title = `${destination.trim() || "Trip"} Budget`;
    saveGeneration({ payload: parsed.data, title, type: "budget" }).catch(() => {});
  }, [output, isLoading, destination]);

  const handleSubmit = useCallback(async () => {
    const numAmount = Number.parseFloat(amount.replace(/,/g, ""));
    if (!Number.isFinite(numAmount) || numAmount <= 0) return;
    if (!destination.trim()) return;

    const parsedDays = Number.parseInt(tripDays.replace(/,/g, "").trim(), 10);
    const durationDays = Math.min(
      Math.max(1, Number.isFinite(parsedDays) ? Math.floor(parsedDays) : 7),
      90
    );

    setIsLoading(true);
    setOutput("");
    setError(null);
    try {
      const prompt = buildBudgetAiPrompt({
        amount: numAmount,
        currency,
        destination,
        durationDays,
      });
      const res = await fetch("/api/ai/stream", {
        body: JSON.stringify({
          desiredMaxTokens: 1400,
          prompt,
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No body");
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        // Minimal parsing for the demo stream
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data:")) {
            const data = line.slice(5).trim();
            if (data && data !== "[DONE]") {
              try {
                const payload = JSON.parse(data) as { delta?: unknown; type?: string };
                if (
                  payload.type === "text-delta" &&
                  typeof payload.delta === "string"
                ) {
                  setOutput((prev) => prev + payload.delta);
                }
              } catch {}
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setIsLoading(false);
    }
  }, [amount, currency, destination, tripDays]);

  return (
    <div className="min-h-screen bg-surface font-sans text-on-surface selection:bg-primary/30 overflow-x-hidden">
      {/* Top Navigation */}
      <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-16 py-4 bg-surface/80 backdrop-blur-3xl border-b border-white/5">
        <div className="text-2xl font-serif font-bold text-primary tracking-tighter">
          TripSage AI
        </div>
        <div className="hidden md:flex gap-10">
          <a
            className="text-on-surface-variant font-medium text-sm hover:text-primary transition-colors"
            href="#"
          >
            Discover
          </a>
          <a
            className="text-primary font-bold text-sm border-b-2 border-primary pb-1"
            href="#"
          >
            Itineraries
          </a>
          <a
            className="text-on-surface-variant font-medium text-sm hover:text-primary transition-colors"
            href="#"
          >
            Destinations
          </a>
          <a
            className="text-on-surface-variant font-medium text-sm hover:text-primary transition-colors"
            href="#"
          >
            About
          </a>
        </div>
        <Button
          variant="outline"
          className="rounded-full px-8 py-5 border-primary/20 text-primary hover:bg-primary/10 transition-all font-semibold"
        >
          Plan my trip
        </Button>
      </nav>

      <div className="flex pt-20">
        {/* Sidebar */}
        <aside className="fixed left-0 top-0 h-full w-64 hidden lg:flex flex-col pt-24 pb-8 px-6 bg-surface-container-low/40 backdrop-blur-2xl border-r border-white/5 z-40">
          <div className="mb-12 px-2">
            <div className="text-primary font-serif text-2xl font-bold">TripSage</div>
            <div className="text-on-surface-variant text-[11px] font-mono tracking-widest uppercase opacity-60">
              Premium Tier
            </div>
          </div>
          <nav className="flex flex-col gap-2">
            <a
              className="flex items-center gap-4 px-4 py-3 text-on-surface-variant font-medium hover:text-primary hover:bg-white/5 transition-all rounded-xl"
              href="#"
            >
              <CompassIcon className="size-5" /> Explore
            </a>
            <a
              className="flex items-center gap-4 px-4 py-3 text-on-surface-variant font-medium hover:text-primary hover:bg-white/5 transition-all rounded-xl"
              href="#"
            >
              <MapIcon className="size-5" /> Map
            </a>
            <a
              className="flex items-center gap-4 px-4 py-3 text-primary font-bold bg-primary/10 rounded-xl"
              href="#"
            >
              <BookOpenIcon className="size-5" /> Journal
            </a>
          </nav>
          <div className="mt-auto flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
            <div className="size-10 rounded-full bg-primary-container/20 border border-primary/20" />
            <div>
              <div className="text-sm font-bold text-on-surface">Alex Rivera</div>
              <div className="text-[10px] font-mono text-outline uppercase tracking-wider">
                Explorer
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main
          id={MAIN_CONTENT_ID}
          className="flex-1 lg:ml-64 relative min-h-screen pb-32 px-16 overflow-hidden"
        >
          {/* Atmospheric Glows */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 size-[500px] bg-primary/10 rounded-full blur-[120px] animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 size-[400px] bg-secondary/5 rounded-full blur-[100px]" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto pt-16">
            <header className="mb-24">
              <div className="space-y-4">
                <span className="text-[11px] font-mono text-primary uppercase tracking-[0.4em] block">
                  Fiscal Intelligence
                </span>
                <h1 className="text-6xl lg:text-8xl font-serif font-bold text-white tracking-tight leading-none">
                  Budget <br /> Guardrails
                </h1>
                <p className="text-on-surface-variant text-lg max-w-2xl font-medium opacity-80 pt-4">
                  Secure your adventure with AI-enforced boundaries. Define your limits
                  and let Sage monitor every transaction in real-time.
                </p>
              </div>
            </header>

            {!output && !isLoading ? (
              <div className="grid lg:grid-cols-12 gap-16 items-start animate-in fade-in slide-in-from-bottom-8 duration-1000">
                {/* Graphic Vault */}
                <div className="lg:col-span-5">
                  <div className="glass-panel border border-white/5 bg-surface-container-lowest/30 rounded-[40px] p-12 flex flex-col items-center justify-center min-h-[550px] relative overflow-hidden group shadow-2xl">
                    <div className="relative w-72 h-72 mb-12 flex items-center justify-center">
                      <div className="absolute inset-0 bg-primary/10 rounded-full animate-ping opacity-30" />
                      <div className="absolute inset-6 border-2 border-primary/20 rounded-full border-dashed animate-[spin_20s_linear_infinite]" />
                      <div className="size-48 bg-surface-container-low border border-white/10 rounded-full flex items-center justify-center shadow-inner relative z-10">
                        <ShieldCheckIcon className="size-24 text-primary opacity-80" />
                      </div>
                      <div className="absolute top-0 right-4 p-3 bg-primary/20 border border-primary/30 rounded-2xl backdrop-blur-xl">
                        <LockIcon className="size-5 text-primary" />
                      </div>
                      <div className="absolute bottom-4 left-0 p-4 bg-secondary/20 border border-secondary/30 rounded-full backdrop-blur-xl">
                        <ShieldIcon className="size-6 text-secondary" />
                      </div>
                    </div>
                    <div className="text-center space-y-4 relative z-10">
                      <h3 className="text-2xl font-serif font-bold text-white">
                        Awaiting Definition
                      </h3>
                      <p className="text-on-surface-variant text-sm max-w-[240px] leading-relaxed font-medium opacity-60">
                        No active guardrails detected for your current itinerary.
                        Initialize your fiscal parameters to activate Sage AI.
                      </p>
                    </div>
                    <div className="absolute bottom-[-10%] right-[-10%] text-primary/5 pointer-events-none select-none">
                      <MapIcon className="size-64" />
                    </div>
                  </div>
                </div>

                {/* Form Section */}
                <div className="lg:col-span-7 space-y-16">
                  <div className="space-y-4">
                    <h2 className="text-3xl font-serif font-bold text-white">
                      Define your fiscal boundaries.
                    </h2>
                    <div className="h-1 w-24 bg-primary rounded-full" />
                  </div>

                  <div className="space-y-4">
                    <label
                      htmlFor="budget-destination"
                      className="text-[11px] font-mono text-outline uppercase tracking-[0.3em] block ml-1"
                    >
                      Destination
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 flex items-center pl-1 pointer-events-none">
                        <MapPinIcon className="size-5 text-on-surface-variant group-focus-within:text-primary transition-colors" />
                      </div>
                      <Input
                        id="budget-destination"
                        type="text"
                        className="bg-white/5 border border-white/10 rounded-2xl h-14 pl-10 pr-4 text-lg text-on-surface focus:ring-0 focus:border-primary/50 placeholder:text-on-surface-variant/40 transition-all w-full"
                        placeholder="City, country (e.g. Tokyo, Japan)"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-on-surface-variant/70 leading-relaxed">
                      City or region the model should use for typical costs and tips.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <label
                      htmlFor="budget-trip-days"
                      className="text-[11px] font-mono text-outline uppercase tracking-[0.3em] block ml-1"
                    >
                      Trip length (days)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 flex items-center pl-1 pointer-events-none">
                        <CalendarIcon className="size-5 text-on-surface-variant group-focus-within:text-primary transition-colors" />
                      </div>
                      <Input
                        id="budget-trip-days"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={90}
                        step={1}
                        className="bg-white/5 border border-white/10 rounded-2xl h-14 pl-10 pr-4 text-lg text-on-surface focus:ring-0 focus:border-primary/50 placeholder:text-on-surface-variant/40 transition-all w-full [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        placeholder="e.g. 7"
                        value={tripDays}
                        onChange={(e) => setTripDays(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-on-surface-variant/70 leading-relaxed">
                      Trip duration scales lodging, dining, and transport in the plan
                      (1–90 days).
                    </p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-12 items-end">
                    <div className="space-y-4">
                      <label className="text-[11px] font-mono text-outline uppercase tracking-[0.3em] block ml-1">
                        Base Currency
                      </label>
                      <Select value={currency} onValueChange={setCurrency}>
                        <SelectTrigger className="w-full bg-white/5 border border-white/10 rounded-2xl h-14 px-4 text-lg font-mono font-semibold tracking-wide text-on-surface focus:ring-0 focus:border-primary/50 shadow-none uppercase hover:border-white/20 transition-colors">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-surface-container border-white/10">
                          {CURRENCIES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-2 space-y-4">
                      <label className="text-[11px] font-mono text-outline uppercase tracking-[0.3em] block ml-1">
                        Total Trip Ceiling
                      </label>
                      <div className="relative">
                        <Input
                          type="text"
                          inputMode="decimal"
                          className="w-full bg-white/5 border border-white/10 rounded-2xl h-14 px-4 text-2xl md:text-3xl font-mono font-semibold tabular-nums text-on-surface focus:ring-0 focus:border-primary/50 shadow-none placeholder:text-on-surface-variant/35 transition-all"
                          placeholder="5000"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row items-center justify-between gap-8 pt-8 border-t border-white/5">
                    <div className="flex items-center gap-4 text-on-surface-variant/60">
                      <InfoIcon className="size-5 text-primary" />
                      <p className="text-xs italic leading-relaxed">
                        Sage will automatically alert you when you reach 85% of these
                        limits.
                      </p>
                    </div>
                    <Button
                      onClick={handleSubmit}
                      className="bg-[#7011f6] text-white rounded-full px-12 py-8 text-lg font-bold hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_50px_rgba(112,17,246,0.5)] flex gap-4 border-none"
                    >
                      Initialize Guardrails
                      <BoltIcon className="size-5 fill-current" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-12">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center min-h-[500px] gap-8">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping blur-xl" />
                      <div className="size-24 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                    </div>
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-serif font-bold text-white">
                        Analyzing Market Costs
                      </h2>
                      <p className="text-on-surface-variant animate-pulse font-medium">
                        Sage is optimizing your fiscal boundaries...
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="animate-in fade-in zoom-in-95 duration-700">
                    {parseBudgetResponse(output).kind === "budget" && (
                      <BudgetChart
                        result={(parseBudgetResponse(output) as any).data}
                        className="bg-surface-container-low/20 backdrop-blur-xl border border-white/5 p-8 rounded-[40px] shadow-2xl"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Contextual Insights */}
            <section className="mt-32 grid md:grid-cols-3 gap-8">
              {INSIGHT_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="glass-panel p-10 rounded-[40px] border-white/5 bg-surface-container-low/20 hover:border-primary/20 transition-all group space-y-6"
                >
                  <div className="size-16 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                    <card.icon className="size-8 text-primary" />
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-xl font-bold text-white">{card.title}</h4>
                    <p className="text-sm text-on-surface-variant leading-relaxed opacity-70">
                      {card.description}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="w-full py-20 flex flex-col items-center justify-center bg-[#0c1324] border-t border-white/5 relative z-30">
        <div className="flex flex-col items-center gap-12 w-full max-w-7xl px-8">
          <div className="text-primary text-3xl font-serif font-bold tracking-tighter">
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
          <div className="mt-8 text-[10px] font-mono text-on-surface/30 uppercase tracking-[0.4em]">
            © 2024 TRIPSAGE AI. ALL RIGHTS RESERVED.
          </div>
        </div>
      </footer>
    </div>
  );
}
