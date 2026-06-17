# Patient Daily Care Tracker

A Next.js web form for daily patient care tracking, backed by Supabase for persistent storage, with Electron.js desktop app support.

---

## 🗄️ Supabase Setup (Step-by-Step)

### Step 1 — Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (free account works)
2. Click **New Project**
3. Fill in a name, database password, and region → click **Create new project**
4. Wait ~2 minutes for the project to provision

### Step 2 — Run the database schema

1. In your Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click **New query**
3. Open `supabase/schema.sql` from this project and paste the entire contents
4. Click **Run** — you should see "Success. No rows returned"
5. Verify: go to **Table Editor** → you should see the `care_records` table

### Step 3 — Get your API keys

1. In your Supabase dashboard, go to **Project Settings** → **API**
2. Copy two values:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon / public key** — a long JWT string

### Step 4 — Configure the app

```bash
# In the project root:
cp .env.example .env.local
```

Open `.env.local` and fill in your values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
```

### Step 5 — Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the toolbar shows **"💾 Save to Database"**.

---

## ☁️ Deploy to Vercel (with Supabase)

1. Push this project to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project** → import your repo
3. Before deploying, go to **Environment Variables** in Vercel and add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
4. Click **Deploy**

Your live app will now read/write to Supabase from anywhere.

---

## 🖥️ Electron Desktop App

### Development

```bash
npm install --save-dev electron concurrently wait-on
npm run electron-dev   # starts Next.js + Electron together
```

### Production build

```bash
# 1. In next.config.js, uncomment: output: 'export'
# 2. Build static files
npm run build
# 3. Launch Electron
npx electron .
```

### Package as installer

```bash
npm install --save-dev electron-builder
# Add to package.json scripts: "dist": "electron-builder"
npm run dist
```

For Electron, Supabase still works — the environment variables are baked in at build time since they're prefixed with `NEXT_PUBLIC_`.

---

## 📋 Features

- Patient name, date, day selector, mood, pain & alertness tracking
- Meals, toilet, personal care, therapy, housekeeping, plans sections
- Medications, physical activity, vitals logging
- Behavior notes & supplies needed
- **💾 Save to Supabase** with one click
- **📋 History panel** — browse, load, or delete past records
- **Editing indicator** — shows when you're updating an existing record
- Print to PDF via browser print dialog

## 🗂️ Project Structure

```
patient-care-app/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/
│   │   └── PatientCareForm.tsx   ← main form + Supabase UI
│   └── lib/
│       ├── supabase.ts           ← Supabase client + CRUD helpers
│       └── formMapper.ts         ← FormData ↔ CareRecord conversion
├── supabase/
│   └── schema.sql                ← Run this in Supabase SQL Editor
├── electron/
│   └── main.js
├── .env.example                  ← Copy to .env.local and fill in
└── package.json
```
