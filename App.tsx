
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { User, Complaint, ComplaintStatus, ComplaintCategory, Priority, UserRole, AppNotification } from './types';
import { mockBackend } from './services/mockBackend';
import { analyzeComplaint, suggestResolution } from './services/geminiService';
import Layout from './components/Layout';
import ComplaintList from './components/ComplaintList';
import AdminDashboard from './components/AdminDashboard';
import MapPicker from './components/MapPicker';
import { CATEGORIES, STATUS_CONFIG, PRIORITY_CONFIG } from './constants';
import { 
  Plus, X, Loader2, Sparkles, Send, MapPin, Search, Camera, Star, 
  Info, TrendingUp, ThumbsUp, MessageSquare, Award, 
  Clock, Bell, User as UserIcon, Trophy,
  Navigation, Mail, UserPlus, LogIn, Building, ShieldCheck, Lock,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Zap,
  Shield,
  Fingerprint,
  Eye,
  EyeOff,
  ChevronRight,
  Target,
  Activity,
  Check,
  Heart,
  Globe,
  ArrowRight,
  Smartphone,
  Map as MapIcon,
  ShieldAlert,
  ChevronLeft,
  FileText,
  Scan,
  Database,
  Layers,
  MapPinOff,
  Crosshair
} from 'lucide-react';

