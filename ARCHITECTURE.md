# Redux Toolkit Integration Architecture

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Next.js)                       │
│                     http://localhost:3000                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │
        ┌─────────────────────┴─────────────────────┐
        │                                           │
        ▼                                           ▼
┌──────────────────┐                        ┌──────────────────┐
│   User Interface │                        │   Components     │
│  (Pages/Views)   │                        │  - ProtectedRoute│
│                  │                        │  - UserMenu      │
│  - Auth Pages    │                        │  - Forms         │
│  - Dashboards    │                        │                  │
└────────┬─────────┘                        └────────┬─────────┘
         │                                           │
         └───────────────────┬───────────────────────┘
                             │
                             ▼
                  ┌─────────────────────┐
                  │   Redux Hooks       │
                  │                     │
                  │  useAppDispatch()   │
                  │  useAppSelector()   │
                  │                     │
                  │  useLoginMutation() │
                  │  useGetClassesQuery()│
                  └──────────┬──────────┘
                             │
                             ▼
         ┌───────────────────────────────────────┐
         │         Redux Store (store.ts)         │
         │                                        │
         │  ┌─────────────────────────────────┐  │
         │  │    Auth Slice (authSlice.ts)    │  │
         │  │  - user                         │  │
         │  │  - token                        │  │
         │  │  - isAuthenticated              │  │
         │  │  - setCredentials()             │  │
         │  │  - logout()                     │  │
         │  └─────────────────────────────────┘  │
         │                                        │
         │  ┌─────────────────────────────────┐  │
         │  │   RTK Query API (apiSlice.ts)   │  │
         │  │                                 │  │
         │  │  ┌──────────────────────────┐  │  │
         │  │  │  authApiSlice.ts         │  │  │
         │  │  │  - register              │  │  │
         │  │  │  - login                 │  │  │
         │  │  └──────────────────────────┘  │  │
         │  │                                 │  │
         │  │  ┌──────────────────────────┐  │  │
         │  │  │  classApiSlice.ts        │  │  │
         │  │  │  - getClasses            │  │  │
         │  │  │  - createClass           │  │  │
         │  │  │  - joinClass             │  │  │
         │  │  └──────────────────────────┘  │  │
         │  │                                 │  │
         │  │  ┌──────────────────────────┐  │  │
         │  │  │  quizApiSlice.ts         │  │  │
         │  │  │  - getQuizzes            │  │  │
         │  │  │  - createQuiz            │  │  │
         │  │  └──────────────────────────┘  │  │
         │  │                                 │  │
         │  │  ┌──────────────────────────┐  │  │
         │  │  │  submissionApiSlice.ts   │  │  │
         │  │  │  - submitQuiz            │  │  │
         │  │  │  - getSubmission         │  │  │
         │  │  └──────────────────────────┘  │  │
         │  └─────────────────────────────────┘  │
         └────────────────┬──────────────────────┘
                          │
                          │ HTTP Requests
                          │ (with JWT token)
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (Express.js)                          │
│                   http://localhost:5000                          │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                   API Routes                            │    │
│  │                                                         │    │
│  │  POST   /api/auth/register    → userController         │    │
│  │  POST   /api/auth/login       → userController         │    │
│  │  GET    /api/classes          → classController        │    │
│  │  POST   /api/classes          → classController        │    │
│  │  POST   /api/classes/join     → classController        │    │
│  │  GET    /api/quiz/class/:id   → quizController         │    │
│  │  POST   /api/quiz             → quizController         │    │
│  │  POST   /api/submission       → submissionController   │    │
│  └────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                   Middleware                            │    │
│  │  - auth.js (JWT verification)                          │    │
│  │  - CORS                                                │    │
│  │  - JSON body parser                                    │    │
│  └────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                   Controllers                           │    │
│  │  - userController.js                                   │    │
│  │  - classController.js                                  │    │
│  │  - quizController.js                                   │    │
│  │  - submissionController.js                             │    │
│  └────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                   Mongoose Models                       │    │
│  │  - User                                                │    │
│  │  - Class                                               │    │
│  │  - Quiz                                                │    │
│  │  - Submission                                          │    │
│  │  - Violation                                           │    │
│  └────────────────────────────────────────────────────────┘    │
└───────────────────────────┬──────────────────────────────────────┘
                            │
                            ▼
                   ┌──────────────────┐
                   │     MongoDB      │
                   │                  │
                   │  - users         │
                   │  - classes       │
                   │  - quizzes       │
                   │  - submissions   │
                   │  - violations    │
                   └──────────────────┘
