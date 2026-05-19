import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Building2, BookOpen, CalendarDays, BookMarked, Layers,
  GraduationCap, Shield, ChevronLeft, ChevronRight, LogOut,
  Users, CalendarCheck, DoorOpen, FlaskConical, ArrowLeftRight, SlidersHorizontal,
  Wand2, Settings2, Activity, AlertTriangle, PenLine, Eye, BarChart2, Bell, Download, Globe,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

type NavItem = { name: string; href: string; icon: React.ElementType };
type Divider = { divider: true; label: string };

const navigation: (NavItem | Divider)[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { divider: true, label: 'PHASE 1 — FOUNDATION SETUP' },
  { name: 'Departments', href: '/departments', icon: Building2 },
  { name: 'Programs', href: '/programs', icon: BookOpen },
  { name: 'Semesters', href: '/semesters', icon: CalendarDays },
  { name: 'Subjects', href: '/subjects', icon: BookMarked },
  { name: 'Batches & Divisions', href: '/batches', icon: Layers },
  { divider: true, label: 'PHASE 2 — RESOURCE MANAGEMENT' },
  { name: 'Faculty', href: '/faculty', icon: Users },
  { name: 'Faculty Availability', href: '/faculty-availability', icon: CalendarCheck },
  { name: 'Rooms', href: '/rooms', icon: DoorOpen },
  { name: 'Labs', href: '/labs', icon: FlaskConical },
  { name: 'Subject-Faculty Mapping', href: '/subject-faculty-mapping', icon: ArrowLeftRight },
  { name: 'Constraints', href: '/constraints', icon: SlidersHorizontal },
  { divider: true, label: 'PHASE 3 — AI GENERATION' },
  { name: 'Timetable Generation', href: '/timetable-generation', icon: Wand2 },
  { name: 'Algorithm Config', href: '/algorithm-config', icon: Settings2 },
  { name: 'AI Generation', href: '/ai-generation', icon: Activity },
  { name: 'Conflict Detection', href: '/conflict-detection', icon: AlertTriangle },
  { name: 'Manual Adjustment', href: '/manual-adjustment', icon: PenLine },
  { divider: true, label: 'PHASE 4 — VISUALIZATION' },
  { name: 'Timetable Viewer', href: '/timetable-viewer', icon: Eye },
  { name: 'Analytics', href: '/analytics', icon: BarChart2 },
  { name: 'Notifications', href: '/notifications', icon: Bell },
  { name: 'Export', href: '/export', icon: Download },
  { name: 'Publish', href: '/publish', icon: Globe },
];

export default function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside className={cn(
      'fixed inset-y-0 left-0 z-30 flex flex-col bg-white border-r border-gray-200 transition-all duration-300',
      sidebarOpen ? 'w-64' : 'w-16'
    )}>
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200 flex-shrink-0">
        {sidebarOpen && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-gray-900 leading-tight">VIDYASAMAY</div>
              <div className="text-[10px] text-primary-600 font-medium leading-tight">Phase 1 Setup</div>
            </div>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 flex-shrink-0"
          title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {navigation.map((item, i) => {
          if ('divider' in item) {
            return sidebarOpen ? (
              <div key={i} className="pt-5 pb-1.5 px-3">
                <span className="text-[9px] font-bold text-gray-400 tracking-widest uppercase">{item.label}</span>
              </div>
            ) : (
              <div key={i} className="border-t border-gray-100 my-2 mx-1" />
            );
          }
          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                !sidebarOpen && 'justify-center px-2'
              )}
              title={!sidebarOpen ? item.name : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="truncate">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="flex-shrink-0 border-t border-gray-200 p-3">
        {sidebarOpen ? (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-gray-900 truncate">{user?.email || 'User'}</div>
              <div className="text-[10px] text-gray-500 truncate">{user?.role?.replace(/_/g, ' ')}</div>
            </div>
            <button onClick={handleLogout} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            className="w-full flex justify-center p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}
