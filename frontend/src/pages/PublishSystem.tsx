import React, { useEffect, useState } from 'react';
import { Globe, CheckCircle, Clock, Users, BookOpen, Calendar, ChevronDown, AlertCircle } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase4_publish';
const NOTIF_KEY = 'phase4_notifications';

interface PublishRecord {
  id: string;
  publishedAt: string;
  publishedBy: string;
  scope: string;
  announceTargets: string[];
  effectiveDate: string;
}

interface PublishState {
  isPublished: boolean;
  visibilityScope: string;
  effectiveDate: string;
  announceTargets: string[];
  history: PublishRecord[];
}

const DEFAULT_STATE: PublishState = {
  isPublished: false,
  visibilityScope: 'All',
  effectiveDate: new Date().toISOString().slice(0, 10),
  announceTargets: ['Faculty', 'HOD'],
  history: [],
};

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

function save(state: PublishState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function addNotif(title: string, message: string) {
  const notifs = ls<any[]>(NOTIF_KEY, []);
  notifs.unshift({ id: crypto.randomUUID(), type: 'Published', title, message, read: false, createdAt: new Date().toISOString() });
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs.slice(0, 50)));
}

export default function PublishSystem() {
  const [state, setState] = useState<PublishState>(DEFAULT_STATE);
  const [dirty, setDirty] = useState(false);
  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  useEffect(() => {
    setState(ls<PublishState>(STORAGE_KEY, DEFAULT_STATE));
  }, []);

  function update(patch: Partial<PublishState>) {
    setState(prev => ({ ...prev, ...patch }));
    setDirty(true);
  }

  function toggleTarget(target: string) {
    const t = state.announceTargets;
    update({ announceTargets: t.includes(target) ? t.filter(x => x !== target) : [...t, target] });
  }

  function handlePublish() {
    if (!hasGenerated) { toast.error('No timetable generated yet'); return; }
    const record: PublishRecord = {
      id: crypto.randomUUID(),
      publishedAt: new Date().toISOString(),
      publishedBy: 'Admin',
      scope: state.visibilityScope,
      announceTargets: state.announceTargets,
      effectiveDate: state.effectiveDate,
    };
    const next: PublishState = { ...state, isPublished: true, history: [record, ...state.history].slice(0, 5) };
    save(next);
    setState(next);
    setDirty(false);
    addNotif('Timetable Published', `Timetable published for ${state.visibilityScope} scope, effective ${state.effectiveDate}. Notified: ${state.announceTargets.join(', ')}.`);
    toast.success('Timetable published successfully!');
  }

  function handleUnpublish() {
    const next: PublishState = { ...state, isPublished: false };
    save(next);
    setState(next);
    setDirty(false);
    addNotif('Timetable Unpublished', 'The timetable has been taken offline.');
    toast.success('Timetable unpublished');
  }

  function handleSaveDraft() {
    save(state);
    setDirty(false);
    toast.success('Draft settings saved');
  }

  const SCOPES = ['All', 'Department Only', 'Faculty Only', 'Students Only'];
  const TARGETS = ['Faculty', 'Students', 'HOD', 'Department'];

  return (
    <div>
      <PageHeader
        title="Publish System"
        description="Control timetable visibility and announce changes to stakeholders"
        actions={
          dirty && !state.isPublished ? (
            <button onClick={handleSaveDraft} className="btn-secondary text-sm">Save Draft</button>
          ) : null
        }
      />

      {!hasGenerated && (
        <div className="mb-5 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          You must generate a timetable before publishing.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main publish card */}
        <div className="lg:col-span-2 space-y-5">
          {/* Publish toggle */}
          <div className={cn('card border-2 transition-all', state.isPublished ? 'border-green-300 bg-green-50/30' : 'border-gray-200')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', state.isPublished ? 'bg-green-100' : 'bg-gray-100')}>
                  <Globe className={cn('w-6 h-6', state.isPublished ? 'text-green-600' : 'text-gray-400')} />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Publication Status</p>
                  <p className="text-xs text-gray-500">{state.isPublished ? `Published — Scope: ${state.visibilityScope}` : 'Not published yet'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {state.isPublished ? (
                  <Badge variant="green">Live</Badge>
                ) : (
                  <Badge variant="gray">Unpublished</Badge>
                )}
                {/* Toggle */}
                <button
                  onClick={state.isPublished ? handleUnpublish : handlePublish}
                  disabled={!hasGenerated}
                  className={cn('relative w-12 h-6 rounded-full transition-colors flex-shrink-0 disabled:opacity-50',
                    state.isPublished ? 'bg-green-500' : 'bg-gray-300')}
                >
                  <span className={cn('absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
                    state.isPublished ? 'translate-x-6' : 'translate-x-0')} />
                </button>
              </div>
            </div>

            {state.isPublished && state.history[0] && (
              <div className="mt-4 pt-4 border-t border-green-200 grid grid-cols-3 gap-3 text-center">
                <div><p className="text-xs text-gray-500">Published At</p><p className="text-sm font-semibold text-gray-800">{new Date(state.history[0].publishedAt).toLocaleTimeString()}</p></div>
                <div><p className="text-xs text-gray-500">Effective Date</p><p className="text-sm font-semibold text-gray-800">{state.history[0].effectiveDate}</p></div>
                <div><p className="text-xs text-gray-500">Notified</p><p className="text-sm font-semibold text-gray-800">{state.history[0].announceTargets.length} groups</p></div>
              </div>
            )}
          </div>

          {/* Visibility Scope */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Visibility Scope</h3>
            <div className="grid grid-cols-2 gap-2">
              {SCOPES.map(scope => (
                <button key={scope} onClick={() => update({ visibilityScope: scope })}
                  className={cn('flex items-center gap-2 p-3 rounded-lg border text-sm transition-all',
                    state.visibilityScope === scope ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white')}>
                  {scope === 'All' ? <Users className="w-4 h-4" /> : scope.includes('Faculty') ? <BookOpen className="w-4 h-4" /> : scope.includes('Student') ? <Users className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                  {scope}
                </button>
              ))}
            </div>
          </div>

          {/* Effective Date */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" /> Effective Date
            </h3>
            <input
              type="date"
              value={state.effectiveDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={e => update({ effectiveDate: e.target.value })}
              className="input-field w-full md:w-64"
            />
          </div>

          {/* Announce Targets */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-1">Announce To</h3>
            <p className="text-xs text-gray-400 mb-3">Select who receives the publish notification</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {TARGETS.map(t => {
                const sel = state.announceTargets.includes(t);
                return (
                  <button key={t} onClick={() => toggleTarget(t)}
                    className={cn('flex items-center justify-center gap-2 p-3 rounded-lg border text-xs font-medium transition-all',
                      sel ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white')}>
                    <span className={cn('w-3 h-3 rounded-sm border flex items-center justify-center flex-shrink-0',
                      sel ? 'bg-primary-500 border-primary-500' : 'border-gray-300')}>
                      {sel && <CheckCircle className="w-2.5 h-2.5 text-white" />}
                    </span>
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Publish / Unpublish action */}
          {!state.isPublished && (
            <button onClick={handlePublish} disabled={!hasGenerated}
              className="w-full py-3.5 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              <Globe className="w-4 h-4" /> Publish Timetable Now
            </button>
          )}
          {state.isPublished && (
            <button onClick={handleUnpublish}
              className="w-full py-3 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-2">
              Take Offline
            </button>
          )}
        </div>

        {/* Publish History */}
        <div className="card h-fit">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" /> Publish History
          </h3>
          {state.history.length === 0 ? (
            <div className="text-center py-8">
              <Globe className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No publish history yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {state.history.map((record, i) => (
                <div key={record.id} className={cn('p-3 rounded-lg border text-xs', i === 0 ? 'border-green-200 bg-green-50' : 'border-gray-100 bg-gray-50')}>
                  <div className="flex items-center gap-1 mb-1">
                    {i === 0 && <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />}
                    <p className="font-semibold text-gray-700">{i === 0 ? 'Current' : `v${state.history.length - i}`}</p>
                    <span className="text-gray-400 ml-auto">{new Date(record.publishedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-gray-500">Scope: <span className="text-gray-700 font-medium">{record.scope}</span></p>
                  <p className="text-gray-500">Effective: <span className="text-gray-700">{record.effectiveDate}</span></p>
                  <p className="text-gray-400 mt-1">{record.announceTargets.join(', ')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