```

## 🔄 Authentication Flow

```
User                 Frontend              Redux Store          Backend           Database
 │                      │                      │                  │                 │
 │  1. Enter           │                      │                  │                 │
 │  credentials        │                      │                  │                 │
 ├──────────────────►  │                      │                  │                 │
 │                     │                      │                  │                 │
 │                     │  2. Dispatch         │                  │                 │
 │                     │  login()             │                  │                 │
 │                     ├─────────────────────►│                  │                 │
 │                     │                      │                  │                 │
 │                     │                      │  3. POST         │                 │
 │                     │                      │  /auth/login     │                 │
 │                     │                      ├─────────────────►│                 │
 │                     │                      │                  │                 │
 │                     │                      │                  │  4. Verify      │
 │                     │                      │                  │  credentials    │
 │                     │                      │                  ├────────────────►│
 │                     │                      │                  │                 │
 │                     │                      │                  │  5. Return      │
 │                     │                      │                  │  user data      │
 │                     │                      │                  │◄────────────────┤
 │                     │                      │                  │                 │
 │                     │                      │  6. Generate     │                 │
 │                     │                      │  JWT token       │                 │
 │                     │                      │◄─────────────────┤                 │
 │                     │                      │                  │                 │
 │                     │  7. Update state     │                  │                 │
 │                     │  setCredentials()    │                  │                 │
 │                     │◄─────────────────────┤                  │                 │
 │                     │                      │                  │                 │
 │  8. Redirect        │                      │                  │                 │
 │  to dashboard       │                      │                  │                 │
 │◄────────────────────┤                      │                  │                 │
 │                     │                      │                  │                 │
 │                     │  9. Store in         │                  │                 │
 │                     │  localStorage        │                  │                 │
 │                     │  - token             │                  │                 │
 │                     │  - user              │                  │                 │
```

## 🔐 Protected API Request Flow

```
Component            Redux Store           RTK Query          Backend
    │                    │                     │                 │
    │  1. Call hook      │                     │                 │
    │  useGetClasses()   │                     │                 │
    ├───────────────────►│                     │                 │
    │                    │                     │                 │
    │                    │  2. Check cache     │                 │
    │                    │  (if fresh, return) │                 │
    │                    ├────────────────────►│                 │
    │                    │                     │                 │
    │                    │                     │  3. GET /classes│
    │                    │                     │  + Bearer token │
    │                    │                     ├────────────────►│
    │                    │                     │                 │
    │                    │                     │  4. Verify JWT  │
    │                    │                     │                 │
    │                    │                     │  5. Return data │
    │                    │                     │◄────────────────┤
    │                    │                     │                 │
    │                    │  6. Update cache    │                 │
    │                    │◄────────────────────┤                 │
    │                    │                     │                 │
    │  7. Return data    │                     │                 │
    │◄───────────────────┤                     │                 │
    │                    │                     │                 │
    │  8. Render UI      │                     │                 │
```

## 📦 File Dependencies

```
app/layout.tsx
    └── lib/StoreProvider.tsx
            └── lib/store.ts
                    ├── lib/features/auth/authSlice.ts
                    └── lib/features/api/apiSlice.ts
                            ├── lib/features/api/authApiSlice.ts
                            ├── lib/features/api/classApiSlice.ts
                            ├── lib/features/api/quizApiSlice.ts
                            └── lib/features/api/submissionApiSlice.ts

app/auth/student-signin/page.jsx
    ├── lib/features/api/authApiSlice.ts (useLoginMutation)
    ├── lib/hooks.ts (useAppDispatch)
    └── lib/features/auth/authSlice.ts (setCredentials)

components/ProtectedRoute.tsx
    ├── lib/hooks.ts (useAppSelector)
    └── lib/features/auth/authSlice.ts (initializeAuth)
```

## 💾 State Structure

```javascript
Redux Store State:
{
  auth: {
    user: {
      _id: "123",
      name: "John Doe",
      email: "john@example.com",
      role: "student"
    },
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    isAuthenticated: true,
    loading: false
  },
  api: {
    queries: {
      'getClasses(undefined)': {
        status: 'fulfilled',
        data: [...],
        fulfilledTimeStamp: 1234567890
      },
      'getQuizzes("classId123")': {
        status: 'fulfilled',
        data: [...],
        fulfilledTimeStamp: 1234567890
      }
    },
    mutations: {
      'login(...)': {
        status: 'fulfilled',
        data: {...}
      }
    }
  }
}
```

## 🔑 Key Concepts

### 1. **Centralized State**

All app state in one Redux store, accessible from any component.

### 2. **Automatic Caching**

RTK Query caches API responses, reducing network requests.

### 3. **Type Safety**

TypeScript ensures correct data types throughout the app.

### 4. **Token Management**

JWT token automatically injected in all authenticated requests.

### 5. **Optimistic Updates**

UI can update before server confirms, then rollback if needed.

### 6. **State Persistence**

User session saved in localStorage, survives page refreshes.

## 🚀 Data Flow Summary

1. **User Action** → Component calls Redux hook
2. **Redux Hook** → Dispatches action or triggers API call
3. **RTK Query** → Checks cache, makes API request if needed
4. **API Request** → Sent to backend with JWT token
5. **Backend** → Validates token, processes request
6. **Database** → Returns data to backend
7. **Backend Response** → Returns data to frontend
8. **RTK Query** → Caches response, updates store
9. **Redux Store** → Notifies subscribed components
10. **Component** → Re-renders with new data

This architecture ensures:

- ✅ Efficient data fetching
- ✅ Consistent state management
- ✅ Secure authentication
- ✅ Scalable application structure
