import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Users, DoorOpen, TrendingUp, AlertTriangle, Star, Clock } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

interface TimetableSlot {
  id: string;
  day: string;
  timeSlot: string;
  subjectName: string;
  subjectCode: string;
  subjectType: string;
  facultyId: string;
  facultyName: string;
  roomNumber: string;
  batchName: string;
  department: string;
  isLocked: boolean;
  isLab: boolean;
}

interface DetectedConflict {
  id: string;
  type: string;
  severity: 'critical' | 'warning';
  resolved: boolean;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '8:00–9:00', '9:00–10:00', '10:00–11:00', '11:00–12:00',
  '13:00–14:00', '14:00–15:00', '15:00–16:00', '16:00–17:00',
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

function HBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={cn('h-2.5 rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

function GaugeRing({ score }: { score: number }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <svg width="110" height="110" viewBox="0 0 110 110">
      <circle cx="55" cy="55" r={r} fill="none" stroke="#f3f4f6" strokeWidth="10" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 55 55)"
      />
      <text x="55" y="52" textAnchor="middle" className="font-bold" fontSize="16" fill="#111827" fontFamily="sans-serif" fontWeight="700">{score.toFixed(0)}%</text>
      <text x="55" y="66" textAnchor="middle" fontSize="9" fill="#6b7280" fontFamily="sans-serif">Efficiency</text>
    </svg>
  );
}

export default function AnalyticsDashboard() {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [conflicts, setConflicts] = useState<DetectedConflict[]>([]);
  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  useEffect(() => {
    setSlots(ls<TimetableSlot[]>('phase3_timetable', []));
    setConflicts(ls<DetectedConflict[]>('phase3_conflicts', []));
  }, []);

  if (!hasGenerated || slots.length === 0) {
    return (
      <div>
        <PageHeader title="Analytics Dashboard" description="Insights into faculty workload, room usage, and AI efficiency" />
        <div className="card flex flex-col items-center py-16 text-center">
          <BarChart3 className="w-12 h-12 text-gray-300 mb-4" />
          <p className="text-gray-500 font-medium">No timetable data to analyze</p>
          <button onClick={() => navigate('/ai-generation')} className="mt-4 btn-primary text-sm">Generate Timetable</button>
        </div>
      </div>
    );
  }

  // ─── Compute analytics ──────────────────────────────────────────────────────

  // Faculty workload
  const facultyMap = new Map<string, { name: string; count: number; labs: number }>();
  slots.forEach(s => {
    if (!facultyMap.has(s.facultyName)) facultyMap.set(s.facultyName, { name: s.facultyName, count: 0, labs: 0 });
    const f = facultyMap.get(s.facultyName)!;
    f.count++;
    if (s.isLab) f.labs++;
  });
  const facultyList = Array.from(facultyMap.values()).sort((a, b) => b.count - a.count);
  const maxFacultyLoad = Math.max(...facultyList.map(f => f.count), 1);

  // Room utilization (filled slots / total possible = DAYS * TIME_SLOTS per room)
  const roomMap = new Map<string, number>();
  slots.forEach(s => roomMap.set(s.roomNumber, (roomMap.get(s.roomNumber) || 0) + 1));
  const totalPossible = DAYS.length * TIME_SLOTS.length;
  const roomList = Array.from(roomMap.entries())
    .map(([room, count]) => ({ room, count, pct: Math.round((count / totalPossible) * 100) }))
    .sort((a, b) => b.count - a.count);

  // Subject distribution
  const subjMap = new Map<string, number>();
  slots.forEach(s => subjMap.set(s.subjectName, (subjMap.get(s.subjectName) || 0) + 1));
  const subjList = Array.from(subjMap.entries()).map(([s, c]) => ({ name: s, count: c })).sort((a, b) => b.count - a.count).slice(0, 8);
  const maxSubj = Math.max(...subjList.map(s => s.count), 1);

  // Free slot analysis per day
  const batchSet = Array.from(new Set(slots.map(s => s.batchName)));
  const dayFreeSlots = DAYS.map(day => {
    const filled = slots.filter(s => s.day === day).length;
    const totalForBatches = TIME_SLOTS.length * batchSet.length;
    return { day, free: totalForBatches - filled, pct: Math.round((filled / Math.max(totalForBatches, 1)) * 100) };
  });

  // Conflict breakdown
  const criticalConflicts = conflicts.filter(c => c.severity === 'critical' && !c.resolved).length;
  const resolvedConflicts = conflicts.filter(c => c.resolved).length;

  // AI Efficiency Score
  const genStatus: any = ls('phase3_gen_status', {});
  const fitnessScore = genStatus.fitnessScore || 0;
  const conflictPenalty = Math.min(30, criticalConflicts * 5);
  const utilizationScore = roomList.length > 0 ? roomList.reduce((a, r) => a + r.pct, 0) / roomList.length : 0;
  const efficiencyScore = Math.max(0, Math.min(100, fitnessScore * 0.6 + utilizationScore * 0.3 - conflictPenalty * 0.1));

  return (
    <div>
      <PageHeader
        title="Analytics Dashboard"
        description="Workload, utilization and AI performance insights"
      />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Slots', value: slots.length, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Active Faculty', value: facultyList.length, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Rooms Utilized', value: roomList.length, icon: DoorOpen, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Open Conflicts', value: criticalConflicts, icon: AlertTriangle, color: criticalConflicts > 0 ? 'text-red-600' : 'text-green-600', bg: criticalConflicts > 0 ? 'bg-red-50' : 'bg-green-50' },
        ].map(s => (
          <div key={s.label} className="card flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', s.bg)}>
              <s.icon className={cn('w-5 h-5', s.color)} />
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* AI Efficiency Gauge */}
        <div className="card flex flex-col items-center justify-center py-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 self-start">AI Efficiency Score</h2>
          <GaugeRing score={efficiencyScore} />
          <div className="mt-4 grid grid-cols-2 gap-3 w-full text-center">
            {[
              { label: 'Fitness', value: `${fitnessScore.toFixed(1)}%` },
              { label: 'Resolved', value: resolvedConflicts },
              { label: 'Open Issues', value: criticalConflicts },
              { label: 'Utilization', value: `${utilizationScore.toFixed(0)}%` },
            ].map(i => (
              <div key={i.label} className="bg-gray-50 rounded-lg p-2">
                <p className="text-sm font-bold text-gray-900">{i.value}</p>
                <p className="text-[10px] text-gray-400">{i.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Conflict Statistics */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" /> Conflict Statistics
          </h2>
          {conflicts.length === 0 ? (
            <p className="text-sm text-green-600 font-medium py-4 text-center">✅ No conflicts detected</p>
          ) : (
            <div className="space-y-3">
              {[
                { label: 'Faculty Clashes', value: conflicts.filter(c => c.type === 'FacultyClash').length, color: 'bg-red-500' },
                { label: 'Room Clashes', value: conflicts.filter(c => c.type === 'RoomClash').length, color: 'bg-orange-400' },
                { label: 'Overload Warnings', value: conflicts.filter(c => c.type === 'OverloadWarning').length, color: 'bg-yellow-400' },
                { label: 'Resolved', value: resolvedConflicts, color: 'bg-green-500' },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{item.label}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                  <HBar value={item.value} max={Math.max(conflicts.length, 1)} color={item.color} />
                </div>
              ))}
            </div>
          )}
          {criticalConflicts > 0 && (
            <button onClick={() => navigate('/conflict-detection')} className="mt-4 w-full text-xs text-center text-primary-600 hover:underline">
              View & resolve conflicts →
            </button>
          )}
        </div>

        {/* Day Utilization */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-500" /> Daily Slot Fill Rate
          </h2>
          <div className="space-y-3">
            {dayFreeSlots.map(d => (
              <div key={d.day}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>{d.day.slice(0, 3)}</span>
                  <span className="font-medium tabular-nums">{d.pct}% filled</span>
                </div>
                <HBar value={d.pct} max={100} color="bg-primary-400" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Faculty Workload */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-500" /> Faculty Workload (slots/week)
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {facultyList.map(f => (
              <div key={f.name}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span className="truncate max-w-[160px]" title={f.name}>{f.name}</span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {f.labs > 0 && <span className="text-green-600">{f.labs}L</span>}
                    <span className="font-medium">{f.count} slots</span>
                  </div>
                </div>
                <HBar value={f.count} max={maxFacultyLoad}
                  color={f.count > maxFacultyLoad * 0.8 ? 'bg-red-400' : f.count > maxFacultyLoad * 0.6 ? 'bg-yellow-400' : 'bg-purple-400'} />
              </div>
            ))}
          </div>
        </div>

        {/* Room Utilization */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-green-500" /> Room Utilization
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {roomList.map(r => (
              <div key={r.room}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span className="font-mono font-medium">{r.room}</span>
                  <span className="font-medium">{r.pct}%</span>
                </div>
                <HBar value={r.pct} max={100}
                  color={r.pct >= 70 ? 'bg-green-500' : r.pct >= 40 ? 'bg-yellow-400' : 'bg-gray-400'} />
              </div>
            ))}
          </div>
        </div>

        {/* Subject Distribution */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-500" /> Subject Slot Distribution
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subjList.map(s => (
              <div key={s.name}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span className="truncate max-w-[200px]" title={s.name}>{s.name}</span>
                  <span className="font-medium flex-shrink-0 ml-2">{s.count} slots</span>
                </div>
                <HBar value={s.count} max={maxSubj} color="bg-blue-400" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
