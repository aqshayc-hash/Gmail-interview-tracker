# 📬 Gmail Interview Tracker

A **privacy-first**, browser-only job application tracker that reads your Gmail for interview emails and presents them in a clean React dashboard.

- **No backend** — everything runs in your browser
- **No account** — your data lives in `localStorage`
- **Gmail sync** — detects applications, phone screens, interviews, and offers automatically
- **Four views** — Table, Kanban, Calendar, Stats

---

## Quick Start

```bash
git clone https://github.com/<you>/gmail-interview-tracker
cd gmail-interview-tracker
npm install
cp .env.example .env.local   # see OAuth setup below
npm run dev                  # opens http://localhost:5173
```

Then click **Sign in with Google** and grant Gmail read-only access. The app will scan your last 30 days of emails and import matching applications.

> If Google shows "This app isn't verified", click **Advanced → Go to [app] (unsafe)**. This is expected for apps in Testing mode — you are authorising access to your own Gmail.

---

## OAuth Setup

### Option A — Use the shared Client ID (easiest)

The repo includes a shared developer Client ID. To use it:

1. Ask the repo owner to add your Gmail address as a **test user** in their Google Cloud Console, **or**
2. Follow Option B to register your own in 5 minutes.

### Option B — Register your own Google Client ID

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → **New Project**
2. APIs & Services → **Enable APIs** → search for **Gmail API** → Enable
3. APIs & Services → **OAuth consent screen**:
   - User type: **External**
   - App name: `Gmail Interview Tracker`
   - Scopes: add `https://www.googleapis.com/auth/gmail.readonly`
   - Publishing status: **Testing** (up to 100 test users — sufficient for personal use)
   - Add your Gmail under **Test users**
4. APIs & Services → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorised JavaScript origins: `http://localhost:5173`
5. Copy the Client ID and add it to `.env.local`:
   ```
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```

---

## Features

### Table View
- Sortable columns (company, role, status, date applied, last updated)
- Inline status change via dropdown
- Multi-filter: status, company, tag, keyword search
- Edit and delete with confirmation

### Kanban View
- Drag-and-drop cards between status columns
- Column count badges
- Filter applies across all columns

### Calendar View
- Monthly/weekly/agenda views via `react-big-calendar`
- Interview dates shown as colour-coded events
- Click an event to see application details

### Stats View
- Pipeline funnel chart (Applied → Screen → Interview → Offer)
- Applications filed per week (last 12 weeks)
- Status distribution donut chart
- Upcoming interviews panel (next 14 days)
- Offer rate and rejection rate metrics

### Gmail Sync
- Reads emails matching: `subject:(application OR interview OR offer OR rejection OR recruiter) newer_than:30d`
- Detects status from subject + body keywords
- Extracts company from sender domain, role from subject/body
- Polls every 5 minutes while signed in
- Deduplicates by Gmail message ID — no double imports

### Export / Import
- Export all data as a timestamped JSON file
- Import JSON to restore or migrate data

---

## Data Model

```typescript
interface Application {
  id: string;                  // crypto.randomUUID()
  company: string;
  role: string;
  status: ApplicationStatus;   // applied | phone_screen | interview_scheduled | ...
  dateApplied: string;         // YYYY-MM-DD
  interviewDates: string[];    // YYYY-MM-DD[]
  sourceEmailId?: string;      // Gmail message ID (prevents re-import)
  notes: string;
  tags: string[];
  lastUpdated: string;         // ISO timestamp
}
```

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| Vite + React 18 + TypeScript | Build & UI |
| Tailwind CSS v3 | Styling |
| React Context + useReducer | State |
| localStorage | Persistence |
| Google Identity Services | OAuth 2.0 |
| Gmail REST API v1 | Email access |
| Recharts | Charts |
| @dnd-kit | Kanban drag-and-drop |
| react-big-calendar + date-fns | Calendar |

---

## Privacy

All data stays in your browser. No server receives your emails or application data. See [PRIVACY.md](./PRIVACY.md) for the full disclosure.

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

---

## License

MIT — see [LICENSE](./LICENSE).
