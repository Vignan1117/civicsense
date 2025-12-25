
export type UserRole = 'CITIZEN' | 'ADMIN';

export type ComplaintStatus = 'SUBMITTED' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';

export type ComplaintCategory = 'Roads' | 'Water' | 'Electricity' | 'Sanitation' | 'Public Safety' | 'Parks' | 'Others';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface AuditLog {
  timestamp: string;
  action: string;
  user: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'status_change' | 'comment' | 'system';
  complaintId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: ComplaintCategory;
  points: number;
  notifications?: AppNotification[];
}

export interface Complaint {
  id: string;
  userId: string;
  userName: string;
  category: ComplaintCategory;
  description: string;
  location: string;
  status: ComplaintStatus;
  priority: Priority;
  slaDeadline: string;
  createdAt: string;
  updatedAt: string;
  remarks?: string;
  upvotes: string[]; // User IDs who upvoted
  rating?: number;   // 1-5 rating after resolution
  imageUrl?: string; // Base64 or URL
  comments: Comment[];
  auditLogs: AuditLog[];
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}
