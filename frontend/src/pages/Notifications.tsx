import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, CheckCircle, AlertTriangle, RefreshCw, ArrowLeftRight, Globe } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase4_notifications';

type NotifType = 'Generation' | 'Published' | 'LectureChanged' | 'Substitution' | 'System';

interface AppNotification {
  id: string;
  type: NotifType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const TYPE_META: Record<NotifType, { label: string; icon: React.ElementType; badge: 'blue' | 'green' | 'yellow' | 'purple' | 'gray' }> = {
  Generation: { label: 'AI Generation', icon: RefreshCw, badge: 'blue' },
  Published: { label: 'Published', icon: Globe, badge: 'green' },
  LectureChanged: { label: 'Lecture Changed', icon: ArrowLeftRight, badge: 'yellow' },
  Substitution: { label: 'Substitution', icon: ArrowLeftRight, badge: 'purple' },
  System: { label: 'System', icon: Bell, badge: 'gray' },
};

const DEMO_NOTIFS: AppNotification[] = [
  { id: 'n1', type: 'Published', title: 'Timetable Published', message: 'The CS Department timetable for Semester 4 has been published and is now visible to faculty and students.', read: false, createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
  { id: 'n2', type: 'LectureChanged', title: 'Lecture Rescheduled', message: 'Data Structures lecture on Monday 9:00–10:00 has been moved to Wednesday 11:00–12:00 for Batch CS-A.', read: false, createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
  { id: 'n3', type: 'Substitution', title: 'Faculty Substitution', message: 'Prof. B. Patel will substitute for Dr. A. Sharma in the Algorithms class on Thursday at 10:00–11:00.', read: true, createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString() },
  { id: 'n4', type: 'System', title: 'Phase 2 Data Loaded', message: 'Faculty availability and room data successfully loaded into the generation engine.', read: true, createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString() },
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<string>('All');

  useEffect(() => {
    const stored = ls<AppNotification[]>(STORAGE_KEY, []);
    // Seed demo notifications if empty
    const combined = stored.length === 0 ? DEMO_NOTIFS : stored;
    setNotifs(combined);
    if (stored.length === 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_NOTIFS));
  }, []);

  function save(updated: AppNotification[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setNotifs(updated);
  }

  function markRead(id: string) {
    save(notifs.map(n => n.id === id ? { ...n, read: true } : n));
  }

  function markAllRead() {
    save(notifs.map(n => ({ ...n, read: true })));
    toast.success('All marked as read');
  }

  function deleteNotif(id: string) {
    save(notifs.filter(n => n.id !== id));
    toast.success('Notification deleted');
  }

  function clearAll() {
    save([]);
    toast.success('All notifications cleared');
  }

  function addDemo(type: NotifType) {
    const demos: Record<NotifType, { title: string; message: string }> = {
      Published: { title: 'Timetable Published', message: 'IT Department timetable is now live.' },
      LectureChanged: { title: 'Lecture Rescheduled', message: 'DBMS lecture moved from Tuesday to Thursday.' },
      Substitution: { title: 'Faculty Substitution', message: 'Dr. E. Kumar substituting for Prof. D. Singh on Friday.' },
      Generation: { title: 'Generation Complete', message: 'New timetable generated with 94% fitness score.' },
      System: { title: 'System Update', message: 'Constraint rules updated successfully.' },
    };
    const d = demos[type];
    const newNotif: AppNotification = { id: crypto.randomUUID(), type, title: d.title, message: d.message, read: false, createdAt: new Date().toISOString() };
    save([newNotif, ...notifs]);
    toast.success('Notification added');
  }

  const types = ['All', ...Object.keys(TYPE_META)] as string[];
  const displayed = filter === 'All' ? notifs : notifs.filter(n => n.type === filter);
  const unreadCount = notifs.filter(n => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Stay updated on timetable events, changes and substitutions"
        actions={
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="btn-secondary flex items-center gap-2 text-sm">
                <CheckCheck className="w-4 h-4" /> Mark All Read
              </button>
            )}
            {notifs.length > 0 && (
              <button onClick={clearAll} className="btn-secondary flex items-center gap-2 text-sm text-red-600 border-red-200 hover:bg-red-50">
                <Trash2 className="w-4 h-4" /> Clear All
              </button>
            )}
          </div>
        }
      />

      {/* Add demo notification */}
      <div className="mb-5 flex items-center gap-2 flex-wrap">
        <span className="text-xs text-gray-500">Add demo:</span>
        {(['Published', 'LectureChanged', 'Substitution', 'Generation'] as NotifType[]).map(type => (
          <button key={type} onClick={() => addDemo(type)}
            className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg hover:border-gray-300 text-gray-600 bg-white">
            + {TYPE_META[type].label}
          </button>
        ))}
        {unreadCount > 0 && (
          <span className="ml-auto text-xs font-medium text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full">
            {unreadCount} unread
          </span>
        )}
      </div>

      {/* Type filter */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {types.map(t => (
          <button key={t}
            onClick={() => setFilter(t)}
            className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              filter === t ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300')}>
            {t === 'All' ? `All (${notifs.length})` : (TYPE_META[t as NotifType]?.label || t)}
            {t !== 'All' && notifs.filter(n => n.type === t && !n.read).length > 0 && (
              <span className="ml-1.5 bg-primary-500 text-white rounded-full px-1.5 py-0">{notifs.filter(n => n.type === t && !n.read).length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {displayed.length === 0 && (
          <div className="card flex flex-col items-center py-16 text-center">
            <Bell className="w-10 h-10 text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No notifications</p>
            <p className="text-xs text-gray-400 mt-1">Events like timetable publishing and substitutions will appear here</p>
          </div>
        )}
        {displayed.map(notif => {
          const meta = TYPE_META[notif.type];
          return (
            <div
              key={notif.id}
              className={cn('card flex items-start gap-4 transition-all border', notif.read ? 'opacity-70' : 'border-primary-100 bg-primary-50/30')}
              onClick={() => !notif.read && markRead(notif.id)}
            >
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5',
                notif.type === 'Published' ? 'bg-green-50' : notif.type === 'LectureChanged' ? 'bg-yellow-50' : notif.type === 'Substitution' ? 'bg-purple-50' : notif.type === 'Generation' ? 'bg-blue-50' : 'bg-gray-50')}>
                <meta.icon className={cn('w-4 h-4',
                  notif.type === 'Published' ? 'text-green-600' : notif.type === 'LectureChanged' ? 'text-yellow-600' : notif.type === 'Substitution' ? 'text-purple-600' : notif.type === 'Generation' ? 'text-blue-600' : 'text-gray-500')} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <p className={cn('text-sm font-semibold', notif.read ? 'text-gray-600' : 'text-gray-900')}>{notif.title}</p>
                  <Badge variant={meta.badge}>{meta.label}</Badge>
                  {!notif.read && <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" />}
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{notif.message}</p>
                <p className="text-[10px] text-gray-400 mt-1">{timeAgo(notif.createdAt)}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {!notif.read && (
                  <button onClick={e => { e.stopPropagation(); markRead(notif.id); }}
                    className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600" title="Mark read">
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
                <button onClick={e => { e.stopPropagation(); deleteNotif(notif.id); }}
                  className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
