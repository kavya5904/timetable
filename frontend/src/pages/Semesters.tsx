import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarDays, Plus, Pencil, Trash2, Sun, Moon, Clock } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase1_semesters';

const WORKING_SHIFTS = ['Morning', 'Evening', 'Full Day'] as const;
type WorkingShift = typeof WORKING_SHIFTS[number];

const SHIFT_ICONS: Record<WorkingShift, React.ElementType> = {
  Morning: Sun,
  Evening: Moon,
  'Full Day': Clock,
};
const SHIFT_COLORS: Record<WorkingShift, 'blue' | 'purple' | 'green'> = {
  Morning: 'blue',
  Evening: 'purple',
  'Full Day': 'green',
};

interface Semester {
  id: string;
  semesterNumber: number;
  academicYear: string;
  totalWorkingDays: number;
  totalSlotsPerDay: number;
  startDate: string;
  endDate: string;
  breakDuration: number;
  workingShift: WorkingShift;
  createdAt: string;
}

const schema = z.object({
  semesterNumber: z.coerce.number().int().min(1, 'Min 1').max(12, 'Max 12'),
  academicYear: z.string().min(4, 'e.g. 2024-25').max(10),
  totalWorkingDays: z.coerce.number().int().min(1, 'Min 1').max(365, 'Max 365'),
  totalSlotsPerDay: z.coerce.number().int().min(1, 'Min 1').max(20, 'Max 20'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  breakDuration: z.coerce.number().int().min(0, 'Min 0').max(120, 'Max 120 min'),
  workingShift: z.enum(WORKING_SHIFTS),
}).refine((d) => new Date(d.endDate) > new Date(d.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
});
type FormData = z.infer<typeof schema>;

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function formatDate(str: string) {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function load(): Semester[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Semester[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function SemestersPage() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Semester | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Semester | null>(null);

  useEffect(() => { setSemesters(load()); }, []);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { semesterNumber: 1, workingShift: 'Morning', breakDuration: 30, totalSlotsPerDay: 8, totalWorkingDays: 90 },
  });

  const selectedShift = watch('workingShift');

  function openAdd() {
    setEditItem(null);
    reset({ semesterNumber: 1, academicYear: '', totalWorkingDays: 90, totalSlotsPerDay: 8, startDate: '', endDate: '', breakDuration: 30, workingShift: 'Morning' });
    setShowModal(true);
  }

  function openEdit(sem: Semester) {
    setEditItem(sem);
    reset({
      semesterNumber: sem.semesterNumber,
      academicYear: sem.academicYear,
      totalWorkingDays: sem.totalWorkingDays,
      totalSlotsPerDay: sem.totalSlotsPerDay,
      startDate: sem.startDate,
      endDate: sem.endDate,
      breakDuration: sem.breakDuration,
      workingShift: sem.workingShift,
    });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    let updated: Semester[];
    if (editItem) {
      updated = semesters.map((s) => s.id === editItem.id ? { ...s, ...data } : s);
      toast.success('Semester updated');
    } else {
      const newSem: Semester = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      updated = [...semesters, newSem];
      toast.success('Semester added');
    }
    save(updated);
    setSemesters(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = semesters.filter((s) => s.id !== deleteTarget.id);
    save(updated);
    setSemesters(updated);
    toast.success('Semester deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Semesters"
        description="Configure semester calendar, slot structure, breaks and working shifts"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Semester
          </button>
        }
      />

      <div className="card">
        {semesters.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No semesters yet"
            description="Add your first semester to define the academic calendar for Phase 1."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Semester</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Semester</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Academic Year</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Working Days</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Slots/Day</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Duration</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Break</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Shift</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {semesters.map((sem) => {
                  const ShiftIcon = SHIFT_ICONS[sem.workingShift];
                  return (
                    <tr key={sem.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-semibold text-gray-900">{ordinal(sem.semesterNumber)} Sem</td>
                      <td className="py-3 px-4 text-gray-700">{sem.academicYear}</td>
                      <td className="py-3 px-4 text-gray-700">{sem.totalWorkingDays} days</td>
                      <td className="py-3 px-4 text-gray-700">{sem.totalSlotsPerDay} slots</td>
                      <td className="py-3 px-4 text-gray-600 text-xs">
                        <div>{formatDate(sem.startDate)}</div>
                        <div className="text-gray-400">to {formatDate(sem.endDate)}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-700">{sem.breakDuration} min</td>
                      <td className="py-3 px-4">
                        <Badge variant={SHIFT_COLORS[sem.workingShift]}>
                          <span className="flex items-center gap-1">
                            <ShiftIcon className="w-3 h-3" />
                            {sem.workingShift}
                          </span>
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openEdit(sem)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600" title="Edit">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(sem)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Semester' : 'Add Semester'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Semester Number <span className="text-red-500">*</span></label>
              <input {...register('semesterNumber')} type="number" min={1} max={12} className="input-field" placeholder="1–12" />
              {errors.semesterNumber && <p className="text-xs text-red-500 mt-1">{errors.semesterNumber.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year <span className="text-red-500">*</span></label>
              <input {...register('academicYear')} className="input-field" placeholder="e.g. 2024-25" />
              {errors.academicYear && <p className="text-xs text-red-500 mt-1">{errors.academicYear.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Working Days <span className="text-red-500">*</span></label>
              <input {...register('totalWorkingDays')} type="number" min={1} max={365} className="input-field" placeholder="e.g. 90" />
              {errors.totalWorkingDays && <p className="text-xs text-red-500 mt-1">{errors.totalWorkingDays.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Slots Per Day <span className="text-red-500">*</span></label>
              <input {...register('totalSlotsPerDay')} type="number" min={1} max={20} className="input-field" placeholder="e.g. 8" />
              {errors.totalSlotsPerDay && <p className="text-xs text-red-500 mt-1">{errors.totalSlotsPerDay.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Semester Start Date <span className="text-red-500">*</span></label>
              <input {...register('startDate')} type="date" className="input-field" />
              {errors.startDate && <p className="text-xs text-red-500 mt-1">{errors.startDate.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Semester End Date <span className="text-red-500">*</span></label>
              <input {...register('endDate')} type="date" className="input-field" />
              {errors.endDate && <p className="text-xs text-red-500 mt-1">{errors.endDate.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Break Duration (min) <span className="text-red-500">*</span></label>
              <input {...register('breakDuration')} type="number" min={0} max={120} className="input-field" placeholder="e.g. 30" />
              {errors.breakDuration && <p className="text-xs text-red-500 mt-1">{errors.breakDuration.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Working Shift <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-3 gap-2">
                {WORKING_SHIFTS.map((shift) => {
                  const Icon = SHIFT_ICONS[shift];
                  const active = selectedShift === shift;
                  return (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setValue('workingShift', shift)}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-lg border-2 py-2 px-1 text-[10px] font-medium transition-all',
                        active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 hover:border-gray-300 text-gray-600'
                      )}
                    >
                      <Icon className={cn('w-4 h-4', active ? 'text-primary-600' : 'text-gray-400')} />
                      {shift}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Semester'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Semester"
        message={`Are you sure you want to delete ${ordinal(deleteTarget?.semesterNumber ?? 0)} Semester (${deleteTarget?.academicYear})? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
