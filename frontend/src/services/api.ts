import axios, { InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const { data } = await axios.post('/api/v1/auth/refresh', {
          refreshToken: useAuthStore.getState().refreshToken,
        });
        useAuthStore.getState().setTokens(data.data.accessToken, data.data.refreshToken);
        original.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(original);
      } catch {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// --- Auth API ---
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: Record<string, unknown>) =>
    api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  verifyTwoFactor: (token: string) =>
    api.post('/auth/2fa/verify', { token }),
  setupTwoFactor: () => api.post('/auth/2fa/setup'),
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),
};

// --- Academic API ---
export const academicApi = {
  getYears: () => api.get('/academic/years'),
  createYear: (data: Record<string, unknown>) => api.post('/academic/years', data),
  getSemesters: (yearId: string) => api.get(`/academic/years/${yearId}/semesters`),
  createSemester: (yearId: string, data: Record<string, unknown>) =>
    api.post(`/academic/years/${yearId}/semesters`, data),
  getShifts: () => api.get('/academic/shifts'),
  createShift: (data: Record<string, unknown>) => api.post('/academic/shifts', data),
  getPeriods: (shiftId: string) => api.get(`/academic/shifts/${shiftId}/periods`),
  createPeriod: (shiftId: string, data: Record<string, unknown>) =>
    api.post(`/academic/shifts/${shiftId}/periods`, data),
  getHolidays: () => api.get('/academic/holidays'),
  createHoliday: (data: Record<string, unknown>) => api.post('/academic/holidays', data),
};

// --- Department API ---
export const departmentApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/departments', { params }),
  getById: (id: string) => api.get(`/departments/${id}`),
  create: (data: Record<string, unknown>) => api.post('/departments', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/departments/${id}`, data),
  delete: (id: string) => api.delete(`/departments/${id}`),
  getStats: (id: string) => api.get(`/departments/${id}/stats`),
};

// --- Program API ---
export const programApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/programs', { params }),
  getById: (id: string) => api.get(`/programs/${id}`),
  create: (data: Record<string, unknown>) => api.post('/programs', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/programs/${id}`, data),
  delete: (id: string) => api.delete(`/programs/${id}`),
  getExitPoints: (id: string) => api.get(`/programs/${id}/exit-points`),
  getCreditFramework: (id: string) => api.get(`/programs/${id}/credits`),
  getElectiveGroups: (id: string) => api.get(`/programs/${id}/elective-groups`),
};

// --- Course API ---
export const courseApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/courses', { params }),
  getById: (id: string) => api.get(`/courses/${id}`),
  create: (data: Record<string, unknown>) => api.post('/courses', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/courses/${id}`, data),
  delete: (id: string) => api.delete(`/courses/${id}`),
  getOfferings: (params?: Record<string, unknown>) => api.get('/courses/offerings', { params }),
  createOffering: (data: Record<string, unknown>) => api.post('/courses/offerings', data),
};

// --- Faculty API ---
export const facultyApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/faculty', { params }),
  getById: (id: string) => api.get(`/faculty/${id}`),
  create: (data: Record<string, unknown>) => api.post('/faculty', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/faculty/${id}`, data),
  delete: (id: string) => api.delete(`/faculty/${id}`),
  getAvailability: (id: string) => api.get(`/faculty/${id}/availability`),
  setAvailability: (id: string, data: Record<string, unknown>[]) =>
    api.put(`/faculty/${id}/availability`, { availability: data }),
  getWorkload: (id: string) => api.get(`/faculty/${id}/workload`),
  getLeaves: (id: string) => api.get(`/faculty/${id}/leaves`),
  createLeave: (id: string, data: Record<string, unknown>) =>
    api.post(`/faculty/${id}/leaves`, data),
};

