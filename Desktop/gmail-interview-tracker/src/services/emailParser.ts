import { Application, ApplicationStatus, GmailMessageDetail, GmailMessagePart } from '../types';

// ─── Status keyword map ──────────────────────────────────────────────────────
// Rules:
//  - Every phrase must be specific enough that it won't appear in the *wrong*
//    type of email.  When in doubt, leave it out.
//  - Checked in priority order: offer → rejected → interview_completed →
//    interview_scheduled → phone_screen → applied

const STATUS_KEYWORDS: Record<ApplicationStatus, string[]> = {
  applied: [
    'application received',
    'thank you for applying',
    'we received your application',
    'your application has been received',
    'application confirmation',
    'successfully submitted your application',
    'application submitted',
    'thanks for applying',
    'we have received your application',
  ],
  phone_screen: [
    'phone screen',
    'phone interview',
    'recruiter screen',
    'screening call',
    'introductory call',
    'intro call',
    'preliminary interview',
    'initial phone',
    '15-minute call',
    '30-minute call',
    '15 minute call',
    '30 minute call',
  ],
  interview_scheduled: [
    // Only scheduling-action phrases — never process descriptions
    'invitation to interview',
    'interview invitation',
    'schedule an interview',
    'schedule your interview',
    'we would like to invite you to interview',
    'we would like to invite you for an interview',
    'invite you to interview',
    'invite you for an interview',
    'interview has been scheduled',
    'interview is scheduled',
    'confirmed your interview',
    'your interview is confirmed',
    'please complete the following assessment',
    'please complete this assessment',
    'complete the take-home',
    'link to schedule',
    'calendly',
    'book a time',
    'pick a time',
  ],
  interview_completed: [
    'thank you for interviewing',
    'thank you for taking the time to interview',
    'following up on your interview',
    'appreciate you interviewing',
    'update following your interview',
  ],
  offer: [
    'offer letter',
    'formal offer',
    'pleased to offer you',
    'we are excited to offer',
    'offer of employment',
    'we would like to offer you',
    'we are happy to offer',
    'extend an offer',
  ],
  rejected: [
    'unfortunately, we',
    'unfortunately we',
    'not moving forward with your',
    'not selected for',
    'decided to move forward with other',
    'decided not to move forward',
    'will not be moving forward',
    'regret to inform',
    'not the right fit',
    'position has been filled',
    'we have decided to pursue other',
    'not be proceeding with your application',
    'not be proceeding with your candidacy',
    'we are not able to move forward',
    'unable to move forward with your',
    'going in a different direction',
  ],
  withdrawn: [],
};

// ─── ATS sending domains ─────────────────────────────────────────────────────

// Job boards — emails from these are about a company, not FROM that company
const JOB_BOARD_DOMAINS = new Set([
  'linkedin.com',
  'indeed.com',
  'glassdoor.com',
  'monster.com',
  'ziprecruiter.com',
  'handshake.com',
  'simplyhired.com',
  'careerbuilder.com',
  'dice.com',
  'wellfound.com',
  'angel.co',
  'builtin.com',
  'hired.com',
  'weworkremotely.com',
  'remoteok.com',
  'ycombinator.com',
]);

const ATS_DOMAINS = new Set([
  'greenhouse.io',
  'lever.co',
  'workday.com',
  'myworkdayjobs.com',
  'smartrecruiters.com',
  'icims.com',
  'taleo.net',
  'successfactors.com',
  'brassring.com',
  'jobvite.com',
  'ashbyhq.com',
  'rippling.com',
  'bamboohr.com',
  'recruitee.com',
  'workable.com',
  'pinpointhq.com',
  'dover.com',
  'jazz.co',
  'applytojob.com',
  'comeet.co',
  'hire.com',
  'hirevue.com',
  'recruitingbypaychex.com',
  'applicantpro.com',
  'newjobs.com',
]);

// Generic email providers / subdomain prefixes — never use as company name
const GENERIC_DOMAINS = new Set([
  'gmail', 'yahoo', 'hotmail', 'outlook', 'icloud',
  'mail', 'email', 'noreply', 'no-reply', 'notifications',
  'info', 'careers', 'jobs', 'hiring', 'recruiting', 'talent',
  'support', 'hr', 'people', 'hello', 'contact',
  // common ccTLD second-level labels
  'co', 'com', 'net', 'org',
]);

