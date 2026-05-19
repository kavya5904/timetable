import { create } from 'zustand';
import type { AcademicYear, Semester, Campus } from '@/types';

interface AppState {
  sidebarOpen: boolean;
  currentAcademicYear: AcademicYear | null;
  currentSemester: Semester | null;
  currentCampus: Campus | null;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCurrentAcademicYear: (year: AcademicYear | null) => void;
  setCurrentSemester: (semester: Semester | null) => void;
  setCurrentCampus: (campus: Campus | null) => void;
}

export const useAppStore = create<AppState>()((set) => ({
  sidebarOpen: true,
  currentAcademicYear: null,
  currentSemester: null,
  currentCampus: null,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setCurrentAcademicYear: (year) => set({ currentAcademicYear: year }),
  setCurrentSemester: (semester) => set({ currentSemester: semester }),
  setCurrentCampus: (campus) => set({ currentCampus: campus }),
}));
