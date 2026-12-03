# LIFEGUARD FINANCE
## Logo Concept & Brand Identity Specification

**Product:** Lifeguard Finance  
**Tagline:** Protect Your Future.  
**Document:** Logo Concept & Visual Identity Specification (v1.0)  
**Selected Concept:** Concept A — *"L" Shield & Rising Horizon*  
**Alignment:** [ARCHITECTURE_AND_PACKAGES.md](../ARCHITECTURE_AND_PACKAGES.md) · [README.md](../../README.md) · `@lifeguard/design-tokens`  

---

## 1. Brand Essence & Strategic Positioning

**Lifeguard Finance** is a mobile-first, offline-first, local-first personal financial protection and resilience platform designed to help individuals and families understand whether they can remain financially secure when regular income unexpectedly stops.

Unlike trading, crypto, or high-pressure wealth apps, Lifeguard Finance communicates **calm preparedness, quiet strength, privacy, and long-term protection**.

### Core Brand Attributes
- **Protective** — Safeguards family financial stability against unexpected disruptions.
- **Trustworthy** — Projects institutional-grade security and financial clarity.
- **Calm** — Reassuring and steady rather than alarmist or flashy.
- **Forward-Looking** — Focuses on financial runway, resilience, and future readiness.
- **Private & Local-First** — Clean, minimalist, uncluttered geometry reflecting zero-noise privacy by design.

---

## 2. Core Logo Concept & Symbolism Anatomy

The approved **Concept A** emblem unites **three core visual metaphors** into a single balanced, geometric ribbon mark:

| Visual Element | Metaphor & Meaning | Connection to Brand & Tagline |
|---|---|---|
| **1. Geometric Shield Frame** | Financial protection, security, and defense against sudden income loss. | Represents **"Guard"** in *Lifeguard Finance* and the verb **"Protect"** in *"Protect Your Future."* |
| **2. Stylized Monogram `"L"`** | Anchored at the heart of the shield as a strong vertical pillar of stability. | Establishes immediate brand recognition for **Lifeguard** even without accompanying text (App Icon / Favicon). |
| **3. Forward-Rising Horizon Curve** | A smooth, upward-sweeping teal-to-blue arc intersecting the base of the `"L"` and extending gently beyond the shield. | Symbolizes **"Your Future."** — steady forward momentum, financial runway, and rising above uncertainty. |
| **4. Continuous Ribbon Flow** | The top crest and lower shield cradle fold seamlessly with subtle directional shading. | Communicates resilience, adaptability, and holistic continuity across savings, emergency reserves, and family protection. |

### Why This Concept Works for Fintech
- **Zero visual clichés:** Avoids cartoonish lifebuoys, water splashes, coins, or generic dollar signs.
- **Instant legibility at small scales:** The shield silhouette, bold `"L"` stem, and sweeping arc remain recognizable at `32×32 px` app tray and notification sizes.
- **Balanced emotional tone:** The cool blue-to-teal transition feels secure and composed — aligning with the *no unnecessary pressure* design principle in [docs/README.md](../README.md).

---

## 3. Color Architecture & Design Token Alignment

Every color in the logo is drawn directly from Lifeguard Finance's centralized design system (`packages/design-tokens` and [ARCHITECTURE_AND_PACKAGES.md](../ARCHITECTURE_AND_PACKAGES.md)).

### 3.1 Emblem Palette
| Role | Hex | Visual Meaning |
|---|---|---|
| **Primary Trust Blue** | `#2563EB` | Core brand identity, financial reliability, institutional trust |
| **Luminous Sky Blue** | `#6EA8FE` | Dark-mode legibility, upper shield crest highlight, clarity |
| **Protective Teal** | `#0D9488` | Protection, preparedness, positive financial resilience |
| **Bright Resilience Teal** | `#42C6B5` | Horizon curve highlight, forward progress, dark-mode accent |

### 3.2 Surface & Typography Palette
| Element | Dark Theme | Light Theme |
|---|---|---|
| **Canvas / Background** | `#101827` (Midnight Navy) | `#F4F7FC` (Crisp Light Slate) |
| **`Lifeguard` Wordmark** | `#F8FAFC` (Crisp White) | `#101827` (Deep Navy) |
| **`Finance` Wordmark** | `#6EA8FE` (Primary Dark Blue) | `#2563EB` (Primary Light Blue) |
| **`Protect Your Future.` Tagline** | `#AABBD0` (Muted Slate Light) | `#65758D` (Muted Slate Dark) |

> **Color Rule:** Never introduce neon glows, casino-style rainbow gradients, or aggressive red accents into the logo. All brand treatments must remain within the Navy / Primary Blue / Protective Teal spectrum.

---

## 4. Typography & Lockup Hierarchy

The wordmark uses a clean, modern geometric sans-serif typeface aligned with the app's primary English font (**Inter**).

### Wordmark Composition
1. **Primary Name — `Lifeguard`**
   - Weight: **Bold (700)**
   - Case: Title Case (`Lifeguard`, never `LifeGuard` or `LIFEGUARD` in the primary lockup)
   - Role: Visual anchor establishing authority and immediate brand recall.
2. **Category Qualifier — `Finance`**
   - Weight: **Regular / Medium (400–500)**
   - Color: Primary Brand Blue (`#6EA8FE` on Dark / `#2563EB` on Light)
   - Role: Creates clear typographic contrast with `Lifeguard` while keeping the lockup light and modern.
