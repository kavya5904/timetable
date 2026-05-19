import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Grid3x3, Users, DoorOpen, GraduationCap, AlertTriangle, Printer } from 'lucide-react';
import { PageHeader, Tabs } from '@/components/ui';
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

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '8:00–9:00', '9:00–10:00', '10:00–11:00', '11:00–12:00',
  '13:00–14:00', '14:00–15:00', '15:00–16:00', '16:00–17:00',
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

const TYPE_COLORS: Record<string, string> = {
  Theory: 'bg-blue-50 border-blue-300 text-blue-800',
  Lab: 'bg-green-50 border-green-300 text-green-800',
  Tutorial: 'bg-purple-50 border-purple-300 text-purple-800',
  Elective: 'bg-yellow-50 border-yellow-300 text-yellow-800',
};

function SlotCell({ slot }: { slot: TimetableSlot | undefined }) {
  if (!slot) return <div className="min-h-[54px] rounded border border-dashed border-gray-150 bg-gray-50/50" />;
  return (
    <div className={cn('rounded border p-1.5 text-xs min-h-[54px]', TYPE_COLORS[slot.subjectType] || 'bg-gray-100 border-gray-300 text-gray-700')}>
      <p className="font-semibold leading-tight truncate">{slot.subjectCode}</p>
      <p className="text-[10px] opacity-75 truncate mt-0.5">{slot.facultyName.split(' ').slice(-1)[0]}</p>
      <p className="text-[10px] opacity-60 truncate">{slot.roomNumber}</p>
    </div>
  );
}

function DeptView({ slots }: { slots: TimetableSlot[] }) {
  const batches = Array.from(new Set(slots.map(s => s.batchName)));
  const [selBatch, setSelBatch] = useState(batches[0] || '');
  const filtered = slots.filter(s => s.batchName === selBatch);
  const get = (d: string, t: string) => filtered.find(s => s.day === d && s.timeSlot === t);

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {batches.map(b => (
          <button key={b} onClick={() => setSelBatch(b)}
            className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              selBatch === b ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}>
            {b}
          </button>
        ))}
      </div>
      <TimetableGrid get={get} />
    </div>
  );
}

function FacultyView({ slots }: { slots: TimetableSlot[] }) {
  const faculty = Array.from(new Set(slots.map(s => s.facultyName)));
  const [sel, setSel] = useState(faculty[0] || '');
  const filtered = slots.filter(s => s.facultyName === sel);
  const get = (d: string, t: string) => filtered.find(s => s.day === d && s.timeSlot === t);
  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {faculty.map(f => (
          <button key={f} onClick={() => setSel(f)}
            className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              sel === f ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}>
            {f}
          </button>
        ))}
      </div>
      <TimetableGrid get={get} showBatch />
    </div>
  );
}

function RoomView({ slots }: { slots: TimetableSlot[] }) {
  const rooms = Array.from(new Set(slots.map(s => s.roomNumber)));
  const [sel, setSel] = useState(rooms[0] || '');
  const filtered = slots.filter(s => s.roomNumber === sel);
  const get = (d: string, t: string) => filtered.find(s => s.day === d && s.timeSlot === t);
  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {rooms.map(r => (
          <button key={r} onClick={() => setSel(r)}
            className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              sel === r ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}>
            {r}
          </button>
        ))}
      </div>
      <TimetableGrid get={get} showBatch />
    </div>
  );
}

function TimetableGrid({ get, showBatch }: { get: (d: string, t: string) => TimetableSlot | undefined; showBatch?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse min-w-[680px]">
        <thead>
          <tr>
            <th className="py-2.5 px-3 text-left text-gray-500 font-medium border-b border-gray-200 w-20">Day \ Slot</th>
            {TIME_SLOTS.map(t => <th key={t} className="py-2.5 px-1 text-center text-[10px] text-gray-500 font-medium border-b border-gray-200 min-w-[82px]">{t}</th>)}
          </tr>
        </thead>
        <tbody>
          {DAYS.map(day => (
            <tr key={day} className="border-b border-gray-100">
              <td className="py-2 px-3 font-semibold text-gray-700 text-xs">{day.slice(0, 3)}</td>
              {TIME_SLOTS.map(time => {
                const slot = get(day, time);
                return (
                  <td key={time} className="py-1 px-0.5">
                    {slot ? (
                      <div className={cn('rounded border p-1.5 text-xs min-h-[54px]', TYPE_COLORS[slot.subjectType] || 'bg-gray-100 border-gray-300 text-gray-700')}>
                        <p className="font-semibold leading-tight truncate">{slot.subjectCode}</p>
                        {showBatch ? (
                          <p className="text-[10px] opacity-75 truncate mt-0.5">{slot.batchName}</p>
                        ) : (
                          <p className="text-[10px] opacity-75 truncate mt-0.5">{slot.facultyName.split(' ').slice(-1)[0]}</p>
                        )}
                        <p className="text-[10px] opacity-60 truncate">{slot.roomNumber}</p>
                      </div>
                    ) : (
                      <div className="min-h-[54px] rounded border border-dashed border-gray-150 bg-gray-50/50" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TimetableViewerPage() {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [activeTab, setActiveTab] = useState('department');
  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  useEffect(() => {
    setSlots(ls<TimetableSlot[]>('phase3_timetable', []));
  }, []);

  const viewTabs = [
    { key: 'department', label: 'Department View' },
    { key: 'faculty', label: 'Faculty View' },
    { key: 'room', label: 'Room View' },
  ];

  return (
    <div>
      <PageHeader
        title="Timetable Viewer"
        description="View the generated timetable by department, faculty, or room"
        actions={
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn-secondary flex items-center gap-2 text-sm">
              <Printer className="w-4 h-4" /> Print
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

      {/* Stats */}
      {slots.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Slots', value: slots.length, icon: Grid3x3, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Unique Faculty', value: new Set(slots.map(s => s.facultyId)).size, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Rooms Used', value: new Set(slots.map(s => s.roomNumber)).size, icon: DoorOpen, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Batches', value: new Set(slots.map(s => s.batchName)).size, icon: GraduationCap, color: 'text-orange-600', bg: 'bg-orange-50' },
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
      )}

      {/* Legend */}
      <div className="flex items-center gap-3 mb-4 flex-wrap text-xs">
        {Object.entries(TYPE_COLORS).map(([t, cls]) => (
          <span key={t} className={cn('px-2 py-0.5 rounded border font-medium', cls)}>{t}</span>
        ))}
      </div>

      {/* View Tabs */}
      <div className="mb-4">
        <Tabs tabs={viewTabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      <div className="card">
        {slots.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Grid3x3 className="w-12 h-12 text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">No timetable to display</p>
            <button onClick={() => navigate('/ai-generation')} className="mt-4 btn-primary text-sm">Generate Timetable</button>
          </div>
        ) : (
          <>
            {activeTab === 'department' && <DeptView slots={slots} />}
            {activeTab === 'faculty' && <FacultyView slots={slots} />}
            {activeTab === 'room' && <RoomView slots={slots} />}
          </>
        )}
      </div>
    </div>
  );
}
