import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Plus, Pencil, Trash2, Sun, Moon, Clock } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase1_departments';

const SHIFT_TYPES = ['Morning', 'Evening', 'Full Day'] as const;
type ShiftType = typeof SHIFT_TYPES[number];

const SHIFT_ICONS: Record<ShiftType, React.ElementType> = {
  Morning: Sun,
  Evening: Moon,
  'Full Day': Clock,
};

const SHIFT_COLORS: Record<ShiftType, 'blue' | 'purple' | 'green'> = {
  Morning: 'blue',
  Evening: 'purple',
  'Full Day': 'green',
};

interface Department {
  id: string;
  name: string;
  code: string;
  hodName: string;
  shiftType: ShiftType;
  createdAt: string;
}

const schema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters'),
  code: z.string().min(2, 'Code must be at least 2 characters').max(10, 'Code max 10 chars').transform((v) => v.toUpperCase()),
  hodName: z.string().min(2, 'HOD name must be at least 2 characters'),
  shiftType: z.enum(SHIFT_TYPES),
});
type FormData = z.infer<typeof schema>;

function loadDepts(): Department[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function saveDepts(data: Department[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);

  useEffect(() => { setDepartments(loadDepts()); }, []);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { shiftType: 'Morning' },
  });

  const selectedShift = watch('shiftType');

  function openAdd() {
    setEditItem(null);
    reset({ name: '', code: '', hodName: '', shiftType: 'Morning' });
    setShowModal(true);
  }

  function openEdit(dept: Department) {
    setEditItem(dept);
    reset({ name: dept.name, code: dept.code, hodName: dept.hodName, shiftType: dept.shiftType });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    let updated: Department[];
    if (editItem) {
      updated = departments.map((d) => d.id === editItem.id ? { ...d, ...data } : d);
      toast.success('Department updated');
    } else {
      const newDept: Department = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      updated = [...departments, newDept];
      toast.success('Department added');
    }
    saveDepts(updated);
    setDepartments(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = departments.filter((d) => d.id !== deleteTarget.id);
    saveDepts(updated);
    setDepartments(updated);
    toast.success('Department deleted');
    setDeleteTarget(null);
  }

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Manage academic departments with HOD assignments and shift configuration"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Department
          </button>
        }
      />

      <div className="card">
        {departments.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Add your first department to get started with Phase 1 setup."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Department</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Department Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">HOD Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Shift Type</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept, i) => {
                  const ShiftIcon = SHIFT_ICONS[dept.shiftType];
                  return (
                    <tr key={dept.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                      <td className="py-3 px-4 font-medium text-gray-900">{dept.name}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{dept.code}</span>
                      </td>
                      <td className="py-3 px-4 text-gray-700">{dept.hodName}</td>
                      <td className="py-3 px-4">
                        <Badge variant={SHIFT_COLORS[dept.shiftType]}>
                          <span className="flex items-center gap-1">
                            <ShiftIcon className="w-3 h-3" />
                            {dept.shiftType}
                          </span>
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openEdit(dept)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600" title="Edit">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteTarget(dept)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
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

      {/* Add / Edit Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Department' : 'Add Department'} size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department Name <span className="text-red-500">*</span></label>
            <input {...register('name')} className="input-field" placeholder="e.g. Computer Science & Engineering" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department Code <span className="text-red-500">*</span></label>
            <input {...register('code')} className="input-field uppercase" placeholder="e.g. CSE" maxLength={10} />
            {errors.code && <p className="text-xs text-red-500 mt-1">{errors.code.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">HOD Name <span className="text-red-500">*</span></label>
            <input {...register('hodName')} className="input-field" placeholder="e.g. Dr. Rajesh Kumar" />
            {errors.hodName && <p className="text-xs text-red-500 mt-1">{errors.hodName.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shift Type <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-3 gap-2">
              {SHIFT_TYPES.map((shift) => {
                const Icon = SHIFT_ICONS[shift];
                const active = selectedShift === shift;
                return (
                  <button
                    key={shift}
                    type="button"
                    onClick={() => setValue('shiftType', shift)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg border-2 py-3 px-2 text-xs font-medium transition-all',
                      active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    )}
                  >
                    <Icon className={cn('w-5 h-5', active ? 'text-primary-600' : 'text-gray-400')} />
                    {shift}
                  </button>
                );
              })}
            </div>
            {errors.shiftType && <p className="text-xs text-red-500 mt-1">{errors.shiftType.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Department'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Department"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
