import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wand2, Settings2, ChevronRight, AlertCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const GEN_CONFIG_KEY = 'phase3_gen_config';

const OPTIMIZATION_GOALS = [
  { value: 'minimize_conflicts', label: 'Minimize Conflicts', desc: 'Eliminate faculty and room clashes first' },
  { value: 'maximize_rooms', label: 'Maximize Room Utilization', desc: 'Use available rooms as efficiently as possible' },
  { value: 'balance_faculty', label: 'Balance Faculty Load', desc: 'Distribute lectures evenly across faculty' },
  { value: 'minimize_gaps', label: 'Minimize Gaps', desc: 'Reduce free periods between lectures' },
];

const CONSTRAINT_PRIORITIES = [
  { value: 'hard_first', label: 'Hard Constraints First', desc: 'Strict — no rule violations allowed' },
  { value: 'balanced', label: 'Balanced', desc: 'Best-effort mix of hard and soft constraints' },
  { value: 'soft_priority', label: 'Soft Constraints Priority', desc: 'Prefer preferences, relax hard rules if needed' },
];

interface Dept { id: string; name: string; code: string; }
interface Semester { id: string; semesterNumber: number; academicYear: string; }
interface Batch { id: string; batchName: string; divisionName: string; semester: string; }

interface GenConfig {
  departmentId: string;
  departmentName: string;
  semesterId: string;
  semesterLabel: string;
  selectedBatches: string[];
  includeLabs: boolean;
  includeElectives: boolean;
  optimizationGoal: string;
  constraintPriority: string;
}

const DEFAULT_CONFIG: GenConfig = {
  departmentId: '', departmentName: '',
  semesterId: '', semesterLabel: '',
  selectedBatches: [],
  includeLabs: true, includeElectives: false,
  optimizationGoal: 'minimize_conflicts',
  constraintPriority: 'hard_first',
};

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

