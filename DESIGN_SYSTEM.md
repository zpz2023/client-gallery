# Design System - Pic-Time Inspired Editorial Theme

## 🎨 Design Philosophy

This gallery platform features an **editorial, magazine-style aesthetic** inspired by Pic-Time 2.0, combining:
- Dramatic typography with generous whitespace
- Refined color palette with clean whites and sophisticated grays
- Smooth animations and transitions
- Pill-shaped buttons and rounded elements
- Shadow-based depth and hierarchy

---

## 📐 Typography

### Display & Hero Text
```tsx
// Display - Largest, most dramatic
<h1 className="text-display">
  // 6xl sm:7xl lg:8xl, font-light, tracking-tight
</h1>

// Hero - Large section headers
<h2 className="text-hero">
  // 4xl sm:5xl lg:6xl, font-light, tracking-tight
</h2>
```

### Font Families
- **Serif:** Cormorant Garamond (headers, display text)
- **Sans:** DM Sans Variable (body, UI elements)

### Font Smoothing
```css
-webkit-font-smoothing: antialiased;
-moz-osx-font-smoothing: grayscale;
font-feature-settings: "kern" 1, "liga" 1;
```

---

## 🎨 Color Palette

### Light Theme (Primary)
```css
--paper: #ffffff           /* Pure white background */
--paper-warm: #fdfcfb      /* Slight warmth for sections */
--ink: #1a1a1a             /* Primary text */
--ink-light: #404040       /* Secondary text */
--muted: #737373           /* Tertiary text */
--muted-light: #a3a3a3     /* Placeholder text */
--line: #e5e5e5            /* Borders, dividers */
--line-light: #f5f5f5      /* Subtle backgrounds */
--heart: #dc2626           /* Favorite/love accent */
--accent: #3b82f6          /* Interactive blue */
--accent-dark: #2563eb     /* Hover state */
```

### Dark Theme (Prepared)
```css
--dark-bg: #0a0a0a         /* Deep black background */
--dark-surface: #1a1a1a    /* Cards, elevated surfaces */
--dark-muted: #737373      /* Muted text on dark */
```

---

## 🔘 Buttons

### Button Variants

#### 1. Primary (Filled)
```tsx
<button className="btn-pill btn-primary">
  Download Gallery
</button>
```
- Black background, white text
- Hover: Slightly lighter background
- Scale: 1.05x on hover
- Shadow: Medium on hover

#### 2. Secondary (Outlined)
```tsx
<button className="btn-pill btn-secondary">
  View Lists
</button>
```
- Transparent background, black border (2px)
- Hover: Black background, white text
- Scale: 1.05x on hover

#### 3. Ghost (Transparent)
```tsx
<button className="btn-pill btn-ghost">
  Close
</button>
```
- Transparent background
- Hover: Light gray background
- No border

### Button Styling
```css
.btn-pill {
  @apply rounded-full px-8 py-3.5 text-sm font-medium;
  @apply transition-all duration-300;
  @apply hover:shadow-medium hover:scale-105;
}
```

---

## 📦 Spacing Scale

### Extended Spacing
```js
spacing: {
  18: '4.5rem',  // 72px
  22: '5.5rem',  // 88px
  30: '7.5rem',  // 120px
}
```

### Editorial Margins
- **Page padding**: `px-6 sm:px-10 lg:px-16`
- **Section padding**: `py-16 sm:py-20 lg:py-24`
- **Card padding**: `p-8` to `p-10`
- **Element gaps**: `gap-6 sm:gap-8 lg:gap-10`

---

## 🌓 Shadows

### Soft Shadow (Subtle)
```css
box-shadow: 0 2px 15px -3px rgba(0, 0, 0, 0.07),
            0 10px 20px -2px rgba(0, 0, 0, 0.04);
```
Use for: Hover states, elevated cards

### Medium Shadow (Prominent)
```css
box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.08),
            0 12px 25px -5px rgba(0, 0, 0, 0.06);
```
Use for: Modals, active buttons, important elements

---

## 🎞️ Animations

### Fade In
```css
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.fade-in { 
  animation: fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both; 
}
```

### Slide Up
```css
@keyframes slide-up {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: none; }
}
.cover-in { 
  animation: slide-up 1.2s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both; 
}
```

### Scale In
```css
@keyframes scale-in {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
.scale-in {
  animation: scale-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}
```

### Shimmer (Loading)
```css
@keyframes shimmer {
  0% { background-position: -1000px 0; }
  100% { background-position: 1000px 0; }
}
.skeleton {
  background: linear-gradient(90deg, #f5f5f5 0%, #e5e5e5 20%, #f5f5f5 40%);
  animation: shimmer 2s infinite linear;
}
```

---

## 📸 Photo Grid

### Editorial Masonry Layout
```tsx
<div className="grid-editorial">
  {/* Photo cards */}
</div>
```

```css
.grid-editorial {
  @apply columns-1 gap-6 sm:columns-2 sm:gap-8 lg:columns-3 lg:gap-10;
}
```

### Photo Cards
```css
.photo-card {
  @apply mb-6 break-inside-avoid overflow-hidden bg-line-light;
  @apply transition-all duration-500 sm:mb-8 lg:mb-10;
  @apply hover:shadow-soft hover:scale-[1.02];
}
```

