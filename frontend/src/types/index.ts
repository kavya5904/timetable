export type Role = 'SUPER_ADMIN' | 'INSTITUTION_ADMIN' | 'CAMPUS_ADMIN' | 'HOD' | 'TIMETABLE_COORDINATOR' | 'FACULTY' | 'STUDENT' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: Role;
  tenantId: string;
  campusId?: string;
  departmentId?: string;
  twoFactorEnabled: boolean;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  type: 'UNIVERSITY' | 'AUTONOMOUS_COLLEGE' | 'AFFILIATED_COLLEGE' | 'DEEMED_UNIVERSITY';
  subscriptionTier: 'STARTER' | 'STANDARD' | 'PROFESSIONAL' | 'UNIVERSITY';
  isActive: boolean;
  settings: Record<string, unknown>;
}

export interface Campus {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  tenantId: string;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  tenantId: string;
}

export interface Semester {
  id: string;
  name: string;
  number: number;
  startDate: string;
  endDate: string;
  academicYearId: string;
  isCurrent: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  hodId?: string;
  campusId: string;
  tenantId: string;
  isActive: boolean;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  campusId: string;
}

export interface Period {
  id: string;
  number: number;
  startTime: string;
  endTime: string;
  type: 'THEORY' | 'LAB' | 'TUTORIAL' | 'BREAK' | 'LUNCH';
  shiftId: string;
}

export interface Program {
  id: string;
  name: string;
  code: string;
  type: 'UG' | 'PG' | 'DIPLOMA' | 'CERTIFICATE' | 'PHD';
  duration: number;
  totalCredits: number;
  departmentId: string;
  isNEPCompliant: boolean;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  credits: number;
  type: 'CORE' | 'DSE' | 'GE' | 'VAC' | 'SEC' | 'AEC' | 'MDC' | 'OJT' | 'FP' | 'RESEARCH';
  category: 'MAJOR' | 'MINOR' | 'MULTIDISCIPLINARY' | 'ABILITY_ENHANCEMENT' | 'SKILL_ENHANCEMENT' | 'VALUE_ADDED';
  lectureHours: number;
  tutorialHours: number;
  practicalHours: number;
  departmentId: string;
}

export interface CourseOffering {
  id: string;
  courseId: string;
  semesterId: string;
  facultyId: string;
  programId: string;
  maxStudents: number;
  course?: Course;
  faculty?: Faculty;
}

export interface Faculty {
  id: string;
  employeeId: string;
  userId: string;
  departmentId: string;
  designation: string;
  specialization?: string;
  maxWeeklyHours: number;
  isActive: boolean;
  user?: User;
  department?: Department;
}

export interface FacultyAvailability {
  id: string;
  facultyId: string;
  dayOfWeek: number;
  periodId: string;
  isAvailable: boolean;
  reason?: string;
}

export interface Student {
  id: string;
  rollNumber: string;
  userId: string;
  programId: string;
  batchId: string;
  currentSemester: number;
  admissionYear: number;
  apaarId?: string;
  abcId?: string;
  user?: User;
  program?: Program;
}

export interface Batch {
  id: string;
  name: string;
  code: string;
  programId: string;
  semester: number;
  strength: number;
  departmentId: string;
  program?: Program;
}

export interface Room {
  id: string;
  name: string;
  code: string;
  type: 'CLASSROOM' | 'LAB' | 'SEMINAR_HALL' | 'AUDITORIUM' | 'WORKSHOP';
  capacity: number;
  floor: number;
  building: string;
  campusId: string;
  isActive: boolean;
  facilities: string[];
}

export interface Timetable {
  id: string;
  name: string;
  semesterId: string;
  campusId: string;
  departmentId?: string;
  status: 'DRAFT' | 'GENERATING' | 'GENERATED' | 'UNDER_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
  version: number;
  generationType?: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  slots?: TimetableSlot[];
}

export interface TimetableSlot {
  id: string;
  timetableId: string;
  dayOfWeek: number;
  periodId: string;
  courseOfferingId: string;
  roomId: string;
  batchId: string;
  facultyId: string;
  type: 'THEORY' | 'LAB' | 'TUTORIAL';
  isLocked: boolean;
  courseOffering?: CourseOffering;
  room?: Room;
  batch?: Batch;
  faculty?: Faculty;
  period?: Period;
}

export interface Conflict {
  id: string;
  timetableId: string;
  type: 'FACULTY_CLASH' | 'ROOM_CLASH' | 'BATCH_CLASH' | 'CAPACITY_EXCEEDED' | 'FACULTY_OVERLOAD';
  severity: 'ERROR' | 'WARNING';
  description: string;
  slotIds: string[];
}

export interface ApprovalFlow {
  id: string;
  timetableId: string;
  stage: number;
  totalStages: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
  currentApproverId: string;
  actions: ApprovalAction[];
}

export interface ApprovalAction {
  id: string;
  approvalFlowId: string;
  userId: string;
  action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES';
  comments?: string;
  createdAt: string;
}

export interface Substitution {
  id: string;
  originalFacultyId: string;
  substituteFacultyId?: string;
  slotId: string;
  date: string;
  reason: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED';
}

export interface ExamSchedule {
  id: string;
  name: string;
  type: 'MID_SEM' | 'END_SEM' | 'SUPPLEMENTARY' | 'PRACTICAL';
  semesterId: string;
  startDate: string;
  endDate: string;
  status: string;
  slots: ExamSlot[];
}

export interface ExamSlot {
  id: string;
  examScheduleId: string;
  courseId: string;
  date: string;
  startTime: string;
  endTime: string;
  roomIds: string[];
}

export interface AttendanceRecord {
  id: string;
  slotId: string;
  date: string;
  entries: AttendanceEntry[];
}

export interface AttendanceEntry {
  id: string;
  studentId: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'ON_DUTY';
  student?: Student;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  data?: Record<string, unknown>;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type: 'GENERAL' | 'TIMETABLE' | 'EXAM' | 'EMERGENCY';
  targetRoles: Role[];
  createdById: string;
  createdAt: string;
}

export interface DashboardStats {
  totalDepartments: number;
  totalFaculty: number;
  totalStudents: number;
  totalRooms: number;
  totalCourses: number;
  activeTimetables: number;
  pendingApprovals: number;
  todaySubstitutions: number;
  roomUtilization: number;
  averageAttendance: number;
}

// API response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface LoginRequest {
  email: string;
  password: string;
  tenantSlug?: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  requiresTwoFactor?: boolean;
}

export interface TimetableGenerateRequest {
  semesterId: string;
  departmentId?: string;
  generationType: 'CSP' | 'GENETIC' | 'SIMULATED_ANNEALING' | 'HYBRID' | 'MANUAL';
  constraints?: Record<string, unknown>;
}

export type SelectOption = {
  value: string;
  label: string;
};