export default function TimetableGenerationFormPage() {
  const navigate = useNavigate();
  const [depts, setDepts] = useState<Dept[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [config, setConfig] = useState<GenConfig>({ ...DEFAULT_CONFIG });

  useEffect(() => {
    setDepts(ls('phase1_departments', []));
    setSemesters(ls('phase1_semesters', []));
    setBatches(ls('phase1_batches', []));
    const saved = ls<GenConfig>(GEN_CONFIG_KEY, DEFAULT_CONFIG);
    if (saved.optimizationGoal) setConfig({ ...DEFAULT_CONFIG, ...saved });
  }, []);

  function update<K extends keyof GenConfig>(key: K, val: GenConfig[K]) {
    setConfig(prev => ({ ...prev, [key]: val }));
  }

  function toggleBatch(id: string) {
    setConfig(prev => ({
      ...prev,
      selectedBatches: prev.selectedBatches.includes(id)
        ? prev.selectedBatches.filter(x => x !== id)
        : [...prev.selectedBatches, id],
    }));
  }

  function handleGenerate() {
    localStorage.setItem(GEN_CONFIG_KEY, JSON.stringify(config));
    localStorage.removeItem('phase3_timetable');
    localStorage.removeItem('phase3_conflicts');
    localStorage.setItem('phase3_gen_status', JSON.stringify({
      status: 'idle', progress: 0, iteration: 0, fitnessScore: 0, conflictCount: 0,
    }));
    navigate('/ai-generation');
    toast.success('Configuration saved — ready to generate');
  }

  const hasData = depts.length > 0 || batches.length > 0;

  return (
    <div>
      <PageHeader
        title="Timetable Generation"
        description="Configure scope and optimization strategy before running the AI engine"
        actions={
          <div className="flex gap-2">
            <button onClick={() => navigate('/algorithm-config')} className="btn-secondary flex items-center gap-2">
              <Settings2 className="w-4 h-4" /> Algorithm Config
            </button>
            <button onClick={handleGenerate} className="btn-primary flex items-center gap-2">
              <Wand2 className="w-4 h-4" /> Generate Timetable
            </button>
          </div>
        }
      />

      {!hasData && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>No Phase 1/2 data found. Demo data will be used for generation. Add departments, subjects and faculty for a real timetable.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left — Scope */}
        <div className="space-y-5">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Scope Selection</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                {depts.length === 0 ? (
                  <div className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-2.5">
                    No departments — demo data will be used
                  </div>
                ) : (
                  <select
                    value={config.departmentId}
                    onChange={e => {
                      const d = depts.find(x => x.id === e.target.value);
                      update('departmentId', e.target.value);
                      update('departmentName', d?.name || '');
                    }}
                    className="input-field bg-white"
                  >
                    <option value="">— All Departments —</option>
                    {depts.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                {semesters.length === 0 ? (
                  <div className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-2.5">
                    No semesters — all subjects will be included
                  </div>
                ) : (
                  <select
                    value={config.semesterId}
                    onChange={e => {
                      const s = semesters.find(x => x.id === e.target.value);
                      update('semesterId', e.target.value);
                      update('semesterLabel', s ? `Semester ${s.semesterNumber} (${s.academicYear})` : '');
                    }}
                    className="input-field bg-white"
                  >
                    <option value="">— All Semesters —</option>
                    {semesters.map(s => (
                      <option key={s.id} value={s.id}>Semester {s.semesterNumber} — {s.academicYear}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sections / Batches
                  {batches.length > 0 && (
                    <span className="ml-2 text-xs text-gray-400 font-normal">
                      ({config.selectedBatches.length === 0 ? 'all' : config.selectedBatches.length} selected)
                    </span>
                  )}
                </label>
                {batches.length === 0 ? (
                  <div className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-2.5">
                    No batches — demo batches will be used
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {batches.map(b => (
                      <label
                        key={b.id}
                        className={cn(
                          'flex items-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer transition-all text-xs',
                          config.selectedBatches.includes(b.id)
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={config.selectedBatches.includes(b.id)}
                          onChange={() => toggleBatch(b.id)}
                          className="w-3.5 h-3.5 rounded border-gray-300 text-primary-600"
                        />
                        <span className="font-medium">{b.batchName}</span>
                        {b.divisionName && <span className="text-gray-400">/ {b.divisionName}</span>}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Include in Generation</h2>
            {[
              { key: 'includeLabs' as const, label: 'Lab Sessions', desc: 'Schedule practical/lab slots separately in lab rooms' },
              { key: 'includeElectives' as const, label: 'Elective Subjects', desc: 'Include elective subject scheduling' },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                </div>
                <button
                  onClick={() => update(item.key, !config[item.key])}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                    config[item.key] ? 'bg-primary-600' : 'bg-gray-200'
                  )}
                >
                  <span className={cn(
                    'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
                    config[item.key] ? 'translate-x-6' : 'translate-x-1'
                  )} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right — Strategy */}
        <div className="space-y-5">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Optimization Goal</h2>
            <div className="space-y-2">
              {OPTIMIZATION_GOALS.map(g => (
                <label
                  key={g.value}
                  className={cn(
                    'flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all',
                    config.optimizationGoal === g.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <input
                    type="radio"
                    name="optimizationGoal"
                    value={g.value}
                    checked={config.optimizationGoal === g.value}
                    onChange={() => update('optimizationGoal', g.value)}
                    className="mt-0.5 w-4 h-4 text-primary-600"
                  />
                  <div>
                    <p className={cn('text-sm font-medium', config.optimizationGoal === g.value ? 'text-primary-700' : 'text-gray-800')}>{g.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{g.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Constraint Priority</h2>
            <div className="space-y-2">
              {CONSTRAINT_PRIORITIES.map(cp => (
                <label
                  key={cp.value}
                  className={cn(
                    'flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all',
                    config.constraintPriority === cp.value
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <input
                    type="radio"
                    name="constraintPriority"
                    value={cp.value}
                    checked={config.constraintPriority === cp.value}
                    onChange={() => update('constraintPriority', cp.value)}
                    className="mt-0.5 w-4 h-4 text-indigo-600"
                  />
                  <div>
                    <p className={cn('text-sm font-medium', config.constraintPriority === cp.value ? 'text-indigo-700' : 'text-gray-800')}>{cp.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{cp.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Summary box */}
          <div className="card bg-gray-50 border border-gray-200">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Generation Summary</h3>
            <div className="space-y-1.5 text-xs text-gray-600">
              <div className="flex justify-between"><span>Department</span><span className="font-medium text-gray-900">{config.departmentName || 'All'}</span></div>
              <div className="flex justify-between"><span>Semester</span><span className="font-medium text-gray-900">{config.semesterLabel || 'All'}</span></div>
              <div className="flex justify-between"><span>Batches</span><span className="font-medium text-gray-900">{config.selectedBatches.length === 0 ? 'All' : config.selectedBatches.length}</span></div>
              <div className="flex justify-between"><span>Labs</span><span className="font-medium text-gray-900">{config.includeLabs ? 'Included' : 'Excluded'}</span></div>
              <div className="flex justify-between"><span>Electives</span><span className="font-medium text-gray-900">{config.includeElectives ? 'Included' : 'Excluded'}</span></div>
              <div className="flex justify-between"><span>Goal</span><span className="font-medium text-gray-900">{OPTIMIZATION_GOALS.find(g => g.value === config.optimizationGoal)?.label}</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-gray-400">All Phase 1 & 2 data will be used automatically for generation</p>
        <button onClick={handleGenerate} className="btn-primary flex items-center gap-2 px-6">
          <Wand2 className="w-4 h-4" /> Generate Timetable <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
