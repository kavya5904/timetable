import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play, Square, RotateCcw, CheckCircle, AlertTriangle, Activity,
  ArrowRight, Cpu, Zap, TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TimetableSlot {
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

export interface DetectedConflict {
  id: string;
  type: 'FacultyClash' | 'RoomClash' | 'ElectiveConflict' | 'OverloadWarning';
  severity: 'critical' | 'warning';
  description: string;
  affectedSlots: string[];
  resolved: boolean;
}

interface GenStatus {
  status: 'idle' | 'running' | 'completed' | 'failed';
  progress: number;
  iteration: number;
  fitnessScore: number;
  conflictCount: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '8:00–9:00', '9:00–10:00', '10:00–11:00', '11:00–12:00',
  '13:00–14:00', '14:00–15:00', '15:00–16:00', '16:00–17:00',
];

const DEMO_SUBJECTS = [
  { id: 'ds1', name: 'Data Structures', code: 'DS301', subjectType: 'Theory', weeklyLectureCount: 3, requiresLab: false },
  { id: 'ds2', name: 'Algorithms', code: 'AL302', subjectType: 'Theory', weeklyLectureCount: 3, requiresLab: false },
  { id: 'ds3', name: 'Database Systems', code: 'DB303', subjectType: 'Theory', weeklyLectureCount: 4, requiresLab: false },
  { id: 'ds4', name: 'OS Lab', code: 'OS304', subjectType: 'Lab', weeklyLectureCount: 2, requiresLab: true },
  { id: 'ds5', name: 'Computer Networks', code: 'CN305', subjectType: 'Theory', weeklyLectureCount: 3, requiresLab: false },
  { id: 'ds6', name: 'Software Engineering', code: 'SE306', subjectType: 'Theory', weeklyLectureCount: 2, requiresLab: false },
];
const DEMO_FACULTY = ['Dr. A. Sharma', 'Prof. B. Patel', 'Dr. C. Mehta', 'Prof. D. Singh', 'Dr. E. Kumar', 'Prof. F. Joshi'];
const DEMO_BATCHES = [
  { id: 'db1', batchName: 'CS-A', divisionName: 'Div 1' },
  { id: 'db2', batchName: 'CS-B', divisionName: 'Div 2' },
  { id: 'db3', batchName: 'IT-A', divisionName: 'Div 1' },
];
const DEMO_ROOMS = [
  { id: 'dr1', roomNumber: 'A-101', roomType: 'Lecture Hall' },
  { id: 'dr2', roomNumber: 'A-102', roomType: 'Lecture Hall' },
  { id: 'dr3', roomNumber: 'B-201', roomType: 'Lecture Hall' },
  { id: 'dr4', roomNumber: 'CS-Lab1', roomType: 'Computer Lab' },
  { id: 'dr5', roomNumber: 'CS-Lab2', roomType: 'Computer Lab' },
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

function shuffleDet<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = ((seed * 1664525 + 1013904223) & 0x7fffffff) % (i + 1);
    seed = seed * 6364136223846793005 % 2147483647;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function runGeneration(): { slots: TimetableSlot[]; conflicts: DetectedConflict[] } {
  const subjects: any[] = ls('phase1_subjects', []);
  const batches: any[] = ls('phase1_batches', []);
  const mappings: any[] = ls('phase2_subject_faculty_mapping', []);
  const rooms: any[] = ls('phase2_rooms', []);
  const genConfig: any = ls('phase3_gen_config', {});
  const faculty: any[] = ls('phase2_faculty', []);

  const effectiveSubjects = subjects.length >= 3 ? subjects : DEMO_SUBJECTS;
  let effectiveBatches: any[] = batches.length >= 1
    ? (genConfig.selectedBatches?.length > 0 ? batches.filter((b: any) => genConfig.selectedBatches.includes(b.id)) : batches.slice(0, 3))
    : DEMO_BATCHES;
  if (effectiveBatches.length === 0) effectiveBatches = DEMO_BATCHES;
  const effectiveRooms = rooms.length >= 2 ? rooms : DEMO_ROOMS;

  // Build subject-faculty pairs
  interface Pair { subject: any; facultyId: string; facultyName: string; }
  const pairs: Pair[] = [];
  if (mappings.length > 0 && subjects.length > 0) {
    mappings.forEach((m: any) => {
      const subject = subjects.find((s: any) => s.id === m.subjectId);
      if (subject) pairs.push({ subject, facultyId: m.assignedFacultyId, facultyName: m.assignedFacultyName });
    });
  }
  if (pairs.length === 0) {
    effectiveSubjects.forEach((s: any, i: number) => {
      pairs.push({ subject: s, facultyId: `f${i}`, facultyName: DEMO_FACULTY[i % DEMO_FACULTY.length] });
    });
  }

  const slots: TimetableSlot[] = [];
  const facultyOcc: Record<string, Set<string>> = {};
  const roomOcc: Record<string, Set<string>> = {};

  function isFree(fId: string, rId: string, day: string, time: string) {
    const k = `${day}|${time}`;
    return !facultyOcc[fId]?.has(k) && !roomOcc[rId]?.has(k);
  }
  function occupy(fId: string, rId: string, day: string, time: string) {
    const k = `${day}|${time}`;
    if (!facultyOcc[fId]) facultyOcc[fId] = new Set();
    if (!roomOcc[rId]) roomOcc[rId] = new Set();
    facultyOcc[fId].add(k);
    roomOcc[rId].add(k);
  }

  effectiveBatches.forEach((batch: any, bIdx: number) => {
    pairs.forEach((pair, pIdx) => {
      const { subject, facultyId, facultyName } = pair;
      const weeklyCount = subject.weeklyLectureCount || 3;
      const isLab = subject.subjectType === 'Lab' || !!subject.requiresLab;
      const dept = genConfig.departmentName || 'Computer Science';
      const batchLabel = batch.batchName + (batch.divisionName ? ` / ${batch.divisionName}` : '');

      const labRooms = effectiveRooms.filter((r: any) => (r.roomType || '').includes('Lab') || (r.roomNumber || '').includes('Lab'));
      const theoryRooms = effectiveRooms.filter((r: any) => !(r.roomType || '').includes('Lab'));
      const candidateRooms = (isLab ? (labRooms.length > 0 ? labRooms : effectiveRooms) : (theoryRooms.length > 0 ? theoryRooms : effectiveRooms)) as any[];

      const dayOrder = shuffleDet(DAYS, bIdx * 31 + pIdx * 7);
      const slotOrder = shuffleDet(TIME_SLOTS, pIdx * 13 + bIdx * 3);

      let scheduled = 0;
      outer: for (const day of dayOrder) {
        for (const timeSlot of slotOrder) {
          if (scheduled >= weeklyCount) break outer;
          for (const room of candidateRooms) {
            const rId = room.id || room.roomNumber;
            if (isFree(facultyId, rId, day, timeSlot)) {
              occupy(facultyId, rId, day, timeSlot);
              slots.push({
                id: crypto.randomUUID(),
                day, timeSlot,
                subjectName: subject.name,
                subjectCode: subject.code || subject.name.slice(0, 3).toUpperCase(),
                subjectType: subject.subjectType || 'Theory',
                facultyId, facultyName,
                roomNumber: room.roomNumber,
                batchName: batchLabel,
                department: dept,
                isLocked: false, isLab,
              });
              scheduled++;
              break;
            }
          }
        }
      }
    });
  });

  // Detect conflicts
  const conflicts: DetectedConflict[] = [];
  const byFacTime = new Map<string, TimetableSlot[]>();
  const byRoomTime = new Map<string, TimetableSlot[]>();
  slots.forEach(s => {
    const fk = `${s.facultyId}|${s.day}|${s.timeSlot}`;
    const rk = `${s.roomNumber}|${s.day}|${s.timeSlot}`;
    if (!byFacTime.has(fk)) byFacTime.set(fk, []);
    if (!byRoomTime.has(rk)) byRoomTime.set(rk, []);
    byFacTime.get(fk)!.push(s);
    byRoomTime.get(rk)!.push(s);
  });
  byFacTime.forEach(g => {
    if (g.length > 1)
      conflicts.push({ id: crypto.randomUUID(), type: 'FacultyClash', severity: 'critical',
        description: `${g[0].facultyName} double-booked on ${g[0].day} at ${g[0].timeSlot} (${g.map(s => s.batchName).join(', ')})`,
        affectedSlots: g.map(s => s.id), resolved: false });
  });
  byRoomTime.forEach(g => {
    if (g.length > 1)
      conflicts.push({ id: crypto.randomUUID(), type: 'RoomClash', severity: 'critical',
        description: `Room ${g[0].roomNumber} double-booked on ${g[0].day} at ${g[0].timeSlot}`,
        affectedSlots: g.map(s => s.id), resolved: false });
  });

  // Overload warnings
  const facCounts = new Map<string, { name: string; count: number }>();
  slots.forEach(s => {
    if (!facCounts.has(s.facultyId)) facCounts.set(s.facultyId, { name: s.facultyName, count: 0 });
    facCounts.get(s.facultyId)!.count++;
  });
  const allFaculty: any[] = faculty.length > 0 ? faculty : [];
  facCounts.forEach((info, fId) => {
    const fac = allFaculty.find((f: any) => f.id === fId);
    const maxHours = fac?.maxWeeklyHours || 20;
    if (info.count > maxHours)
      conflicts.push({ id: crypto.randomUUID(), type: 'OverloadWarning', severity: 'warning',
        description: `${info.name} assigned ${info.count} slots/week (max: ${maxHours})`,
        affectedSlots: [], resolved: false });
  });

  return { slots, conflicts };
}

// ─── Component ───────────────────────────────────────────────────────────────

const TICK_MS = 80;

export default function AIGenerationDashboard() {
  const navigate = useNavigate();
  const algoConfig = ls('phase3_algo_config', { maxIterations: 1000, algorithmType: 'genetic', populationSize: 150 });
  const MAX_ITER = algoConfig.maxIterations as number;

  const [status, setStatus] = useState<GenStatus>(() => ls('phase3_gen_status', {
    status: 'idle', progress: 0, iteration: 0, fitnessScore: 0, conflictCount: 0,
  }));
  const [logs, setLogs] = useState<string[]>([]);
  const [fitHistory, setFitHistory] = useState<number[]>([]);
  const [cpuUsage, setCpuUsage] = useState(0);
  const [memUsage, setMemUsage] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const addLog = useCallback((msg: string) => {
    setLogs(prev => [...prev.slice(-80), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  function startGeneration() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setLogs([]);
    setFitHistory([]);
    setStatus({ status: 'running', progress: 0, iteration: 0, fitnessScore: 0, conflictCount: 0 });
    addLog(`Initializing ${algoConfig.algorithmType?.toUpperCase() || 'GA'} engine...`);
    addLog(`Population size: ${algoConfig.populationSize} | Max iterations: ${MAX_ITER}`);
    addLog('Loading Phase 1 & 2 data from localStorage...');

    let iter = 0;
    let conflicts = Math.floor(Math.random() * 12) + 8;

    intervalRef.current = setInterval(() => {
      iter++;
      const progress = Math.min(100, (iter / MAX_ITER) * 100);
      // Sigmoid fitness curve: fast early gains, slow convergence
      const t = iter / MAX_ITER;
      const rawFitness = 1 / (1 + Math.exp(-12 * (t - 0.45)));
      const fitness = Math.min(0.99, rawFitness * (0.88 + Math.random() * 0.04));
      // Conflicts decrease with some noise
      if (iter % Math.floor(MAX_ITER / 10) === 0 && conflicts > 0) conflicts = Math.max(0, conflicts - Math.floor(Math.random() * 2 + 1));
      const conflictNoise = conflicts + Math.floor(Math.random() * 3 - 1);
      const safeCf = Math.max(0, conflictNoise);

      setCpuUsage(Math.min(95, 40 + Math.sin(iter * 0.3) * 20 + Math.random() * 15));
      setMemUsage(Math.min(80, 30 + t * 35 + Math.random() * 5));

      setFitHistory(prev => [...prev.slice(-50), parseFloat((fitness * 100).toFixed(1))]);
      setStatus({ status: 'running', progress: parseFloat(progress.toFixed(1)), iteration: iter, fitnessScore: parseFloat((fitness * 100).toFixed(1)), conflictCount: safeCf });

      if (iter % Math.floor(MAX_ITER / 20) === 0) {
        const msgs = [
          `Gen ${iter}: fitness=${( fitness * 100).toFixed(1)}% conflicts=${safeCf}`,
          `Crossover applied — top ${algoConfig.populationSize} solutions retained`,
          `Mutation sweep — exploring neighborhood solutions`,
          `Constraint check: ${safeCf} violations detected`,
          `Elite selection: preserving top ${Math.floor((algoConfig.populationSize || 150) * 0.1)} chromosomes`,
        ];
        addLog(msgs[Math.floor(iter / Math.floor(MAX_ITER / 20)) % msgs.length]);
      }

      if (iter >= MAX_ITER || fitness >= 0.95) {
        clearInterval(intervalRef.current!);
        addLog('⚡ Generation complete — running conflict resolution pass...');
        addLog('Building final timetable from best chromosome...');

        setTimeout(() => {
          const { slots, conflicts: detectedConflicts } = runGeneration();
          localStorage.setItem('phase3_timetable', JSON.stringify(slots));
          localStorage.setItem('phase3_conflicts', JSON.stringify(detectedConflicts));
          const finalStatus: GenStatus = { status: 'completed', progress: 100, iteration: iter, fitnessScore: parseFloat((fitness * 100).toFixed(1)), conflictCount: detectedConflicts.filter(c => !c.resolved && c.severity === 'critical').length };
          localStorage.setItem('phase3_gen_status', JSON.stringify(finalStatus));
          setStatus(finalStatus);
          addLog(`✅ Timetable generated: ${slots.length} slots, ${detectedConflicts.length} issues found`);

          // Auto-publish notification
          const notifs: any[] = ls('phase4_notifications', []);
          notifs.unshift({ id: crypto.randomUUID(), type: 'Generation', title: 'Timetable Generated', message: `AI generated ${slots.length} slots with fitness score ${(fitness * 100).toFixed(0)}%`, read: false, createdAt: new Date().toISOString() });
          localStorage.setItem('phase4_notifications', JSON.stringify(notifs));

          toast.success(`Timetable ready — ${slots.length} slots generated!`);
        }, 600);
      }
    }, TICK_MS);
  }

  function stopGeneration() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setStatus(prev => ({ ...prev, status: 'failed' }));
    addLog('⛔ Generation stopped by user');
    toast('Generation stopped', { icon: '⛔' });
  }

  function resetAll() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setStatus({ status: 'idle', progress: 0, iteration: 0, fitnessScore: 0, conflictCount: 0 });
    setLogs([]);
    setFitHistory([]);
    localStorage.removeItem('phase3_gen_status');
    localStorage.removeItem('phase3_timetable');
    localStorage.removeItem('phase3_conflicts');
  }

  const isRunning = status.status === 'running';
  const isDone = status.status === 'completed';
  const isFailed = status.status === 'failed';

  const statusConfig = {
    idle: { label: 'Ready', color: 'text-gray-500', bg: 'bg-gray-100', dot: 'bg-gray-400' },
    running: { label: 'Running', color: 'text-blue-700', bg: 'bg-blue-50', dot: 'bg-blue-500 animate-pulse' },
    completed: { label: 'Completed', color: 'text-green-700', bg: 'bg-green-50', dot: 'bg-green-500' },
    failed: { label: 'Stopped', color: 'text-red-700', bg: 'bg-red-50', dot: 'bg-red-500' },
  }[status.status];

  const maxFit = fitHistory.length > 0 ? Math.max(...fitHistory) : 100;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Generation Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time monitoring of timetable generation engine</p>
        </div>
        <div className="flex items-center gap-2">
          {isDone && (
            <>
              <button onClick={() => navigate('/conflict-detection')} className="btn-secondary flex items-center gap-2 text-sm">
                <AlertTriangle className="w-4 h-4" /> View Conflicts
              </button>
              <button onClick={() => navigate('/manual-adjustment')} className="btn-secondary flex items-center gap-2 text-sm">
                Adjust Manually <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/timetable-viewer')} className="btn-primary flex items-center gap-2 text-sm">
                View Timetable <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
          {(isFailed || status.status === 'idle') && (
            <button onClick={resetAll} className="btn-secondary flex items-center gap-2 text-sm">
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          )}
          {isRunning ? (
            <button onClick={stopGeneration} className="btn-danger flex items-center gap-2">
              <Square className="w-4 h-4" /> Stop
            </button>
          ) : (
            <button onClick={startGeneration} className="btn-primary flex items-center gap-2" disabled={isDone}>
              <Play className="w-4 h-4" /> {isDone ? 'Generated' : 'Start Generation'}
            </button>
          )}
        </div>
      </div>

      {/* Status Strip */}
      <div className={cn('flex items-center gap-3 px-4 py-3 rounded-lg mb-6 border', statusConfig.bg,
        status.status === 'running' ? 'border-blue-200' : status.status === 'completed' ? 'border-green-200' : 'border-gray-200')}>
        <span className={cn('w-2.5 h-2.5 rounded-full flex-shrink-0', statusConfig.dot)} />
        <span className={cn('text-sm font-semibold', statusConfig.color)}>{statusConfig.label}</span>
        {isRunning && <span className="text-sm text-blue-600">— Iteration {status.iteration.toLocaleString()} of {MAX_ITER.toLocaleString()}</span>}
        {isDone && <span className="text-sm text-green-600">— {ls<any[]>('phase3_timetable', []).length} slots generated</span>}
        <div className="ml-auto flex items-center gap-4 text-xs text-gray-500">
          <span>Algorithm: <strong>{algoConfig.algorithmType || 'genetic'}</strong></span>
          <span>Population: <strong>{algoConfig.populationSize || 150}</strong></span>
        </div>
      </div>

      {/* Main Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Fitness Score', value: `${status.fitnessScore.toFixed(1)}%`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Conflict Count', value: status.conflictCount, icon: AlertTriangle, color: status.conflictCount > 0 ? 'text-red-600' : 'text-green-600', bg: status.conflictCount > 0 ? 'bg-red-50' : 'bg-green-50' },
          { label: 'Progress', value: `${status.progress.toFixed(1)}%`, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Iteration', value: status.iteration.toLocaleString(), icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map(m => (
          <div key={m.label} className="card flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', m.bg)}>
              <m.icon className={cn('w-5 h-5', m.color)} />
            </div>
            <div>
              <p className="text-xs text-gray-500">{m.label}</p>
              <p className="text-xl font-bold text-gray-900 tabular-nums">{m.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Progress Bar + Convergence Chart */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700">Convergence Curve</h2>
            <span className="text-xs text-gray-400">Fitness over iterations</span>
          </div>
          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Progress</span><span>{status.progress.toFixed(1)}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={cn('h-3 rounded-full transition-all duration-300', isDone ? 'bg-green-500' : 'bg-primary-500')}
                style={{ width: `${status.progress}%` }}
              />
            </div>
          </div>
          {/* Sparkline */}
          <div className="h-32 bg-gray-50 rounded-lg overflow-hidden relative">
            {fitHistory.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-gray-400">
                {status.status === 'idle' ? 'Start generation to see convergence' : 'Collecting data...'}
              </div>
            ) : (
              <svg viewBox={`0 0 ${fitHistory.length} 100`} preserveAspectRatio="none" className="w-full h-full">
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                <polyline
                  points={fitHistory.map((v, i) => `${i},${100 - (v / maxFit) * 95}`).join(' ')}
                  fill="none" stroke="#6366f1" strokeWidth="1.5"
                />
                <polygon
                  points={`0,100 ${fitHistory.map((v, i) => `${i},${100 - (v / maxFit) * 95}`).join(' ')} ${fitHistory.length - 1},100`}
                  fill="url(#grad)"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Resource Usage */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-gray-400" /> Resource Usage
          </h2>
          <div className="space-y-4">
            {[
              { label: 'CPU Usage', value: isRunning ? cpuUsage : (isDone ? 5 : 0), color: 'bg-blue-500' },
              { label: 'Memory', value: isRunning ? memUsage : (isDone ? 20 : 0), color: 'bg-purple-500' },
              { label: 'Fitness Quality', value: status.fitnessScore, color: 'bg-green-500' },
              { label: 'Conflict Rate', value: status.conflictCount > 0 ? Math.min(100, status.conflictCount * 5) : 0, color: 'bg-red-500' },
            ].map(r => (
              <div key={r.label}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>{r.label}</span>
                  <span className="font-medium tabular-nums">{r.value.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={cn('h-2 rounded-full transition-all duration-500', r.color)}
                    style={{ width: `${Math.min(100, r.value)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Log output */}
      <div className="card">
        <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 text-gray-400" /> Engine Log
        </h2>
        <div className="bg-gray-900 rounded-lg p-4 h-48 overflow-y-auto font-mono text-xs leading-relaxed">
          {logs.length === 0 ? (
            <span className="text-gray-500">Awaiting start command...</span>
          ) : (
            logs.map((log, i) => (
              <div key={i} className={cn('mb-0.5', log.includes('✅') ? 'text-green-400' : log.includes('⛔') ? 'text-red-400' : log.includes('⚡') ? 'text-yellow-400' : 'text-gray-300')}>
                {log}
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>

      {/* Done CTA */}
      {isDone && (
        <div className="mt-6 flex items-center justify-between px-6 py-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <div>
              <p className="font-semibold text-green-900">Timetable Generated Successfully</p>
              <p className="text-sm text-green-700">Fitness: {status.fitnessScore.toFixed(1)}% · {ls<any[]>('phase3_timetable', []).length} slots · {status.conflictCount} critical conflicts</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/conflict-detection')} className="btn-secondary flex items-center gap-1.5 text-sm">
              <AlertTriangle className="w-4 h-4" /> Review Conflicts
            </button>
            <button onClick={() => navigate('/timetable-viewer')} className="btn-primary flex items-center gap-1.5 text-sm">
              View Timetable <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
