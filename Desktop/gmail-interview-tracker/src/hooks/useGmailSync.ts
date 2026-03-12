import { useState, useEffect, useCallback, useRef } from 'react';
import {
  initGoogleAuth,
  requestAccessToken,
  revokeToken,
  fetchUserInfo,
  listAllMessages,
  getMessageDetail,
  GMAIL_QUERY_INITIAL,
  GMAIL_QUERY_POLL,
  TokenExpiredError,
  GoogleUser,
} from '../services/gmailService';
import { parseEmail } from '../services/emailParser';
import { useApplications } from './useApplications';

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export function useGmailSync() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isGoogleReady, setIsGoogleReady] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const { applications, bulkAdd } = useApplications();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isInitialSync = useRef(true);

  // Wait for GIS script to load
  useEffect(() => {
    function checkGoogle() {
      if (window.google?.accounts?.oauth2) {
        try {
          initGoogleAuth();
          setIsGoogleReady(true);
        } catch (e) {
          setSyncError(e instanceof Error ? e.message : 'Failed to init Google Auth');
        }
      } else {
        setTimeout(checkGoogle, 200);
      }
    }
    checkGoogle();
  }, []);

  const handleTokenExpiry = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setLastSynced(null);
    setSyncError('Session expired. Please sign in again.');
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const sync = useCallback(
    async (token: string) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const existingEmailIds = new Set(
          applications.map((a) => a.sourceEmailId).filter(Boolean)
        );

        // Use wider query for first sync, narrow for subsequent polls
        const query = isInitialSync.current ? GMAIL_QUERY_INITIAL : GMAIL_QUERY_POLL;
        const limit = isInitialSync.current ? 200 : 50;

        const messages = await listAllMessages(token, query, limit);
        const newMessages = messages.filter((m) => !existingEmailIds.has(m.id));

        // Fetch details in parallel, capped at 10 concurrent requests
        const details = [];
        for (let i = 0; i < newMessages.length; i += 10) {
          const batch = newMessages.slice(i, i + 10);
          const results = await Promise.all(
            batch.map((m) =>
              getMessageDetail(token, m.id).then(parseEmail).catch(() => null)
            )
          );
          details.push(...results);
        }

        const valid = details.filter(Boolean) as ReturnType<typeof parseEmail>[];
        if (valid.length > 0) {
          bulkAdd(
            valid.map((p) => ({
              company: p.company || 'Unknown',
              role: p.role || 'Unknown',
              status: p.status || 'applied',
              dateApplied: p.dateApplied || new Date().toISOString().slice(0, 10),
              interviewDates: p.interviewDates || [],
              sourceEmailId: p.sourceEmailId,
              notes: '',
              tags: ['auto-imported'],
            }))
          );
          setNewCount(valid.length);
        } else {
          setNewCount(0);
        }

        isInitialSync.current = false;
        setLastSynced(new Date());
      } catch (e) {
        if (e instanceof TokenExpiredError) {
          handleTokenExpiry();
        } else {
          setSyncError(e instanceof Error ? e.message : 'Sync failed');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [applications, bulkAdd, handleTokenExpiry]
  );

  const signIn = useCallback(async () => {
    try {
      setSyncError(null);
      isInitialSync.current = true;
      const token = await requestAccessToken();
      setAccessToken(token);
      const userInfo = await fetchUserInfo(token);
      setUser(userInfo);
      await sync(token);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sign-in failed');
    }
  }, [sync]);

  const signOut = useCallback(async () => {
    if (accessToken) {
      await revokeToken(accessToken);
      setAccessToken(null);
      setUser(null);
      setLastSynced(null);
      setNewCount(0);
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [accessToken]);

  const manualSync = useCallback(() => {
    if (accessToken) sync(accessToken);
  }, [accessToken, sync]);

  // Start polling after sign-in
  useEffect(() => {
    if (!accessToken) return;
    intervalRef.current = setInterval(() => sync(accessToken), POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [accessToken, sync]);

  return {
    isSignedIn: !!accessToken,
    isGoogleReady,
    isSyncing,
    lastSynced,
    syncError,
    newCount,
    user,
    signIn,
    signOut,
    manualSync,
  };
}
