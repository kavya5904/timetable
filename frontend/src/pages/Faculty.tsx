import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Users, Plus, Pencil, Trash2, Clock, BookOpen } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_faculty';

const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Lecturer',
  'Lecturer',
  'Head of Department',
  'Visiting Faculty',
] as const;

const PREFERRED_SLOTS = ['Morning (8–12)', 'Afternoon (12–4)', 'Evening (4–6)'] as const;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const DESIG_COLORS: Record<string, 'blue' | 'purple' | 'green' | 'gray' | 'yellow'> = {
  'Professor': 'purple',
  'Associate Professor': 'blue',
  'Assistant Professor': 'green',
  'Senior Lecturer': 'blue',
  'Lecturer': 'gray',
  'Head of Department': 'yellow',
  'Visiting Faculty': 'gray',
};

interface Faculty {
  id: string;
  name: string;
  facultyId: string;
  department: string;
  designation: string;
  expertiseSubjects: string[];
  maxWeeklyHours: number;
  preferredSlots: string[];
  restrictedDays: string[];
  continuousLectureLimit: number;
  createdAt: string;
}

const schema = z.object({
  name: z.string().min(2, 'Name required'),
  facultyId: z.string().min(2, 'Faculty ID required'),
  department: z.string().min(1, 'Department required'),
  designation: z.enum(DESIGNATIONS),
  expertiseSubjects: z.string().min(1, 'At least one subject required'),
  maxWeeklyHours: z.coerce.number().int().min(1).max(40),
  continuousLectureLimit: z.coerce.number().int().min(1).max(8),
});
type FormData = z.infer<typeof schema>;

