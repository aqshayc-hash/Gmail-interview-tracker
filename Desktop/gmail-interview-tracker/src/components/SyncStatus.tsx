import React from 'react';
import { useGmailSync } from '../hooks/useGmailSync';

interface Props {
  syncState: ReturnType<typeof useGmailSync>;
}

export function SyncStatus({ syncState }: Props) {
  const { isSignedIn, isSyncing, lastSynced, syncError, manualSync } = syncState;

  if (!isSignedIn) return null;

  return (
    <div className="flex items-center gap-3 text-sm text-gray-500">
      {syncError && (
        <span className="text-red-500 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {syncError}
        </span>
      )}

      {lastSynced && !syncError && (
        <span>
          Synced {formatRelativeTime(lastSynced)}
        </span>
      )}

      <button
        onClick={manualSync}
        disabled={isSyncing}
        title="Sync now"
        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
      >
        <svg
          className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
    </div>
  );
}

function formatRelativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes === 1) return '1 min ago';
  if (minutes < 60) return `${minutes} mins ago`;
  const hours = Math.floor(minutes / 60);
  if (hours === 1) return '1 hour ago';
  return `${hours} hours ago`;
}
