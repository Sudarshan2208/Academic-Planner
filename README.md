# Academic-Planner

Full-stack academic workload planner, study scheduler, and assignment management portal built with React 19, Vite, and Supabase.

- **Live Production App:** https://academic-planner-weld-two.vercel.app
- **Repository:** https://github.com/Tej-dev-star/Academic-Planner

---

## Key Features

### Two-Role Architecture (`student` & `admin`)
- **Students:**
  - Personal academic dashboard with task tracking, study sessions, personal goals, and sleep/rest schedule enforcement.
  - **Independent vs. Institution Onboarding:** Sign up independently (private workspace) or join an institution cohort using a server-validated join code.
  - **Student Portal & Workload Insights:** Track assignments, view announcements, inspect workload heatmaps/insights, and manage profile settings.
  - **Smart Scheduler & Command Palette:** Generate conflict-free study slots respecting protected sleep/rest hours and navigate rapidly with `Ctrl + K`.
- **Administrators / Faculty:**
  - **Admin Portal:** Manage cohorts, academic slots, announcements, and institution-wide workload tracking.
  - **Invite / Join Code Management:** Control cohort access via Admin-only RLS policies.

### Security & Backend Architecture
- **Authentication:** Real **Supabase Auth** with role-based metadata (`full_name`, `role`, `student_identifier`, `institution`, `course`, `semester`, `department`, `enrollment_type`).
- **Row Level Security (RLS):** Database policies isolate student data per user (`auth.uid()`) and restrict administrative mutations and `join_codes` management to verified admins (`public.is_admin()`).
- **Atomic Join-Code Redemption:** A `SECURITY DEFINER` PostgreSQL RPC (`public.redeem_join_code(p_code)`) validates code activity, expiration, and usage limits atomically—preventing client-side forgery.
- **Transactional Emails & Reminders:**
  - `supabase/functions/send-academic-email`: Sends assignment, announcement, and reminder emails via the **Resend API** using encrypted Supabase Secrets (`RESEND_API_KEY`, `REMINDER_FROM_EMAIL`).
  - `supabase/functions/deadline-reminders`: Handles scheduled deadline checks protected by `CRON_SECRET`.

### Performance & Engineering
- **Route Code-Splitting:** Heavy views (`StudentProfilePage`, `WorkloadInsightsPage`, `StudentPortalPage`, `AdminPortalPage`, `AdminWorkloadInsightsPage`) are lazy-loaded with `React.lazy` + `Suspense`, reducing initial main bundle size from `683.91 kB` to `616.04 kB` across 5 split chunks (`4.54 kB–29.90 kB`).
- **Graceful Degradation:** Email Edge Functions safely skip with HTTP 200 if API keys are absent in local/dev environments, keeping the in-app experience functional.

---

## Tech Stack
- **Frontend:** React 19, Vite, Custom CSS
- **Backend & Database:** Supabase (PostgreSQL, Auth, RLS, RPC Functions, Edge Functions / Deno)
- **Email Delivery:** Resend API
- **Deployment & CI:** Vercel (Production auto-deploys from `main`)

---

## Project Structure
```text
Academic-Planner/
├── web-app/                     # React 19 + Vite frontend
│   └── src/
│       ├── App.jsx              # Routing, Auth gating & React.lazy code-splitting
│       └── features/
│           ├── login/           # LoginPage & AuthModal (Supabase Auth + join codes)
│           └── ...              # Portals, insights, scheduler, notifications
└── supabase/
    ├── migrations/
    │   └── add_join_codes.sql   # enrollment_type, join_codes table & redeem_join_code RPC
    └── functions/
        ├── send-academic-email/ # Resend API transactional email function
        └── deadline-reminders/  # Scheduled reminder Edge Function

```
## Local Setup (`web-app`)

1. Install dependencies:
   ```bash
   cd web-app
   npm install
   ```
2. Create `web-app/.env.local` with your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://gqubqobiumjsycdtqmcs.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-key>
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Backend Setup (Supabase)

1. Run `supabase/migrations/add_join_codes.sql` in the **Supabase SQL Editor**.
2. Set secrets and deploy Edge Functions:
   ```bash
   npx supabase secrets set RESEND_API_KEY="..." REMINDER_FROM_EMAIL="..." CRON_SECRET="..."
   npx supabase functions deploy send-academic-email
   npx supabase functions deploy deadline-reminders
   ```
