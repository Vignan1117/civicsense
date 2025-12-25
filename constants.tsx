
import React from 'react';
import { 
  Construction, 
  Droplets, 
  Zap, 
  Trash2, 
  ShieldAlert, 
  Trees, 
  HelpCircle,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  Info
} from 'lucide-react';
import { ComplaintCategory, ComplaintStatus, Priority } from './types';

export const CATEGORIES: { value: ComplaintCategory; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'Roads', label: 'Roads & Transport', icon: <Construction size={20} />, color: 'bg-blue-500' },
  { value: 'Water', label: 'Water Supply', icon: <Droplets size={20} />, color: 'bg-cyan-500' },
  { value: 'Electricity', label: 'Electricity', icon: <Zap size={20} />, color: 'bg-yellow-500' },
  { value: 'Sanitation', label: 'Sanitation', icon: <Trash2 size={20} />, color: 'bg-green-500' },
  { value: 'Public Safety', label: 'Public Safety', icon: <ShieldAlert size={20} />, color: 'bg-red-500' },
  { value: 'Parks', label: 'Parks & Recreation', icon: <Trees size={20} />, color: 'bg-emerald-500' },
  { value: 'Others', label: 'Others', icon: <HelpCircle size={20} />, color: 'bg-slate-500' },
];

export const STATUS_CONFIG: Record<ComplaintStatus, { label: string; icon: React.ReactNode; color: string; textColor: string }> = {
  SUBMITTED: { label: 'Submitted', icon: <FileText size={16} />, color: 'bg-blue-100', textColor: 'text-blue-700' },
  IN_PROGRESS: { label: 'In Progress', icon: <Clock size={16} />, color: 'bg-amber-100', textColor: 'text-amber-700' },
  RESOLVED: { label: 'Resolved', icon: <CheckCircle2 size={16} />, color: 'bg-green-100', textColor: 'text-green-700' },
  REJECTED: { label: 'Rejected', icon: <XCircle size={16} />, color: 'bg-red-100', textColor: 'text-red-700' },
};

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; textColor: string; icon: React.ReactNode }> = {
  CRITICAL: { label: 'Critical', color: 'bg-red-600', textColor: 'text-white', icon: <AlertTriangle size={12} /> },
  HIGH: { label: 'High', color: 'bg-orange-500', textColor: 'text-white', icon: <AlertCircle size={12} /> },
  MEDIUM: { label: 'Medium', color: 'bg-blue-500', textColor: 'text-white', icon: <Info size={12} /> },
  LOW: { label: 'Low', color: 'bg-slate-400', textColor: 'text-white', icon: <Info size={12} /> },
};
