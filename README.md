# Worker Shift

A professional mobile app for monitoring, optimally scheduling, and managing work shifts between companies and their shift-based employees. Built with React Native, TypeScript, and Supabase.

![Worker Shift](https://img.shields.io/badge/React%20Native-Expo-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue) ![Supabase](https://img.shields.io/badge/Supabase-Ready-green)

## Features

### For Admins
- **Dashboard** — Real-time overview of staff, active shifts, attendance, and pending requests
- **Shift Management** — Create, schedule, and assign shifts with department and location tracking
- **Staff Management** — View team members, skills, and approve time-off requests
- **AI Schedule Optimizer** — Intelligent shift assignment based on skills, availability, and workload balance
- **Performance Analytics** — AI-powered staff performance analysis with actionable recommendations
- **Notifications** — Shift assignments, time-off requests, and performance alerts

### For Staff
- **Home Dashboard** — Clock in/out, view active jobs, and upcoming shifts
- **My Shifts** — Full schedule with shift details and status
- **Job Management** — View, start, and complete assigned tasks during shifts
- **AI Performance Insights** — Personal performance analysis with strengths and improvement areas
- **Profile** — View employee details, skills, and company info

### AI Features
- Staff performance analysis based on shift job completion, quality scores, and punctuality
- Intelligent schedule optimization considering skills, availability, and hour limits
- Actionable recommendations for staff development and scheduling
- Optional OpenAI integration for enhanced natural language analysis

### Design
- Clean glassmorphic UI with light blue accent (#4A9EFF)
- Frosted glass cards with blur effects
- Professional typography and spacing
- Responsive layouts for phones and tablets

## Quick Start

### Prerequisites
- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your phone (for testing)

### Installation

```bash
# Clone and install
cd bulwark1
npm install

# Start the development server
npm start
```

Scan the QR code with Expo Go (Android) or Camera app (iOS).

### Demo Mode

No Supabase setup required! On the login screen, tap:
- **Admin Demo** — Explore admin dashboard, shift management, analytics
- **Staff Demo** — Experience staff clock-in, jobs, and performance views

## Supabase Setup (Production)

1. Create a project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the SQL Editor
3. Run `supabase/onboarding.sql` (company workspace + staff invites)
4. Optional: run `supabase/seed.sql` for sample companies/shifts
5. Keep **Confirm email** enabled under Authentication → Providers → Email
6. Fix URL Configuration (see `supabase/EMAIL_CONFIRMATION.md`):
   - **Site URL:** `workershift://auth/callback`
   - **Redirect URLs:** `workershift://**` and `exp://**`
7. Copy `.env.example` to `.env` and fill in your credentials
8. Restart Expo (`npx expo start --clear`)

### How accounts work

| Role | How they join |
|------|----------------|
| **Admin / manager** | Signs up → onboards company → opens confirmation link once → signs in |
| **Staff** | Admin adds them in **Team** → Staff ID + invite code → staff sets password → confirms email → signs in |

### Sample companies (from seed.sql)

| Company | Industry | ID |
|---------|----------|-----|
| Acme Healthcare Group | Healthcare | `a1111111-1111-1111-1111-111111111111` |
| Harbor Hospitality | Hospitality | `a2222222-2222-2222-2222-222222222222` |
| SwiftLogix Logistics | Logistics | `a3333333-3333-3333-3333-333333333333` |
| Northside Retail Co. | Retail | `a4444444-4444-4444-4444-444444444444` |

Acme includes departments, jobs, shift templates, and upcoming shifts. After creating your own company via the app, you can ignore seed companies unless you want to explore them in the dashboard.
## Project Structure

```
app/                    # Expo Router screens
  (auth)/               # Login & registration
  (admin)/              # Admin tab screens
  (staff)/              # Staff tab screens
src/
  components/           # Reusable UI components
    ui/                 # Glassmorphic design system
    layout/             # Screen containers & backgrounds
  services/             # API & business logic
  stores/               # Zustand state management
  types/                # TypeScript interfaces
  theme/                # Colors, typography, spacing
  data/                 # Demo data for offline mode
  utils/                # Formatting & helpers
supabase/
  schema.sql            # Database schema with RLS
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo SDK 57 |
| Language | TypeScript |
| Navigation | Expo Router (file-based) |
| Backend | Supabase (Auth, Database, RLS) |
| State | Zustand |
| UI | Custom glassmorphic components |
| Blur | expo-blur |
| Dates | date-fns |
| AI | Local analysis + optional OpenAI |

## Database Schema

The Supabase schema includes:
- Companies, Departments, Profiles (with roles)
- Shifts, Shift Assignments, Shift Templates
- Jobs, Job Assignments
- Attendance Records
- Performance Metrics (with AI analysis fields)
- Time Off & Shift Swap Requests
- Notifications
- AI Schedule Recommendations
- Row Level Security policies for all tables

## Scripts

```bash
npm start          # Start Expo dev server
npm run android    # Run on Android emulator
npm run ios        # Run on iOS simulator (macOS only)
npm run web        # Run in browser
```

## License

Private — All rights reserved.