3. **Tagline — `Protect Your Future.`**
   - Weight: **Regular (400)**
   - Scale: ~36–40% of the primary wordmark height, centered beneath `Lifeguard Finance`
   - Punctuation: Always includes the terminal period (`.`) to convey calm certainty and finality.

---

## 5. Official Logo Variants & Asset Inventory

All production assets are derived from the exact same Concept A master emblem to guarantee 100% visual consistency across platforms.

### 5.1 Asset Directory Map
| Variant | Purpose | Dimensions / Format | Repository Path |
|---|---|---|---|
| **App Icon (Master)** | iOS App Store, Android launcher icon | `1024×1024` PNG | [apps/mobile/assets/icon.png](../../apps/mobile/assets/icon.png) |
| **Android Adaptive Icon** | Android adaptive foreground layer | `1024×1024` PNG | [apps/mobile/assets/adaptive-icon.png](../../apps/mobile/assets/adaptive-icon.png) |
| **Splash Screen Logo** | App launch splash (`#101827` canvas) | PNG | [apps/mobile/assets/splash-icon.png](../../apps/mobile/assets/splash-icon.png) |
| **Brand App Icon** | Docs, store badges, favicons | `1024×1024` PNG | [apps/mobile/assets/brand/app-icon.png](../../apps/mobile/assets/brand/app-icon.png) |
| **Full Lockup (Dark)** | Dark theme onboarding, splash, decks | PNG | [apps/mobile/assets/brand/logo-dark.png](../../apps/mobile/assets/brand/logo-dark.png) |
| **Full Lockup (Light)** | Light theme onboarding, docs, print | PNG | [apps/mobile/assets/brand/logo-light.png](../../apps/mobile/assets/brand/logo-light.png) |

### 5.2 Visual Previews

#### App Icon Mark (1:1, Dark)
![Lifeguard Finance App Icon](../../apps/mobile/assets/brand/app-icon.png)

#### Full Brand Lockup — Dark Theme (`#101827`)
![Lifeguard Finance Dark Lockup](../../apps/mobile/assets/brand/logo-dark.png)

#### Full Brand Lockup — Light Theme (`#F4F7FC`)
![Lifeguard Finance Light Lockup](../../apps/mobile/assets/brand/logo-light.png)

---

## 6. Clear Space, Safe Zones & Minimum Sizes

### 6.1 Clear Space
Maintain a minimum clear-space buffer around the emblem and full lockup equal to **at least `20%` of the emblem's height** on all four sides. No UI controls, borders, or text may enter this quiet zone.

### 6.2 Mobile Icon Safe Zones
- **iOS Rounded-Square Mask:** The 1:1 `icon.png` includes ~20% outer margin on all sides so Apple's continuous-corner squircle mask never clips the horizon arc.
- **Android Adaptive Icon:** Keep the emblem centered within the inner `66%` circular safe zone of `adaptive-icon.png`, paired with `backgroundColor: "#101827"` in `app.json`.

### 6.3 Minimum Scale Guidelines
| Variant | Digital Minimum | Usage Guidance |
|---|---|---|
| **Emblem / App Icon Only** | `24×24 px` | Favicons, tab badges, compact headers |
| **Full Lockup (with Tagline)** | `160 px` width | Onboarding, splash screen, login / App Lock gate, documentation |
| **Wordmark without Tagline** | `110 px` width | Compact navigation bars where the tagline would fall below `10 px` |

---

## 7. Brand Integrity Guardrails (Do's & Don'ts)

### Do
- Use **Dark Lockup** (`logo-dark.png`) on `#101827` or `#1C2940` surfaces.
- Use **Light Lockup** (`logo-light.png`) on `#F4F7FC` or `#FFFFFF` surfaces.
- Use the **App Icon Mark** (`app-icon.png`) whenever the container is square, circular, or too compact for readable tagline text.
- Preserve exact aspect ratios when scaling.

### Don't
- Do **not** stretch, skew, or rotate the shield emblem.
- Do **not** mix different emblem concepts across app icon, splash screen, and web/docs.
- Do **not** place the Dark Lockup on light backgrounds or the Light Lockup on dark backgrounds.
- Do **not** add drop shadows, outer neon glows, or heavy outlines around the mark.
- Do **not** alter the capitalization or punctuation of `Lifeguard Finance` or `Protect Your Future.`.

---

## 8. Mobile App Integration Reference

The exported PNG assets are wired into the Expo configuration at [apps/mobile/app.json](../../apps/mobile/app.json):

```json
{
  "expo": {
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#101827"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#101827"
      }
    }
  }
}
```

### Recommended In-App Placements
1. **Splash Screen:** `splash-icon.png` centered on `#101827` (`resizeMode: "contain"`).
2. **Onboarding Hero (`apps/mobile/app/onboarding.tsx`):** `logo-dark.png` (Dark Theme) / `logo-light.png` (Light Theme) dynamically switched via `ThemeProvider`.
3. **App Lock Gate (`apps/mobile/src/components/AppLockGate.tsx`):** Compact `app-icon.png` (`64×64` or `72×72`) above the PIN / Biometric unlock prompt to reinforce security and trust.
4. **Profile / About Section:** Small emblem + app version (`Lifeguard Finance v0.1.0`).
