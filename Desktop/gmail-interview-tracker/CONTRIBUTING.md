# Contributing to Gmail Interview Tracker

Thank you for your interest in contributing! This project welcomes bug reports, feature suggestions, and pull requests.

---

## Getting Started

```bash
git clone https://github.com/<you>/gmail-interview-tracker
cd gmail-interview-tracker
npm install
cp .env.example .env.local   # add your Google Client ID if needed
npm run dev
```

---

## Development Workflow

1. **Fork** the repository and create a branch from `main`.
2. Make your changes.
3. Run checks locally:
   ```bash
   npm run type-check   # TypeScript — must pass
   npm run lint         # ESLint — must pass
   npm run build        # Vite build smoke test
   ```
4. Open a Pull Request against `main`.

---

## Pull Request Guidelines

- Keep PRs focused — one feature or bug fix per PR.
- Include a clear description of what changed and why.
- If you're adding a UI feature, include a screenshot or short screen recording.
- Do not commit `.env.local` or any file containing real credentials.

---

## Issue Templates

### Bug Report
```
**Describe the bug**
A clear description of what went wrong.

**Steps to reproduce**
1. Go to '...'
2. Click on '...'

**Expected behavior**
What you expected to happen.

**Environment**
- Browser: Chrome 121 / Firefox 122 / Safari 17
- OS: macOS 14 / Windows 11
```

### Feature Request
```
**Is this related to a problem?**
Describe the problem or use case.

**Proposed solution**
Describe the feature you'd like.

**Alternatives considered**
Any other approaches you thought of.
```

---

## Code Style

- TypeScript strict mode is enabled — no `any` unless unavoidable.
- Tailwind CSS for all styling — avoid inline styles except for dynamic colors.
- Functional React components with hooks only (no class components).
- Keep components small and single-purpose.

---

## Privacy Considerations

Any change that touches data storage or network requests must be reviewed against `PRIVACY.md`. The core guarantee — all data stays in the user's browser — must not be broken.
