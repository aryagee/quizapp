# Redux Toolkit Quick Reference Card

## 🎯 Most Common Tasks

### 1. Login User

```tsx
import { useLoginMutation } from "@/lib/features/api/authApiSlice";
import { useAppDispatch } from "@/lib/hooks";
import { setCredentials } from "@/lib/features/auth/authSlice";

const [login, { isLoading }] = useLoginMutation();
const dispatch = useAppDispatch();

const handleLogin = async () => {
  const data = await login({ email, password }).unwrap();
  dispatch(setCredentials({ user: data, token: data.token }));
};
```

### 2. Logout User

```tsx
import { useAppDispatch } from "@/lib/hooks";
import { logout } from "@/lib/features/auth/authSlice";

const dispatch = useAppDispatch();
dispatch(logout());
```

### 3. Get Current User

```tsx
import { useAppSelector } from "@/lib/hooks";

const { user, isAuthenticated } = useAppSelector((state) => state.auth);
```

### 4. Fetch Data

```tsx
import { useGetClassesQuery } from "@/lib/features/api/classApiSlice";

const { data, isLoading, error } = useGetClassesQuery();
```

### 5. Create Data

```tsx
import { useCreateClassMutation } from "@/lib/features/api/classApiSlice";

const [createClass, { isLoading }] = useCreateClassMutation();
await createClass({ name, description }).unwrap();
```

### 6. Protect Route

```tsx
import ProtectedRoute from "@/components/ProtectedRoute";

<ProtectedRoute allowedRoles={["teacher"]}>
  <YourComponent />
</ProtectedRoute>;
```

## 📚 All Available Hooks

### Auth Hooks

```tsx
import {
  useLoginMutation,
  useRegisterMutation,
} from "@/lib/features/api/authApiSlice";
```

### Class Hooks

```tsx
import {
  useGetClassesQuery,
  useGetClassByIdQuery,
  useCreateClassMutation,
  useJoinClassMutation,
} from "@/lib/features/api/classApiSlice";
```

### Quiz Hooks

```tsx
import {
  useGetQuizzesQuery,
  useGetQuizByIdQuery,
  useCreateQuizMutation,
} from "@/lib/features/api/quizApiSlice";
```

### Submission Hooks

```tsx
import {
  useSubmitQuizMutation,
  useGetSubmissionQuery,
  useGetAllSubmissionsQuery,
  useReportViolationMutation,
} from "@/lib/features/api/submissionApiSlice";
```

### Redux Hooks

```tsx
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
```

## 🔧 Common Patterns

### Pattern: Loading State

```tsx
const { data, isLoading, error } = useGetClassesQuery();

if (isLoading) return <Spinner />;
if (error) return <Error message={error} />;
return <ClassList classes={data} />;
```

### Pattern: Form Submission

```tsx
const [create, { isLoading }] = useCreateClassMutation();

const handleSubmit = async (e) => {
  e.preventDefault();
  try {
    await create(formData).unwrap();
    // Success
  } catch (err) {
    // Error
  }
};
```

### Pattern: Conditional Rendering

```tsx
const { user } = useAppSelector((state) => state.auth);

{
  user?.role === "teacher" && <TeacherFeatures />;
}
{
  user?.role === "student" && <StudentFeatures />;
}
```

### Pattern: Refetch Data

```tsx
const { data, refetch } = useGetClassesQuery();

<button onClick={() => refetch()}>Refresh</button>;
```

## 🎨 Component Templates

### Login Component

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLoginMutation } from "@/lib/features/api/authApiSlice";
import { useAppDispatch } from "@/lib/hooks";
import { setCredentials } from "@/lib/features/auth/authSlice";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await login({ email, password }).unwrap();
      dispatch(setCredentials({ user: data, token: data.token }));
      router.push("/dashboard");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <input value={password} onChange={(e) => setPassword(e.target.value)} />
      <button disabled={isLoading}>{isLoading ? "Loading..." : "Login"}</button>
    </form>
  );
}
```

### Data List Component

```tsx
"use client";
import { useGetClassesQuery } from "@/lib/features/api/classApiSlice";