const App: React.FC = () => {
  // Persistence and Bootstrapping
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  
  // App Navigation & Loading States
  const [activeTab, setActiveTab] = useState('dashboard');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCommenting, setIsCommenting] = useState(false);
  const [upvotingIds, setUpvotingIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<{id: string, text: string, type?: 'error' | 'success' | 'info'}[]>([]);

  // Monitoring Reference for detecting status changes
  const prevComplaintsRef = useRef<Complaint[]>([]);

  // Auth States
  const [isRegistering, setIsRegistering] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<UserRole>('CITIZEN');
  const [authDept, setAuthDept] = useState<ComplaintCategory>('Roads');
  const [authError, setAuthError] = useState('');

  // Form States (Step Logic)
  const [formStep, setFormStep] = useState(1);
  const [newDesc, setNewDesc] = useState('');
  const [newLoc, setNewLoc] = useState('');
  const [newCoords, setNewCoords] = useState({ lat: 28.6139, lng: 77.2090 }); 
  const [newAccuracy, setNewAccuracy] = useState<number | null>(null);
  const [newCat, setNewCat] = useState<ComplaintCategory>('Others');
  const [newPriority, setNewPriority] = useState<Priority>('MEDIUM');
  const [newSlaHours, setNewSlaHours] = useState(72);
  const [newImage, setNewImage] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<string | null>(null);
  const [aiSafetyAdvice, setAiSafetyAdvice] = useState<string | null>(null);
  
  const [newComment, setNewComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter Logic
  const filteredComplaints = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return complaints;
    return complaints.filter(c => 
      c.description.toLowerCase().includes(query) ||
      c.location.toLowerCase().includes(query) ||
      c.category.toLowerCase().includes(query)
    );
  }, [complaints, searchQuery]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const watchIdRef = useRef<number | null>(null);

  const addNotification = useCallback((text: string, type: 'error' | 'success' | 'info' = 'info') => {
    const id = Math.random().toString();
    setNotifications(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000); 
  }, []);

  const refreshData = useCallback(async (detectStatusChanges: boolean = true) => {
    setIsRefreshing(true);
    try {
      const [c, l] = await Promise.all([
        mockBackend.getComplaints(),
        mockBackend.getLeaderboard()
      ]);
      
      if (detectStatusChanges && user && prevComplaintsRef.current.length > 0) {
        c.forEach(newC => {
          const oldC = prevComplaintsRef.current.find(oc => oc.id === newC.id);
          if (oldC && oldC.status !== newC.status && newC.userId === user.id) {
            addNotification(`Update: Case #${newC.id.toUpperCase()} is now ${newC.status}`, 'success');
            setUser(prev => {
              if (!prev) return prev;
              const newNotif: AppNotification = {
                id: Math.random().toString(36).substring(7),
                title: `Case Status Update`,
                message: `Case #${newC.id.toUpperCase()} has been moved to ${newC.status}.`,
                type: 'status_change',
                complaintId: newC.id,
                isRead: false,
                createdAt: new Date().toISOString()
              };
              return {
                ...prev,
                notifications: [newNotif, ...(prev.notifications || [])]
              };
            });
          }
        });
      }

      prevComplaintsRef.current = c;
      setComplaints(c);
      setLeaderboard(l);
    } finally {
      setIsRefreshing(false);
    }
  }, [user, addNotification]);

  useEffect(() => {
    const bootstrap = async () => {
      mockBackend.initialize();
      const storedUser = localStorage.getItem('civicsense_active_user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          const freshUser = await mockBackend.login(parsed.email);
          if (freshUser) {
            setUser(freshUser);
            await refreshData(false);
          } else {
            localStorage.removeItem('civicsense_active_user');
          }
        } catch (e) {
          console.error("Auth bootstrap failed", e);
        }
      }
      setTimeout(() => setIsBootstrapping(false), 1200);
    };
    bootstrap();
    
    const interval = setInterval(() => {
      if (user) refreshData(true);
    }, 15000);

    return () => {
      clearInterval(interval);
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [user, refreshData]);

  const syncUser = useCallback(async () => {
    if (!user) return;
    const users = await mockBackend.getUsers();
    const freshUser = users.find(u => u.id === user.id);
    if (freshUser) setUser(freshUser);
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthLoading(true);
    try {
      if (isRegistering) {
        const newUser = await mockBackend.register({
          email: authEmail,
          name: authName,
          role: authRole,
          department: authRole === 'ADMIN' ? authDept : undefined
        });
        if (newUser) {
          setUser(newUser);
          localStorage.setItem('civicsense_active_user', JSON.stringify(newUser));
          addNotification(`Welcome, ${authName}.`, 'success');
        } else {
          setAuthError('Identity conflict detected.');
        }
      } else {
        const found = await mockBackend.login(authEmail);
        if (found) {
          setUser(found);
          localStorage.setItem('civicsense_active_user', JSON.stringify(found));
          addNotification(`Session Authenticated.`, 'success');
        } else {
          setAuthError('Unauthorized access denied.');
        }
      }
    } catch (error) {
      setAuthError('Grid communication failure.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('civicsense_active_user');
    setActiveTab('dashboard');
  };

  const handleAISuggest = async () => {
    if (!newDesc) return;
    setIsAIThinking(true);
    setAiAnalysisResult(null);
    try {
      const res = await analyzeComplaint(newDesc);
      setNewCat(res.category);
      setNewPriority(res.priority);
      setNewSlaHours(res.slaHours);
      setAiAnalysisResult(res.reasoning);
      setAiSafetyAdvice(res.initialResponse);
      addNotification("Intelligence scan complete.", 'success');
    } catch (err) {
      addNotification("Neural triage unresponsive.", 'error');
    } finally {
      setIsAIThinking(false);
    }
  };

  const handleGetLocation = () => {
    if (!("geolocation" in navigator)) {
      addNotification("GPS hardware not detected.", 'error');
      return;
    }
    setIsGettingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setNewCoords({ lat: latitude, lng: longitude });
        setNewAccuracy(accuracy);
        setNewLoc(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        setIsGettingLocation(false);
        addNotification("Geospatial sync successful.", "success");
      },
      (error) => {
        setIsGettingLocation(false);
        let msg = "Geospatial lock failed.";
        if (error.code === 1) msg = "Location permission required.";
        if (error.code === 3) msg = "GPS Signal timeout. Use manual pin.";
        addNotification(msg, 'error');
      },
      { 
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    try {
      await mockBackend.saveComplaint({
        userId: user.id,
        userName: user.name,
        description: newDesc,
        location: newLoc,
        coordinates: newCoords,
        category: newCat,
        priority: newPriority,
        slaHours: newSlaHours,
        imageUrl: newImage || undefined
      });
      addNotification("Report Manifest Authorised.", 'success');
      setNewDesc(''); setNewLoc(''); setNewCat('Others'); setNewImage(null); setAiAnalysisResult(null); setAiSafetyAdvice(null);
      setFormStep(1);
      setActiveTab('dashboard');
      await refreshData(false);
      await syncUser();
    } catch (err) {
      addNotification("Transmission protocol failed.", 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedComplaint || !newComment.trim() || isCommenting) return;
    setIsCommenting(true);
    try {
      const updated = await mockBackend.addComment(selectedComplaint.id, user.id, user.name, newComment);
      if (updated) {
        setSelectedComplaint(updated);
        setNewComment('');
        await refreshData(false);
      }
    } finally {
      setIsCommenting(false);
    }
  };

  const handleUpvote = async (e: React.MouseEvent, complaintId: string) => {
    e.stopPropagation();
    if (!user || upvotingIds.has(complaintId)) return;
    setUpvotingIds(prev => new Set(prev).add(complaintId));
    try {
      await mockBackend.toggleUpvote(complaintId, user.id);
      await refreshData(false);
      await syncUser();
    } finally {
      setUpvotingIds(prev => {
        const next = new Set(prev);
        next.delete(complaintId);
        return next;
      });
    }
  };

  const markNotificationRead = (id: string) => {
    setUser(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        notifications: prev.notifications?.map(n => n.id === id ? { ...n, isRead: true } : n)
      };
    });
  };

  if (isBootstrapping) {
    return (
      <div className="fixed inset-0 bg-slate-50 flex flex-col items-center justify-center z-[999] overflow-hidden">
        <div className="relative animate-float">
          <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-blue-500/40">
            <ShieldCheck className="text-white" size={48} />
          </div>
          <div className="absolute -inset-8 border-4 border-blue-200 rounded-[3.5rem] animate-ping opacity-20"></div>
        </div>
        <div className="mt-12 text-center space-y-2">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter">CivicSense</h2>
          <p className="text-blue-500 font-black uppercase tracking-[0.4em] text-[11px] animate-pulse">Establishing Secure Session</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row overflow-hidden relative">
        <div className="hidden md:flex md:w-[55%] animate-mesh relative items-center justify-center p-20 overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
          <div className="relative z-10 max-w-xl space-y-16">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl flex items-center justify-center shadow-2xl">
                <ShieldCheck className="text-white" size={36} />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white tracking-tight">CivicSense Command</h1>
                <p className="text-blue-200 font-bold text-sm tracking-widest uppercase">Autonomous Governance Portal</p>
              </div>
            </div>
            <div className="space-y-8">
              <h2 className="text-7xl font-black text-white leading-[0.9] tracking-tighter">
                Fixing Cities <br/> <span className="text-blue-400">Through Data.</span>
              </h2>
              <p className="text-xl text-blue-100/70 font-medium leading-relaxed max-w-lg">
                The leading infrastructure reporting tool. High-precision AI ensures your voice is heard instantly by the right experts.
              </p>
            </div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-8 bg-white relative">
          <div className="w-full max-w-md space-y-10 animate-reveal">
            <div className="space-y-3">
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter">
                {isRegistering ? 'Start Contributing' : 'Member Login'}
              </h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                {isRegistering ? 'Create a secure account to report and track city infrastructure issues.' : 'Enter your credentials to access your tracking dashboard.'}
              </p>
            </div>
            <form onSubmit={handleAuth} className="space-y-5">
              {isRegistering && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Full Identity Name</label>
                  <div className="relative group">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={20} />
                    <input type="text" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="e.g. Alex Pierce" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-blue-500 focus:bg-white transition-all font-semibold" required />
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Communication Email</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={20} />
                  <input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="name@provider.com" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-blue-500 focus:bg-white transition-all font-semibold" required />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Secure Passkey</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={20} />
                  <input type={showPassword ? "text" : "password"} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="••••••••" className="w-full pl-12 pr-12 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-blue-500 focus:bg-white transition-all font-semibold" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-all">
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={isAuthLoading} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-2xl hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-3 mt-4 disabled:opacity-50">
                {isAuthLoading ? <Loader2 className="animate-spin" size={20} /> : (isRegistering ? <UserPlus size={20} /> : <LogIn size={20} />)}
                {isAuthLoading ? 'Authorizing Access...' : (isRegistering ? 'Initialize Identity' : 'Authorized Login')}
              </button>
            </form>
            <div className="pt-8 border-t border-slate-100 flex flex-col items-center gap-5">
              <button onClick={() => { setIsRegistering(!isRegistering); setAuthError(''); }} className="text-sm font-black text-slate-400 hover:text-blue-600 transition-colors">
                {isRegistering ? 'Return to Login' : 'Need platform access? Register Profile'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const userComplaints = complaints.filter(c => c.userId === user.id);
  const metrics = {
    pending: userComplaints.filter(c => c.status === 'SUBMITTED').length,
    active: userComplaints.filter(c => c.status === 'IN_PROGRESS').length,
    fixed: userComplaints.filter(c => c.status === 'RESOLVED').length,
  };
  const unreadCount = user.notifications?.filter(n => !n.isRead).length || 0;

  return (
    <Layout user={user} unreadCount={unreadCount} onLogout={handleLogout} activeTab={activeTab} setActiveTab={setActiveTab} isRefreshing={isRefreshing}>
      <div className="fixed top-8 right-8 z-[100] space-y-4 w-80 max-w-[90vw]">
        {notifications.map(n => (
          <div key={n.id} className={`p-4 rounded-2xl shadow-2xl flex items-start gap-4 border-2 animate-reveal ${n.type === 'error' ? 'bg-red-50 border-red-200 text-red-900' : n.type === 'success' ? 'bg-white border-green-500 text-slate-900' : 'bg-slate-900 text-white border-slate-700'}`}>
            <div className={`p-2 rounded-xl ${n.type === 'error' ? 'bg-red-100' : n.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-blue-600'}`}>
              {n.type === 'error' ? <AlertCircle size={18} /> : <Zap size={18} />}
            </div>
            <div className="flex-1 text-sm font-black">{n.text}</div>
            <button onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} className="opacity-40 hover:opacity-100"><X size={16} /></button>
          </div>
        ))}
      </div>

      {activeTab === 'admin-dashboard' && user.role === 'ADMIN' && <AdminDashboard complaints={complaints} />}

      {activeTab === 'dashboard' && user.role === 'CITIZEN' && (
        <div className="space-y-10 animate-reveal">
          <div className="relative bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl overflow-hidden group">
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-600/20 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2"></div>
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 space-y-8">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-700 rounded-3xl flex items-center justify-center shadow-2xl">
                    <Trophy className="text-white" size={32} />
                  </div>
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-[0.4em] text-blue-400">Citizen Guardian Lvl {Math.floor(user.points / 500) + 1}</h2>
                    <h1 className="text-4xl font-black tracking-tighter">Welcome back, {user.name.split(' ')[0]}</h1>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white/5 backdrop-blur-md p-4 rounded-3xl border border-white/10">
                    <p className="text-[9px] font-black uppercase text-blue-300 tracking-widest mb-1">Impact Score</p>
                    <p className="text-2xl font-black">{user.points}</p>
                  </div>
                  <div className="bg-white/5 backdrop-blur-md p-4 rounded-3xl border border-white/10">
                    <p className="text-[9px] font-black uppercase text-blue-300 tracking-widest mb-1">Success Ops</p>
                    <p className="text-2xl font-black">{metrics.fixed}</p>
                  </div>
                  <div className="bg-white/5 backdrop-blur-md p-4 rounded-3xl border border-white/10">
                    <p className="text-[9px] font-black uppercase text-blue-300 tracking-widest mb-1">Global Rank</p>
                    <p className="text-2xl font-black">Top 1%</p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 flex flex-col justify-end">
                <button onClick={() => setActiveTab('new')} className="w-full bg-white text-slate-900 py-6 rounded-[2.5rem] font-black flex items-center justify-center gap-3 shadow-2xl hover:scale-105 transition-all group active:scale-95">
                  <Plus size={24} className="group-hover:rotate-90 transition-transform" /> START NEW REPORT
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'Intake Receipt', val: metrics.pending, icon: <Clock />, color: 'blue' },
              { label: 'Tactical Repairs', val: metrics.active, icon: <Zap />, color: 'amber' },
              { label: 'Success Ops', val: metrics.fixed, icon: <CheckCircle2 />, color: 'green' }
            ].map((m, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:shadow-xl transition-all">
                <div className={`w-14 h-14 bg-${m.color}-50 text-${m.color}-600 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform`}>{m.icon}</div>
                <div><p className="text-3xl font-black text-slate-900">{m.val}</p><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.label}</p></div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3"><Activity className="text-blue-600" /> Recent Case Logs</h2>
            <ComplaintList 
              complaints={userComplaints} 
              role={user.role} 
              currentUserId={user.id} 
              onViewDetails={setSelectedComplaint} 
              onUpvote={handleUpvote} 
              isLoading={isRefreshing && userComplaints.length === 0}
              upvotingIds={upvotingIds}
            />
          </div>
        </div>
      )}

      {activeTab === 'new' && user.role === 'CITIZEN' && (
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 animate-reveal pb-24">
          <div className="lg:col-span-7">
            <div className="bg-white rounded-[4rem] border border-slate-100 shadow-2xl overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-3 bg-blue-600"></div>
              <div className="p-10 md:p-14">
                <div className="flex items-center justify-between mb-12">
                   <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Incident Intake</h1>
                   <div className="flex items-center gap-2">
                      {[1, 2, 3, 4].map(s => (
                        <div key={s} className={`w-10 h-2 rounded-full transition-all duration-500 ${formStep >= s ? 'bg-blue-600' : 'bg-slate-100'}`}></div>
                      ))}
                   </div>
                </div>

                <form onSubmit={handleSubmitComplaint} className="space-y-12">
                  {/* Step 1: Visual Evidence */}
                  {formStep === 1 && (
                    <div className="space-y-10 animate-reveal">
                      <div className="text-center space-y-3">
                        <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow-inner"><Camera size={32} /></div>
                        <h2 className="text-2xl font-black">Visual Asset Capture</h2>
                        <p className="text-slate-500 font-medium">Clear photos of the structural issue accelerate AI triage and verification.</p>
                      </div>
                      
                      <div onClick={() => fileInputRef.current?.click()} className={`group relative w-full h-80 border-4 border-dashed rounded-[3.5rem] flex flex-col items-center justify-center cursor-pointer transition-all ${newImage ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 bg-slate-50 hover:bg-slate-100 hover:border-blue-200'}`}>
                        {newImage ? (
                          <div className="w-full h-full p-4 relative overflow-hidden rounded-[3rem]">
                            <img src={newImage} alt="Preview" className="w-full h-full object-cover rounded-[3rem]" />
                            <div className="absolute inset-0 bg-blue-600/5 animate-pulse pointer-events-none" />
                          </div>
                        ) : (
                          <div className="text-center space-y-4">
                            <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-lg group-hover:scale-110 transition-transform">
                              <Plus className="text-blue-600" size={32} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Initialize Visual Upload</span>
                          </div>
                        )}
                        <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                      </div>
                      <button type="button" disabled={!newImage} onClick={() => setFormStep(2)} className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-2xl disabled:opacity-20 flex items-center justify-center gap-3 active:scale-95 transition-all">
                        ANALYZE CASE CONTEXT <ArrowRight size={20} />
                      </button>
                    </div>
                  )}

                  {/* Step 2: Description & AI Triage */}
                  {formStep === 2 && (
                    <div className="space-y-10 animate-reveal">
                      <div className="space-y-4">
                        <h2 className="text-2xl font-black flex items-center gap-3"><FileText className="text-blue-500" /> Incident Description</h2>
                        <div className="relative">
                          <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Provide a detailed log of the disruption or infrastructure failure..." className="w-full px-8 py-8 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] min-h-[220px] focus:border-blue-500 outline-none font-semibold text-lg shadow-inner" required />
                          <button type="button" onClick={handleAISuggest} disabled={!newDesc || isAIThinking} className="absolute right-6 bottom-6 flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl text-[11px] font-black shadow-2xl disabled:opacity-40 hover:bg-slate-800 transition-all active:scale-90">
                            {isAIThinking ? <Loader2 className="animate-spin" size={16} /> : <Scan size={16} />} {isAIThinking ? 'TRIAGING...' : 'SYNC NEURAL TRIAGE'}
                          </button>
                        </div>
                      </div>

                      {(aiAnalysisResult || isAIThinking) && (
                        <div className="p-8 rounded-[3rem] bg-blue-50 border-2 border-blue-100 animate-reveal shadow-sm">
                          {isAIThinking ? (
                            <div className="space-y-4">
                              <div className="h-4 w-1/3 bg-blue-100 rounded animate-pulse" />
                              <div className="h-3 w-full bg-blue-100 rounded animate-pulse" />
                              <div className="h-3 w-2/3 bg-blue-100 rounded animate-pulse" />
                            </div>
                          ) : (
                            <div className="space-y-6">
                              <div className="flex items-center gap-3 text-blue-600">
                                <Zap size={22} className="fill-blue-600" />
                                <span className="text-xs font-black uppercase tracking-[0.3em]">AI Tactical Briefing</span>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white p-5 rounded-[1.5rem] border border-blue-100 shadow-sm">
                                  <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">Department</p>
                                  <p className="font-black text-slate-900 text-sm">{newCat}</p>
                                </div>
                                <div className="bg-white p-5 rounded-[1.5rem] border border-blue-100 shadow-sm">
                                  <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">SLA Priority</p>
                                  <p className={`font-black text-sm ${PRIORITY_CONFIG[newPriority].textColor} ${PRIORITY_CONFIG[newPriority].color} px-3 py-0.5 rounded-lg w-fit`}>{newPriority}</p>
                                </div>
                              </div>
                              {aiSafetyAdvice && (
                                <div className="p-5 bg-amber-100/40 rounded-2xl border border-amber-100 flex items-start gap-4">
                                  <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="text-[10px] font-black uppercase text-amber-700 mb-1 tracking-widest">Precautionary Logic</p>
                                    <p className="text-xs font-medium text-amber-900 leading-relaxed">{aiSafetyAdvice}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex gap-4">
                        <button type="button" onClick={() => setFormStep(1)} className="px-8 py-5 text-slate-400 font-black uppercase tracking-widest hover:text-slate-900 transition-colors">Back</button>
                        <button type="button" disabled={!newDesc || isAIThinking} onClick={() => setFormStep(3)} className="flex-1 py-5 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all">
                          GEO-LOCATE INCIDENT <ArrowRight size={20} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Location Sync */}
                  {formStep === 3 && (
                    <div className="space-y-10 animate-reveal">
                      <div className="space-y-6">
                         <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black flex items-center gap-3"><MapIcon className="text-blue-500" /> Spatial Coordination</h2>
                            <button type="button" onClick={handleGetLocation} disabled={isGettingLocation} className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-200 active:scale-90 transition-all">
                               {isGettingLocation ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />} SYNC POSITION
                            </button>
                         </div>
                         <div className="relative">
                           <MapPicker center={newCoords} accuracy={newAccuracy} onLocationSelect={(lat, lng) => { setNewCoords({lat, lng}); setNewLoc(`${lat.toFixed(6)}, ${lng.toFixed(6)}`); }} isGettingLocation={isGettingLocation} />
                         </div>
                         <div className="relative group">
                            <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-blue-500" size={20} />
                            <input type="text" value={newLoc} onChange={(e) => setNewLoc(e.target.value)} placeholder="Confirm coordinate lock or manual address..." className="w-full pl-14 pr-8 py-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] font-bold outline-none focus:border-blue-500 text-slate-800" required />
                         </div>
                      </div>
                      <div className="flex gap-4">
                        <button type="button" onClick={() => setFormStep(2)} className="px-8 py-5 text-slate-400 font-black uppercase tracking-widest hover:text-slate-900 transition-colors">Back</button>
                        <button type="button" onClick={() => setFormStep(4)} className="flex-1 py-5 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">VERIFY MANIFEST</button>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Final Review */}
                  {formStep === 4 && (
                    <div className="space-y-10 animate-reveal">
                      <div className="bg-slate-50 rounded-[3rem] p-10 space-y-8 border border-slate-100 shadow-inner">
                        <div className="text-center space-y-2 mb-4">
                           <ShieldCheck size={56} className="text-blue-600 mx-auto" />
                           <h2 className="text-2xl font-black tracking-tighter">Case Manifest Review</h2>
                           <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Authorized Submission Protocol</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-8">
                           <div className="space-y-1 p-5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Assigned Dept</p>
                              <p className="font-black text-slate-900">{newCat}</p>
                           </div>
                           <div className="space-y-1 p-5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">SLA Priority</p>
                              <p className={`font-black ${PRIORITY_CONFIG[newPriority].textColor} ${PRIORITY_CONFIG[newPriority].color} px-3 py-0.5 rounded-lg w-fit text-xs`}>{newPriority}</p>
                           </div>
                           <div className="col-span-2 space-y-1 p-5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Geo-Coordinates</p>
                              <p className="font-black text-slate-800 flex items-center gap-2 text-sm"><MapPin size={16} className="text-blue-500" /> {newLoc}</p>
                           </div>
                        </div>

                        <div className="p-6 bg-slate-900 text-white rounded-[2rem] flex items-start gap-5 shadow-2xl">
                           <Info size={24} className="text-blue-400 shrink-0 mt-0.5" />
                           <p className="text-xs font-medium leading-relaxed opacity-80 italic">
                              "I corroborate that this manifest is accurate. I understand that fraudulent reporting affects community response efficiency and is subject to audit."
                           </p>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <button type="button" onClick={() => setFormStep(3)} className="px-8 py-5 text-slate-400 font-black uppercase tracking-widest hover:text-slate-900 transition-colors">Back</button>
                        <button type="submit" disabled={isSubmitting} className="flex-1 py-5 bg-blue-600 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-2xl shadow-blue-500/30 flex items-center justify-center gap-4 group active:scale-95 transition-all">
                          {isSubmitting ? <Loader2 className="animate-spin" /> : <Target size={24} className="group-hover:scale-125 transition-transform" />} {isSubmitting ? 'TRANSMITTING...' : 'AUTHORIZE SUBMISSION'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>

          {/* Sidebar: Digital Twin Pulse */}
          <div className="lg:col-span-5 space-y-8 h-fit lg:sticky lg:top-10">
            <div className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
               <div className="flex items-center justify-between mb-10">
                 <h3 className="text-xl font-black flex items-center gap-3"><Eye className="text-blue-500" /> DIGITAL TWIN</h3>
                 <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Live Feedback</span>
                 </div>
               </div>
               
               <div className="space-y-8 group-hover:opacity-100 transition-opacity">
                  <div className="w-full aspect-video bg-white/5 rounded-[3rem] border border-white/10 overflow-hidden flex items-center justify-center relative shadow-inner">
                    {newImage ? <img src={newImage} className="w-full h-full object-cover" /> : <div className="text-center opacity-20"><Camera size={48} className="mx-auto mb-2" /><p className="text-[8px] font-black uppercase tracking-[0.4em]">Asset Preview</p></div>}
                    {newImage && <div className="absolute inset-0 bg-blue-600/5 mix-blend-overlay" />}
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                       <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600/20 to-indigo-600/20 border border-white/10 flex items-center justify-center text-sm font-black text-blue-400">
                         {user.name.charAt(0)}
                       </div>
                       <div>
                          <p className="text-xs font-black uppercase tracking-widest text-white leading-none">{user.name}</p>
                          <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em] mt-1">Verified Citizen</p>
                       </div>
                    </div>
                    
                    <div className="bg-white/5 rounded-[2.5rem] border border-white/10 p-8 shadow-inner">
                      <p className="text-sm font-medium leading-relaxed italic opacity-60 min-h-[60px] line-clamp-4">
                        {newDesc || "Waiting for incident description sync..."}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] bg-white/5 p-4 rounded-2xl border border-white/5">
                       <MapPin size={16} className="text-blue-500" />
                       <span className="truncate">{newLoc || "Awaiting Geo-Lock..."}</span>
                    </div>
                  </div>
               </div>
            </div>

            <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-xl flex items-center gap-6 group hover:shadow-2xl transition-all">
               <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform"><Award size={32} /></div>
               <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Impact Potential</p>
                  <p className="text-xl font-black text-slate-900">+25 Karma Points</p>
               </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="max-w-3xl mx-auto space-y-8 animate-reveal">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Intelligence Log</h1>
            <button onClick={() => setUser(prev => ({ ...prev!, notifications: prev?.notifications?.map(n => ({ ...n, isRead: true })) }))} className="text-[10px] font-black uppercase text-blue-600 hover:underline tracking-widest">Mark All Read</button>
          </div>
          <div className="space-y-4">
            {(!user.notifications || user.notifications.length === 0) ? (
              <div className="py-32 text-center bg-white rounded-[4rem] border-4 border-dashed border-slate-100">
                <Bell size={64} className="mx-auto text-slate-100 mb-6" />
                <p className="text-slate-400 font-black uppercase tracking-widest text-[11px]">No Real-time intelligence detected</p>
              </div>
            ) : (
              user.notifications.map((n) => (
                <div key={n.id} onClick={() => { markNotificationRead(n.id); if (n.complaintId) { const c = complaints.find(comp => comp.id === n.complaintId); if (c) setSelectedComplaint(c); } }} className={`p-8 rounded-[2.5rem] border transition-all cursor-pointer flex items-center gap-6 ${n.isRead ? 'bg-white border-slate-100 opacity-60' : 'bg-blue-50 border-blue-200 shadow-xl'}`}>
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${n.isRead ? 'bg-slate-100 text-slate-400' : 'bg-blue-600 text-white shadow-xl shadow-blue-200 animate-pulse'}`}><Bell size={24} /></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-black text-slate-900">{n.title}</h4>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(n.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-600 leading-relaxed">{n.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'all-complaints' && (
        <div className="space-y-10 animate-reveal">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-1">
              <h1 className="text-4xl font-black text-slate-900 tracking-tighter">District Feed</h1>
              <p className="text-slate-500 font-medium">Monitoring real-time community infrastructure reports.</p>
            </div>
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input type="text" placeholder="Scan district records..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-14 pr-6 py-5 bg-white border border-slate-100 rounded-[2rem] shadow-sm outline-none font-bold text-slate-900 focus:border-blue-400 transition-all" />
            </div>
          </div>
          <ComplaintList 
            complaints={filteredComplaints} 
            role={user.role} 
            currentUserId={user.id} 
            onViewDetails={setSelectedComplaint} 
            onUpvote={handleUpvote} 
            isLoading={isRefreshing && filteredComplaints.length === 0}
            upvotingIds={upvotingIds}
          />
        </div>
      )}

      {selectedComplaint && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/90 backdrop-blur-md">
          <div className="bg-white w-full max-w-6xl rounded-[4.5rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row max-h-[94vh] animate-reveal">
            <div className="w-full lg:w-[45%] bg-slate-50 border-r p-12 md:p-16 overflow-y-auto no-scrollbar">
              <button onClick={() => setSelectedComplaint(null)} className="p-4 bg-white text-slate-400 rounded-3xl border mb-12 hover:text-red-500 transition-colors shadow-sm active:scale-90"><X size={24} /></button>
              <h2 className="text-5xl font-black text-slate-900 mb-8 tracking-tighter leading-tight">{selectedComplaint.category}</h2>
              <div className="rounded-[3.5rem] overflow-hidden mb-10 shadow-2xl border-8 border-white">
                 {selectedComplaint.imageUrl ? <img src={selectedComplaint.imageUrl} className="w-full h-80 object-cover" /> : <div className="w-full h-80 bg-slate-200 flex items-center justify-center text-slate-400"><Camera size={48} /></div>}
              </div>
              <div className="p-10 bg-white rounded-[3rem] border-2 border-slate-50 mb-12 shadow-sm"><p className="text-slate-700 leading-relaxed font-semibold text-xl italic">"{selectedComplaint.description}"</p></div>
              <div className="space-y-8">
                <p className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 border-b border-slate-100 pb-3">Manifest Log Trail</p>
                {selectedComplaint.auditLogs.map((log, i) => (
                  <div key={i} className="flex gap-6 items-start">
                    <div className="mt-1.5 w-3 h-3 rounded-full bg-blue-600 shadow-[0_0_12px_rgba(59,130,246,0.5)] shrink-0"></div>
                    <div><p className="text-sm font-black text-slate-800">{log.action}</p><p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{new Date(log.timestamp).toLocaleString()}</p></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 p-12 md:p-16 flex flex-col bg-white overflow-hidden">
               <div className="flex items-center justify-between mb-12">
                 <h3 className="text-3xl font-black text-slate-900 tracking-tight">Collaboration Feed</h3>
                 <div className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg ${STATUS_CONFIG[selectedComplaint.status].color} ${STATUS_CONFIG[selectedComplaint.status].textColor}`}>
                   {selectedComplaint.status}
                 </div>
               </div>
               <div className="flex-1 overflow-y-auto space-y-8 no-scrollbar pr-4">
                  {selectedComplaint.comments.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-200 opacity-50">
                      <MessageSquare size={80} strokeWidth={1} className="mb-6" />
                      <p className="font-black text-xs uppercase tracking-[0.4em]">Intelligence Channel Silent</p>
                    </div>
                  ) : selectedComplaint.comments.map(c => (
                    <div key={c.id} className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 transition-all hover:border-blue-200 hover:shadow-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-[10px] font-black text-blue-600">{c.userName.charAt(0)}</div>
                           <p className="text-[11px] font-black uppercase tracking-wider text-slate-900">{c.userName}</p>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{new Date(c.createdAt).toLocaleDateString()}</p>
                      </div>
                      <p className="text-base text-slate-600 font-medium leading-relaxed">{c.text}</p>
                    </div>
                  ))}
               </div>
               <form onSubmit={handleAddComment} className="mt-12 flex gap-5">
                  <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Contribute context or operational updates..." className="flex-1 px-8 py-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 outline-none focus:border-blue-500 font-bold text-slate-700 shadow-inner" disabled={isCommenting} />
                  <button type="submit" disabled={isCommenting} className="w-20 h-20 bg-slate-900 text-white rounded-[2rem] flex items-center justify-center hover:bg-blue-600 transition-all shadow-2xl active:scale-90 disabled:opacity-50">
                    {isCommenting ? <Loader2 className="animate-spin" size={28} /> : <Send size={28} />}
                  </button>
               </form>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default App;
