import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Save, ShieldCheck, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_constraints';

interface ConstraintConfig {
  // Hard constraints
  facultyClashRestriction: boolean;
  roomClashRestriction: boolean;
  labRequirement: boolean;
  maxDailyLectures: number;
  fixedSlots: boolean;
  mandatoryBreaks: number;
  // Soft constraints
  preferredTimings: boolean;
  minimizeGaps: boolean;
  reduceRoomChanges: boolean;
  preferredFreeDay: 'None' | 'Monday' | 'Friday' | 'Saturday';
  compactTimetable: boolean;
}

const DEFAULT_CONFIG: ConstraintConfig = {
  facultyClashRestriction: true,
  roomClashRestriction: true,
  labRequirement: true,
  maxDailyLectures: 6,
  fixedSlots: false,
  mandatoryBreaks: 10,
  preferredTimings: true,
  minimizeGaps: true,
  reduceRoomChanges: false,
  preferredFreeDay: 'None',
  compactTimetable: false,
};

function load(): ConstraintConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
  } catch { /* ignore */ }
  return { ...DEFAULT_CONFIG };
}

function save(data: ConstraintConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
}
function Toggle({ checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none',
        checked ? 'bg-primary-600' : 'bg-gray-200'
      )}
    >
      <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  );
}

interface ConstraintRowProps {
  label: string;
  description: string;
  children: React.ReactNode;
  highlight?: boolean;
}
function ConstraintRow({ label, description, children, highlight }: ConstraintRowProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4 py-4 border-b border-gray-100 last:border-0', highlight && 'bg-amber-50 -mx-4 px-4 rounded-lg')}>
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-800">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <div className="flex-shrink-0 flex items-center">{children}</div>
    </div>
  );
}

