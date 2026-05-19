import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers, Plus, Pencil, Trash2, Users, FlaskConical } from 'lucide-react';
import { PageHeader, Modal, EmptyState, ConfirmDialog } from '@/components/ui';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase1_batches';

interface Batch {
  id: string;
  batchName: string;
  divisionName: string;
  semester: number;
  studentStrength: number;
  practicalBatchCount: number;
  createdAt: string;
}

const schema = z.object({
  batchName: z.string().min(1, 'Batch name required'),
  divisionName: z.string().min(1, 'Division name required'),
  semester: z.coerce.number().int().min(1, 'Min 1').max(12, 'Max 12'),
  studentStrength: z.coerce.number().int().min(1, 'Min 1').max(500, 'Max 500'),
  practicalBatchCount: z.coerce.number().int().min(1, 'Min 1').max(20, 'Max 20'),
});
type FormData = z.infer<typeof schema>;

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function load(): Batch[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Batch[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Batch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Batch | null>(null);

  useEffect(() => { setBatches(load()); }, []);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { semester: 1, studentStrength: 60, practicalBatchCount: 2 },
  });

  function openAdd() {
    setEditItem(null);
    reset({ batchName: '', divisionName: '', semester: 1, studentStrength: 60, practicalBatchCount: 2 });
    setShowModal(true);
  }

  function openEdit(batch: Batch) {
    setEditItem(batch);
    reset({
      batchName: batch.batchName,
      divisionName: batch.divisionName,
      semester: batch.semester,
      studentStrength: batch.studentStrength,
      practicalBatchCount: batch.practicalBatchCount,
    });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    let updated: Batch[];
    if (editItem) {
      updated = batches.map((b) => b.id === editItem.id ? { ...b, ...data } : b);
      toast.success('Batch updated');
    } else {
      const newBatch: Batch = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      updated = [...batches, newBatch];
      toast.success('Batch added');
    }
    save(updated);
    setBatches(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = batches.filter((b) => b.id !== deleteTarget.id);
    save(updated);
    setBatches(updated);
    toast.success('Batch deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Batches & Divisions"
        description="Manage student batches, class divisions and practical sub-groups"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Batch
          </button>
        }
      />

      <div className="card">
        {batches.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No batches yet"
            description="Add student batches and divisions to complete the Phase 1 academic structure."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Batch</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Batch Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Division</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Semester</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Student Strength</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Practical Batches</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch, i) => (
                  <tr key={batch.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{batch.batchName}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                        {batch.divisionName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{ordinal(batch.semester)} Sem</td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1.5 text-gray-700">
                        <Users className="w-3.5 h-3.5 text-gray-400" />
                        {batch.studentStrength}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1.5 text-gray-700">
                        <FlaskConical className="w-3.5 h-3.5 text-gray-400" />
                        {batch.practicalBatchCount}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(batch)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600" title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(batch)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Batch' : 'Add Batch'} size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Batch Name <span className="text-red-500">*</span></label>
              <input {...register('batchName')} className="input-field" placeholder="e.g. CSE 2024" />
              {errors.batchName && <p className="text-xs text-red-500 mt-1">{errors.batchName.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Division Name <span className="text-red-500">*</span></label>
              <input {...register('divisionName')} className="input-field" placeholder="e.g. A" maxLength={5} />
              {errors.divisionName && <p className="text-xs text-red-500 mt-1">{errors.divisionName.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Semester <span className="text-red-500">*</span></label>
            <input {...register('semester')} type="number" min={1} max={12} className="input-field" placeholder="1–12" />
            {errors.semester && <p className="text-xs text-red-500 mt-1">{errors.semester.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Student Strength <span className="text-red-500">*</span></label>
              <input {...register('studentStrength')} type="number" min={1} max={500} className="input-field" placeholder="e.g. 60" />
              {errors.studentStrength && <p className="text-xs text-red-500 mt-1">{errors.studentStrength.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Practical Batch Count <span className="text-red-500">*</span></label>
              <input {...register('practicalBatchCount')} type="number" min={1} max={20} className="input-field" placeholder="e.g. 2" />
              {errors.practicalBatchCount && <p className="text-xs text-red-500 mt-1">{errors.practicalBatchCount.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Batch'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Batch"
        message={`Are you sure you want to delete "${deleteTarget?.batchName}" (Div ${deleteTarget?.divisionName})? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
