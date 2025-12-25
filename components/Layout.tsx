
import React from 'react';
import { User, UserRole } from '../types';
import { 
  LayoutDashboard, 
  FilePlus, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  User as UserIcon,
  BarChart3,
  Globe,
  Trophy,
  Bell,
  RefreshCcw,
  Loader2
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  unreadCount?: number;
  isRefreshing?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, activeTab, setActiveTab, unreadCount = 0, isRefreshing = false }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const menuItems = user.role === 'CITIZEN' 
    ? [
        { id: 'dashboard', label: 'My Reports', icon: <LayoutDashboard size={20} /> },
        { id: 'notifications', label: 'Notifications', icon: <Bell size={20} />, badge: unreadCount },
        { id: 'all-complaints', label: 'Community Feed', icon: <Globe size={20} /> },
        { id: 'new', label: 'File Report', icon: <FilePlus size={20} /> },
        { id: 'leaderboard', label: 'Top Contributors', icon: <Trophy size={20} /> },
      ]
    : [
        { id: 'admin-dashboard', label: 'Analytics Hub', icon: <BarChart3 size={20} /> },
        { id: 'all-complaints', label: 'Case Management', icon: <LayoutDashboard size={20} /> },
        { id: 'leaderboard', label: 'Citizen Impact', icon: <Trophy size={20} /> },
      ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 z-50 transition-transform duration-300 lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-8 border-b border-slate-100 flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-blue-200">C</div>
            <div>
               <span className="text-xl font-black text-slate-900 tracking-tight block leading-none">CivicSense</span>
               <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 block">Smart Governance</span>
            </div>
          </div>

          <nav className="flex-1 p-6 space-y-2 overflow-y-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-200 group relative ${
                  activeTab === item.id 
                    ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/20 font-bold' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className={`${activeTab === item.id ? 'text-white' : 'text-slate-400 group-hover:text-blue-500'}`}>
                  {item.icon}
                </div>
                {item.label}
                {item.badge && item.badge > 0 && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg border-2 border-white">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="p-6 border-t border-slate-100">
            <div className="flex items-center gap-3 p-4 mb-4 rounded-[1.25rem] bg-slate-50 border border-slate-100 relative overflow-hidden group">
              <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm transition-transform group-hover:scale-110">
                <UserIcon size={22} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${user.role === 'ADMIN' ? 'bg-red-500' : 'bg-green-500'}`}></div>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{user.role}</p>
                </div>
              </div>
              {isRefreshing && (
                <div className="absolute top-0 left-0 w-full h-0.5 bg-blue-500">
                  <div className="h-full bg-white/50 w-full animate-shimmer" />
                </div>
              )}
            </div>
            <button 
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all font-semibold"
            >
              <LogOut size={20} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Global Refresh Bar */}
        <div className={`h-1 bg-blue-600 transition-all duration-300 fixed top-0 left-0 lg:left-72 right-0 z-[60] origin-left ${isRefreshing ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`}>
          <div className="h-full w-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
        </div>

        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 relative">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 -ml-2 text-slate-600 lg:hidden">
            <Menu size={24} />
          </button>
          <div className="hidden lg:flex items-center gap-4">
            <h1 className="text-lg font-black text-slate-900 tracking-tight">Command Center</h1>
            {isRefreshing && (
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[9px] font-black uppercase tracking-widest animate-reveal">
                <Loader2 size={12} className="animate-spin" /> Live Syncing
              </div>
            )}
          </div>
          <span className="lg:hidden text-lg font-bold text-slate-900">CivicSense</span>
          <div className="flex items-center gap-4">
             {/* Dynamic Context Info */}
             <div className="hidden sm:block text-right">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Status</p>
                <p className="text-[10px] font-bold text-green-500 uppercase tracking-wider mt-0.5 flex items-center justify-end gap-1">
                   <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Uplink Active
                </p>
             </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-10 scroll-smooth">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
