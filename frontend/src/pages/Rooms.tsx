import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { DoorOpen, Plus, Pencil, Trash2, Users } from 'lucide-react';
import { PageHeader, Modal, EmptyState, Badge, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase2_rooms';

const ROOM_TYPES = [
  'Lecture Hall', 'Tutorial Room', 'Computer Lab',
  'Seminar Hall', 'Smart Room', 'Auditorium', 'Drawing Hall',
] as const;
type RoomType = typeof ROOM_TYPES[number];

const FACILITIES_LIST = [
  'Projector', 'Smartboard', 'Air Conditioning', 'WiFi',
  'Computer Systems', 'Lab Equipment', 'Sound System', 'CCTV', 'Whiteboard',
];

const TYPE_COLORS: Record<RoomType, 'blue' | 'green' | 'purple' | 'yellow' | 'gray'> = {
  'Lecture Hall': 'blue',
  'Tutorial Room': 'gray',
  'Computer Lab': 'green',
  'Seminar Hall': 'purple',
  'Smart Room': 'blue',
  'Auditorium': 'yellow',
  'Drawing Hall': 'gray',
};

interface Room {
  id: string;
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  building: string;
  facilities: string[];
  createdAt: string;
}

const schema = z.object({
  roomNumber: z.string().min(1, 'Room number required'),
  roomType: z.enum(ROOM_TYPES),
  capacity: z.coerce.number().int().min(1, 'Min 1').max(1000, 'Max 1000'),
  building: z.string().min(1, 'Building name required'),
});
type FormData = z.infer<typeof schema>;

function load(): Room[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function save(data: Room[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Room | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [filterType, setFilterType] = useState<string>('All');

  useEffect(() => { setRooms(load()); }, []);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { roomType: 'Lecture Hall', capacity: 60 },
  });

  const selectedType = watch('roomType');

  function toggleFacility(f: string) {
    setSelectedFacilities((prev) => prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]);
  }

  function openAdd() {
    setEditItem(null);
    setSelectedFacilities([]);
    reset({ roomNumber: '', roomType: 'Lecture Hall', capacity: 60, building: '' });
    setShowModal(true);
  }

  function openEdit(room: Room) {
    setEditItem(room);
    setSelectedFacilities(room.facilities);
    reset({ roomNumber: room.roomNumber, roomType: room.roomType, capacity: room.capacity, building: room.building });
    setShowModal(true);
  }

  function onSubmit(data: FormData) {
    const record: Room = {
      ...(editItem || { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
      ...data,
      facilities: selectedFacilities,
    };
    let updated: Room[];
    if (editItem) {
      updated = rooms.map((r) => r.id === editItem.id ? record : r);
      toast.success('Room updated');
    } else {
      updated = [...rooms, record];
      toast.success('Room added');
    }
    save(updated);
    setRooms(updated);
    setShowModal(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const updated = rooms.filter((r) => r.id !== deleteTarget.id);
    save(updated);
    setRooms(updated);
    toast.success('Room deleted');
    setDeleteTarget(null);
  }

  const allTypes = ['All', ...Array.from(new Set(rooms.map((r) => r.roomType)))];
  const displayed = filterType === 'All' ? rooms : rooms.filter((r) => r.roomType === filterType);

  return (
    <div>
      <PageHeader
        title="Rooms"
        description="Manage classrooms, labs and halls with capacity and facility details"
        actions={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Room
          </button>
        }
      />

      {/* Filter Tabs */}
      {rooms.length > 0 && (
        <div className="flex gap-2 mb-4 flex-wrap">
          {allTypes.map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                filterType === type ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              )}
            >
              {type} {type === 'All' ? `(${rooms.length})` : `(${rooms.filter((r) => r.roomType === type).length})`}
            </button>
          ))}
        </div>
      )}

      <div className="card">
        {displayed.length === 0 ? (
          <EmptyState
            icon={DoorOpen}
            title="No rooms added yet"
            description="Add rooms with their type, capacity and available facilities."
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Room</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Room Number</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Room Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Capacity</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Building</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Facilities</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((room, i) => (
                  <tr key={room.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-400">{i + 1}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900">{room.roomNumber}</td>
                    <td className="py-3 px-4"><Badge variant={TYPE_COLORS[room.roomType]}>{room.roomType}</Badge></td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 text-gray-700"><Users className="w-3.5 h-3.5 text-gray-400" />{room.capacity}</span>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{room.building}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {room.facilities.slice(0, 3).map((f) => (
                          <span key={f} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{f}</span>
                        ))}
                        {room.facilities.length > 3 && <span className="text-[10px] text-gray-400">+{room.facilities.length - 3}</span>}
                        {room.facilities.length === 0 && <span className="text-xs text-gray-400">None</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(room)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteTarget(room)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Room' : 'Add Room'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Room Number <span className="text-red-500">*</span></label>
              <input {...register('roomNumber')} className="input-field" placeholder="e.g. A-101" />
              {errors.roomNumber && <p className="text-xs text-red-500 mt-1">{errors.roomNumber.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Building <span className="text-red-500">*</span></label>
              <input {...register('building')} className="input-field" placeholder="e.g. Main Block" />
              {errors.building && <p className="text-xs text-red-500 mt-1">{errors.building.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Room Type <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-3 gap-2">
              {ROOM_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setValue('roomType', type)}
                  className={cn(
                    'rounded-lg border-2 py-2 px-2 text-xs font-medium transition-all',
                    selectedType === type ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Capacity <span className="text-red-500">*</span></label>
            <input {...register('capacity')} type="number" min={1} max={1000} className="input-field" placeholder="e.g. 60" />
            {errors.capacity && <p className="text-xs text-red-500 mt-1">{errors.capacity.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Available Facilities</label>
            <div className="grid grid-cols-3 gap-2">
              {FACILITIES_LIST.map((f) => (
                <label key={f} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedFacilities.includes(f)}
                    onChange={() => toggleFacility(f)}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-xs text-gray-700">{f}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Save Changes' : 'Add Room'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Room"
        message={`Are you sure you want to delete Room "${deleteTarget?.roomNumber}" in ${deleteTarget?.building}?`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
