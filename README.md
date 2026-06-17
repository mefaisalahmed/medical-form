# Patient Daily Care Tracker

A Next.js web form mirroring a physical patient daily care sheet. Built to be deployable on Vercel and convertible to a desktop app via Electron.js.

## 🚀 Quick Start (Web)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## ☁️ Deploy to Vercel

1. Push this project to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Vercel auto-detects Next.js — click **Deploy**
4. Done! Your URL will be `https://your-project.vercel.app`

## 🖥️ Convert to Electron Desktop App

### Step 1: Install Electron dependencies

```bash
npm install --save-dev electron concurrently wait-on
```

### Step 2: Development mode (Electron + Next.js together)

```bash
npm run electron-dev
```

### Step 3: Build for production

```bash
# 1. Enable static export in next.config.js:
#    Uncomment: output: 'export'

# 2. Build Next.js static files
npm run build

# 3. Run Electron pointing to the static output
npx electron .
```

### Step 4: Package into an installer (optional)

```bash
npm install --save-dev electron-builder

# Add to package.json "scripts":
# "dist": "electron-builder"

# Then run:
npm run dist
```

## 📋 Features

- Patient name, date, day-of-week selector
- Mood selector with emoji icons
- Pain and alertness level indicators
- Meals log (time + food)
- Toilet tracking (Wet / BM)
- Personal care checklist (Self / With Help / Care Giver)
- Therapy body part checklist
- Housekeeping checklist
- Appointments & plans sections
- Medication log (name, dose, time)
- Physical activity log
- Vitals tracking (blood sugar, heart rate, BP, O2, temperature)
- Behavior/health notes
- Supplies needed section
- Print to PDF via browser print dialog
- Reset all fields

## 🗂️ Project Structure

```
patient-care-app/
├── src/
│   ├── app/
│   │   ├── layout.tsx        # Root layout
│   │   ├── page.tsx          # Main page
│   │   └── globals.css       # Global styles
│   └── components/
│       └── PatientCareForm.tsx  # Full form component
├── electron/
│   └── main.js               # Electron main process
├── next.config.js
├── tailwind.config.js
└── package.json
```
