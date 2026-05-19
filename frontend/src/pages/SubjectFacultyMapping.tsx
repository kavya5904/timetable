import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeftRight, Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader, Modal, EmptyState, ConfirmDialog } from '@/components/ui';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_subject_faculty_mapping';

interface Subject {
  id: string;
  name: string;
  code: string;
  subjectType: string;
}

interface Faculty {
  id: string;
  name: string;
  facultyId: string;
  department: string;
  designation: string;
}

interface Mapping {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  assignedFacultyId: string;
  assignedFacultyName: string;
  priorityFacultyId: string;
  priorityFacultyName: string;
  backupFacultyId: string;
  backupFacultyName: string;
  createdAt: string;
}

const schema = z.object({
  subjectId: z.string().min(1, 'Please select a subject'),
  assignedFacultyId: z.string().min(1, 'Please select assigned faculty'),
  priorityFacultyId: z.string().default(''),
  backupFacultyId: z.string().default(''),
}).refine((d) => d.assignedFacultyId !== d.priorityFacultyId || d.priorityFacultyId === '', {
  message: 'Priority faculty must differ from assigned faculty',
  path: ['priorityFacultyId'],
}).refine((d) => d.assignedFacultyId !== d.backupFacultyId || d.backupFacultyId === '', {
  message: 'Backup faculty must differ from assigned faculty',
  path: ['backupFacultyId'],
});
type FormData = z.infer<typeof schema>;