// --- Student API ---
export const studentApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/students', { params }),
  getById: (id: string) => api.get(`/students/${id}`),
  create: (data: Record<string, unknown>) => api.post('/students', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/students/${id}`, data),
  delete: (id: string) => api.delete(`/students/${id}`),
  getEnrollments: (id: string) => api.get(`/students/${id}/enrollments`),
  enroll: (id: string, data: Record<string, unknown>) =>
    api.post(`/students/${id}/enrollments`, data),
};

// --- Batch API ---
export const batchApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/batches', { params }),
  getById: (id: string) => api.get(`/batches/${id}`),
  create: (data: Record<string, unknown>) => api.post('/batches', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/batches/${id}`, data),
  delete: (id: string) => api.delete(`/batches/${id}`),
};

// --- Room API ---
export const roomApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/rooms', { params }),
  getById: (id: string) => api.get(`/rooms/${id}`),
  create: (data: Record<string, unknown>) => api.post('/rooms', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/rooms/${id}`, data),
  delete: (id: string) => api.delete(`/rooms/${id}`),
  getAvailability: (id: string, params?: Record<string, unknown>) =>
    api.get(`/rooms/${id}/availability`, { params }),
  blockRoom: (data: Record<string, unknown>) => api.post('/rooms/blockings', data),
};

// --- Timetable API ---
export const timetableApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/timetables', { params }),
  getById: (id: string) => api.get(`/timetables/${id}`),
  create: (data: Record<string, unknown>) => api.post('/timetables', data),
  generate: (id: string, data: Record<string, unknown>) =>
    api.post(`/timetables/${id}/generate`, data),
  updateSlot: (id: string, slotId: string, data: Record<string, unknown>) =>
    api.put(`/timetables/${id}/slots/${slotId}`, data),
  swapSlots: (id: string, data: { slotId1: string; slotId2: string }) =>
    api.post(`/timetables/${id}/slots/swap`, data),
  toggleLock: (id: string, slotId: string) =>
    api.patch(`/timetables/${id}/slots/${slotId}/lock`),
  detectConflicts: (id: string) => api.get(`/timetables/${id}/conflicts`),
  getSnapshots: (id: string) => api.get(`/timetables/${id}/snapshots`),
  createSnapshot: (id: string) => api.post(`/timetables/${id}/snapshots`),
  restoreSnapshot: (id: string, snapshotId: string) =>
    api.post(`/timetables/${id}/snapshots/${snapshotId}/restore`),
  updateStatus: (id: string, status: string) =>
    api.patch(`/timetables/${id}/status`, { status }),
  getByView: (view: 'faculty' | 'batch' | 'room', entityId: string, params?: Record<string, unknown>) =>
    api.get(`/timetables/view/${view}/${entityId}`, { params }),
  getStats: (id: string) => api.get(`/timetables/${id}/stats`),
};

// --- Approval API ---
export const approvalApi = {
  getFlows: (params?: Record<string, unknown>) => api.get('/approvals', { params }),
  createFlow: (data: Record<string, unknown>) => api.post('/approvals', data),
  takeAction: (id: string, data: Record<string, unknown>) =>
    api.post(`/approvals/${id}/action`, data),
  getPending: () => api.get('/approvals/pending'),
  getChangeRequests: (params?: Record<string, unknown>) =>
    api.get('/approvals/change-requests', { params }),
  createChangeRequest: (data: Record<string, unknown>) =>
    api.post('/approvals/change-requests', data),
};

// --- Substitution API ---
export const substitutionApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/substitutions', { params }),
  create: (data: Record<string, unknown>) => api.post('/substitutions', data),
  respond: (id: string, data: Record<string, unknown>) =>
    api.post(`/substitutions/${id}/respond`, data),
  getSuggestions: (slotId: string, date: string) =>
    api.get('/substitutions/suggestions', { params: { slotId, date } }),
};

// --- Exam API ---
export const examApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/exams', { params }),
  getById: (id: string) => api.get(`/exams/${id}`),
  create: (data: Record<string, unknown>) => api.post('/exams', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/exams/${id}`, data),
  delete: (id: string) => api.delete(`/exams/${id}`),
  autoGenerate: (id: string) => api.post(`/exams/${id}/auto-generate`),
  createSlot: (id: string, data: Record<string, unknown>) =>
    api.post(`/exams/${id}/slots`, data),
};

