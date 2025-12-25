
import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { Complaint, ComplaintCategory } from '../types';
import { CATEGORIES } from '../constants';
import { 
  TrendingUp, CheckCircle2, AlertCircle, Clock, 
  MapPin, Calendar, ArrowUpRight, ArrowDownRight,
  Download, Filter, Zap, Activity, AlertTriangle,
  LayoutDashboard, Shield
} from 'lucide-react';

interface AdminDashboardProps {
  complaints: Complaint[];
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ complaints }) => {
  const metrics = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'RESOLVED').length;
    const pending = complaints.filter(c => c.status === 'SUBMITTED').length;
    const inProgress = complaints.filter(c => c.status === 'IN_PROGRESS').length;
    const efficiency = total > 0 ? Math.round((resolved / total) * 100) : 0;
    
    const now = new Date().getTime();
    const slaViolations = complaints.filter(c => c.status !== 'RESOLVED' && new Date(c.slaDeadline).getTime() < now).length;

    const resolvedComplaints = complaints.filter(c => c.status === 'RESOLVED');
    let avgHours = 0;
    if (resolvedComplaints.length > 0) {
      const totalMs = resolvedComplaints.reduce((acc, c) => {
        return acc + (new Date(c.updatedAt).getTime() - new Date(c.createdAt).getTime());
      }, 0);
      avgHours = Math.round(totalMs / (resolvedComplaints.length * 3600000));
    }

    return { total, resolved, pending, inProgress, efficiency, avgHours, slaViolations };
  }, [complaints]);

  const trendData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    return last7Days.map(date => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count: complaints.filter(c => c.createdAt.startsWith(date)).length,
      resolved: complaints.filter(c => c.status === 'RESOLVED' && c.updatedAt.startsWith(date)).length
    }));
  }, [complaints]);

  const hotspots = useMemo(() => {
    const counts: Record<string, number> = {};
    complaints.forEach(c => {
      counts[c.location] = (counts[c.location] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [complaints]);

  const statusData = [
    { name: 'Submitted', value: metrics.pending, color: '#3b82f6' },
    { name: 'In Progress', value: metrics.inProgress, color: '#f59e0b' },
    { name: 'Resolved', value: metrics.resolved, color: '#10b981' },
    { name: 'Rejected', value: complaints.filter(c => c.status === 'REJECTED').length, color: '#ef4444' },
  ];

  return (
    <div className="space-y-10 animate-reveal">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-blue-600 font-black text-[10px] uppercase tracking-[0.4em]">
            <Shield size={16} /> Operational Command
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Analytics Hub</h1>
          <p className="text-slate-500 font-medium">Monitoring urban infrastructure health and resolution velocity.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-3 bg-white border-2 border-slate-100 px-6 py-3 rounded-2xl text-slate-700 font-black text-xs uppercase tracking-widest hover:border-blue-500 hover:text-blue-600 shadow-sm transition-all active:scale-95">
            <Download size={18} /> Export Intel
          </button>
        </div>
      </div>

      {/* Metrics Wall */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Intake Vol', val: metrics.total, icon: <TrendingUp />, color: 'blue', alert: metrics.slaViolations > 0 ? `${metrics.slaViolations} Breaches` : null },
          { label: 'Solve Rate', val: `${metrics.efficiency}%`, icon: <Zap />, color: 'green' },
          { label: 'Resolution Time', val: `${metrics.avgHours}h`, icon: <Clock />, color: 'amber' },
          { label: 'Hotspots', val: hotspots.length, icon: <Activity />, color: 'purple' }
        ].map((m, i) => (
          <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative group hover:shadow-xl transition-all">
            <div className="flex items-center justify-between mb-6">
              <div className={`w-14 h-14 bg-${m.color}-50 text-${m.color}-600 rounded-3xl flex items-center justify-center shadow-lg shadow-${m.color}-100 transition-transform group-hover:rotate-12`}>
                {React.cloneElement(m.icon as any, { size: 28 })}
              </div>
              {m.alert && (
                <div className="bg-red-50 text-red-600 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider animate-pulse flex items-center gap-2 border border-red-100">
                  <AlertTriangle size={14} /> {m.alert}
                </div>
              )}
            </div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">{m.label}</p>
            <h3 className="text-4xl font-black text-slate-900 mt-2 tracking-tighter">{m.val}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-10">
            <h3 className="font-black text-slate-900 text-xl tracking-tight">System Throughput</h3>
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400">
               <Calendar size={14} /> Past 7 Operating Days
            </div>
          </div>
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} fontSize={11} tick={{ fill: '#94a3b8', fontWeight: 800 }} />
                <YAxis axisLine={false} tickLine={false} fontSize={11} tick={{ fill: '#94a3b8', fontWeight: 800 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', padding: '16px' }} 
                  labelStyle={{ fontWeight: 900, marginBottom: '8px', textTransform: 'uppercase', fontSize: '10px', color: '#64748b' }}
                />
                <Area type="monotone" dataKey="count" name="Case Intake" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#colorCount)" />
                <Area type="monotone" dataKey="resolved" name="Cases Fixed" stroke="#10b981" strokeWidth={4} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap Section */}
        <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl flex flex-col group">
          <div className="flex items-center justify-between mb-10">
            <h3 className="font-black text-xl tracking-tight">Geo-Spatial Impact</h3>
            <div className="p-3 bg-blue-600 rounded-2xl shadow-xl shadow-blue-500/40 group-hover:scale-110 transition-transform">
              <MapPin size={24} />
            </div>
          </div>
          <div className="relative flex-1 bg-slate-800/40 rounded-[2.5rem] border border-white/5 p-8 flex flex-col justify-center overflow-hidden">
             <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-600/20 blur-[60px] rounded-full animate-mesh"></div>
                <div className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-purple-600/20 blur-[80px] rounded-full animate-mesh"></div>
             </div>
             <div className="relative z-10 space-y-6">
                {hotspots.map((area, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest">
                      <span className="text-slate-400 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-400" /> {area.name}</span>
                      <span className="text-blue-400">{area.count}</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(area.count / metrics.total) * 100}%` }}></div>
                    </div>
                  </div>
                ))}
             </div>
          </div>
          <div className="mt-10 flex items-center justify-center gap-3 opacity-40">
             <div className="h-[1px] flex-1 bg-white/10"></div>
             <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">Neural Map Ready</p>
             <div className="h-[1px] flex-1 bg-white/10"></div>
          </div>
        </div>
      </div>

      {/* Dept Health Wall */}
      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between mb-10">
          <h3 className="font-black text-slate-900 text-2xl tracking-tighter">Departmental Health Matrix</h3>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-green-500 rounded-full"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Met</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Risk Breach</span>
             </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {CATEGORIES.slice(0, 6).map((cat, i) => {
            const deptComplaints = complaints.filter(c => c.category === cat.value);
            const vol = deptComplaints.length;
            const sol = deptComplaints.filter(c => c.status === 'RESOLVED').length;
            const score = vol > 0 ? Math.round((sol / vol) * 100) : 0;
            const now = new Date().getTime();
            const overdue = deptComplaints.filter(c => c.status !== 'RESOLVED' && new Date(c.slaDeadline).getTime() < now).length;

            return (
              <div key={i} className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 group hover:bg-white hover:shadow-xl transition-all cursor-default">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${cat.color} text-white flex items-center justify-center shadow-lg`}>
                      {React.cloneElement(cat.icon as any, { size: 18 })}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-sm tracking-tight">{cat.label}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{vol} Total Cases</p>
                    </div>
                  </div>
                  {overdue > 0 && (
                    <div className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center animate-bounce">
                      <AlertTriangle size={16} />
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-black uppercase">
                    <span className="text-slate-400">Success Ratio</span>
                    <span className={score > 80 ? 'text-green-600' : 'text-amber-500'}>{score}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-1000 ${score > 80 ? 'bg-green-500' : score > 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${score}%` }}></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
