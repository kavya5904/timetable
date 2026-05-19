import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, BookOpen, CalendarDays, BookMarked, Layers,
  CheckCircle2, Circle, ArrowRight, GraduationCap, ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/ui';

function getCount(key: string): number {
  try { return JSON.parse(localStorage.getItem(key) || '[]').length; } catch { return 0; }
}

const PHASE1_MODULES = [
  {
    label: 'Departments',
    description: 'Define departments with HOD and shift configuration',
    href: '/departments',
    icon: Building2,
    storageKey: 'phase1_departments',
    color: 'blue',
    fields: ['Department Name', 'Department Code', 'HOD Name', 'Shift Type'],
  },
  {
    label: 'Programs',
    description: 'Academic programs aligned with NEP 2020 scheme',
    href: '/programs',
    icon: BookOpen,
    storageKey: 'phase1_programs',
    color: 'green',
    fields: ['Program Name', 'Degree Type', 'Duration', 'NEP Scheme Year'],
  },
  {
    label: 'Semesters',
    description: 'Semester calendar, slots, shifts and break configuration',
    href: '/semesters',
    icon: CalendarDays,
    storageKey: 'phase1_semesters',
    color: 'purple',
    fields: ['Semester Number', 'Academic Year', 'Working Days', 'Slots/Day', 'Start & End Date', 'Break Duration', 'Shift'],
  },
  {
    label: 'Subjects',
    description: 'Subjects with credit structures, lecture patterns and room needs',
    href: '/subjects',
    icon: BookMarked,
    storageKey: 'phase1_subjects',
    color: 'orange',
    fields: ['Subject Name & Code', 'Type', 'Credits (L-T-P)', 'Lectures/Week', 'Duration', 'Lab Required', 'Room Type'],
  },
  {
    label: 'Batches & Divisions',
    description: 'Student batches, divisions and practical sub-groups',
    href: '/batches',
    icon: Layers,
    storageKey: 'phase1_batches',
    color: 'red',
    fields: ['Batch Name', 'Division Name', 'Semester', 'Student Strength', 'Practical Batch Count'],
  },
] as const;

const COLOR_MAP = {
  blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  green: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200', badge: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
  red: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200', badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const counts = PHASE1_MODULES.map((m) => ({ ...m, count: getCount(m.storageKey) }));
  const completedModules = counts.filter((m) => m.count > 0).length;
  const totalModules = PHASE1_MODULES.length;
  const progressPct = Math.round((completedModules / totalModules) * 100);

  return (
    <div>
      <PageHeader
        title={`Welcome back${user?.firstName ? ', ' + user.firstName : ''}!`}
        description="Phase 1 — Foundation & Academic Setup"
      />

      {/* Progress Banner */}
      <div className="card mb-8 bg-gradient-to-r from-primary-600 to-primary-700 border-0 text-white">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap className="w-5 h-5" />
              <span className="font-semibold text-lg">Phase 1 Progress</span>
            </div>
            <p className="text-primary-100 text-sm">
              {completedModules} of {totalModules} modules configured
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold">{progressPct}%</div>
            <div className="text-primary-200 text-xs">Complete</div>
          </div>
        </div>
        <div className="w-full bg-primary-800/40 rounded-full h-2.5">
          <div
            className="bg-white rounded-full h-2.5 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {completedModules === totalModules && (
          <div className="mt-4 flex items-center gap-2 bg-white/10 rounded-lg px-4 py-2 w-fit">
            <ShieldCheck className="w-5 h-5 text-green-300" />
            <span className="text-sm font-medium text-green-100">Academic structure ready for timetable generation!</span>
          </div>
        )}
      </div>

      {/* Module Cards */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">Setup Checklist</h2>
        <span className="text-xs text-gray-400">Click any module to configure</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {counts.map((mod) => {
          const colors = COLOR_MAP[mod.color];
          const done = mod.count > 0;
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              to={mod.href}
              className={`card group hover:shadow-md transition-all border-2 ${done ? colors.border : 'border-gray-200'} hover:border-opacity-100`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors.bg}`}>
                  <Icon className={`w-6 h-6 ${colors.text}`} />
                </div>
                <div className="flex items-center gap-2">
                  {done ? (
                    <>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors.badge}`}>{mod.count} added</span>
                      <CheckCircle2 className={`w-5 h-5 ${colors.text}`} />
                    </>
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300" />
                  )}
                </div>
              </div>

              <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-primary-700 transition-colors">
                {mod.label}
              </h3>
              <p className="text-sm text-gray-500 mb-4">{mod.description}</p>

              <div className="space-y-1.5 mb-4">
                {mod.fields.map((field) => (
                  <div key={field} className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${colors.dot}`}></span>
                    <span className="text-xs text-gray-500">{field}</span>
                  </div>
                ))}
              </div>

              <div className={`flex items-center justify-between pt-3 border-t ${done ? 'border-gray-100' : 'border-gray-100'}`}>
                <span className={`text-xs font-medium ${done ? colors.text : 'text-gray-400'}`}>
                  {done ? 'View & Manage' : 'Not configured yet'}
                </span>
                <ArrowRight className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${done ? colors.text : 'text-gray-300'}`} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Output summary */}
      <div className="mt-8 card bg-gray-50 border-dashed border-gray-300">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-white rounded-lg border border-gray-200 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-1">Phase 1 Output</h3>
            <p className="text-sm text-gray-600">
              Once all 5 modules above are configured, the complete academic structure will be ready for timetable generation in Phase 2. This includes departments, programs, semesters, subjects (with credit structures), and student batch/division groupings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
