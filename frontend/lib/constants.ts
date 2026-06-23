// API Base URL
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const normalizedApiUrl = rawApiUrl.replace(/\/+$/, "");

export const API_BASE_URL = normalizedApiUrl.endsWith("/api")
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;

// User Roles
export const USER_ROLES = {
  TEACHER: "teacher",
  STUDENT: "student",
} as const;

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN: "token",
  USER: "user",
} as const;

// Route Paths
export const ROUTES = {
  HOME: "/",
  SIGN_IN: "/auth/sign-in",
  STUDENT_SIGNIN: "/auth/student-signin",
  STUDENT_SIGNUP: "/auth/student-signup",
  TEACHER_SIGNIN: "/auth/teacher-signin",
  TEACHER_SIGNUP: "/auth/teacher-signup",
  STUDENT_DASHBOARD: "/student",
  TEACHER_DASHBOARD: "/teacher",
  CREATE_CLASS: "/teacher/create-class",
  MANAGE_CLASS: "/teacher/manage-class",
  CREATE_QUIZ: "/teacher/manage-class/create-quiz",
  QUIZ_ATTEMPT: "/student/quiz-attempt",
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
  },
  CLASSES: {
    BASE: "/classes",
    BY_ID: (id: string) => `/classes/${id}`,
    JOIN: "/classes/join",
  },
  QUIZ: {
    BASE: "/quiz",
    BY_ID: (id: string) => `/quiz/${id}`,
    BY_CLASS: (classId: string) => `/quiz/class/${classId}`,
  },
  SUBMISSION: {
    BASE: "/submission",
    BY_QUIZ: (quizId: string) => `/submission/quiz/${quizId}`,
    ALL_BY_QUIZ: (quizId: string) => `/submission/quiz/${quizId}/all`,
    VIOLATION: "/submission/violation",
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  GENERIC: "Something went wrong. Please try again.",
  NETWORK: "Network error. Please check your connection.",
  UNAUTHORIZED: "You are not authorized to perform this action.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  PASSWORD_MISMATCH: "Passwords do not match.",
  REQUIRED_FIELDS: "Please fill in all required fields.",
  TOKEN_EXPIRED: "Your session has expired. Please login again.",
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  REGISTER: "Registration successful!",
  LOGIN: "Login successful!",
  LOGOUT: "Logged out successfully.",
  CLASS_CREATED: "Class created successfully!",
  CLASS_JOINED: "Joined class successfully!",
  QUIZ_CREATED: "Quiz created successfully!",
  QUIZ_SUBMITTED: "Quiz submitted successfully!",
} as const;

// Validation Rules
export const VALIDATION = {
  EMAIL: {
    PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    MESSAGE: "Please enter a valid email address",
  },
  PASSWORD: {
    MIN_LENGTH: 6,
    MESSAGE: "Password must be at least 6 characters",
  },
  NAME: {
    MIN_LENGTH: 2,
    MESSAGE: "Name must be at least 2 characters",
  },
} as const;

// Quiz Settings
export const QUIZ_SETTINGS = {
  MIN_DURATION: 5, // minutes
  MAX_DURATION: 180, // minutes
  MIN_QUESTIONS: 1,
  MAX_QUESTIONS: 100,
  MIN_OPTIONS: 2,
  MAX_OPTIONS: 6,
} as const;

// Violation Types
export const VIOLATION_TYPES = {
  TAB_SWITCH: "tab_switch",
  COPY_PASTE: "copy_paste",
  FULL_SCREEN_EXIT: "full_screen_exit",
  SUSPICIOUS_ACTIVITY: "suspicious_activity",
} as const;

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];
export type ViolationType =
  (typeof VIOLATION_TYPES)[keyof typeof VIOLATION_TYPES];