export default function ClassList() {
  const { data: classes, isLoading, error } = useGetClassesQuery();

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading classes</div>;

  return (
    <div>
      {classes?.map((cls) => (
        <div key={cls._id}>{cls.name}</div>
      ))}
    </div>
  );
}
```

### Protected Page

```tsx
import ProtectedRoute from "@/components/ProtectedRoute";

export default function TeacherDashboard() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]}>
      <div>
        <h1>Teacher Dashboard</h1>
        {/* Your content */}
      </div>
    </ProtectedRoute>
  );
}
```

## 🔍 Debugging Tips

### View Redux State

```tsx
const state = useAppSelector((state) => state);
console.log("Full Redux State:", state);
```

### View Auth State

```tsx
const auth = useAppSelector((state) => state.auth);
console.log("Auth State:", auth);
```

### Check Token

```tsx
const token = useAppSelector((state) => state.auth.token);
console.log("Token:", token);
```

### Monitor API Calls

Open Redux DevTools → Network tab to see all API requests

## ⚠️ Common Mistakes to Avoid

### ❌ Don't: Call hooks conditionally

```tsx
if (condition) {
  const { data } = useGetClassesQuery(); // Wrong!
}
```

### ✅ Do: Always call hooks at top level

```tsx
const { data } = useGetClassesQuery();
if (condition) {
  // Use data here
}
```

### ❌ Don't: Forget to unwrap

```tsx
const data = await create(formData); // Returns promise object
```

### ✅ Do: Use unwrap for direct data

```tsx
const data = await create(formData).unwrap(); // Returns actual data
```

### ❌ Don't: Mutate state directly

```tsx
state.user.name = "New Name"; // Wrong!
```

### ✅ Do: Dispatch actions

```tsx
dispatch(updateUser({ name: "New Name" }));
```

## 📝 Utility Functions

```tsx
import {
  isValidEmail,
  isValidPassword,
  formatDate,
  formatDateTime,
  calculatePercentage,
  getGrade,
  isQuizActive,
  formatTime,
  copyToClipboard,
} from "@/lib/utils";
```

## 🔐 Constants

```tsx
import {
  USER_ROLES,
  ROUTES,
  API_ENDPOINTS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} from "@/lib/constants";
```

## 📊 TypeScript Types

```tsx
// User type
interface User {
  _id: string;
  name: string;
  email: string;
  role: "teacher" | "student";
}

// Auth state
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
}
```

## 🚀 Quick Commands

### Start Development

```powershell
# Terminal 1
cd backend
npm start

# Terminal 2
cd frontend
npm run dev
```

### Install New Package

```powershell
cd frontend
npm install package-name
```

### Check for Errors

```powershell
cd frontend
npm run build
```

## 📱 Testing Checklist

- [ ] Login works
- [ ] Logout works
- [ ] Token stored in localStorage
- [ ] Protected routes redirect when not authenticated
- [ ] API calls include authorization header
- [ ] Loading states show
- [ ] Error messages display
- [ ] Data caches properly

## 🎓 Learn More

- **REDUX_SETUP.md** - Complete setup guide
- **TESTING_GUIDE.md** - Testing instructions
- **ARCHITECTURE.md** - System architecture
- **Redux Toolkit Docs** - https://redux-toolkit.js.org/

---

## 💡 Pro Tips

1. **Use Redux DevTools** - Install browser extension for debugging
2. **Check Network Tab** - Verify API requests are correct
3. **Use TypeScript** - Catch errors early with type checking
4. **Cache Strategically** - RTK Query handles this automatically
5. **Handle Errors** - Always use try-catch with mutations
6. **Test Protected Routes** - Ensure auth is working correctly
7. **Clear Cache** - Refresh browser if seeing stale data
8. **Read Error Messages** - Redux provides helpful error info

Keep this reference handy while developing! 🚀
