export type ApplicationStatus =
  | 'applied'
  | 'phone_screen'
  | 'interview_scheduled'
  | 'interview_completed'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  phone_screen: 'Phone Screen',
  interview_scheduled: 'Interview Scheduled',
  interview_completed: 'Interview Completed',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

export const STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: '#6366f1',
  phone_screen: '#f59e0b',
  interview_scheduled: '#3b82f6',
  interview_completed: '#8b5cf6',
  offer: '#10b981',
  rejected: '#ef4444',
  withdrawn: '#6b7280',
};

export const ALL_STATUSES: ApplicationStatus[] = [
  'applied',
  'phone_screen',
  'interview_scheduled',
  'interview_completed',
  'offer',
  'rejected',
  'withdrawn',
];

export interface Application {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  dateApplied: string;       // ISO date string YYYY-MM-DD
  interviewDates: string[];  // ISO date strings
  sourceEmailId?: string;    // Gmail message ID
  notes: string;
  tags: string[];
  lastUpdated: string;       // ISO timestamp
}

// Gmail API types
export interface GmailMessage {
  id: string;
  threadId: string;
}

export interface GmailMessageHeader {
  name: string;
  value: string;
}

export interface GmailMessagePart {
  mimeType: string;
  body: {
    data?: string;
    size: number;
  };
  parts?: GmailMessagePart[];
}

export interface GmailMessageDetail {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: GmailMessageHeader[];
    mimeType: string;
    body: {
      data?: string;
    };
    parts?: GmailMessagePart[];
  };
  internalDate: string;
}

// View types
export type ViewType = 'table' | 'kanban' | 'calendar' | 'stats';

export interface FilterState {
  status: ApplicationStatus | 'all';
  company: string;
  tag: string;
  keyword: string;
}
