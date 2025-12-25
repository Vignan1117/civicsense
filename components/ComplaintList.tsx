
import React from 'react';
import { Complaint, UserRole } from '../types';
import { STATUS_CONFIG, CATEGORIES, PRIORITY_CONFIG } from '../constants';
import { MapPin, Calendar, ArrowRight, User as UserIcon, ThumbsUp, ImageIcon, Clock, TrendingUp, Sparkles, MessageSquare, Loader2 } from 'lucide-react';

interface ComplaintListProps {
  complaints: Complaint[];
  role: UserRole;
  currentUserId?: string;
  onViewDetails?: (complaint: Complaint) => void;
  onUpvote?: (e: React.MouseEvent, complaintId: string) => void;
  isLoading?: boolean;
  upvotingIds?: Set<string>;
}

const ComplaintList: React.FC<ComplaintListProps> = ({ complaints, role, currentUserId, onViewDetails, onUpvote, isLoading = false, upvotingIds = new Set() }) => {
  if (isLoading && complaints.length === 0) {
    return (
      <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-1">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-[2.5rem] border border-slate-100 p-8 flex flex-col md:flex-row gap-8 animate-pulse">
            <div className="w-full md:w-60 h-56 bg-slate-100 rounded-[2rem]" />
            <div className="flex-1 space-y-6">
              <div className="flex justify-between">
                <div className="h-4 bg-slate-100 w-32 rounded-lg" />
                <div className="h-8 bg-slate-100 w-24 rounded-2xl" />
              </div>
              <div className="h-10 bg-slate-100 w-full rounded-xl" />
              <div className="h-4 bg-slate-100 w-48 rounded-lg" />
              <div className="pt-6 border-t border-slate-50 flex justify-between">
                <div className="h-10 bg-slate-100 w-32 rounded-2xl" />
                <div className="h-4 bg-slate-100 w-24 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-8 bg-white rounded-[3rem] border-4 border-dashed border-slate-100 animate-reveal">
        <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-200 mb-8 animate-float">
          <ImageIcon size={48} />
        </div>
        <h3 className="text-xl font-black text-slate-900 mb-2">No Reports Found</h3>
        <p className="text-slate-400 font-medium text-center max-w-xs">When infrastructure issues are reported in this area, they will appear here in real-time.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-1">
      {complaints.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((complaint, index) => {
        const status = STATUS_CONFIG[complaint.status];
        const category = CATEGORIES.find(c => c.value === complaint.category);
        const priority = PRIORITY_CONFIG[complaint.priority || 'MEDIUM'];
        const upvoteCount = complaint.upvotes?.length || 0;
        const isUpvoted = currentUserId && complaint.upvotes?.includes(currentUserId);
        const isUpvoting = upvotingIds.has(complaint.id);
        
        const deadline = new Date(complaint.slaDeadline).getTime();
        const now = new Date().getTime();
        const isOverdue = now > deadline && complaint.status !== 'RESOLVED';
        const hoursRemaining = Math.max(0, Math.round((deadline - now) / 3600000));

        return (
          <div 
            key={complaint.id}
            style={{ animationDelay: `${index * 50}ms` }}
            className={`group bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden hover:border-blue-400 hover:shadow-[0_32px_64px_-16px_rgba(59,130,246,0.12)] hover:-translate-y-1.5 transition-all duration-500 cursor-pointer flex flex-col md:flex-row animate-reveal relative`}
            onClick={() => onViewDetails?.(complaint)}
          >
            {/* Asset Sidebar */}
            <div className="w-full md:w-60 h-56 md:h-auto bg-slate-50 flex-shrink-0 relative overflow-hidden">
              {complaint.imageUrl ? (
                <img src={complaint.imageUrl} alt="Asset" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-200">
                  <ImageIcon size={48} />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent"></div>
              
              <div className={`absolute top-4 left-4 px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] text-white shadow-xl ${category?.color || 'bg-slate-500'}`}>
                {complaint.category}
              </div>
              
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <div className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider ${priority.color} ${priority.textColor} flex items-center gap-1.5 shadow-lg`}>
                  {priority.icon} {priority.label}
                </div>
              </div>
            </div>

            <div className="flex-1 p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      <Calendar size={12} /> {new Date(complaint.createdAt).toLocaleDateString()}
                    </div>
                    {complaint.status !== 'RESOLVED' && (
                      <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg ${isOverdue ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-500'}`}>
                        <Clock size={12} /> {isOverdue ? 'Overdue Breach' : `SLA: ${hoursRemaining}h`}
                      </div>
                    )}
                  </div>
                  <div className={`flex items-center gap-2 px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border-2 border-transparent transition-all group-hover:border-current ${status.color} ${status.textColor}`}>
                    {status.icon}
                    {status.label}
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                    <h3 className="text-2xl font-black text-slate-900 group-hover:text-blue-600 transition-colors tracking-tighter leading-tight">
                    {complaint.description}
                    </h3>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-400">
                        <MapPin size={16} className="text-blue-500" />
                        {complaint.location}
                      </div>
                      {upvoteCount > 1 && (
                          <span className="bg-blue-50 text-blue-600 text-[9px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-2">
                              <Sparkles size={10} /> Corroborated by {upvoteCount} Members
                          </span>
                      )}
                    </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-50 mt-auto">
                <div className="flex items-center gap-6">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpvote?.(e, complaint.id);
                    }}
                    disabled={isUpvoting}
                    className={`flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 ${
                      isUpvoted 
                        ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/20' 
                        : 'bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    {isUpvoting ? <Loader2 size={16} className="animate-spin" /> : <ThumbsUp size={16} fill={isUpvoted ? "white" : "none"} />}
                    {upvoteCount > 0 ? upvoteCount : 'Corroborate'}
                  </button>

                  <div className="flex items-center gap-2 text-slate-300 font-black text-sm">
                    <MessageSquare size={18} /> {complaint.comments.length}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-blue-600 group-hover:translate-x-1 transition-transform">
                  Full Dossier <ArrowRight size={16} />
                </div>
              </div>
            </div>
            
            {isOverdue && (
                <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-red-500 animate-pulse"></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ComplaintList;