function loadSubjects(): Subject[] {
  try { return JSON.parse(localStorage.getItem('phase1_subjects') || '[]'); } catch { return []; }
}
function loadFaculty(): Faculty[] {
  try { return JSON.parse(localStorage.getItem('phase2_faculty') || '[]'); } catch { return []; }
}
function load(): Mapping[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Mapping[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

function FacultySelect({ id, label, register, error, facultyList, required = false }: {
  id: string; label: string; register: ReturnType<typeof useForm>['register']; error?: string; facultyList: Faculty[]; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <select {...register(id)} className="input-field bg-white">
        <option value="">— {required ? 'Select' : 'None'} —</option>
        {facultyList.map((f) => (
          <option key={f.id} value={f.id}>{f.name} ({f.facultyId}) — {f.designation}</option>
        ))}
      </select>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export default function SubjectFacultyMappingPage() {
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Mapping | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Mapping | null>(null);

  useEffect(() => {
    setMappings(load());
    setSubjects(loadSubjects());
    setFacultyList(loadFaculty());
  }, []);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { subjectId: '', assignedFacultyId: '', priorityFacultyId: '', backupFacultyId: '' },
  });

  function openAdd() {
    setEditItem(null);
    reset({ subjectId: '', assignedFacultyId: '', priorityFacultyId: '', backupFacultyId: '' });
    setShowModal(true);
  }

  function openEdit(m: Mapping) {
    setEditItem(m);
    reset({
      subjectId: m.subjectId,
      assignedFacultyId: m.assignedFacultyId,
      priorityFacultyId: m.priorityFacultyId,
      backupFacultyId: m.backupFacultyId,
    });
    setShowModal(true);
  }

  function getFacultyName(id: string) {
    return facultyList.find((f) => f.id === id)?.name ?? '';
  }
  function getSubjectById(id: string) {
    return subjects.find((s) => s.id === id);
  }

  function onSubmit(data: FormData) {
    const subject = getSubjectById(data.subjectId);
    if (!subject) { toast.error('Subject not found'); return; }

    const record: Mapping = {
      ...(editItem || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
      subjectId: data.subjectId,
      subjectName: subject.name,
      subjectCode: subject.code,
      assignedFacultyId: data.assignedFacultyId,
      assignedFacultyName: getFacultyName(data.assignedFacultyId),
      priorityFacultyId: data.priorityFacultyId,
      priorityFacultyName: getFacultyName(data.priorityFacultyId),
      backupFacultyId: data.backupFacultyId,
      backupFacultyName: getFacultyName(data.backupFacultyId),
    };

    // Upsert: one mapping per subject
    let updated: Mapping[];
    if (editItem) {
      updated = mappings.map((m) => m.id === editItem.id ? record : m);
      toast.success('Mapping updated');
    } else {
      // Check for duplicate subject mapping
      const existing = mappings.find((m) => m.subjectId === data.subjectId);
      if (existing) {
        updated = mappings.map((m) => m.subjectId === data.subjectId ? record : m);
        toast.success('Mapping updated (subject already mapped)');
      } else {
        updated = [...mappings, record];
        toast.success('Mapping added');
      }
    }
    save(updated);
    setMappings(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = mappings.filter((m) => m.id !== deleteTarget.id);
    save(updated);
    setMappings(updated);
    toast.success('Mapping removed');
    setDeleteTarget(null);
  }

  const unmappedSubjects = subjects.filter((s) => !mappings.some((m) => m.subjectId === s.id));

  return (
    <div>
      <PageHeader
        title="Subject–Faculty Mapping"
        description="Assign primary, priority and backup faculty for each subject"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2" disabled={subjects.length === 0}>
            <Plus className="w-4 h-4" /> Add Mapping
          </button>
        }
      />

      {(subjects.length === 0 || facultyList.length === 0) && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {subjects.length === 0 && <p>No subjects found. Add subjects in Phase 1 → Subjects first.</p>}
          {facultyList.length === 0 && <p>No faculty found. Add faculty in Phase 2 → Faculty first.</p>}
        </div>
      )}

      {unmappedSubjects.length > 0 && mappings.length > 0 && (
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {unmappedSubjects.length} subject{unmappedSubjects.length > 1 ? 's' : ''} not yet mapped:&nbsp;
          <span className="font-medium">{unmappedSubjects.map((s) => s.name).join(', ')}</span>
        </div>
      )}

      <div className="card">
        {mappings.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No mappings yet"
            description="Map each subject to its assigned, priority and backup faculty members."
            action={
              subjects.length > 0 && facultyList.length > 0 ? (
                <button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Mapping</button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Subject</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Assigned Faculty</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Priority Faculty</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Backup Faculty</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map((m, i) => (
                  <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{m.subjectName}</td>
                    <td className="py-3 px-4"><span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{m.subjectCode}</span></td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-green-700 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                        {m.assignedFacultyName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{m.priorityFacultyName || <span className="text-gray-300">—</span>}</td>
                    <td className="py-3 px-4 text-gray-600">{m.backupFacultyName || <span className="text-gray-300">—</span>}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(m)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteTarget(m)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Mapping' : 'Add Mapping'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject <span className="text-red-500">*</span></label>
            <select {...register('subjectId')} className="input-field bg-white">
              <option value="">— Select Subject —</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.code}) — {s.subjectType}</option>
              ))}
            </select>
            {errors.subjectId && <p className="text-xs text-red-500 mt-1">{errors.subjectId.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FacultySelect
              id="assignedFacultyId"
              label="Assigned Faculty"
              register={register}
              error={errors.assignedFacultyId?.message}
              facultyList={facultyList}
              required
            />
            <FacultySelect
              id="priorityFacultyId"
              label="Priority Faculty (optional)"
              register={register}
              error={errors.priorityFacultyId?.message}
              facultyList={facultyList}
            />
            <FacultySelect
              id="backupFacultyId"
              label="Backup Faculty (optional)"
              register={register}
              error={errors.backupFacultyId?.message}
              facultyList={facultyList}
            />
          </div>

          <p className="text-xs text-gray-400">
            Priority faculty is preferred when assigning slots. Backup faculty is used if others are unavailable.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Mapping'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Mapping"
        message={`Remove faculty mapping for subject "${deleteTarget?.subjectName}"?`}
        confirmText="Remove"
        variant="danger"
      />
    </div>
  );
}
