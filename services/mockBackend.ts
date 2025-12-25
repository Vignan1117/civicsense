
import { User, Complaint, ComplaintStatus, ComplaintCategory, Priority, Comment, AuditLog } from '../types';

const USERS_KEY = 'civicsense_users';
const COMPLAINTS_KEY = 'civicsense_complaints';

const INITIAL_USERS: User[] = [
  { id: '1', name: 'John Doe', email: 'citizen@example.com', role: 'CITIZEN', points: 150, notifications: [] },
  { id: '2', name: 'Sarah Smith', email: 'sarah@example.com', role: 'CITIZEN', points: 340, notifications: [] },
  { id: 'admin-1', name: 'Admin Jane', email: 'admin@example.com', role: 'ADMIN', department: 'Roads', points: 0, notifications: [] },
];

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const mockBackend = {
  initialize: () => {
    if (!localStorage.getItem(USERS_KEY)) {
      localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem(COMPLAINTS_KEY)) {
      localStorage.setItem(COMPLAINTS_KEY, JSON.stringify([]));
    }
  },

  getComplaints: async (): Promise<Complaint[]> => {
    await delay(600);
    const data = localStorage.getItem(COMPLAINTS_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveComplaint: async (complaint: Partial<Complaint> & { userId: string; userName: string; slaHours?: number }): Promise<Complaint> => {
    await delay(1000);
    const complaints = await mockBackend.getComplaints();
    
    const existingIndex = complaints.findIndex(c => 
      c.category === complaint.category && 
      c.location.toLowerCase().includes((complaint.location || "").toLowerCase()) &&
      c.status !== 'RESOLVED'
    );

    if (existingIndex !== -1) {
      const existing = complaints[existingIndex];
      if (!existing.upvotes.includes(complaint.userId)) {
        existing.upvotes.push(complaint.userId);
        existing.auditLogs.push({
          timestamp: new Date().toISOString(),
          action: 'System: Duplicate detected. Merged with case ' + existing.id,
          user: 'System Bot'
        });
        existing.updatedAt = new Date().toISOString();
        localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
        await mockBackend.updateUserPoints(complaint.userId, 5);
      }
      return existing;
    }

    const now = new Date();
    const slaDate = new Date(now.getTime() + (complaint.slaHours || 72) * 3600000);

    const newComplaint: Complaint = {
      id: Math.random().toString(36).substring(7),
      userId: complaint.userId,
      userName: complaint.userName,
      category: complaint.category || 'Others',
      description: complaint.description || '',
      location: complaint.location || '',
      status: 'SUBMITTED',
      priority: complaint.priority || 'MEDIUM',
      slaDeadline: slaDate.toISOString(),
      upvotes: [complaint.userId],
      comments: [],
      auditLogs: [{
        timestamp: now.toISOString(),
        action: 'Case Filed. System: Automated receipt and tracking ID sent to ' + complaint.userName,
        user: 'Command Center'
      }],
      imageUrl: complaint.imageUrl,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      coordinates: complaint.coordinates,
    };

    complaints.push(newComplaint);
    localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
    await mockBackend.updateUserPoints(complaint.userId, 15);
    return newComplaint;
  },

  addComment: async (complaintId: string, userId: string, userName: string, text: string): Promise<Complaint | null> => {
    await delay(400);
    const complaints = await mockBackend.getComplaints();
    const index = complaints.findIndex(c => c.id === complaintId);
    if (index === -1) return null;

    const newComment: Comment = {
      id: Math.random().toString(36).substring(7),
      userId,
      userName,
      text,
      createdAt: new Date().toISOString()
    };

    complaints[index].comments.push(newComment);
    complaints[index].updatedAt = new Date().toISOString();
    localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
    return complaints[index];
  },

  updateStatus: async (id: string, status: ComplaintStatus, remarks?: string, adminName: string = 'System'): Promise<Complaint | null> => {
    await delay(800);
    const complaints = await mockBackend.getComplaints();
    const index = complaints.findIndex(c => c.id === id);
    if (index === -1) return null;

    const now = new Date().toISOString();
    complaints[index].status = status;
    complaints[index].remarks = remarks;
    complaints[index].updatedAt = now;
    complaints[index].auditLogs.push({
      timestamp: now,
      action: `Status: Transformed to ${status}. Citizen notified via In-App alert.`,
      user: adminName
    });

    localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
    return complaints[index];
  },

  toggleUpvote: async (complaintId: string, userId: string): Promise<Complaint | null> => {
    await delay(300);
    const complaints = await mockBackend.getComplaints();
    const index = complaints.findIndex(c => c.id === complaintId);
    if (index === -1) return null;

    const upvotes = complaints[index].upvotes || [];
    const userIndex = upvotes.indexOf(userId);
    
    if (userIndex > -1) {
      upvotes.splice(userIndex, 1);
    } else {
      upvotes.push(userId);
      await mockBackend.updateUserPoints(complaints[index].userId, 5);
    }

    complaints[index].upvotes = upvotes;
    complaints[index].updatedAt = new Date().toISOString();
    localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
    return complaints[index];
  },

  updateUserPoints: async (userId: string, points: number): Promise<void> => {
    const users = await mockBackend.getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index !== -1) {
      users[index].points = (users[index].points || 0) + points;
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  },

  getUsers: async (): Promise<User[]> => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  },

  getLeaderboard: async (): Promise<User[]> => {
    const users = await mockBackend.getUsers();
    return users.sort((a, b) => b.points - a.points);
  },

  login: async (email: string): Promise<User | null> => {
    await delay(1200);
    const users = await mockBackend.getUsers();
    return users.find(u => u.email === email) || null;
  },

  register: async (userData: Omit<User, 'id' | 'points' | 'notifications'>): Promise<User | null> => {
    await delay(1500);
    const users = await mockBackend.getUsers();
    if (users.find(u => u.email === userData.email)) return null;

    const newUser: User = {
      ...userData,
      id: Math.random().toString(36).substring(7),
      points: 10,
      notifications: []
    };

    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return newUser;
  }
};
