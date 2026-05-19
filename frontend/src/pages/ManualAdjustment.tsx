import React, { useEffect, useReducer, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Unlock, Undo2, Redo2, RotateCcw, ArrowLeftRight, Pencil, AlertTriangle, Eye } from 'lucide-react';
import { PageHeader, Modal, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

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

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '8:00–9:00', '9:00–10:00', '10:00–11:00', '11:00–12:00',
  '13:00–14:00', '14:00–15:00', '15:00–16:00', '16:00–17:00',
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

// ─── Undo/Redo reducer ───────────────────────────────────────────────────────
type Action =
  | { type: 'INIT'; slots: TimetableSlot[] }
  | { type: 'SWAP'; idA: string; idB: string }
  | { type: 'TOGGLE_LOCK'; id: string }
  | { type: 'EDIT'; id: string; patch: Partial<TimetableSlot> }
  | { type: 'UNDO' }
  | { type: 'REDO' };

interface HistoryState { past: TimetableSlot[][]; present: TimetableSlot[]; future: TimetableSlot[][] }

function reducer(state: HistoryState, action: Action): HistoryState {
  const { past, present, future } = state;
  switch (action.type) {
    case 'INIT': return { past: [], present: action.slots, future: [] };
    case 'SWAP': {
      const next = present.map(s => {
        if (s.id === action.idA) return { ...s, day: present.find(x => x.id === action.idB)!.day, timeSlot: present.find(x => x.id === action.idB)!.timeSlot };
        if (s.id === action.idB) return { ...s, day: present.find(x => x.id === action.idA)!.day, timeSlot: present.find(x => x.id === action.idA)!.timeSlot };
        return s;
      });
      return { past: [...past, present], present: next, future: [] };
    }
    case 'TOGGLE_LOCK': {
      const next = present.map(s => s.id === action.id ? { ...s, isLocked: !s.isLocked } : s);
      return { past: [...past, present], present: next, future: [] };
    }
    case 'EDIT': {
      const next = present.map(s => s.id === action.id ? { ...s, ...action.patch } : s);
      return { past: [...past, present], present: next, future: [] };
    }
    case 'UNDO':
      if (past.length === 0) return state;
      return { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] };
    case 'REDO':
      if (future.length === 0) return state;
      return { past: [...past, present], present: future[0], future: future.slice(1) };
    default: return state;
  }
}

const TYPE_COLORS: Record<string, string> = {
  Theory: 'bg-blue-100 border-blue-300 text-blue-800',
  Lab: 'bg-green-100 border-green-300 text-green-800',
  Tutorial: 'bg-purple-100 border-purple-300 text-purple-800',
  Elective: 'bg-yellow-100 border-yellow-300 text-yellow-800',
};

