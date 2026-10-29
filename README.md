# LegalFlow Bangladesh

Build a complete mobile-first cloud-based SaaS application called "CaseDairy" 

for lawyers and law firms in Bangladesh. This is Step 1 of a multi-step 

build — focus only on the Design System, Landing Page, and App Shell with 

navigation. Do not build any backend features yet. Use Supabase as the 

backend (I will connect it separately).



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 1: DESIGN SYSTEM & THEME

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



Create a consistent design system with the following tokens that will be 

used throughout the entire application:



COLOR PALETTE:

- Primary: #1B3A6B (deep navy blue — trust, professionalism)

- Primary Light: #2E5EAA (medium blue for hover states)

- Primary Dark: #0F2240 (dark navy for active states)

- Accent/Gold: #C9A84C (golden — authority, justice)

- Accent Light: #E8C96D (lighter gold for highlights)

- Success: #16A34A (green for positive status)

- Warning: #D97706 (amber for pending/warning status)

- Danger: #DC2626 (red for urgent/overdue items)

- Background: #F8F9FC (very light blue-gray page background)

- Surface: #FFFFFF (white for cards and panels)

- Surface Secondary: #F1F5F9 (light gray for alternate backgrounds)

- Text Primary: #0F172A (near-black for headings)

- Text Secondary: #475569 (medium gray for body text)

- Text Muted: #94A3B8 (light gray for hints and placeholders)

- Border: #E2E8F0 (subtle borders)

- Border Focus: #2E5EAA (blue border on focused inputs)



TYPOGRAPHY:

- Font Family: Inter (import from Google Fonts)

- Heading 1: 28px, font-weight 700, color Text Primary

- Heading 2: 22px, font-weight 600, color Text Primary

- Heading 3: 18px, font-weight 600, color Text Primary

- Body Large: 16px, font-weight 400, color Text Secondary

- Body: 14px, font-weight 400, color Text Secondary

- Body Small: 12px, font-weight 400, color Text Muted

- Label: 13px, font-weight 500, color Text Primary



SPACING SYSTEM: Use 4px base unit — 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px



BORDER RADIUS:

- Small (buttons, badges): 8px

- Medium (cards, inputs): 12px

- Large (modals, sheets): 16px

- Extra Large (bottom sheets): 20px top corners only



SHADOWS:

- Card Shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)

- Elevated Shadow: 0 4px 12px rgba(0,0,0,0.10), 0 2px 4px rgba(0,0,0,0.06)

- Modal Shadow: 0 20px 60px rgba(0,0,0,0.15)



REUSABLE COMPONENTS TO CREATE:

Create these as reusable React components:



1. Button component with variants:

   - Primary: solid navy background, white text, hover lightens

   - Secondary: white background, navy border and text

   - Accent: gold background, dark text

   - Ghost: transparent background, navy text

   - Danger: red background, white text

   - All buttons: 44px minimum height (touch-friendly), 8px border-radius

   - Loading state: spinner inside button, disabled appearance

   - Small/Medium/Large size variants



2. Card component:

   - White background, border-radius 12px, card shadow

   - Optional header with title and action button

   - Padding: 16px mobile, 20px desktop



3. Input component:

   - Height: 48px (touch-friendly)

   - Border: 1px solid Border color, radius 12px

   - Focus: Border Focus color outline, subtle shadow

   - Error state: red border, error message below

   - With optional leading icon and trailing icon

   - Label above input, helper text below



4. Badge component:

   - Variants: Active (green), Pending (amber), Closed (gray), 

     Urgent (red), New (blue)

   - Rounded pill shape, small text



5. Avatar component:

   - Circle shape, shows initials if no image

   - Sizes: Small (32px), Medium (40px), Large (56px)

   - Color background based on name initial



6. PageHeader component:

   - Title (H2), optional subtitle

   - Right side: optional action button

   - Used at top of every inner page



7. EmptyState component:

   - Centered icon (outlined), heading, subtext, optional CTA button

   - Used when a list has no items