function loadDepts(): { id: string; name: string }[] {
  try { return JSON.parse(localStorage.getItem('phase1_departments') || '[]'); } catch { return []; }
}
function loadFaculty(): Faculty[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function saveFaculty(data: Faculty[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function FacultyPage() {
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Faculty | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Faculty | null>(null);
  const [preferredSlots, setPreferredSlots] = useState<string[]>([]);
  const [restrictedDays, setRestrictedDays] = useState<string[]>([]);

  useEffect(() => {
    setFaculty(loadFaculty());
    setDepartments(loadDepts());
  }, []);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { designation: 'Assistant Professor', maxWeeklyHours: 20, continuousLectureLimit: 3 },
  });

  function togglePreferred(slot: string) {
    setPreferredSlots((prev) => prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]);
  }
  function toggleRestricted(day: string) {
    setRestrictedDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
  }

  function openAdd() {
    setEditItem(null);
    setPreferredSlots([]);
    setRestrictedDays([]);
    reset({ name: '', facultyId: '', department: '', designation: 'Assistant Professor', expertiseSubjects: '', maxWeeklyHours: 20, continuousLectureLimit: 3 });
    setShowModal(true);
  }

  function openEdit(f: Faculty) {
    setEditItem(f);
    setPreferredSlots(f.preferredSlots);
    setRestrictedDays(f.restrictedDays);
    reset({
      name: f.name, facultyId: f.facultyId, department: f.department,
      designation: f.designation as typeof DESIGNATIONS[number],
      expertiseSubjects: f.expertiseSubjects.join(', '),
      maxWeeklyHours: f.maxWeeklyHours, continuousLectureLimit: f.continuousLectureLimit,
    });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    const record: Faculty = {
      ...(editItem || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
      ...data,
      expertiseSubjects: data.expertiseSubjects.split(',').map((s) => s.trim()).filter(Boolean),
      preferredSlots,
      restrictedDays,
    };
    let updated: Faculty[];
    if (editItem) {
      updated = faculty.map((f) => f.id === editItem.id ? record : f);
      toast.success('Faculty updated');
    } else {
      updated = [...faculty, record];
      toast.success('Faculty added');
    }
    saveFaculty(updated);
    setFaculty(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = faculty.filter((f) => f.id !== deleteTarget.id);
    saveFaculty(updated);
    setFaculty(updated);
    toast.success('Faculty removed');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Faculty"
        description="Manage faculty members with designations, expertise and scheduling preferences"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Faculty
          </button>
        }
      />

      <div className="card">
        {faculty.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No faculty added yet"
            description="Add faculty members with their departments, designations and scheduling constraints."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Faculty</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Faculty Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Faculty ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Department</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Designation</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Max Hrs/Wk</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Consec. Limit</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Expertise</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {faculty.map((f, i) => (
                  <tr key={f.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{f.name}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{f.facultyId}</span>
                    </td>
                    <td className="py-3 px-4 text-gray-700 text-xs max-w-[140px] truncate">{f.department}</td>
                    <td className="py-3 px-4">
                      <Badge variant={DESIG_COLORS[f.designation] || 'gray'}>{f.designation}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 text-gray-700">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />{f.maxWeeklyHours}h
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{f.continuousLectureLimit} slots</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {f.expertiseSubjects.slice(0, 2).map((s) => (
                          <span key={s} className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">{s}</span>
                        ))}
                        {f.expertiseSubjects.length > 2 && (
                          <span className="text-[10px] text-gray-400">+{f.expertiseSubjects.length - 2}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(f)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteTarget(f)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Faculty' : 'Add Faculty'} size="xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Faculty Name <span className="text-red-500">*</span></label>
              <input {...register('name')} className="input-field" placeholder="e.g. Dr. Priya Sharma" />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Faculty ID <span className="text-red-500">*</span></label>
              <input {...register('facultyId')} className="input-field" placeholder="e.g. FAC001" />
              {errors.facultyId && <p className="text-xs text-red-500 mt-1">{errors.facultyId.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department <span className="text-red-500">*</span></label>
              <select {...register('department')} className="input-field bg-white">
                <option value="">Select department</option>
                {departments.length > 0
                  ? departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)
                  : <option value="General">General</option>
                }
              </select>
              {errors.department && <p className="text-xs text-red-500 mt-1">{errors.department.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Designation <span className="text-red-500">*</span></label>
              <select {...register('designation')} className="input-field bg-white">
                {DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Weekly Hours <span className="text-red-500">*</span></label>
              <input {...register('maxWeeklyHours')} type="number" min={1} max={40} className="input-field" placeholder="e.g. 20" />
              {errors.maxWeeklyHours && <p className="text-xs text-red-500 mt-1">{errors.maxWeeklyHours.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Continuous Lecture Limit <span className="text-red-500">*</span></label>
              <input {...register('continuousLectureLimit')} type="number" min={1} max={8} className="input-field" placeholder="e.g. 3" />
              {errors.continuousLectureLimit && <p className="text-xs text-red-500 mt-1">{errors.continuousLectureLimit.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <BookOpen className="inline w-3.5 h-3.5 mr-1 text-gray-400" />
              Expertise Subjects <span className="text-red-500">*</span>
              <span className="text-xs font-normal text-gray-400 ml-1">(comma-separated)</span>
            </label>
            <input {...register('expertiseSubjects')} className="input-field" placeholder="e.g. Data Structures, Algorithms, DBMS" />
            {errors.expertiseSubjects && <p className="text-xs text-red-500 mt-1">{errors.expertiseSubjects.message}</p>}
          </div>

          {/* Preferred Time Slots */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Time Slots</label>
            <div className="grid grid-cols-3 gap-2">
              {PREFERRED_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => togglePreferred(slot)}
                  className={cn(
                    'rounded-lg border-2 py-2 px-3 text-xs font-medium transition-all',
                    preferredSlots.includes(slot)
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {/* Restricted Slots (Days) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Restricted Days</label>
            <div className="grid grid-cols-3 gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleRestricted(day)}
                  className={cn(
                    'rounded-lg border-2 py-2 px-3 text-xs font-medium transition-all',
                    restrictedDays.includes(day)
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Faculty'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Faculty"
        message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.facultyId})? This cannot be undone.`}
        confirmText="Remove"
        variant="danger"
      />
    </div>
  );
}
