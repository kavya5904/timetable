import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ShieldOff, Users, DoorOpen, BookOpen, TrendingUp, CheckCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

interface DetectedConflict {
  id: string;
  type: 'FacultyClash' | 'RoomClash' | 'ElectiveConflict' | 'OverloadWarning';
  severity: 'critical' | 'warning';
  description: string;
  affectedSlots: string[];
  resolved: boolean;
}

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

const TYPE_META: Record<DetectedConflict['type'], { label: string; icon: React.ElementType; color: string; badgeVariant: 'red' | 'yellow' | 'blue' | 'purple' }> = {
  FacultyClash: { label: 'Faculty Clash', icon: Users, color: 'text-red-600', badgeVariant: 'red' },
  RoomClash: { label: 'Room Clash', icon: DoorOpen, color: 'text-orange-600', badgeVariant: 'yellow' },
  ElectiveConflict: { label: 'Elective Conflict', icon: BookOpen, color: 'text-blue-600', badgeVariant: 'blue' },
  OverloadWarning: { label: 'Overload Warning', icon: TrendingUp, color: 'text-purple-600', badgeVariant: 'purple' },
};

export default function ConflictDetectionPanel() {
  const navigate = useNavigate();
  const [conflicts, setConflicts] = useState<DetectedConflict[]>([]);
  const [filterType, setFilterType] = useState<string>('All');
  const [filterSeverity, setFilterSeverity] = useState<string>('All');
  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  useEffect(() => {
    setConflicts(ls<DetectedConflict[]>('phase3_conflicts', []));
  }, []);

  function save(updated: DetectedConflict[]) {
    localStorage.setItem('phase3_conflicts', JSON.stringify(updated));
    setConflicts(updated);
  }

  function resolveConflict(id: string) {
    save(conflicts.map(c => c.id === id ? { ...c, resolved: true } : c));
    toast.success('Conflict marked as resolved');
  }

  function resolveAll() {
    save(conflicts.map(c => ({ ...c, resolved: true })));
    toast.success('All conflicts resolved');
  }

  function unresolveAll() {
    save(conflicts.map(c => ({ ...c, resolved: false })));
  }

  const types = ['All', 'FacultyClash', 'RoomClash', 'ElectiveConflict', 'OverloadWarning'] as const;
  const severities = ['All', 'critical', 'warning'];

  const displayed = conflicts.filter(c => {
    if (filterType !== 'All' && c.type !== filterType) return false;
    if (filterSeverity !== 'All' && c.severity !== filterSeverity) return false;
    return true;
  });

  const criticalCount = conflicts.filter(c => c.severity === 'critical' && !c.resolved).length;
  const warningCount = conflicts.filter(c => c.severity === 'warning' && !c.resolved).length;
  const resolvedCount = conflicts.filter(c => c.resolved).length;
  const byType = (t: string) => conflicts.filter(c => c.type === t).length;

  return (
    <div>
      <PageHeader
        title="Conflict Detection Panel"
        description="Review and resolve scheduling conflicts detected by the AI engine"
        actions={
          <div className="flex gap-2">
            {conflicts.some(c => !c.resolved) && (
              <button onClick={resolveAll} className="btn-secondary flex items-center gap-2 text-sm">
                <CheckCircle className="w-4 h-4" /> Resolve All
              </button>
            )}
            <button onClick={() => navigate('/manual-adjustment')} className="btn-primary flex items-center gap-2 text-sm">
              Fix Manually <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {!hasGenerated && (
        <div className="mb-5 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          No timetable generated yet.{' '}
          <button onClick={() => navigate('/ai-generation')} className="underline font-medium">Run the AI engine first →</button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Conflicts', value: conflicts.length, color: 'blue', icon: AlertTriangle },
          { label: 'Critical', value: criticalCount, color: 'red', icon: ShieldOff },
          { label: 'Warnings', value: warningCount, color: 'yellow', icon: TrendingUp },
          { label: 'Resolved', value: resolvedCount, color: 'green', icon: CheckCircle },
        ].map(s => (
          <div key={s.label} className="card">
            <div className="flex items-center gap-3">
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                s.color === 'red' ? 'bg-red-50' : s.color === 'yellow' ? 'bg-yellow-50' : s.color === 'green' ? 'bg-green-50' : 'bg-blue-50')}>
                <s.icon className={cn('w-5 h-5',
                  s.color === 'red' ? 'text-red-600' : s.color === 'yellow' ? 'text-yellow-600' : s.color === 'green' ? 'text-green-600' : 'text-blue-600')} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Type breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {(['FacultyClash', 'RoomClash', 'ElectiveConflict', 'OverloadWarning'] as const).map(t => {
          const meta = TYPE_META[t];
          return (
            <button
              key={t}
              onClick={() => setFilterType(filterType === t ? 'All' : t)}
              className={cn('card text-left transition-all border-2', filterType === t ? 'border-primary-400' : 'border-transparent')}
            >
              <div className="flex items-center gap-2 mb-1">
                <meta.icon className={cn('w-4 h-4', meta.color)} />
                <span className="text-xs font-medium text-gray-700">{meta.label}</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{byType(t)}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500">Type:</span>
          {(['All', ...Object.keys(TYPE_META)] as string[]).map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={cn('px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                filterType === t ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}
            >
              {t === 'All' ? 'All' : TYPE_META[t as DetectedConflict['type']]?.label || t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          <span className="text-xs text-gray-500">Severity:</span>
          {severities.map(s => (
            <button
              key={s}
              onClick={() => setFilterSeverity(s)}
              className={cn('px-2.5 py-1 rounded-md text-xs font-medium border transition-colors capitalize',
                filterSeverity === s ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Conflict List */}
      <div className="space-y-3">
        {displayed.length === 0 && (
          <div className="card flex flex-col items-center py-12 text-center">
            {conflicts.length === 0 ? (
              <>
                <AlertTriangle className="w-10 h-10 text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm font-medium">{hasGenerated ? 'No conflicts detected — timetable is clean!' : 'Generate a timetable first'}</p>
              </>
            ) : (
              <>
                <CheckCircle className="w-10 h-10 text-green-400 mb-3" />
                <p className="text-gray-500 text-sm">No conflicts match the current filter</p>
              </>
            )}
          </div>
        )}
        {displayed.map(conflict => {
          const meta = TYPE_META[conflict.type];
          return (
            <div
              key={conflict.id}
              className={cn('card border-l-4 transition-opacity',
                conflict.resolved ? 'opacity-50 border-l-gray-300' : conflict.severity === 'critical' ? 'border-l-red-500' : 'border-l-yellow-400')}
            >
              <div className="flex items-start gap-4">
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5',
                  conflict.severity === 'critical' ? 'bg-red-50' : 'bg-yellow-50')}>
                  <meta.icon className={cn('w-4 h-4', meta.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                    <Badge variant={conflict.severity === 'critical' ? 'red' : 'yellow'}>
                      {conflict.severity}
                    </Badge>
                    {conflict.resolved && <Badge variant="green">Resolved</Badge>}
                  </div>
                  <p className="text-sm text-gray-800 leading-snug">{conflict.description}</p>
                  {conflict.affectedSlots.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1">{conflict.affectedSlots.length} slot(s) affected</p>
                  )}
                </div>
                {!conflict.resolved && (
                  <button
                    onClick={() => resolveConflict(conflict.id)}
                    className="flex-shrink-0 px-3 py-1.5 text-xs font-medium border border-green-300 text-green-700 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    Resolve
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {conflicts.length > 0 && resolvedCount === conflicts.length && (
        <div className="mt-6 flex items-center justify-between px-6 py-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <p className="font-semibold text-green-900">All conflicts resolved — timetable is ready</p>
          </div>
          <button onClick={() => navigate('/timetable-viewer')} className="btn-primary flex items-center gap-2 text-sm">
            View Timetable <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