8. LoadingSpinner component:

   - Navy colored spinning circle

   - Full page overlay variant and inline small variant



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 2: LANDING PAGE (Public Route: "/")

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



Create a beautiful, professional landing page for LegalFlow. 

This is shown to users who are NOT logged in.



HEADER / NAVBAR:

- Logo on the left: scales icon (⚖️) + "LegalFlow" text in navy, bold

- Navigation links (desktop only): Features, Pricing, About

- Right side: "লগইন করুন" (Login) ghost button + "বিনামূল্যে শুরু করুন" 

  (Start Free) primary button

- Mobile: hamburger menu that opens a slide-down menu

- Sticky on scroll with subtle shadow appearing on scroll



HERO SECTION:

- Full-width section, navy gradient background 

  (from #1B3A6B to #0F2240)

- Large headline in white: "আইনজীবীদের জন্য সর্বোচ্চ ব্যবস্থাপনা সফটওয়্যার"

  (below in English smaller text: "The Complete Practice Management 

  Software for Lawyers")

- Subheadline in light blue-gray: "মামলা ট্র্যাক করুন, মক্কেল পরিচালনা করুন, 

  কোর্ট তারিখ মনে রাখুন — সব এক জায়গায়"

- Two CTA buttons side by side: 

  1. "বিনামূল্যে ৩০ দিন ব্যবহার করুন" (gold/accent button, large)

  2. "ডেমো দেখুন" (white outline button)

- Below buttons: "কোনো ক্রেডিট কার্ড লাগবে না • সেটআপ ৫ মিনিটে" in small muted text

- Hero visual: a mockup of the app dashboard on a mobile phone 

  (use a simple styled representation with cards showing case data)



STATS BAR:

- 4 statistics in a row (or 2x2 on mobile):

  "৫০০+ আইনজীবী", "১০,০০০+ মামলা পরিচালিত", 

  "৯৮% সন্তুষ্ট গ্রাহক", "৩০ দিনের ফ্রি ট্রায়াল"

- White background, subtle border top and bottom



FEATURES SECTION:

- Section title: "কেন LegalFlow বেছে নেবেন?"

- 6 feature cards in a 3-column grid (2-column tablet, 1-column mobile):

  

  Feature 1: 📁 "কেস ম্যানেজমেন্ট"

  Description: "সব মামলার তথ্য এক জায়গায়। কানবান বোর্ডে সহজে ট্র্যাক করুন।"

  

  Feature 2: 📅 "কোর্ট ডেট রিমাইন্ডার"

  Description: "গুরুত্বপূর্ণ তারিখ আর মিস হবে না। ৭ দিন আগে থেকে স্বয়ংক্রিয় সতর্কতা।"

  

  Feature 3: 👥 "মক্কেল পোর্টাল"

  Description: "মক্কেলরা নিজেই তাদের কেসের আপডেট দেখতে পাবেন।"

  

  Feature 4: 💰 "ফি ও বিলিং"

  Description: "ইনভয়েস তৈরি, পেমেন্ট ট্র্যাক, আয়ের বিশ্লেষণ — সব এক জায়গায়।"

  

  Feature 5: 📄 "ডকুমেন্ট ম্যানেজমেন্ট"

  Description: "সব নথি ক্লাউডে সুরক্ষিত। যেকোনো সময় যেকোনো জায়গা থেকে অ্যাক্সেস।"

  

  Feature 6: 🤖 "AI সহকারী"

  Description: "আর্জি ড্রাফট, রিসার্চ, এবং কেস সামারি — AI দিয়ে সেকেন্ডে।"

  

  Each card: white background, card shadow, icon in gold circle at top,

  hover effect (slight lift with stronger shadow)



HOW IT WORKS SECTION:

- Section title: "কিভাবে শুরু করবেন?"

- 3 steps in a horizontal flow (vertical on mobile) with connecting arrow:

  Step 1: "অ্যাকাউন্ট তৈরি করুন" — Register icon

  Step 2: "আপনার অফিস সেটআপ করুন" — Setup icon  

  Step 3: "কাজ শুরু করুন!" — Rocket icon

- Each step: number badge (gold), title, short description



PRICING SECTION:

- Section title: "সহজ ও সাশ্রয়ী মূল্য"

- 3 pricing cards in a row (stacked on mobile):

  

  Card 1 - Solo Plan:

  - Price: ৳৯৯৯/মাস

  - Tag: "একক আইনজীবীর জন্য"

  - Features list (with checkmarks): ১ ব্যবহারকারী, সীমাহীন কেস, 

    কোর্ট রিমাইন্ডার, মক্কেল ব্যবস্থাপনা, ডকুমেন্ট স্টোরেজ ৫GB,

    ইনভয়েস তৈরি

  - CTA: "শুরু করুন" (secondary button)

  

  Card 2 - Team Plan (FEATURED — highlighted with navy background):

  - "সবচেয়ে জনপ্রিয়" badge in gold at top

  - Price: ৳২৪৯৯/মাস

  - Tag: "ছোট দলের জন্য"

  - Features: Solo সব ফিচার +, ৫ ব্যবহারকারী, টিম টাস্ক ম্যানেজমেন্ট,

    মক্কেল পোর্টাল, ডকুমেন্ট স্টোরেজ ২০GB, AI সহকারী, 

    অগ্রাধিকার সাপোর্ট

  - CTA: "শুরু করুন" (accent/gold button)

  

  Card 3 - Enterprise Plan:

  - Price: "কাস্টম মূল্য"

  - Tag: "বড় আইন ফার্মের জন্য"

  - Features: Team সব ফিচার +, সীমাহীন ব্যবহারকারী, 

    কাস্টম ইন্টিগ্রেশন, ডেডিকেটেড সাপোর্ট, ডেটা ব্যাকআপ

  - CTA: "আমাদের সাথে যোগাযোগ করুন" (secondary button)



TESTIMONIALS SECTION:

- Section title: "আমাদের গ্রাহকরা কী বলেন"

- 3 testimonial cards:

  Card 1: "অ্যাডভোকেট রহিম উদ্দিন, ঢাকা জজ কোর্ট" — 

    "LegalFlow ব্যবহারের পর আর কোনো তারিখ মিস হয়নি..."

  Card 2: "অ্যাডভোকেট সুমাইয়া বেগম, চট্টগ্রাম" — 

    "আমার ৪ জনের টিম এখন অনেক গোছানোভাবে কাজ করতে পারছি..."

  Card 3: "অ্যাডভোকেট করিম সাহেব, সিলেট" —

    "মক্কেলরা এখন পোর্টাল থেকেই সব আপডেট পান..."

- Each card: white, card shadow, 5-star rating (gold stars), quote text, 

  avatar with initials + name + court



FOOTER:

- Background: #0F2240 (dark navy)

- Logo + tagline on left

- 3 columns of links: Product (Features, Pricing, Demo), 

  Support (Help Center, Contact, FAQ), Legal (Privacy Policy, Terms)

- Bottom bar: "© 2025 LegalFlow. সর্বস্বত্ব সংরক্ষিত।"

- All text in white/light gray



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 3: APP SHELL & NAVIGATION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



After login, users see the App Shell. Create a layout wrapper component 

called AppLayout that wraps all authenticated pages.



MOBILE NAVIGATION (shown on screens < 768px):

Create a fixed bottom navigation bar:

- Height: 64px

- Background: white with top border

- 5 navigation items evenly spaced:

  1. Home icon (🏠) — label "হোম" — route "/dashboard"

  2. Cases icon (⚖️) — label "মামলা" — route "/cases"  

  3. Calendar icon (📅) — label "ক্যালেন্ডার" — route "/calendar"

  4. Clients icon (👥) — label "মক্কেল" — route "/clients"

  5. More icon (☰) — label "আরও" — opens a bottom sheet with remaining items



Active state: navy color for icon + label, small navy dot indicator below icon

Inactive state: gray icon + gray label



MORE BOTTOM SHEET (opens when "আরও" is tapped):

- Slides up from bottom, 60% screen height

- Handle bar at top (draggable to close)

- Grid of remaining navigation items:

  Documents (📄), Tasks (✅), Billing (💰), Team (👨‍💼), 

  Reports (📊), AI Assistant (🤖), Settings (⚙️)

- Each as a large tappable card with icon + label

- User profile card at bottom with avatar, name, role + logout button



DESKTOP SIDEBAR (shown on screens >= 768px):

- Fixed left sidebar, width: 260px

- Background: #1B3A6B (navy)

- Logo at top: ⚖️ LegalFlow in white, bold, with gold accent

- Navigation items list (white text, icons):

  

  Main Section:

  - Dashboard (home icon)

  - Cases / মামলা (scales icon)

  - Calendar / ক্যালেন্ডার (calendar icon)

  - Clients / মক্কেল (people icon)

  - Documents / নথি (file icon)

  - Tasks / টাস্ক (checklist icon)

  

  Financial Section (with section label "আর্থিক"):

  - Billing / বিলিং (invoice icon)

  - Reports / রিপোর্ট (chart icon)

  

  Tools Section (label "টুলস"):

  - AI Assistant (robot/sparkle icon)

  - Team / টিম (team icon)

  

  Bottom of sidebar (pinned):

  - Settings / সেটিংস (gear icon)

  - User profile card: avatar, name, role label

  - Logout button



Active nav item style: white background with 30% opacity, 

left border 3px gold/accent color, text bold

Hover style: white background 15% opacity

All items: 44px height, 16px horizontal padding, icon + text



DESKTOP MAIN CONTENT AREA:

- Left margin: 260px (sidebar width)

- Top header bar: 64px height, white background, shadow

  - Page title (changes per page)

  - Right side: notification bell icon (with badge count), 

    search icon, user avatar (opens profile dropdown)

- Content area below header: scrollable, padding 24px



MOBILE HEADER:

- 56px height, white background, bottom border

- Center: "LegalFlow" logo text in navy

- Left: hamburger/back button (context-aware)

- Right: notification bell + user avatar



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 4: PLACEHOLDER PAGES

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



Create placeholder pages for all main routes. Each placeholder should look 

professional with the page title, a relevant icon, and a "Coming Soon" 

style empty state using the EmptyState component. These will be replaced 

in future steps.



Create these routes with placeholder content:

- /dashboard — "ড্যাশবোর্ড" (will be built in Step 3)

- /cases — "মামলা ব্যবস্থাপনা"

- /calendar — "ক্যালেন্ডার ও কোর্ট তারিখ"

- /clients — "মক্কেল ব্যবস্থাপনা"

- /documents — "নথি ব্যবস্থাপনা"

- /tasks — "টাস্ক ম্যানেজমেন্ট"

- /billing — "বিলিং ও ইনভয়েস"

- /reports — "রিপোর্ট ও বিশ্লেষণ"

- /ai-assistant — "AI সহকারী"

- /team — "টিম ম্যানেজমেন্ট"

- /settings — "সেটিংস"



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 5: ROUTING & AUTH GUARD

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



Set up React Router with the following routing logic:



PUBLIC ROUTES (no auth required):

- "/" → Landing Page

- "/login" → Login page (basic placeholder for now, will be built in Step 2)

- "/register" → Register page (placeholder for Step 2)



PROTECTED ROUTES (require authentication):

- All /dashboard, /cases, /calendar etc. routes

- If user is not authenticated, redirect to "/login"

- If authenticated user visits "/" or "/login", redirect to "/dashboard"



Create an AuthGuard component that:

- Checks for a Supabase session

- Shows LoadingSpinner while checking

- Redirects appropriately



Create a basic auth context (AuthContext) using React Context that:

- Stores current user state

- Provides login, logout, and session check functions

- Will be fully implemented in Step 2



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 6: SUPABASE SETUP

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



Set up Supabase client configuration:



Install and configure @supabase/supabase-js



Create a supabase.js client file using environment variables:

- VITE_SUPABASE_URL

- VITE_SUPABASE_ANON_KEY



Create the following Supabase table (run this SQL in Supabase SQL editor):



-- Firm/Office profiles table

CREATE TABLE firm_profiles (

  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

  name TEXT NOT NULL,

  address TEXT,

  phone TEXT,

  email TEXT,

  logo_url TEXT,

  subscription_plan TEXT DEFAULT 'trial' 

    CHECK (subscription_plan IN ('trial', 'solo', 'team', 'enterprise')),

  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days'),

  created_at TIMESTAMPTZ DEFAULT NOW(),

  updated_at TIMESTAMPTZ DEFAULT NOW()

);



-- User profiles table (extends Supabase auth.users)

CREATE TABLE user_profiles (

  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,

  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,

  full_name TEXT NOT NULL,

  phone TEXT,

  role TEXT DEFAULT 'junior_lawyer' 

    CHECK (role IN ('owner', 'senior_lawyer', 'junior_lawyer', 'clerk', 'intern')),

  avatar_url TEXT,

  is_active BOOLEAN DEFAULT true,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  updated_at TIMESTAMPTZ DEFAULT NOW()

);



-- Enable Row Level Security

ALTER TABLE firm_profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;



-- RLS Policies

CREATE POLICY "Users can view their own firm" ON firm_profiles

  FOR SELECT USING (

    id IN (

      SELECT firm_id FROM user_profiles WHERE id = auth.uid()

    )

  );



CREATE POLICY "Users can view profiles in their firm" ON user_profiles

  FOR SELECT USING (

    firm_id IN (

      SELECT firm_id FROM user_profiles WHERE id = auth.uid()

    )

  );



CREATE POLICY "Users can update their own profile" ON user_profiles

  FOR UPDATE USING (id = auth.uid());



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SECTION 7: TECHNICAL REQUIREMENTS

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



DEPENDENCIES TO INSTALL:

- @supabase/supabase-js (database and auth)

- react-router-dom (routing)

- lucide-react (icons — use throughout the app)

- @tanstack/react-query (data fetching and caching)

- clsx or tailwind-merge (conditional class names)

- react-hot-toast (toast notifications)



MOBILE-FIRST REQUIREMENTS:

- All components must work perfectly on 375px width (iPhone SE)

- Touch targets minimum 44x44px

- No horizontal scroll on mobile

- Use Tailwind responsive prefixes: base styles for mobile, 

  md: for tablet, lg: for desktop

- Bottom navigation must not overlap content 

  (add padding-bottom: 80px to main content on mobile)

- Safe area insets for phones with notch: 

  use env(safe-area-inset-bottom) for bottom nav



PERFORMANCE:

- Use React.lazy() and Suspense for all route components

- LoadingSpinner as Suspense fallback



CODE QUALITY:

- TypeScript with proper interfaces

- All components in separate files under /src/components/

- All pages in /src/pages/

- Shared utilities in /src/utils/

- Supabase client in /src/lib/supabase.ts

- Auth context in /src/contexts/AuthContext.tsx

- Add JSDoc comments to all major components



━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

FINAL CHECKLIST

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



After building, verify:

✓ Landing page looks professional on mobile (375px) and desktop (1280px)

✓ Bottom nav visible on mobile, sidebar visible on desktop

✓ All placeholder pages accessible via navigation

✓ No console errors

✓ Routing works (protected routes redirect to /login)

✓ Supabase client initialized (no connection errors)

✓ All text in Bengali where specified

✓ Design tokens applied consistently

✓ Loading spinner shows while auth state is being checked

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://casediary.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bdd86d5e-3f93-4c92-adaf-2a90ccb1aefb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
