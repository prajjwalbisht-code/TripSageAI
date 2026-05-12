/**
 * @fileoverview Next.js root layout component with global providers and fonts.
 */

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import "./globals.css";
import "katex/dist/katex.min.css";
import type { Viewport } from "next";
import { BotIdClientProvider } from "@/components/providers/botid-client";
import { PerformanceMonitor } from "@/components/providers/performance-provider";
import { TelemetryProvider } from "@/components/providers/telemetry-provider";
import { getServerOrigin } from "@/lib/url/server-origin";

/**
 * Application metadata for SEO and social sharing.
 */
export const metadata: Metadata = {
  authors: [{ name: "TripSage Team" }],
  description: "Plan your perfect trip with AI-powered recommendations and insights",
  keywords: ["travel", "AI", "planning", "trips", "budget", "itinerary"],
  metadataBase: new URL(getServerOrigin()),
  openGraph: {
    description: "Plan smarter trips with AI-powered recommendations and itineraries.",
    siteName: "TripSage AI",
    title: "TripSage AI",
    type: "website",
  },
  title: {
    default: "TripSage AI",
    template: "%s | TripSage AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "TripSage AI",
  },
};

/**
 * Viewport configuration for responsive design.
 */
export const viewport: Viewport = {
  initialScale: 1,
  width: "device-width",
};

/**
 * Defines the application's root HTML structure, applies Geist fonts,
 * and installs global client-side providers that do not depend on request-bound APIs.
 *
 * @param props.children - Page content to render inside the app shell.
 * @returns The root HTML element tree for the application.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,500;1,600;1,700;1,800;1,900&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <TelemetryProvider />
        <BotIdClientProvider />
        <PerformanceMonitor>{children}</PerformanceMonitor>
      </body>
    </html>
  );
}
