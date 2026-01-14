# Employee Burnout Assessment Platform - Design Guidelines

## Design Approach
**Reference-Based: Modern Health + Headspace Enterprise**
Drawing from professional wellness platforms that balance clinical credibility with approachable design. The interface should feel like a trusted healthcare tool—calm, professional, and reassuring.

## Typography
**Primary Font:** Inter (Google Fonts) - Modern, highly legible, excellent for data
**Secondary Font:** Inter (same family for consistency)

Hierarchy:
- H1: text-4xl md:text-5xl font-bold tracking-tight
- H2: text-3xl md:text-4xl font-semibold
- H3: text-2xl font-semibold
- Body: text-base leading-relaxed
- Small/Meta: text-sm text-gray-600
- Stats/Numbers: text-5xl font-bold tabular-nums

## Layout System
**Spacing Units:** Consistently use 4, 6, 8, 12, 16, 20, 24, 32 (as in p-4, mt-8, gap-6)

**Containers:**
- Full-width: w-full with inner max-w-7xl mx-auto px-4
- Content: max-w-4xl mx-auto
- Narrow forms: max-w-2xl mx-auto
- Dashboard cards: max-w-6xl mx-auto

**Grid Systems:**
- Dashboard: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- Assessment questions: Single column, max-w-2xl
- Results visualization: 2-column split on desktop

## Component Library

**Navigation:**
Clean top nav with logo left, main links center, user profile right. Sticky on scroll. Height: h-16. Include: Dashboard, Assessments, Reports, Resources, Profile.

**Cards (Shadcn):**
Elevated cards with subtle shadow (shadow-sm hover:shadow-md transition). Rounded-xl borders. Padding p-6. Use for dashboard metrics, assessment previews, results sections.

**Buttons (Shadcn):**
- Primary: Full width on mobile, auto on desktop, rounded-lg, px-8 py-3
- Secondary: Outlined variant
- When on images: backdrop-blur-md bg-white/90 (NO hover states defined here)

**Forms:**
- Large, comfortable input fields (h-12)
- Labels above inputs with text-sm font-medium
- Helper text below in text-xs text-gray-500
- Generous spacing between fields (space-y-6)
- Progress indicators for multi-step assessments

**Data Visualization:**
- Use Recharts-style circular progress for burnout scores
- Horizontal bar charts for category breakdowns
- Trend line graphs for historical data
- Color-coded severity indicators (low-medium-high zones)

**Assessment Questions:**
- Radio buttons/checkboxes with large touch targets (min-h-14)
- Full-width clickable areas for options
- Visual feedback on selection
- Progress bar at top showing completion

## Images

**Hero Section (Landing):**
Large hero image (h-[600px]) showing diverse professionals in calm, collaborative workspace. Natural lighting, authentic emotions. Position: Left-aligned content with image on right (lg:grid-cols-2) or full-width background with centered overlay text.

**Dashboard:**
Abstract wellness illustrations (simple line art or gradient shapes) in empty states. Small profile photos for team members if applicable.

**Assessment Pages:**
Calming abstract backgrounds (soft gradients, geometric patterns) behind assessment cards—subtle, non-distracting.

**Results/Reports:**
Infographic-style visualizations showing burnout indicators. Use illustrations for recommendations sections.

## Key Pages Structure

**Landing Page:**
1. Hero with image: "Understand and Address Employee Burnout" + primary CTA
2. Three-column features: Early Detection, Data-Driven Insights, Actionable Solutions
3. How It Works: 3-step process with numbers and icons
4. Stats section: "X employees assessed, Y% reduction in burnout"
5. Testimonials: 2-column cards with company logos
6. Final CTA: "Start Your First Assessment"

**Dashboard:**
Header with welcome message and quick stats (3-card row: Active Assessments, Team Health Score, At-Risk Employees)
Recent Assessments grid (cards with status badges)
Trends chart showing team burnout levels over time
Quick actions sidebar: Start Assessment, View Reports, Schedule Check-in

**Assessment Flow:**
Clean single-question-per-screen OR grouped sections (max 3-4 questions visible)
Large, clear options with ample spacing
Sticky progress bar and navigation
Autosave indicators

**Results Page:**
Overall score in large circular gauge (center hero)
Breakdown by categories (grid of smaller metrics)
Detailed insights in accordion/expandable sections
Personalized recommendations cards
Export/Share options in header

**Accessibility Implementation:**
- ARIA labels on all interactive elements
- Keyboard navigation with visible focus states (ring-2 ring-blue-500)
- Color contrast ratios meeting WCAG AA (text-gray-900 on white, white on blue-600)
- Skip navigation links
- Form field error states with both color and icons
- Alt text for all images
- Screen reader announcements for dynamic content