/**
 * @fileoverview Marketing homepage composition for TripSage AI.
 * Aligned with the 'Modern Concierge' high-fidelity design specification.
 */

import {
  ArrowRightIcon,
  CheckIcon,
  CompassIcon,
  GitForkIcon,
  LayoutDashboardIcon,
  MapIcon,
  MenuIcon,
  SparklesIcon,
  WalletIcon,
} from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CurrentYear } from "@/components/ui/current-year";
import { MAIN_CONTENT_ID } from "@/lib/a11y/landmarks";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Side navigation items for the persistent marketing sidebar. */
const SIDE_NAV_ITEMS = [
  { active: true, icon: CompassIcon, label: "Explore" },
  { active: false, icon: MapIcon, label: "Destinations" },
  { active: false, icon: LayoutDashboardIcon, label: "Journal" },
  { active: false, icon: SettingsIcon, label: "Settings" },
];

function SettingsIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** Renders the marketing homepage sections and CTA. */
export function MarketingHome() {
  return (
    <div className="flex min-h-screen bg-[#0c1324] text-[#dce1fb] font-sans selection:bg-[#d1bcff] selection:text-[#24005b]">
      {/* Side Navigation - Minimal Sidebar */}
      <aside className="hidden lg:flex w-16 flex-col items-center py-10 border-r border-white/5 bg-transparent sticky top-0 h-screen z-50">
        <div className="mb-12">
          <div className="w-10 h-10 bg-gradient-to-tr from-[#7011f6] to-[#d1bcff] rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
            <SparklesIcon className="text-white size-5" />
          </div>
        </div>
        <nav className="flex flex-col gap-10 flex-1 mt-12">
          {SIDE_NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              className={cn(
                "p-2 transition-all duration-300 group relative",
                item.active ? "text-[#7011f6]" : "text-white/20 hover:text-white/60"
              )}
            >
              <item.icon className={cn("size-6", item.active && "fill-[#7011f6]/10")} />
              <span className="absolute left-full ml-4 px-2 py-1 bg-[#191f31] text-[10px] font-mono uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </span>
            </button>
          ))}
        </nav>
        <div className="mt-auto">
          <Avatar className="size-10 border border-white/10">
            <AvatarFallback className="bg-[#151b2d] text-[#d1bcff] text-xs font-bold">
              AI
            </AvatarFallback>
          </Avatar>
        </div>
      </aside>

      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="flex-1 flex flex-col relative"
      >
        {/* Top Navigation */}
        <nav className="h-20 flex items-center justify-between px-6 lg:px-12 border-b border-white/5 sticky top-0 bg-[#0c1324]/80 backdrop-blur-xl z-40">
          <div className="flex items-center gap-12">
            <Link href="/" className="lg:hidden">
              <div className="w-8 h-8 bg-gradient-to-tr from-[#7011f6] to-[#d1bcff] rounded-lg flex items-center justify-center">
                <SparklesIcon className="text-white size-4" />
              </div>
            </Link>
            <div className="hidden lg:flex items-center gap-8">
              <Link
                href={ROUTES.register}
                className="text-sm font-medium hover:text-[#d1bcff] transition-colors"
              >
                Products
              </Link>
              <Link
                href={ROUTES.faq}
                className="text-sm font-medium hover:text-[#d1bcff] transition-colors"
              >
                Solutions
              </Link>
              <Link
                href="/"
                className="text-sm font-medium hover:text-[#d1bcff] transition-colors"
              >
                Pricing
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              asChild
              className="hidden sm:flex text-sm font-medium text-white/80 hover:text-white"
            >
              <Link href={ROUTES.login}>Log In</Link>
            </Button>
            <Button
              asChild
              className="bg-[#d1bcff] text-[#24005b] hover:bg-[#eaddff] transition-all rounded-full px-6 font-semibold"
            >
              <Link href={ROUTES.register}>Get Started</Link>
            </Button>
            <Button variant="ghost" className="lg:hidden p-2">
              <MenuIcon className="size-6" />
            </Button>
          </div>
        </nav>

        {/* Full-bleed Hero Section */}
        <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
          {/* Hero Background */}
          <div className="absolute inset-0 z-0">
            <img
              src="https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&q=80&w=2000"
              alt="Sunset Vista"
              className="w-full h-full object-cover brightness-[0.4]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c1324] via-transparent to-transparent opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c1324] via-transparent to-transparent opacity-40" />
          </div>

          <div className="w-full max-w-[1440px] mx-auto px-6 lg:px-12 grid lg:grid-cols-2 gap-12 items-center relative z-10 pt-20">
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="h-px w-12 bg-white/20" />
                <span className="text-xs font-mono uppercase tracking-[0.3em] text-white/60">
                  AI-Powered Precision
                </span>
              </div>
              <h1 className="text-6xl lg:text-[100px] leading-[0.95] tracking-tighter text-white font-medium">
                Plan trips with <br />
                <span className="italic font-serif text-[#dce1fb]">
                  clarity, not tabs.
                </span>
              </h1>
              <p className="text-lg lg:text-xl text-white/50 max-w-lg leading-relaxed">
                Experience the evolution of travel planning. TripSage AI leverages
                advanced neural agents to curate, book, and manage your entire itinerary
                in a single, immersive interface.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  size="lg"
                  className="bg-[#7011f6] text-white hover:bg-[#5800c8] px-10 py-7 text-lg font-semibold rounded-xl"
                >
                  Start Planning
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/5 border-white/10 text-white hover:bg-white/10 px-10 py-7 text-lg font-semibold rounded-xl group"
                >
                  <div className="size-6 rounded-full border border-white/40 flex items-center justify-center mr-3">
                    <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[6px] border-l-white border-b-[4px] border-b-transparent ml-0.5" />
                  </div>
                  Watch It Work
                </Button>
              </div>
            </div>

            {/* Dashboard Card Visual */}
            <div className="relative h-[600px] flex items-center justify-center">
              <div className="glass-panel w-full max-w-[500px] p-1 rounded-[40px] shadow-2xl shadow-purple-500/10 border-white/10">
                <div className="bg-[#0c1324]/40 backdrop-blur-3xl rounded-[38px] p-8 space-y-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="size-12 rounded-2xl bg-[#151b2d] flex items-center justify-center text-[#d1bcff] border border-white/5">
                        <SparklesIcon className="size-6" />
                      </div>
                      <div>
                        <h4 className="text-lg font-semibold text-white">
                          Trip Agent Active
                        </h4>
                        <p className="text-[10px] font-mono tracking-[0.2em] text-white/40 uppercase">
                          Analyzing Preferences
                        </p>
                      </div>
                    </div>
                    <div className="size-2 rounded-full bg-green-500 animate-pulse" />
                  </div>

                  <div className="bg-[#151b2d] border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4">
                      <p className="text-2xl font-bold text-white">$14,200.00</p>
                    </div>
                    <p className="text-[10px] font-mono tracking-widest text-[#d1bcff] mb-4">
                      BUDGET OPTIMIZATION
                    </p>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                      <div className="h-full w-[74%] bg-gradient-to-r from-[#7011f6] to-[#d1bcff]" />
                    </div>
                    <p className="text-[10px] italic text-white/30">
                      74% of target budget utilized for Villa Serbelloni
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#151b2d] border border-white/5 rounded-3xl p-5">
                      <div className="size-8 rounded-lg bg-white/5 flex items-center justify-center mb-4">
                        <MapIcon className="size-4 text-white/40" />
                      </div>
                      <p className="text-[9px] font-mono text-white/40 mb-1">
                        HOTEL MATCH
                      </p>
                      <p className="text-sm font-semibold text-white">Amalfi Suites</p>
                    </div>
                    <div className="bg-[#151b2d] border border-white/5 rounded-3xl p-5">
                      <div className="size-8 rounded-lg bg-white/5 flex items-center justify-center mb-4">
                        <SparklesIcon className="size-4 text-white/40" />
                      </div>
                      <p className="text-[9px] font-mono text-white/40 mb-1">
                        DINING SEC.
                      </p>
                      <p className="text-sm font-semibold text-white">La Sponda</p>
                      <p className="text-[9px] text-[#7011f6] mt-1 font-medium">
                        Priority Res.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Testimonial Float */}
              <div className="absolute -bottom-10 left-0 glass-panel p-6 rounded-3xl max-w-[280px] shadow-2xl border-white/10">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="size-10 border border-white/10">
                    <AvatarFallback className="bg-[#7011f6] text-white text-xs">
                      SJ
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-bold text-white">Sarah J.</p>
                    <p className="text-[10px] text-white/40">Elite Traveler</p>
                  </div>
                </div>
                <p className="text-xs text-white/60 italic leading-relaxed">
                  "Finally, an interface that thinks the way I do."
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Narrative Section */}
        <section className="px-6 lg:px-12 py-24 lg:py-48 bg-[#070d1f]">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-24 items-center">
            <div className="order-2 lg:order-1">
              <div className="relative rounded-[40px] overflow-hidden group">
                <img
                  src="https://images.unsplash.com/photo-1702306073078-6b80ce357f2a?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                  alt="Neural Navigator UI"
                  className="w-full aspect-[4/5] object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070d1f] via-transparent to-transparent opacity-60" />
                <div className="absolute bottom-10 left-10 right-10">
                  <Badge className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
                    Editorial Insight
                  </Badge>
                  <h3 className="text-3xl font-semibold text-white">
                    Aesthetic Filtering
                  </h3>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 space-y-10">
              <Badge className="bg-transparent border-white/20 text-white/60 px-4 py-1.5 rounded-full font-mono uppercase tracking-tighter">
                Architecture of Discovery
              </Badge>
              <h2 className="text-5xl lg:text-7xl font-semibold leading-tight">
                Beyond <span className="text-[#d1bcff] font-serif italic">search</span>.{" "}
                <br />
                Neural Curation.
              </h2>
              <p className="text-xl lg:text-2xl text-white/50 leading-relaxed">
                Our AI doesn't just scan the web. It understands the architecture of a
                great trip—the pacing, the logistics, and the soul.
              </p>
              <ul className="space-y-6">
                {[
                  { icon: CheckIcon, text: "Billion-point dataset synchronization" },
                  { icon: CheckIcon, text: "Real-time API feedback loops" },
                  { icon: CheckIcon, text: "Zero hallucination guarantee" },
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-4 text-lg font-medium text-white/80"
                  >
                    <div className="size-6 rounded-full bg-[#7011f6]/20 flex items-center justify-center text-[#d1bcff]">
                      <item.icon className="size-3.5" />
                    </div>
                    {item.text}
                  </li>
                ))}
              </ul>
              <Button
                variant="link"
                className="text-[#d1bcff] p-0 text-xl font-semibold group hover:no-underline"
              >
                Explore the Neural Pipeline
                <ArrowRightIcon className="ml-2 group-hover:translate-x-2 transition-transform" />
              </Button>
            </div>
          </div>
        </section>

        {/* Bento Destinations Grid */}
        <section className="px-6 lg:px-12 py-24 lg:py-32">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-20">
              <div className="max-w-2xl">
                <Badge className="mb-6 bg-[#d1bcff]/10 text-[#d1bcff] border-[#d1bcff]/20">
                  Global Reach
                </Badge>
                <h2 className="text-4xl lg:text-6xl font-semibold tracking-tight">
                  Designed for <br />
                  modern nomads
                </h2>
              </div>
              <p className="text-xl text-white/40 max-w-sm mb-2">
                Orchestrating global movements with architectural precision across 190+
                countries.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-2 lg:row-span-2 relative group overflow-hidden rounded-[32px]">
                <img
                  src="https://www.advantour.com/img/japan/images/kyoto.jpg"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt="Kyoto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-8 left-8">
                  <p className="text-sm font-mono text-[#d1bcff] mb-2">MOST ACTIVE</p>
                  <h3 className="text-3xl font-bold text-white">Kyoto, Japan</h3>
                </div>
              </div>
              <div className="relative group overflow-hidden rounded-[32px]">
                <img
                  src="https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&q=80&w=1000"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt="Venice"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-6 left-6">
                  <h3 className="text-xl font-bold text-white">Venice, Italy</h3>
                </div>
              </div>
              <div className="relative group overflow-hidden rounded-[32px]">
                <img
                  src="https://i.pinimg.com/736x/8e/c0/51/8ec0514bbd43280fea87e0449724c9b9.jpg"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt="Paris"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-6 left-6">
                  <h3 className="text-xl font-bold text-white">Paris, France</h3>
                </div>
              </div>
              <div className="lg:col-span-2 relative group overflow-hidden rounded-[32px] min-h-[300px]">
                <img
                  src="https://images.unsplash.com/photo-1590523277543-a94d2e4eb00b?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fG1hbGRpdmVzfGVufDB8fDB8fHww"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt="Maldives"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-8 left-8">
                  <h3 className="text-2xl font-bold text-white">Maldives</h3>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture Section */}
        <section className="px-6 lg:px-12 py-24 lg:py-48 bg-[#0c1324] relative overflow-hidden">
          <div className="absolute inset-0 data-wave-gradient opacity-30" />
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-32">
              <Badge className="mb-6 bg-[#7011f6]/10 text-[#d1bcff] border-[#7011f6]/20 px-4 py-1.5 rounded-full">
                Technical Stack
              </Badge>
              <h2 className="text-5xl lg:text-8xl font-semibold tracking-tighter">
                Architecture of <br />
                <span className="text-[#d1bcff] font-serif italic">Precision</span>
              </h2>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
              {[
                {
                  color: "#d1bcff",
                  desc: "Synchronizes massive datasets with real-time feedback loops for 99.9% accuracy.",
                  icon: GitForkIcon,
                  title: "Hybrid RAG Pipeline",
                },
                {
                  color: "#7011f6",
                  desc: "Dynamic price monitoring ensures recommendations stay within fiscal comfort zones.",
                  icon: WalletIcon,
                  title: "Precision Guardrails",
                },
                {
                  color: "#eaddff",
                  desc: "Analyzes billions of images to match your travel vibe with exact destination aesthetics.",
                  icon: CompassIcon,
                  title: "Aesthetic Filtering",
                },
              ].map((feature, i) => (
                <div
                  key={i}
                  className="bg-[#151b2d] border border-white/5 p-10 rounded-[40px] hover:border-[#7011f6]/30 transition-all group"
                >
                  <div
                    className="size-16 rounded-3xl mb-8 flex items-center justify-center"
                    style={{ backgroundColor: `${feature.color}20` }}
                  >
                    <feature.icon className="size-8" style={{ color: feature.color }} />
                  </div>
                  <h3 className="text-3xl font-semibold mb-4 text-white">
                    {feature.title}
                  </h3>
                  <p className="text-lg text-white/40 leading-relaxed mb-8">
                    {feature.desc}
                  </p>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full w-0 group-hover:w-full transition-all duration-1000"
                      style={{ backgroundColor: feature.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-24 bg-gradient-to-r from-[#7011f6]/10 to-transparent border border-white/5 rounded-[40px] p-8 lg:p-16 flex flex-col lg:flex-row items-center gap-12">
              <div className="flex-1">
                <h3 className="text-3xl font-bold mb-4">Ready for Enterprise?</h3>
                <p className="text-xl text-white/60 mb-8">
                  Scale your travel agency or concierge service with our white-label
                  Neural API.
                </p>
                <Button className="bg-[#7011f6] text-white hover:bg-[#5800c8] rounded-full px-8 py-6 text-lg font-bold">
                  Contact Sales
                </Button>
              </div>
              <div className="flex-1 grid grid-cols-2 gap-4 w-full">
                {[
                  { label: "API Latency", val: "<120ms" },
                  { label: "Uptime", val: "99.99%" },
                  { label: "Data Points", val: "1.2B+" },
                  { label: "Languages", val: "42+" },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className="bg-[#191f31] p-6 rounded-2xl border border-white/5"
                  >
                    <p className="text-xs font-mono text-[#d1bcff] uppercase mb-1">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-bold text-white">{stat.val}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="px-6 lg:px-12 py-32 lg:py-64 bg-[#0c1324] text-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[#7011f6]/10 blur-[120px] -z-10" />
          <div className="max-w-4xl mx-auto">
            <h2 className="text-6xl lg:text-9xl font-semibold tracking-tighter mb-12">
              The future of <br />
              <span className="text-[#d1bcff] font-serif italic">voyage</span>.
            </h2>
            <p className="text-2xl lg:text-3xl text-white/60 mb-16 leading-relaxed">
              Join 120,000+ explorers who have transcended the ordinary. <br />
              Your next journey is one prompt away.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-24">
              <Button
                size="lg"
                className="bg-[#d1bcff] text-[#24005b] hover:bg-[#eaddff] px-12 py-8 text-xl font-bold rounded-full shadow-2xl shadow-purple-500/20 w-full sm:w-auto"
              >
                Join the Network
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white/10 text-white hover:bg-white/5 px-12 py-8 text-xl font-bold rounded-full w-full sm:w-auto"
              >
                Learn More
              </Button>
            </div>
            <div className="flex flex-wrap justify-center gap-12 opacity-40 grayscale group">
              {[
                "https://cdn.worldvectorlogo.com/logos/amadeus-3.svg",
                "https://cdn.worldvectorlogo.com/logos/stripe-2.svg",
                "https://cdn.worldvectorlogo.com/logos/supabase.svg",
                "https://cdn.worldvectorlogo.com/logos/next-js.svg",
              ].map((logo, i) => (
                <img
                  key={i}
                  src={logo}
                  className="h-8 transition-all group-hover:grayscale-0 group-hover:opacity-100"
                  alt="Partner Logo"
                />
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="px-6 lg:px-12 py-12 border-t border-white/5 bg-[#070d1f]">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-tr from-[#7011f6] to-[#d1bcff] rounded-lg flex items-center justify-center">
                <SparklesIcon className="text-white size-4" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                TripSage AI
              </span>
            </div>
            <div className="flex gap-8 text-sm font-medium text-white/40">
              <Link href="/" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link href="/" className="hover:text-white transition-colors">
                Terms of Service
              </Link>
              <Link href="/" className="hover:text-white transition-colors">
                Security
              </Link>
              <Link href="/" className="hover:text-white transition-colors">
                Contact
              </Link>
            </div>
            <p className="text-sm text-white/20">
              © <CurrentYear /> TripSage AI. All rights reserved.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