export default function ManualAdjustmentPage() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(reducer, { past: [], present: [], future: [] });
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<TimetableSlot | null>(null);
  const [editForm, setEditForm] = useState({ facultyName: '', roomNumber: '', subjectName: '' });

  const slots = state.present;
  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  useEffect(() => {
    const data = ls<TimetableSlot[]>('phase3_timetable', []);
    dispatch({ type: 'INIT', slots: data });
    const batches = Array.from(new Set(data.map(s => s.batchName)));
    if (batches.length > 0) setSelectedBatch(batches[0]);
  }, []);

  // Persist on every change
  useEffect(() => {
    if (slots.length > 0) localStorage.setItem('phase3_timetable', JSON.stringify(slots));
  }, [slots]);

  const allBatches = Array.from(new Set(slots.map(s => s.batchName)));
  const batchSlots = selectedBatch ? slots.filter(s => s.batchName === selectedBatch) : slots;

  function getSlot(day: string, time: string) {
    return batchSlots.find(s => s.day === day && s.timeSlot === time);
  }

  function handleCellClick(slot: TimetableSlot | undefined) {
    if (!slot) return;
    if (selectMode) {
      if (!selectedSlot) {
        setSelectedSlot(slot.id);
        toast('Now click another slot to swap', { icon: '🔄' });
      } else if (selectedSlot === slot.id) {
        setSelectedSlot(null);
      } else {
        const slotA = slots.find(s => s.id === selectedSlot)!;
        if (slotA.isLocked || slot.isLocked) {
          toast.error('Cannot swap locked slots');
          setSelectedSlot(null);
          return;
        }
        dispatch({ type: 'SWAP', idA: selectedSlot, idB: slot.id });
        setSelectedSlot(null);
        toast.success('Slots swapped');
      }
    } else {
      setEditTarget(slot);
      setEditForm({ facultyName: slot.facultyName, roomNumber: slot.roomNumber, subjectName: slot.subjectName });
    }
  }

  function saveEdit() {
    if (!editTarget) return;
    dispatch({ type: 'EDIT', id: editTarget.id, patch: editForm });
    setEditTarget(null);
    toast.success('Slot updated');
  }

  function handleSaveAll() {
    localStorage.setItem('phase3_timetable', JSON.stringify(slots));
    toast.success('All changes saved');
  }

  const lockedCount = slots.filter(s => s.isLocked).length;
  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;

  return (
    <div>
      <PageHeader
        title="Manual Adjustment"
        description="Fine-tune the generated timetable — swap, lock, and edit slots"
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => dispatch({ type: 'UNDO' })} disabled={!canUndo} title="Undo" className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40">
              <Undo2 className="w-4 h-4" />
            </button>
            <button onClick={() => dispatch({ type: 'REDO' })} disabled={!canRedo} title="Redo" className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40">
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setSelectMode(m => !m); setSelectedSlot(null); }}
              className={cn('btn-secondary flex items-center gap-2 text-sm', selectMode && 'bg-blue-50 border-blue-400 text-blue-700')}
            >
              <ArrowLeftRight className="w-4 h-4" /> {selectMode ? 'Swap Mode ON' : 'Swap Mode'}
            </button>
            <button onClick={handleSaveAll} className="btn-primary text-sm">Save Changes</button>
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

      {/* Toolbar */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Batch:</span>
          {allBatches.map(b => (
            <button
              key={b}
              onClick={() => setSelectedBatch(b)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                selectedBatch === b ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}
            >
              {b}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5" />{lockedCount} locked</span>
          <span className="flex items-center gap-1"><Pencil className="w-3.5 h-3.5" />Click to edit</span>
          {selectMode && <span className="text-blue-600 font-medium flex items-center gap-1"><ArrowLeftRight className="w-3.5 h-3.5" />Click two slots to swap</span>}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 mb-4 flex-wrap text-xs">
        {Object.entries(TYPE_COLORS).map(([t, cls]) => (
          <span key={t} className={cn('px-2 py-0.5 rounded border font-medium', cls)}>{t}</span>
        ))}
        <span className="px-2 py-0.5 rounded border bg-gray-100 text-gray-500 font-medium">🔒 Locked</span>
        {selectMode && <span className="px-2 py-0.5 rounded border bg-blue-100 text-blue-600 font-medium">Selected (swap)</span>}
      </div>

      {/* Timetable Grid */}
      <div className="card overflow-x-auto">
        {slots.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Eye className="w-12 h-12 text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">No timetable data</p>
            <button onClick={() => navigate('/ai-generation')} className="mt-4 btn-primary text-sm">Generate Timetable</button>
          </div>
        ) : (
          <table className="w-full text-xs border-collapse min-w-[700px]">
            <thead>
              <tr>
                <th className="py-2.5 px-3 text-left text-gray-500 font-medium w-24 border-b border-gray-200">Day \ Slot</th>
                {TIME_SLOTS.map(t => (
                  <th key={t} className="py-2.5 px-1 text-center text-gray-500 font-medium border-b border-gray-200 min-w-[90px]">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map(day => (
                <tr key={day} className="border-b border-gray-100">
                  <td className="py-2 px-3 font-semibold text-gray-700">{day.slice(0, 3)}</td>
                  {TIME_SLOTS.map(time => {
                    const slot = getSlot(day, time);
                    const isSelected = slot && slot.id === selectedSlot;
                    return (
                      <td key={time} className="py-1 px-0.5">
                        {slot ? (
                          <div
                            onClick={() => handleCellClick(slot)}
                            className={cn(
                              'rounded border p-1.5 cursor-pointer transition-all min-h-[58px] relative group',
                              TYPE_COLORS[slot.subjectType] || 'bg-gray-100 border-gray-300 text-gray-700',
                              isSelected && 'ring-2 ring-blue-500 ring-offset-1',
                              slot.isLocked && 'opacity-80',
                              !slot.isLocked && !selectMode && 'hover:shadow-md hover:scale-[1.02]',
                            )}
                          >
                            {slot.isLocked && <Lock className="absolute top-1 right-1 w-2.5 h-2.5 opacity-60" />}
                            <p className="font-semibold leading-tight truncate">{slot.subjectCode}</p>
                            <p className="text-[10px] opacity-75 truncate leading-tight mt-0.5">{slot.facultyName.split(' ').slice(-1)[0]}</p>
                            <p className="text-[10px] opacity-60 truncate leading-tight">{slot.roomNumber}</p>
                            {/* Lock/unlock button on hover */}
                            <button
                              onClick={e => { e.stopPropagation(); dispatch({ type: 'TOGGLE_LOCK', id: slot.id }); }}
                              className="absolute bottom-0.5 right-0.5 opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/10"
                              title={slot.isLocked ? 'Unlock' : 'Lock'}
                            >
                              {slot.isLocked ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                            </button>
                          </div>
                        ) : (
                          <div className="min-h-[58px] rounded border border-dashed border-gray-200 bg-gray-50" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Stats bar */}
      {slots.length > 0 && (
        <div className="mt-4 grid grid-cols-4 gap-3">
          {[
            { label: 'Total Slots', value: batchSlots.length },
            { label: 'Theory', value: batchSlots.filter(s => s.subjectType === 'Theory').length },
            { label: 'Labs', value: batchSlots.filter(s => s.isLab).length },
            { label: 'Locked', value: batchSlots.filter(s => s.isLocked).length },
          ].map(s => (
            <div key={s.label} className="card text-center py-3">
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Slot" size="md">
        {editTarget && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={editTarget.subjectType === 'Lab' ? 'green' : editTarget.subjectType === 'Tutorial' ? 'purple' : 'blue'}>
                {editTarget.subjectType}
              </Badge>
              <span className="text-sm text-gray-600">{editTarget.day} · {editTarget.timeSlot}</span>
            </div>

            {[
              { key: 'subjectName', label: 'Subject Name' },
              { key: 'facultyName', label: 'Faculty Name' },
              { key: 'roomNumber', label: 'Room Number' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                <input
                  value={editForm[f.key as keyof typeof editForm]}
                  onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  className="input-field"
                />
              </div>
            ))}

            <div className="flex items-center gap-3 justify-between pt-2">
              <button
                onClick={() => { dispatch({ type: 'TOGGLE_LOCK', id: editTarget.id }); setEditTarget(null); }}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                {editTarget.isLocked ? <><Unlock className="w-4 h-4" /> Unlock</> : <><Lock className="w-4 h-4" /> Lock Slot</>}
              </button>
              <div className="flex gap-2">
                <button onClick={() => setEditTarget(null)} className="btn-secondary">Cancel</button>
                <button onClick={saveEdit} className="btn-primary">Save</button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
