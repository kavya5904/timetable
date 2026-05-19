import React, { useEffect, useState } from 'react';
import { CalendarDays, Save, Info } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_faculty_availability';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '8:00–9:00', '9:00–10:00', '10:00–11:00', '11:00–12:00',
  '12:00–13:00', '13:00–14:00', '14:00–15:00', '15:00–16:00',
  '16:00–17:00', '17:00–18:00',
];

type Status = 'Available' | 'Preferred' | 'Unavailable' | 'None';

interface AvailabilityRecord {
  facultyId: string;
  grid: Record<string, Record<string, Status>>; // day -> slot -> status
}

interface Faculty {
  id: string;
  name: string;
  facultyId: string;
  department: string;
}

const STATUS_CYCLE: Status[] = ['None', 'Available', 'Preferred', 'Unavailable'];

const STATUS_STYLES: Record<Status, string> = {
  None: 'bg-gray-50 border-gray-200 text-gray-400',
  Available: 'bg-green-100 border-green-400 text-green-800 font-medium',
  Preferred: 'bg-blue-100 border-blue-400 text-blue-800 font-medium',
  Unavailable: 'bg-red-100 border-red-400 text-red-700 font-medium',
};

const STATUS_LABELS: Record<Status, string> = {
  None: '–',
  Available: 'A',
  Preferred: 'P',
  Unavailable: 'X',
};

function loadFaculty(): Faculty[] {
  try { return JSON.parse(localStorage.getItem('phase2_faculty') || '[]'); } catch { return []; }
}

function loadAvailability(): AvailabilityRecord[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}

function saveAvailability(data: AvailabilityRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function blankGrid(): Record<string, Record<string, Status>> {
  const grid: Record<string, Record<string, Status>> = {};
  DAYS.forEach((day) => {
    grid[day] = {};
    TIME_SLOTS.forEach((slot) => { grid[day][slot] = 'None'; });
  });
  return grid;
}

export default function FacultyAvailabilityPage() {
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
  const [grid, setGrid] = useState<Record<string, Record<string, Status>>>(blankGrid());
  const [allRecords, setAllRecords] = useState<AvailabilityRecord[]>([]);

  useEffect(() => {
    const f = loadFaculty();
    setFacultyList(f);
    const records = loadAvailability();
    setAllRecords(records);
    if (f.length > 0) {
      setSelectedFacultyId(f[0].id);
      const existing = records.find((r) => r.facultyId === f[0].id);
      setGrid(existing ? existing.grid : blankGrid());
    }
  }, []);

  function onFacultyChange(id: string) {
    setSelectedFacultyId(id);
    const existing = allRecords.find((r) => r.facultyId === id);
    setGrid(existing ? existing.grid : blankGrid());
  }

  function cycleStatus(day: string, slot: string) {
    setGrid((prev) => {
      const current = prev[day]?.[slot] ?? 'None';
      const idx = STATUS_CYCLE.indexOf(current);
      const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
      return { ...prev, [day]: { ...prev[day], [slot]: next } };
    });
  }

  function setAll(status: Status) {
    const g = blankGrid();
    DAYS.forEach((day) => { TIME_SLOTS.forEach((slot) => { g[day][slot] = status; }); });
    setGrid(g);
  }

  function handleSave() {
    if (!selectedFacultyId) { toast.error('Please select a faculty first'); return; }
    const updated = allRecords.filter((r) => r.facultyId !== selectedFacultyId);
    updated.push({ facultyId: selectedFacultyId, grid });
    saveAvailability(updated);
    setAllRecords(updated);
    toast.success('Availability saved');
  }

  const selectedFaculty = facultyList.find((f) => f.id === selectedFacultyId);

  return (
    <div>
      <PageHeader
        title="Faculty Availability"
        description="Set weekly availability for each faculty member by clicking the day-slot grid"
        actions={
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" /> Save Availability
          </button>
        }
      />

      {facultyList.length === 0 ? (
        <div className="card">
          <div className="flex flex-col items-center py-12 text-center">
            <CalendarDays className="w-12 h-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No faculty found</h3>
            <p className="text-sm text-gray-500 mt-1">Add faculty in the Faculty module first before setting availability.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Faculty Selector */}
          <div className="card mb-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-48">
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Select Faculty</label>
                <select
                  value={selectedFacultyId}
                  onChange={(e) => onFacultyChange(e.target.value)}
                  className="input-field bg-white"
                >
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>{f.name} — {f.facultyId}</option>
                  ))}
                </select>
              </div>
              {selectedFaculty && (
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{selectedFaculty.department}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Set all:</span>
                {(['Available', 'Preferred', 'Unavailable', 'None'] as Status[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setAll(s)}
                    className={cn('text-xs px-2.5 py-1 rounded-md border font-medium transition-colors', STATUS_STYLES[s])}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-3 text-xs text-gray-600 flex-wrap">
            <span className="flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-gray-400" />Click a cell to cycle status:</span>
            {STATUS_CYCLE.filter((s) => s !== 'None').map((s) => (
              <span key={s} className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium', STATUS_STYLES[s])}>
                {STATUS_LABELS[s]} = {s}
              </span>
            ))}
            <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium', STATUS_STYLES['None'])}>
              – = Not Set
            </span>
          </div>

          {/* Grid */}
          <div className="card overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="py-2 px-3 text-left font-medium text-gray-500 w-28">Day \ Slot</th>
                  {TIME_SLOTS.map((slot) => (
                    <th key={slot} className="py-2 px-1 text-center font-medium text-gray-500 min-w-[76px]">{slot}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => (
                  <tr key={day} className="border-t border-gray-100">
                    <td className="py-2 px-3 font-semibold text-gray-700">{day}</td>
                    {TIME_SLOTS.map((slot) => {
                      const status = grid[day]?.[slot] ?? 'None';
                      return (
                        <td key={slot} className="py-1 px-1">
                          <button
                            onClick={() => cycleStatus(day, slot)}
                            className={cn(
                              'w-full rounded border text-center py-1.5 transition-all hover:opacity-80 select-none',
                              STATUS_STYLES[status]
                            )}
                            title={`${day} ${slot}: ${status}`}
                          >
                            {STATUS_LABELS[status]}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
