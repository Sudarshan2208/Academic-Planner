# Academic-Planner

Full-stack academic workload planner, study scheduler, and assignment management portal built with React 19, Vite, and Supabase.

**Live Production App:** https://academic-planner-weld-two.vercel.app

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
