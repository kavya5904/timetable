import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookMarked, Plus, Pencil, Trash2, FlaskConical } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase1_subjects';

const SUBJECT_TYPES = ['Theory', 'Lab', 'Tutorial', 'Elective'] as const;
type SubjectType = typeof SUBJECT_TYPES[number];

const LECTURE_DURATIONS = ['30 min', '45 min', '60 min', '90 min'] as const;
const ROOM_TYPES = ['Lecture Hall', 'Laboratory', 'Seminar Hall', 'Smart Room'] as const;

const TYPE_COLORS: Record<SubjectType, 'blue' | 'green' | 'purple' | 'yellow'> = {
  Theory: 'blue',
  Lab: 'green',
  Tutorial: 'purple',
  Elective: 'yellow',
};

interface Subject {
  id: string;
  name: string;
  code: string;
  subjectType: SubjectType;
  creditStructure: string;
  weeklyLectureCount: number;
  lectureDuration: string;
  requiresLab: boolean;
  consecutiveSlotsRequired: number;
  preferredRoomType: string;
  createdAt: string;
}

const schema = z.object({
  name: z.string().min(2, 'Subject name required'),
  code: z.string().min(2, 'Subject code required').max(15).transform((v) => v.toUpperCase()),
  subjectType: z.enum(SUBJECT_TYPES),
  creditStructure: z.string().regex(/^\d+-\d+-\d+$/, 'Format: L-T-P  e.g. 3-1-0'),
  weeklyLectureCount: z.coerce.number().int().min(1, 'Min 1').max(20, 'Max 20'),
  lectureDuration: z.enum(LECTURE_DURATIONS),
  requiresLab: z.boolean(),
  consecutiveSlotsRequired: z.coerce.number().int().min(1, 'Min 1').max(6, 'Max 6'),
  preferredRoomType: z.enum(ROOM_TYPES),
});
type FormData = z.infer<typeof schema>;

function load(): Subject[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Subject[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  useEffect(() => { setSubjects(load()); }, []);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      subjectType: 'Theory',
      lectureDuration: '60 min',
      preferredRoomType: 'Lecture Hall',
      requiresLab: false,
      weeklyLectureCount: 3,
      consecutiveSlotsRequired: 1,
    },
  });

  const selectedType = watch('subjectType');
  const requiresLab = watch('requiresLab');

  function openAdd() {
    setEditItem(null);
    reset({
      name: '', code: '', subjectType: 'Theory', creditStructure: '', weeklyLectureCount: 3,
      lectureDuration: '60 min', requiresLab: false, consecutiveSlotsRequired: 1, preferredRoomType: 'Lecture Hall',
    });
    setShowModal(true);
  }

  function openEdit(subj: Subject) {
    setEditItem(subj);
    reset({
      name: subj.name,
      code: subj.code,
      subjectType: subj.subjectType,
      creditStructure: subj.creditStructure,
      weeklyLectureCount: subj.weeklyLectureCount,
      lectureDuration: subj.lectureDuration as typeof LECTURE_DURATIONS[number],
      requiresLab: subj.requiresLab,
      consecutiveSlotsRequired: subj.consecutiveSlotsRequired,
      preferredRoomType: subj.preferredRoomType as typeof ROOM_TYPES[number],
    });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    let updated: Subject[];
    if (editItem) {
      updated = subjects.map((s) => s.id === editItem.id ? { ...s, ...data } : s);
      toast.success('Subject updated');
    } else {
      const newSubj: Subject = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      updated = [...subjects, newSubj];
      toast.success('Subject added');
    }
    save(updated);
    setSubjects(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = subjects.filter((s) => s.id !== deleteTarget.id);
    save(updated);
    setSubjects(updated);
    toast.success('Subject deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Subjects"
        description="Define subjects with credit structures, lecture patterns, and room requirements"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        }
      />

      <div className="card">
        {subjects.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No subjects yet"
            description="Add subjects with their credit structure and lecture configuration."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Subject</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Subject Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Credits (L-T-P)</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Lectures/Wk</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Duration</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Lab</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Consec. Slots</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Room</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subj, i) => (
                  <tr key={subj.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{subj.name}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{subj.code}</span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={TYPE_COLORS[subj.subjectType]}>{subj.subjectType}</Badge>
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-700">{subj.creditStructure}</td>
                    <td className="py-3 px-4 text-gray-700">{subj.weeklyLectureCount}</td>
                    <td className="py-3 px-4 text-gray-700">{subj.lectureDuration}</td>
                    <td className="py-3 px-4">
                      {subj.requiresLab ? (
                        <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                          <FlaskConical className="w-3.5 h-3.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">No</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-700">{subj.consecutiveSlotsRequired}</td>
                    <td className="py-3 px-4 text-gray-600 text-xs">{subj.preferredRoomType}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(subj)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600" title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(subj)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Subject' : 'Add Subject'} size="xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name + Code */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject Name <span className="text-red-500">*</span></label>
              <input {...register('name')} className="input-field" placeholder="e.g. Data Structures" />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject Code <span className="text-red-500">*</span></label>
              <input {...register('code')} className="input-field uppercase" placeholder="e.g. CS301" maxLength={15} />
              {errors.code && <p className="text-xs text-red-500 mt-1">{errors.code.message}</p>}
            </div>
          </div>

          {/* Subject Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Subject Type <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-4 gap-2">
              {SUBJECT_TYPES.map((type) => {
                const active = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setValue('subjectType', type)}
                    className={cn(
                      'rounded-lg border-2 py-2.5 px-2 text-xs font-medium transition-all',
                      active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    )}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Credits + Weekly Count */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Credit Structure (L-T-P) <span className="text-red-500">*</span></label>
              <input {...register('creditStructure')} className="input-field font-mono" placeholder="e.g. 3-1-0" />
              {errors.creditStructure && <p className="text-xs text-red-500 mt-1">{errors.creditStructure.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weekly Lecture Count <span className="text-red-500">*</span></label>
              <input {...register('weeklyLectureCount')} type="number" min={1} max={20} className="input-field" placeholder="e.g. 3" />
              {errors.weeklyLectureCount && <p className="text-xs text-red-500 mt-1">{errors.weeklyLectureCount.message}</p>}
            </div>
          </div>

          {/* Lecture Duration + Consecutive Slots */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lecture Duration <span className="text-red-500">*</span></label>
              <select {...register('lectureDuration')} className="input-field bg-white">
                {LECTURE_DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Consecutive Slots Required <span className="text-red-500">*</span></label>
              <input {...register('consecutiveSlotsRequired')} type="number" min={1} max={6} className="input-field" placeholder="1–6" />
              {errors.consecutiveSlotsRequired && <p className="text-xs text-red-500 mt-1">{errors.consecutiveSlotsRequired.message}</p>}
            </div>
          </div>

          {/* Preferred Room Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Room Type <span className="text-red-500">*</span></label>
            <select {...register('preferredRoomType')} className="input-field bg-white">
              {ROOM_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {/* Requires Lab toggle */}
          <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-700">Requires Lab</p>
              <p className="text-xs text-gray-500">Does this subject need a dedicated laboratory session?</p>
            </div>
            <button
              type="button"
              onClick={() => setValue('requiresLab', !requiresLab)}
              className={cn(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200',
                requiresLab ? 'bg-primary-600' : 'bg-gray-300'
              )}
            >
              <span className={cn(
                'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform duration-200',
                requiresLab ? 'translate-x-5' : 'translate-x-0'
              )} />
            </button>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Subject'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.code})? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
