import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FlaskConical, Plus, Pencil, Trash2, Monitor } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_labs';

const LAB_TYPES = [
  'Computer Lab',
  'Physics Lab',
  'Chemistry Lab',
  'Electronics Lab',
  'Mechanical Lab',
  'Language Lab',
  'Research Lab',
  'Biotech Lab',
] as const;
type LabType = typeof LAB_TYPES[number];

const TYPE_COLORS: Record<LabType, 'blue' | 'green' | 'purple' | 'yellow' | 'gray' | 'red'> = {
  'Computer Lab': 'blue',
  'Physics Lab': 'purple',
  'Chemistry Lab': 'green',
  'Electronics Lab': 'yellow',
  'Mechanical Lab': 'gray',
  'Language Lab': 'blue',
  'Research Lab': 'purple',
  'Biotech Lab': 'green',
};

interface Lab {
  id: string;
  labName: string;
  labType: LabType;
  systemCapacity: number;
  supportedSubjects: string[];
  createdAt: string;
}

const schema = z.object({
  labName: z.string().min(2, 'Lab name required'),
  labType: z.enum(LAB_TYPES),
  systemCapacity: z.coerce.number().int().min(1, 'Min 1').max(500, 'Max 500'),
  supportedSubjects: z.string().min(1, 'At least one subject required'),
});
type FormData = z.infer<typeof schema>;

interface Subject {
  id: string;
  name: string;
  code: string;
}

function loadSubjects(): Subject[] {
  try { return JSON.parse(localStorage.getItem('phase1_subjects') || '[]'); } catch { return []; }
}
function load(): Lab[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Lab[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

export default function LabsPage() {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Lab | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lab | null>(null);

  useEffect(() => {
    setLabs(load());
    setSubjects(loadSubjects());
  }, []);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { labType: 'Computer Lab', systemCapacity: 30 },
  });

  const selectedType = watch('labType');

  function openAdd() {
    setEditItem(null);
    reset({ labName: '', labType: 'Computer Lab', systemCapacity: 30, supportedSubjects: '' });
    setShowModal(true);
  }

  function openEdit(lab: Lab) {
    setEditItem(lab);
    reset({
      labName: lab.labName,
      labType: lab.labType,
      systemCapacity: lab.systemCapacity,
      supportedSubjects: lab.supportedSubjects.join(', '),
    });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    const record: Lab = {
      ...(editItem || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
      ...data,
      supportedSubjects: data.supportedSubjects.split(',').map((s) => s.trim()).filter(Boolean),
    };
    let updated: Lab[];
    if (editItem) {
      updated = labs.map((l) => l.id === editItem.id ? record : l);
      toast.success('Lab updated');
    } else {
      updated = [...labs, record];
      toast.success('Lab added');
    }
    save(updated);
    setLabs(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = labs.filter((l) => l.id !== deleteTarget.id);
    save(updated);
    setLabs(updated);
    toast.success('Lab deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Labs"
        description="Manage laboratory resources, system capacities and subject assignments"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Lab
          </button>
        }
      />

      <div className="card">
        {labs.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="No labs added yet"
            description="Add labs with type, system capacity and the subjects they support."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Lab</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Lab Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Lab Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">System Capacity</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Supported Subjects</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {labs.map((lab, i) => (
                  <tr key={lab.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{lab.labName}</td>
                    <td className="py-3 px-4"><Badge variant={TYPE_COLORS[lab.labType]}>{lab.labType}</Badge></td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 text-gray-700">
                        <Monitor className="w-3.5 h-3.5 text-gray-400" />{lab.systemCapacity} systems
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {lab.supportedSubjects.slice(0, 3).map((s) => (
                          <span key={s} className="text-[10px] bg-green-50 text-green-700 px-1.5 py-0.5 rounded">{s}</span>
                        ))}
                        {lab.supportedSubjects.length > 3 && (
                          <span className="text-[10px] text-gray-400">+{lab.supportedSubjects.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(lab)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteTarget(lab)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Lab' : 'Add Lab'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lab Name <span className="text-red-500">*</span></label>
              <input {...register('labName')} className="input-field" placeholder="e.g. CS Lab – Block A" />
              {errors.labName && <p className="text-xs text-red-500 mt-1">{errors.labName.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">System Capacity <span className="text-red-500">*</span></label>
              <input {...register('systemCapacity')} type="number" min={1} max={500} className="input-field" placeholder="e.g. 30" />
              {errors.systemCapacity && <p className="text-xs text-red-500 mt-1">{errors.systemCapacity.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lab Type <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-4 gap-2">
              {LAB_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setValue('labType', type)}
                  className={cn(
                    'rounded-lg border-2 py-2 px-2 text-[11px] font-medium transition-all text-center',
                    selectedType === type ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Supported Subjects <span className="text-red-500">*</span>
              {subjects.length > 0 && <span className="text-xs font-normal text-gray-400 ml-1">(from Phase 1 or enter manually, comma-separated)</span>}
            </label>
            {subjects.length > 0 ? (
              <div className="space-y-2">
                <input {...register('supportedSubjects')} className="input-field" placeholder="e.g. Data Structures, Operating Systems" />
                <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-xs text-gray-500 w-full mb-1">Quick add from Phase 1:</span>
                  {subjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        const current = (document.querySelector('input[placeholder*="Data Structures"]') as HTMLInputElement)?.value || '';
                        const existing = current.split(',').map((x) => x.trim()).filter(Boolean);
                        if (!existing.includes(s.name)) {
                          setValue('supportedSubjects', [...existing, s.name].join(', '));
                        }
                      }}
                      className="text-[10px] bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded hover:bg-primary-50 hover:text-primary-700 hover:border-primary-300"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <input {...register('supportedSubjects')} className="input-field" placeholder="e.g. Data Structures, Operating Systems" />
            )}
            {errors.supportedSubjects && <p className="text-xs text-red-500 mt-1">{errors.supportedSubjects.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Lab'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Lab"
        message={`Are you sure you want to delete "${deleteTarget?.labName}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
