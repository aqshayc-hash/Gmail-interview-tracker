# Privacy Policy

Gmail Interview Tracker is a **privacy-first, client-side-only** application. This document describes exactly what data is stored and where.

---

## What is stored locally (in your browser)

| Data | Where | Cleared when |
|------|-------|-------------|
| Application records (company, role, status, dates, notes, tags) | `localStorage` key `gmail_interview_tracker_applications` | You clear browser storage or import a new dataset |

No data is ever sent to any server owned by this project.

---

## What is NOT stored

| Data | Reason |
|------|--------|
| Google access token | Kept in React component state only — lost on page reload |
| Gmail message bodies | Parsed in memory; only the extracted fields (company, role, status) are saved |
| Your Google account info (email, name, picture) | Never requested; only `gmail.readonly` scope is used |

---

## Gmail API access

- This app uses **`https://www.googleapis.com/auth/gmail.readonly`** — read-only access to your Gmail.
- It can **never** send, modify, or delete emails.
- The access token is obtained via the Google Identity Services (GIS) implicit flow and stored only in JavaScript memory. It is **never** written to `localStorage`, `sessionStorage`, cookies, or any external service.
- The token expires and is not automatically refreshed — you will be prompted to sign in again after expiry.

---

## Google OAuth Client ID

- A shared Client ID is bundled in the source code. This is **safe to share publicly** — the OAuth implicit flow does not use a client secret, so the Client ID alone cannot be used to impersonate the app or access any data without your explicit consent via Google's OAuth screen.
- If you prefer full control, you can register your own Google Cloud project and set `VITE_GOOGLE_CLIENT_ID` in `.env.local`.

---

## Third-party services

This app does **not** use analytics, error tracking, or any third-party service. All network calls are:

1. `accounts.google.com` — Google Identity Services script (GIS)
2. `gmail.googleapis.com` — Gmail REST API (only when you are signed in and sync is triggered)

---

## Data export / deletion

- Click the **export** button (↓ icon) in the toolbar to download all your data as a JSON file.
- To delete all data: open DevTools → Application → Local Storage → delete the `gmail_interview_tracker_applications` key.