// Words that should never be returned as a company name
const COMPANY_STOPWORDS = new Set([
  'your', 'our', 'my', 'the', 'a', 'an', 'this', 'that',
  'thank', 'thanks', 'dear', 'hi', 'hello',
  'application', 'interview', 'offer', 'position', 'role', 'job',
  'update', 'regarding', 're', 'fwd',
]);

// ─── Role keywords / stopwords ───────────────────────────────────────────────

const ROLE_STOPWORDS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those',
  'your', 'our', 'my', 'their', 'its',
  'new', 'open', 'great', 'exciting', 'next', 'following',
  'position', 'role', 'job', 'opportunity', 'opening',
  'application', 'interview', 'offer', 'update', 'important',
  'regarding', 're', 'fwd', 'thank', 'thanks', 'hi', 'dear',
]);

const TITLE_KEYWORDS = [
  'engineer', 'developer', 'manager', 'designer', 'analyst',
  'scientist', 'architect', 'director', 'lead', 'head',
  'specialist', 'coordinator', 'associate', 'consultant',
  'executive', 'officer', 'president', 'vp', 'intern',
  'researcher', 'administrator', 'recruiter', 'product',
  'software', 'data', 'frontend', 'backend', 'fullstack',
  'full-stack', 'devops', 'sre', 'qa', 'marketing',
  'sales', 'operations', 'finance', 'legal', 'security',
  'platform', 'infrastructure', 'mobile', 'ios', 'android',
  'machine learning', 'ml', 'ai', 'cloud', 'staff', 'principal',
  'senior', 'junior', 'mid', 'entry', 'growth', 'partnerships',
  'account', 'support', 'content', 'communications',
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function decodeBase64(encoded: string): string {
  try {
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
    // Handle UTF-8 encoded content
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    try {
      return atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
    } catch {
      return '';
    }
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function looksLikeHtml(text: string): boolean {
  return /<[a-z][\s\S]*>/i.test(text.slice(0, 500));
}

function extractBodyPart(part: GmailMessagePart): { plain: string; html: string } {
  let plain = '';
  let html = '';

  if (part.mimeType === 'text/plain' && part.body.data) {
    plain = decodeBase64(part.body.data);
    // Some ATS send HTML in text/plain parts
    if (looksLikeHtml(plain)) {
      html = plain;
      plain = '';
    }
  } else if (part.mimeType === 'text/html' && part.body.data) {
    html = decodeBase64(part.body.data);
  } else if (part.parts) {
    for (const p of part.parts) {
      const sub = extractBodyPart(p);
      if (!plain && sub.plain) plain = sub.plain;
      if (!html && sub.html) html = sub.html;
    }
  }
  return { plain, html };
}

function getBodyText(detail: GmailMessageDetail): string {
  let plain = '';
  let html = '';

  if (detail.payload.body.data) {
    const decoded = decodeBase64(detail.payload.body.data);
    if (detail.payload.mimeType === 'text/html' || looksLikeHtml(decoded)) {
      html = decoded;
    } else {
      plain = decoded;
    }
  }

  if (detail.payload.parts) {
    const extracted = extractBodyPart({
      mimeType: 'multipart/mixed',
      body: { size: 0 },
      parts: detail.payload.parts,
    });
    if (!plain && extracted.plain) plain = extracted.plain;
    if (!html && extracted.html) html = extracted.html;
  }

  if (plain.trim()) return plain;
  if (html.trim()) return stripHtml(html);
  return detail.snippet || '';
}

function getHeader(detail: GmailMessageDetail, name: string): string {
  return (
    detail.payload.headers.find(
      (h) => h.name.toLowerCase() === name.toLowerCase()
    )?.value || ''
  );
}

// ─── Company extraction ──────────────────────────────────────────────────────

function looksLikeCompany(candidate: string): boolean {
  if (!candidate || candidate.length < 2) return false;
  const lower = candidate.toLowerCase().trim();
  if (COMPANY_STOPWORDS.has(lower)) return false;
  if (GENERIC_DOMAINS.has(lower)) return false;
  return true;
}

export function extractCompany(from: string, subject: string, body: string): string {
  // 0. Detect job board / ATS sender domain first — skip display name entirely
  //    for these and go straight to subject/body extraction
  const senderDomainMatch = from.match(/@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const senderDomain = senderDomainMatch ? senderDomainMatch[1].toLowerCase() : '';
  const isJobBoard = [...JOB_BOARD_DOMAINS].some((d) => senderDomain.endsWith(d));
  const isAts = [...ATS_DOMAINS].some((d) => senderDomain.endsWith(d));

  if (!isJobBoard && !isAts) {
    // 1. Display name: "Stripe Recruiting <jobs@greenhouse.io>"
    const displayNameMatch = from.match(/^"?([^"<@\n]{2,60})"?\s*</);
    if (displayNameMatch) {
      const name = displayNameMatch[1].trim();
      const cleaned = name
        // Remove noise suffixes/words
        .replace(/\s*(recruiting|talent|careers?|hr|hiring|team|jobs?|no.?reply|notifications?|do not reply|alert|update)\s*/gi, ' ')
        // Strip leading prepositions left behind after cleaning ("at Stripe" → "Stripe")
        .replace(/^\s*(?:at|from|by|for|with)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (looksLikeCompany(cleaned)) return cleaned;
    }
  }

  // 2. Sender domain — skip ATS, job boards, and generic domains
  if (senderDomainMatch) {
    const fullDomain = senderDomain;

    if (!isAts && !isJobBoard) {
      // Find the meaningful part of the domain, skipping common ccTLDs
      const parts = fullDomain.replace(/^(?:mail|email|jobs|careers|talent|hire|recruiting|notifications?)\./i, '').split('.');
      // For "acme.co.uk" → parts = ["acme","co","uk"], pick parts[-3] if ccTLD
      const ccTlds = new Set(['co', 'com', 'net', 'org', 'gov', 'edu']);
      let apex: string;
      if (parts.length >= 3 && ccTlds.has(parts[parts.length - 2])) {
        apex = parts[parts.length - 3]; // "acme" from "acme.co.uk"
      } else {
        apex = parts[parts.length - 2]; // "acme" from "acme.com"
      }
      if (apex && !GENERIC_DOMAINS.has(apex) && looksLikeCompany(apex)) {
        return apex.charAt(0).toUpperCase() + apex.slice(1);
      }
    }
  }

  // 3. Subject patterns — no `i` flag, require uppercase start, validate result
  const subjectPatterns: [RegExp, number][] = [
    // "Your application to Stripe" / "applied to Acme Corp"
    [/(?:application|applying)\s+(?:to|at)\s+([A-Z][a-zA-Z0-9\s&.'-]{2,40}?)(?:\s*[,!|\n–-]|$)/, 1],
    // "Interview at Stripe - Senior Engineer"
    [/[Ii]nterview\s+at\s+([A-Z][a-zA-Z0-9\s&.'-]{2,40}?)(?:\s*[-–|,]|$)/, 1],
    // "Stripe - Software Engineer" or "Stripe | Application Update"
    [/^([A-Z][a-zA-Z0-9\s&.'-]{2,40}?)\s*[-–|]\s*[A-Z]/, 1],
  ];
  for (const [pattern, group] of subjectPatterns) {
    const m = subject.match(pattern);
    if (m) {
      const candidate = m[group].trim();
      if (looksLikeCompany(candidate)) return candidate;
    }
  }

  // 4. Body snippet
  const bodySnippet = body.slice(0, 600);
  const bodyPatterns = [
    /(?:team at|joining)\s+([A-Z][a-zA-Z0-9\s&.'-]{2,40}?)(?:\s*[,!.\n])/,
    /(?:from|at)\s+([A-Z][a-zA-Z0-9\s&.'-]{2,40}?),?\s+(?:we|our|I)/,
  ];
  for (const p of bodyPatterns) {
    const m = bodySnippet.match(p);
    if (m) {
      const candidate = m[1].trim();
      if (looksLikeCompany(candidate)) return candidate;
    }
  }

  return 'Unknown Company';
}

// ─── Role extraction ─────────────────────────────────────────────────────────

function looksLikeRole(candidate: string): boolean {
  if (!candidate || candidate.length < 3 || candidate.length > 80) return false;
  const lower = candidate.toLowerCase().trim();
  if (ROLE_STOPWORDS.has(lower)) return false;
  if (TITLE_KEYWORDS.some((kw) => lower.includes(kw))) return true;
  // Multi-word Title Case phrase (e.g. "Quality Assurance Lead")
  const words = candidate.trim().split(/\s+/);
  if (words.length >= 2 && words.every((w) => /^[A-Z]/.test(w))) return true;
  return false;
}

// Role capture character class — deliberately excludes `-–|` to avoid
// accidentally swallowing company names in "Role - Company" subjects
const RC = '[a-zA-Z\\s/&,.+#]{3,60}';

export function extractRole(subject: string, body: string): string {
  const cleanSubject = subject
    .replace(/^(?:re|fwd?|fw):\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // ── Subject patterns ────────────────────────────────────────────────────
  const subjectPatterns: RegExp[] = [
    // "Senior Software Engineer - Application Received" (role before dash)
    new RegExp(`^(${RC})\\s*[-–|]`),
    // "Your application to Senior Software Engineer at Stripe"
    /(?:application|applying)\s+(?:to|for)\s+(?:the\s+)?([A-Z][a-zA-Z\s/&,.+#]{3,60}?)(?:\s+at\s+[A-Z]|\s*[,!\n]|$)/,
    // "Interview Invitation - Senior Frontend Engineer"
    /[Ii]nterview\s+(?:[Ii]nvitation|[Ss]cheduled?)\s*[-–:]\s*([A-Z][a-zA-Z\s/&,.+#]{3,60})/,
    // "Application for Product Manager" — role at end of subject
    /[Aa]pplication\s+for\s+(?:the\s+)?([A-Z][a-zA-Z\s/&,.+#]{3,60}?)(?:\s*[-–|,]|$)/,
    // "We received your Software Engineer application"
    /(?:received|reviewing)\s+your\s+([A-Z][a-zA-Z\s/&,.+#]{3,60}?)\s+application/,
  ];

  for (const p of subjectPatterns) {
    const m = cleanSubject.match(p);
    if (m) {
      const candidate = m[1].trim();
      if (looksLikeRole(candidate)) return candidate;
    }
  }

  // ── Body patterns (first 1200 chars) ────────────────────────────────────
  const snippet = body.slice(0, 1200);

  const bodyPatterns: RegExp[] = [
    // "for the position of Senior Software Engineer"
    /for\s+the\s+(?:position|role)\s+of\s+([A-Z][a-zA-Z\s/&,.+#]{3,60}?)(?:\s+at\s|\s*[,.\n]|$)/,
    // "for the Senior Software Engineer position/role"
    /for\s+(?:the\s+)?([A-Z][a-zA-Z\s/&,.+#]{3,60}?)\s+(?:position|role)\b/,
    // "applying for Senior Software Engineer"
    /apply(?:ing)?\s+for\s+(?:the\s+)?([A-Z][a-zA-Z\s/&,.+#]{3,60}?)(?:\s+at\s|\s*[,.\n]|$)/,
    // "invite you to interview for the Senior Software Engineer"
    /interview\s+for\s+(?:the\s+)?([A-Z][a-zA-Z\s/&,.+#]{3,60}?)(?:\s+at\s|\s*[,.\n]|$)/,
    // "your Senior Software Engineer application"
    /your\s+([A-Z][a-zA-Z\s/&,.+#]{3,60}?)\s+application/,
  ];

  for (const p of bodyPatterns) {
    const m = snippet.match(p);
    if (m) {
      const candidate = m[1].trim();
      if (looksLikeRole(candidate)) return candidate;
    }
  }

  // ── Last resort: cleaned subject, only if it contains a title keyword ────
  if (looksLikeRole(cleanSubject)) return cleanSubject.slice(0, 70);

  return 'Unknown Role';
}

// ─── Status detection ────────────────────────────────────────────────────────

export function detectStatus(subject: string, body: string): ApplicationStatus {
  const subjectLower = subject.toLowerCase();
  const bodyLower = body.slice(0, 2000).toLowerCase();
  const fullText = subjectLower + ' ' + bodyLower;

  const priority: ApplicationStatus[] = [
    'offer',
    'rejected',
    'interview_completed',
    'interview_scheduled',
    'phone_screen',
    'applied',
  ];

  // Pass 1: subject line only — highly reliable, avoids body false positives
  for (const status of priority) {
    if (STATUS_KEYWORDS[status].some((kw) => subjectLower.includes(kw))) {
      return status;
    }
  }

  // Pass 2: applied keywords in full text — these are safe and common
  if (STATUS_KEYWORDS.applied.some((kw) => fullText.includes(kw))) {
    return 'applied';
  }

  // Pass 3: remaining statuses in full text — after applied is ruled out
  for (const status of priority) {
    if (status === 'applied') continue;
    if (STATUS_KEYWORDS[status].some((kw) => fullText.includes(kw))) {
      return status;
    }
  }

  return 'applied';
}

// ─── Interview date extraction ────────────────────────────────────────────────
// Strategy: look for dates near interview-context words rather than the first
// date in the email (which is often the email's own timestamp).

const INTERVIEW_CONTEXT = [
  'scheduled for',
  'interview on',
  'interview at',
  'call on',
  'call at',
  'meeting on',
  'meeting at',
  'meet on',
  'session on',
  'slot',
  'calendar invite',
];

const MONTH_NAMES =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const WEEKDAY_NAMES =
  '(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)';

const DATE_REGEXES = [
  // "Monday, January 15, 2024"
  new RegExp(`${WEEKDAY_NAMES},?\\s+${MONTH_NAMES}\\s+\\d{1,2},?\\s+\\d{4}`, 'gi'),
  // "January 15, 2024"
  new RegExp(`${MONTH_NAMES}\\s+\\d{1,2},?\\s+\\d{4}`, 'gi'),
  // ISO "2024-01-15" — only when preceded by context (avoid URL fragments)
  /(?<=scheduled\s+for\s+|interview\s+on\s+|on\s+)\d{4}-\d{2}-\d{2}/gi,
  // "01/15/2024"
  /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g,
];

function parseToISO(raw: string): string | null {
  try {
    // MM/DD/YYYY → unambiguous parse
    const mdyMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (mdyMatch) {
      const [, m, d, y] = mdyMatch;
      const dt = new Date(Number(y), Number(m) - 1, Number(d));
      if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
    }
    const dt = new Date(raw);
    if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  } catch { /* ignore */ }
  return null;
}

export function extractInterviewDate(body: string): string | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisYear = today.getFullYear();

  // Step 1: find all candidate dates near interview-context keywords
  const contextDates: string[] = [];
  const allDates: string[] = [];

  for (const re of DATE_REGEXES) {
    re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(body)) !== null) {
      const raw = match[0];
      const iso = parseToISO(raw);
      if (!iso) continue;

      const year = Number(iso.slice(0, 4));
      if (year < thisYear) continue; // skip past years

      const date = new Date(iso);
      if (date < today) continue; // skip past dates

      allDates.push(iso);

      // Check if there's a context keyword within 80 chars before this date
      const before = body.slice(Math.max(0, match.index - 80), match.index).toLowerCase();
      if (INTERVIEW_CONTEXT.some((ctx) => before.includes(ctx))) {
        contextDates.push(iso);
      }
    }
  }

  // Prefer a date that appeared near a context keyword
  if (contextDates.length > 0) {
    return contextDates.sort()[0]; // earliest upcoming
  }

  // Fall back to any future date found
  if (allDates.length > 0) {
    return allDates.sort()[0];
  }

  return null;
}

// ─── Main entry point ────────────────────────────────────────────────────────

export function parseEmail(detail: GmailMessageDetail): Partial<Application> {
  const subject = getHeader(detail, 'subject');
  const from = getHeader(detail, 'from');
  const dateHeader = getHeader(detail, 'date');

  const body = getBodyText(detail);

  const status = detectStatus(subject, body);
  const company = extractCompany(from, subject, body);
  const role = extractRole(subject, body);
  const interviewDate = extractInterviewDate(body);

  const dateApplied = dateHeader
    ? (() => {
        try {
          return new Date(dateHeader).toISOString().slice(0, 10);
        } catch {
          return new Date().toISOString().slice(0, 10);
        }
      })()
    : new Date().toISOString().slice(0, 10);

  return {
    company,
    role,
    status,
    dateApplied,
    interviewDates: interviewDate ? [interviewDate] : [],
    sourceEmailId: detail.id,
    notes: '',
    tags: [],
  };
}