export default function ConstraintsPage() {
  const [config, setConfig] = useState<ConstraintConfig>(load);

  useEffect(() => { setConfig(load()); }, []);

  function update<K extends keyof ConstraintConfig>(key: K, value: ConstraintConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    save(config);
    toast.success('Constraint settings saved');
  }

  function handleReset() {
    setConfig({ ...DEFAULT_CONFIG });
    toast('Reset to default settings', { icon: '↩️' });
  }

  return (
    <div>
      <PageHeader
        title="Constraint Configuration"
        description="Configure hard and soft constraints for timetable generation"
        actions={
          <div className="flex gap-2">
            <button onClick={handleReset} className="btn-secondary">Reset to Defaults</button>
            <button onClick={handleSave} className="btn-primary flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hard Constraints */}
        <div className="card">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-red-500" />
            <h2 className="text-base font-semibold text-gray-900">Hard Constraints</h2>
          </div>
          <p className="text-xs text-gray-500 mb-4">These rules are strictly enforced — violations will block scheduling.</p>

          <ConstraintRow
            label="Prevent Faculty Clashes"
            description="A faculty member cannot teach two classes at the same time slot."
          >
            <Toggle checked={config.facultyClashRestriction} onChange={(v) => update('facultyClashRestriction', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Prevent Room Clashes"
            description="A room cannot be assigned to more than one class at the same time."
          >
            <Toggle checked={config.roomClashRestriction} onChange={(v) => update('roomClashRestriction', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Lab Room Requirement"
            description="Subjects marked as 'Lab' must be scheduled in lab rooms only."
          >
            <Toggle checked={config.labRequirement} onChange={(v) => update('labRequirement', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Fixed Time Slots"
            description="Certain subjects will be locked to pre-defined fixed slots."
          >
            <Toggle checked={config.fixedSlots} onChange={(v) => update('fixedSlots', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Max Daily Lectures per Faculty"
            description="Maximum number of lectures a faculty can teach in one day (1–10)."
          >
            <input
              type="number"
              min={1}
              max={10}
              value={config.maxDailyLectures}
              onChange={(e) => update('maxDailyLectures', Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-16 text-center border border-gray-300 rounded-lg py-1 text-sm focus:ring-primary-500 focus:border-primary-500"
            />
          </ConstraintRow>

          <ConstraintRow
            label="Mandatory Break (minutes)"
            description="Minimum break time (in minutes) between consecutive lectures for a faculty."
          >
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={60}
                step={5}
                value={config.mandatoryBreaks}
                onChange={(e) => update('mandatoryBreaks', Math.min(60, Math.max(0, parseInt(e.target.value) || 0)))}
                className="w-16 text-center border border-gray-300 rounded-lg py-1 text-sm focus:ring-primary-500 focus:border-primary-500"
              />
              <span className="text-xs text-gray-400">min</span>
            </div>
          </ConstraintRow>
        </div>

        {/* Soft Constraints */}
        <div className="card">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-blue-500" />
            <h2 className="text-base font-semibold text-gray-900">Soft Constraints</h2>
          </div>
          <p className="text-xs text-gray-500 mb-4">Preferences that the generator will try to satisfy where possible.</p>

          <ConstraintRow
            label="Honour Preferred Timings"
            description="Try to schedule faculty in their preferred time slots when available."
          >
            <Toggle checked={config.preferredTimings} onChange={(v) => update('preferredTimings', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Minimize Gaps"
            description="Avoid free periods between consecutive lectures for students."
          >
            <Toggle checked={config.minimizeGaps} onChange={(v) => update('minimizeGaps', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Reduce Room Changes"
            description="Minimise the number of times a batch moves between rooms in a day."
          >
            <Toggle checked={config.reduceRoomChanges} onChange={(v) => update('reduceRoomChanges', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Compact Timetable"
            description="Pack lectures into fewer days, leaving some days lighter."
          >
            <Toggle checked={config.compactTimetable} onChange={(v) => update('compactTimetable', v)} />
          </ConstraintRow>

          <ConstraintRow
            label="Preferred Free Day"
            description="Try to keep this day lighter or free for faculty."
          >
            <select
              value={config.preferredFreeDay}
              onChange={(e) => update('preferredFreeDay', e.target.value as ConstraintConfig['preferredFreeDay'])}
              className="border border-gray-300 rounded-lg py-1 px-2 text-sm focus:ring-primary-500 focus:border-primary-500 bg-white"
            >
              {(['None', 'Monday', 'Friday', 'Saturday'] as const).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </ConstraintRow>
        </div>
      </div>

      {/* Summary Card */}
      <div className="mt-6 card bg-gray-50">
        <div className="flex items-center gap-2 mb-3">
          <SlidersHorizontal className="w-4 h-4 text-gray-500" />
          <h3 className="text-sm font-semibold text-gray-700">Configuration Summary</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-gray-600">
          <div><span className="font-medium">Faculty clash:</span> {config.facultyClashRestriction ? 'Enforced' : 'Disabled'}</div>
          <div><span className="font-medium">Room clash:</span> {config.roomClashRestriction ? 'Enforced' : 'Disabled'}</div>
          <div><span className="font-medium">Lab requirement:</span> {config.labRequirement ? 'Enforced' : 'Disabled'}</div>
          <div><span className="font-medium">Max daily lectures:</span> {config.maxDailyLectures}</div>
          <div><span className="font-medium">Mandatory break:</span> {config.mandatoryBreaks} min</div>
          <div><span className="font-medium">Fixed slots:</span> {config.fixedSlots ? 'Yes' : 'No'}</div>
          <div><span className="font-medium">Preferred timings:</span> {config.preferredTimings ? 'Yes' : 'No'}</div>
          <div><span className="font-medium">Minimize gaps:</span> {config.minimizeGaps ? 'Yes' : 'No'}</div>
          <div><span className="font-medium">Preferred free day:</span> {config.preferredFreeDay}</div>
        </div>
      </div>
    </div>
  );
}
