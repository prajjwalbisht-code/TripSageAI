---
# TripSage AI Design System Configuration
# Based on the design.md specification: https://github.com/google-labs-code/design.md

tokens:
  colors:
    light:
      background: "hsl(0 0% 100%)"
      foreground: "hsl(222 47% 11%)"
      primary: "hsl(222 47% 11%)"
      primary-foreground: "hsl(210 40% 98%)"
      secondary: "hsl(0 0% 96%)"
      secondary-foreground: "hsl(222 47% 11%)"
      accent: "hsl(0 0% 96%)"
      accent-foreground: "hsl(222 47% 11%)"
      muted: "hsl(0 0% 96%)"
      muted-foreground: "hsl(215 16% 38%)"
      border: "hsl(0 0% 89%)"
      input: "hsl(0 0% 89%)"
      ring: "hsl(222 47% 11%)"
      success: "hsl(142 71% 36%)"
      warning: "hsl(38 92% 50%)"
      destructive: "hsl(0 84% 60%)"
      info: "hsl(221 83% 53%)"
      highlight: "hsl(221 83% 53%)"
    dark:
      background: "hsl(222 47% 4%)"
      foreground: "hsl(210 40% 98%)"
      primary: "hsl(210 40% 98%)"
      primary-foreground: "hsl(222 47% 11%)"
      secondary: "hsl(223 28% 12%)"
      secondary-foreground: "hsl(210 40% 98%)"
      accent: "hsl(223 28% 12%)"
      accent-foreground: "hsl(210 40% 98%)"
      muted: "hsl(223 28% 12%)"
      muted-foreground: "hsl(215 20% 70%)"
      border: "hsl(223 24% 16%)"
      input: "hsl(223 24% 16%)"
      ring: "hsl(210 40% 98%)"
      success: "hsl(142 71% 45%)"
      warning: "hsl(48 96% 53%)"
      destructive: "hsl(0 63% 31%)"
      info: "hsl(221 83% 66%)"
      highlight: "hsl(221 83% 66%)"
  typography:
    fontFamilies:
      sans: "Geist Sans, system-ui, arial"
      mono: "Geist Mono, ui-monospace, SFMono-Regular, Consolas, monospace"
    baseSize: "16px"
    weights:
      normal: 400
      medium: 500
      semibold: 600
      bold: 700
  radii:
    default: "0.75rem"
    lg: "0.75rem"
    md: "calc(0.75rem - 2px)"
    sm: "calc(0.75rem - 4px)"
  motion:
    wave: "wave 1.5s ease-in-out infinite"
    shimmer: "shimmer 2s infinite"
    pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
  shadows:
    sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)"
    xs: "0 1px 2px 0 rgba(0, 0, 0, 0.05)"

---

# TripSage AI: The Modern Concierge

## 1. Overview & Creative Vision
The TripSage AI design system, **"The Modern Concierge,"** is built to bridge the gap between technical AI performance and premium travel hospitality. It avoids the neon "sci-fi" tropes of many AI apps, instead opting for a monochrome, high-contrast palette that signals reliability, clarity, and sophistication.

The core objective is to provide a "Data-First" canvas where complex travel itineraries and AI-generated insights are presented with editorial precision.

---

## 2. Visual Principles

### Monochrome Mastery
The system relies on a stark monochrome base. In Light mode, this means crisp white backgrounds (`#ffffff`) with deep navy-black text (`hsl(222 47% 11%)`). In Dark mode, the colors invert to a deep obsidian base (`hsl(222 47% 4%)`) with paper-white text. This high contrast ensures that content remains readable in various travel environments (bright airport lounges or dark hotel rooms).

### The "Blue Focus" Rule
Color is used as a functional tool, not a decorative one. A single accent hue—**Technical Blue** (`info`/`highlight`)—is used to draw the eye to AI-generated suggestions, active selection states, and informational callouts. If an element is blue, it is likely "AI-Enhanced" or "Actionable."

### Technical Typography
We use **Geist Sans** for all UI and body copy. Geist’s design, inspired by the precision of code editors, lends the application a sense of technical competence and modern utility. **Geist Mono** is reserved for metadata, timestamps, and budget figures, reinforcing the "Calculated/Accurate" nature of the TripSage platform.

---

## 3. Depth & Layering

### Tonal Elevation
Instead of heavy drop shadows, TripSage uses tonal layering to define hierarchy. 
- **Base**: The standard `background` color.
- **Surface**: `card` or `popover` surfaces use subtle borders (`border` token) and a `shadow-sm` to lift off the base.
- **Interaction**: Muted states (`muted` token) provide a "soft touch" for non-essential controls or background fills.

### Soft Geometry
The system uses a standard `0.75rem` (12px) corner radius across all major components (Cards, Buttons, Inputs). This "Soft Geometry" balances the sharp technical typography, making the interface feel approachable and modern rather than aggressive.

---

## 4. Motion & Vitality

Motion in TripSage AI is subtle and "ghost-like," designed to signal that the AI is thinking without distracting the user.
- **Shimmering**: Used during skeleton loading to provide a sense of progress.
- **Pulse**: Used sparingly for "Live" data or active AI processing states.
- **Wave**: Used for indeterminate progress bars, mimicking a calm, rhythmic flow of data.

---

## 5. Implementation Notes
- **Semantic Tokens**: Always use semantic variables (e.g., `primary`, `muted`, `accent`) rather than raw hex values.
- **Dark Mode**: Support is mandatory. Ensure that all components respect the `dark` class and use the inverted HSL tokens.
- **Accessibility**: High contrast ratios must be maintained. The `foreground` and `primary` tokens are specifically tuned for AA compliance on their respective backgrounds.
