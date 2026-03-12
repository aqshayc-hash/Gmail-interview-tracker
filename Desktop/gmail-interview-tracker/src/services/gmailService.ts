import { GmailMessage, GmailMessageDetail } from '../types';

// The GIS (Google Identity Services) TokenClient
declare global {
  interface Window {
    google: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }): {
            requestAccessToken(): void;
          };
          revoke(token: string, callback: () => void): void;
        };
      };
    };
  }
}

// Fallback Client ID — developer registers this; cloners use it by default.
// Replace with your own Client ID or set VITE_GOOGLE_CLIENT_ID in .env.local.
const DEFAULT_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const SCOPES = 'https://www.googleapis.com/auth/gmail.readonly profile email openid';
const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const USERINFO_API = 'https://www.googleapis.com/oauth2/v3/userinfo';

let tokenClient: ReturnType<typeof window.google.accounts.oauth2.initTokenClient> | null = null;

export function initGoogleAuth(clientId?: string): void {
  const id = clientId || DEFAULT_CLIENT_ID;
  if (!id) {
    throw new Error(
      'No Google Client ID configured. Set VITE_GOOGLE_CLIENT_ID in .env.local or contact the repo owner to be added as a test user.'
    );
  }
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: id,
    scope: SCOPES,
    callback: () => {}, // replaced per-call below
  });
}

export function requestAccessToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      reject(new Error('Google Auth not initialised. Call initGoogleAuth() first.'));
      return;
    }
    // Override the callback for this specific request
    (tokenClient as any).callback = (response: { access_token?: string; error?: string }) => {
      if (response.error) {
        reject(new Error(response.error));
      } else if (response.access_token) {
        resolve(response.access_token);
      } else {
        reject(new Error('No access token received'));
      }
    };
    tokenClient.requestAccessToken();
  });
}

export function revokeToken(token: string): Promise<void> {
  return new Promise((resolve) => {
    window.google.accounts.oauth2.revoke(token, () => resolve());
  });
}

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

export async function fetchUserInfo(token: string): Promise<GoogleUser> {
  const res = await fetch(USERINFO_API, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('Failed to fetch user info');
  return res.json();
}

// Token expiry sentinel — callers can catch this to trigger re-auth
export class TokenExpiredError extends Error {
  constructor() { super('Access token expired. Please sign in again.'); }
}

async function gmailFetch(token: string, url: string, retries = 2): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

    if (res.status === 401) throw new TokenExpiredError();

    // Retry on transient server errors (500, 503) with back-off
    if ((res.status === 500 || res.status === 503) && attempt < retries) {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      continue;
    }

    if (!res.ok) throw new Error(`Gmail API error: ${res.status} ${res.statusText}`);
    return res;
  }
  throw new Error('Gmail API request failed after retries');
}

export async function listMessages(
  token: string,
  query: string,
  maxResults = 50,
  pageToken?: string
): Promise<{ messages: GmailMessage[]; nextPageToken?: string }> {
  const params = new URLSearchParams({ q: query, maxResults: String(maxResults) });
  if (pageToken) params.set('pageToken', pageToken);

  const res = await gmailFetch(token, `${GMAIL_API}/messages?${params}`);
  const data = await res.json();
  return {
    messages: (data.messages || []) as GmailMessage[],
    nextPageToken: data.nextPageToken as string | undefined,
  };
}

/** Fetches all pages up to `limit` total messages. */
export async function listAllMessages(
  token: string,
  query: string,
  limit = 200
): Promise<GmailMessage[]> {
  const all: GmailMessage[] = [];
  let pageToken: string | undefined;
  const pageSize = Math.min(50, limit);

  do {
    const { messages, nextPageToken } = await listMessages(token, query, pageSize, pageToken);
    all.push(...messages);
    pageToken = nextPageToken;
  } while (pageToken && all.length < limit);

  return all.slice(0, limit);
}

export async function getMessageDetail(
  token: string,
  id: string
): Promise<GmailMessageDetail> {
  const res = await gmailFetch(token, `${GMAIL_API}/messages/${id}?format=full`);
  return res.json() as Promise<GmailMessageDetail>;
}

// Wider time window on first sync; narrower on subsequent polls
export const GMAIL_QUERY_INITIAL =
  'subject:(application OR interview OR offer OR rejection OR recruiter) newer_than:90d';
export const GMAIL_QUERY_POLL =
  'subject:(application OR interview OR offer OR rejection OR recruiter) newer_than:7d';

// Keep for backwards compat
export const GMAIL_QUERY = GMAIL_QUERY_INITIAL;