// --- Attendance API ---
export const attendanceApi = {
  mark: (data: Record<string, unknown>) => api.post('/attendance', data),
  getByRecord: (params: Record<string, unknown>) => api.get('/attendance', { params }),
  getStudentSummary: (studentId: string, params?: Record<string, unknown>) =>
    api.get(`/attendance/student/${studentId}`, { params }),
  getCourseSummary: (courseOfferingId: string) =>
    api.get(`/attendance/course/${courseOfferingId}`),
  getLowAttendance: (params?: Record<string, unknown>) =>
    api.get('/attendance/low', { params }),
};

// --- NEP API ---
export const nepApi = {
  getStudentCredits: (studentId: string) =>
    api.get(`/nep/credits/${studentId}`),
  getABCRecords: (studentId: string) =>
    api.get(`/nep/abc/${studentId}`),
  pushToABC: (studentId: string) =>
    api.post(`/nep/abc/${studentId}/push`),
  getSwayamCredits: (params?: Record<string, unknown>) =>
    api.get('/nep/swayam', { params }),
  createSwayamCredit: (data: Record<string, unknown>) =>
    api.post('/nep/swayam', data),
  getComplianceDashboard: () => api.get('/nep/compliance'),
  getNAACReport: () => api.get('/nep/naac-report'),
  verifyAPAAR: (apaarId: string) =>
    api.post('/nep/apaar/verify', { apaarId }),
};

// --- Report API ---
export const reportApi = {
  getDashboard: () => api.get('/reports/dashboard'),
  getFacultyWorkload: (params?: Record<string, unknown>) =>
    api.get('/reports/faculty-workload', { params }),
  getRoomUtilization: (params?: Record<string, unknown>) =>
    api.get('/reports/room-utilization', { params }),
  getAttendance: (params?: Record<string, unknown>) =>
    api.get('/reports/attendance', { params }),
  getTimetableQuality: (timetableId: string) =>
    api.get(`/reports/timetable-quality/${timetableId}`),
  getNEPCompliance: () => api.get('/reports/nep-compliance'),
  getAuditLogs: (params?: Record<string, unknown>) =>
    api.get('/reports/audit-logs', { params }),
};

// --- Export API ---
export const exportApi = {
  timetableExcel: (id: string) =>
    api.get(`/export/timetable/${id}/excel`, { responseType: 'blob' }),
  timetablePdf: (id: string) =>
    api.get(`/export/timetable/${id}/pdf`, { responseType: 'blob' }),
  timetableIcal: (id: string) =>
    api.get(`/export/timetable/${id}/ical`, { responseType: 'blob' }),
  attendanceExcel: (params: Record<string, unknown>) =>
    api.get('/export/attendance/excel', { params, responseType: 'blob' }),
};

// --- Communication API ---
export const communicationApi = {
  getNotifications: () => api.get('/communication/notifications'),
  markAsRead: (id: string) =>
    api.patch(`/communication/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/communication/notifications/read-all'),
  getAnnouncements: () => api.get('/communication/announcements'),
  createAnnouncement: (data: Record<string, unknown>) =>
    api.post('/communication/announcements', data),
};

// --- Dashboard API ---
export const dashboardApi = {
  getAdmin: () => api.get('/dashboard/admin'),
  getFaculty: () => api.get('/dashboard/faculty'),
  getStudent: () => api.get('/dashboard/student'),
};

// --- Tenant API ---
export const tenantApi = {
  getAll: () => api.get('/tenants'),
  getById: (id: string) => api.get(`/tenants/${id}`),
  create: (data: Record<string, unknown>) => api.post('/tenants', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/tenants/${id}`, data),
  getCampuses: (id: string) => api.get(`/tenants/${id}/campuses`),
  createCampus: (id: string, data: Record<string, unknown>) =>
    api.post(`/tenants/${id}/campuses`, data),
};
