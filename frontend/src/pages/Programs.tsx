import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookOpen, Plus, Pencil, Trash2, Award } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase1_programs';

const DEGREE_TYPES = [
  'B.E. / B.Tech',
  'M.E. / M.Tech',
  'BBA',
  'MBA',
  'B.Sc',
  'M.Sc',
  'B.Com',
  'M.Com',
  'BA',
  'MA',
  'Diploma',
  'Ph.D',
] as const;
type DegreeType = typeof DEGREE_TYPES[number];

const DURATIONS = ['1 Year', '2 Years', '3 Years', '4 Years', '5 Years'] as const;
const NEP_YEARS = ['2019', '2020', '2021', '2022', '2023', '2024'] as const;

const DEGREE_BADGE_COLORS: Record<DegreeType, 'blue' | 'green' | 'purple' | 'yellow' | 'red' | 'gray'> = {
  'B.E. / B.Tech': 'blue',
  'M.E. / M.Tech': 'purple',
  'BBA': 'green',
  'MBA': 'green',
  'B.Sc': 'blue',
  'M.Sc': 'purple',
  'B.Com': 'yellow',
  'M.Com': 'yellow',
  'BA': 'gray',
  'MA': 'gray',
  'Diploma': 'red',
  'Ph.D': 'purple',
};

interface Program {
  id: string;
  name: string;
  degreeType: DegreeType;
  duration: string;
  nepYear: string;
  createdAt: string;
}

const schema = z.object({
  name: z.string().min(2, 'Program name must be at least 2 characters'),
  degreeType: z.enum(DEGREE_TYPES),
  duration: z.enum(DURATIONS),
  nepYear: z.enum(NEP_YEARS),
});
type FormData = z.infer<typeof schema>;

function loadPrograms(): Program[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function savePrograms(data: Program[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Program | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Program | null>(null);

  useEffect(() => { setPrograms(loadPrograms()); }, []);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { degreeType: 'B.E. / B.Tech', duration: '4 Years', nepYear: '2020' },
  });

  function openAdd() {
    setEditItem(null);
    reset({ name: '', degreeType: 'B.E. / B.Tech', duration: '4 Years', nepYear: '2020' });
    setShowModal(true);
  }

  function openEdit(prog: Program) {
    setEditItem(prog);
    reset({ name: prog.name, degreeType: prog.degreeType, duration: prog.duration as typeof DURATIONS[number], nepYear: prog.nepYear as typeof NEP_YEARS[number] });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    let updated: Program[];
    if (editItem) {
      updated = programs.map((p) => p.id === editItem.id ? { ...p, ...data } : p);
      toast.success('Program updated');
    } else {
      const newProg: Program = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      updated = [...programs, newProg];
      toast.success('Program added');
    }
    savePrograms(updated);
    setPrograms(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = programs.filter((p) => p.id !== deleteTarget.id);
    savePrograms(updated);
    setPrograms(updated);
    toast.success('Program deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Programs"
        description="Academic programs aligned with NEP 2020 scheme and degree structures"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Program
          </button>
        }
      />

      <div className="card">
        {programs.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No programs yet"
            description="Add your first academic program to continue Phase 1 setup."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Program</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Program Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Degree Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Duration</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">NEP Scheme Year</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {programs.map((prog, i) => (
                  <tr key={prog.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{prog.name}</td>
                    <td className="py-3 px-4">
                      <Badge variant={DEGREE_BADGE_COLORS[prog.degreeType]}>{prog.degreeType}</Badge>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{prog.duration}</td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 text-gray-700">
                        <Award className="w-3.5 h-3.5 text-yellow-500" />
                        NEP {prog.nepYear}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(prog)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600" title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(prog)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Program' : 'Add Program'} size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Program Name <span className="text-red-500">*</span></label>
            <input {...register('name')} className="input-field" placeholder="e.g. B.Tech Computer Science" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Degree Type <span className="text-red-500">*</span></label>
            <select {...register('degreeType')} className="input-field bg-white">
              {DEGREE_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            {errors.degreeType && <p className="text-xs text-red-500 mt-1">{errors.degreeType.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration <span className="text-red-500">*</span></label>
              <select {...register('duration')} className="input-field bg-white">
                {DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.duration && <p className="text-xs text-red-500 mt-1">{errors.duration.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">NEP Scheme Year <span className="text-red-500">*</span></label>
              <select {...register('nepYear')} className="input-field bg-white">
                {NEP_YEARS.map((y) => <option key={y} value={y}>NEP {y}</option>)}
              </select>
              {errors.nepYear && <p className="text-xs text-red-500 mt-1">{errors.nepYear.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Program'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Program"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