### Hover Effects
- **Image scale**: 1.05x with 700ms transition
- **Card elevation**: Subtle shadow appears
- **Card scale**: 1.02x zoom
- **Smooth easing**: Duration 500ms-700ms

---

## 🎯 Border Radius

### Extended Radius Scale
```js
borderRadius: {
  'xl': '1rem',    // 16px
  '2xl': '1.5rem', // 24px
  '3xl': '2rem',   // 32px
}
```

### Usage
- **Buttons**: `rounded-full` (pill shape)
- **Cards**: `rounded-2xl` to `rounded-3xl`
- **Inputs**: `rounded-full` for search/email
- **Photos**: No border radius (editorial style)

---

## 🔄 Transitions

### Duration Scale
```css
duration-200  /* Fast interactions (hover) */
duration-300  /* Button states */
duration-500  /* Card animations */
duration-700  /* Image zooms */
```

### Easing Curves
```css
/* Smooth, natural motion */
cubic-bezier(0.16, 1, 0.3, 1)

/* Standard ease-out */
ease-out
```

---

## 📱 Responsive Breakpoints

```js
sm: '640px'   // Tablet
md: '768px'   // Small laptop
lg: '1024px'  // Desktop
xl: '1280px'  // Large desktop
```

### Responsive Typography
```tsx
// Display text scales smoothly
text-6xl       // Mobile: 3.75rem (60px)
sm:text-7xl    // Tablet: 4.5rem (72px)
lg:text-8xl    // Desktop: 6rem (96px)
```

---

## ♿ Accessibility

### Focus States
```css
focus-visible:outline-2 
focus-visible:outline-offset-4 
focus-visible:outline-ink
```

### ARIA Labels
- All interactive elements have proper `aria-label`
- Buttons have `aria-pressed` for toggle states
- Modal has `role="dialog"` and `aria-modal="true"`

### Keyboard Navigation
- Tab navigation works in lightbox
- Arrow keys for photo navigation
- Escape to close modals
- Enter to submit forms

### Motion Preferences
```css
@media (prefers-reduced-motion: reduce) {
  .fade-in,
  .cover-in,
  .scale-in,
  .btn-pill,
  .photo-card {
    animation: none;
    transition: none;
  }
}
```

---

## 🎨 Component Examples

### Hero Header
```tsx
<header className="relative h-[92svh] min-h-[600px] bg-dark-bg">
  <img className="absolute inset-0 opacity-90" />
  <div className="bg-gradient-to-b from-black/40 to-black/60" />
  <div className="px-8 py-12 sm:py-16">
    <h1 className="text-display text-white">
      Gallery Title
    </h1>
  </div>
</header>
```

### Navigation Bar
```tsx
<nav className="sticky top-0 z-30 h-20 border-b bg-white/95 backdrop-blur-xl">
  <div className="max-w-[1800px] px-6 sm:px-10 lg:px-16">
    {/* Nav items */}
  </div>
</nav>
```

### Modal
```tsx
<div className="fixed inset-0 bg-black/60 backdrop-blur-md">
  <div className="scale-in max-w-lg rounded-3xl bg-white p-10 shadow-medium">
    <h2 className="text-hero text-center">Modal Title</h2>
    <button className="btn-pill btn-primary mt-6 w-full">
      Continue
    </button>
  </div>
</div>
```

### Photo Grid
```tsx
<div className="grid-editorial">
  <div className="photo-card fade-in">
    <button className="w-full overflow-hidden">
      <img className="transition-transform duration-700 group-hover:scale-105" />
    </button>
    <FavoriteButton />
  </div>
</div>
```

---

## 🎯 Design Principles

### 1. Editorial First
- Large, dramatic typography
- Generous whitespace
- Magazine-like layouts
- Professional, refined aesthetic

### 2. Smooth Interactions
- All transitions ease naturally
- Hover states are subtle but noticeable
- Animations respect motion preferences
- Focus states are clear

### 3. Hierarchy Through Scale
- Typography sizes create clear hierarchy
- Spacing reinforces importance
- Shadows add depth
- Color is used sparingly for accents

### 4. Mobile-First Responsive
- All spacing scales down gracefully
- Typography adjusts for readability
- Touch targets are large enough (44px min)
- Interactions work on touch devices

### 5. Accessibility Always
- WCAG AA contrast ratios
- Keyboard navigation throughout
- Screen reader friendly
- Motion can be disabled

---

## 🚀 Usage Guidelines

### Do ✅
- Use pill buttons for primary actions
- Apply generous spacing in editorial layouts
- Scale typography dramatically for impact
- Use shadows to create depth
- Animate entrances smoothly
- Maintain whitespace

### Don't ❌
- Mix rounded and sharp corners
- Use colors for decoration only
- Overcrowd with elements
- Forget hover states
- Skip focus indicators
- Ignore motion preferences

---

## 🎨 Future Enhancements

Ready to implement:
- **Dark mode toggle** - Colors already defined
- **Custom color themes** - Primary/accent color picker
- **Grid layout options** - 7 Pic-Time style grid types
- **Font set selection** - Multiple font pairings
- **Animation preferences** - Loading animation styles
- **Cover design templates** - Multiple header styles

---

This design system creates a **professional, editorial gallery experience** that rivals Pic-Time while maintaining superior functionality.
