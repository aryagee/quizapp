# Quick Start Guide - Testing Redux Integration

## Prerequisites

Make sure you have both backend and frontend running:

**Terminal 1 - Backend:**

```powershell
cd backend
npm start
```

**Terminal 2 - Frontend:**

```powershell
cd frontend
npm run dev
```

## Testing the Integration

### 1. Test Student Registration & Login

1. Open browser: `http://localhost:3000/auth/student-signup`
2. Fill in the registration form:
   - Name: Test Student
   - Email: student@test.com
   - Password: password123
   - Confirm Password: password123
3. Click "Create Student Account"
4. You should be automatically logged in and redirected to `/student`
5. Check browser DevTools > Application > Local Storage:
   - `token` should be stored
   - `user` should contain user data

### 2. Test Teacher Registration & Login

1. Open: `http://localhost:3000/auth/teacher-signup`
2. Fill in the form:
   - Name: Test Teacher
   - Email: teacher@test.com
   - Password: password123
   - Confirm Password: password123
3. Click "Create Teacher Account"
4. Should redirect to `/teacher`

### 3. Test Authentication State

1. After login, open Redux DevTools in browser (if installed)
2. Navigate to State > auth
3. You should see:

```json
{
  "user": {
    "_id": "...",
    "name": "Test Student",
    "email": "student@test.com",
    "role": "student"
  },
  "token": "eyJhbGc...",
  "isAuthenticated": true,
  "loading": false
}
```

### 4. Test API Calls with Redux

Create a test component in any page:

```tsx
"use client";
import { useGetClassesQuery } from "@/lib/features/api/classApiSlice";

export default function TestPage() {
  const { data: classes, isLoading, error } = useGetClassesQuery();

  if (isLoading) return <div>Loading classes...</div>;
  if (error) return <div>Error: {JSON.stringify(error)}</div>;

  return (
    <div>
      <h1>Classes ({classes?.length || 0})</h1>
      {classes?.map((cls) => (
        <div key={cls._id}>{cls.name}</div>
      ))}
    </div>
  );
}
```

### 5. Test Logout

1. Use the UserMenu component:

```tsx
import UserMenu from "@/components/UserMenu";

export default function DashboardPage() {
  return (
    <div>
      <UserMenu />
      {/* Your dashboard content */}
    </div>
  );
}
```

2. Click the Logout button
3. Should redirect to sign-in page
4. Check localStorage - token and user should be removed

### 6. Test Protected Routes

Wrap any page with ProtectedRoute:

```tsx
import ProtectedRoute from "@/components/ProtectedRoute";

export default function TeacherDashboard() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]}>
      <div>
        <h1>Teacher Dashboard</h1>
        <p>Only teachers can see this!</p>
      </div>
    </ProtectedRoute>
  );
}
```

Try accessing as a student - should redirect to sign-in.

## Debugging Tips

### Check Redux State

Install Redux DevTools Extension:

- Chrome: Redux DevTools
- Firefox: Redux DevTools

### Check Network Requests

1. Open Browser DevTools > Network tab
2. Filter by "Fetch/XHR"
3. Login or make an API call
4. Check request headers - should include `Authorization: Bearer <token>`

### Common Issues

**Issue: "Cannot read property 'token' of undefined"**

- Solution: Make sure StoreProvider wraps your app in `layout.tsx`

**Issue: API calls return 401 Unauthorized**

- Check if token is being sent in headers
- Verify backend is receiving the token
- Check token expiration

**Issue: State not persisting on page refresh**

- Ensure `initializeAuth()` is called in ProtectedRoute
- Check localStorage for token and user

**Issue: TypeScript errors**

```powershell
# Run in frontend directory
npm run build
```

### Monitor API Calls

RTK Query provides built-in logging. Check console for:

- ✅ Successful requests (green)
- ❌ Failed requests (red)
- 🔄 Loading states
- 💾 Cached responses

## Example: Full Authentication Flow

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLoginMutation } from "@/lib/features/api/authApiSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { setCredentials, logout } from "@/lib/features/auth/authSlice";

export default function AuthExample() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [login, { isLoading, error }] = useLoginMutation();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const userData = await login({ email, password }).unwrap();
      dispatch(
        setCredentials({
          user: userData,
          token: userData.token,
        })
      );
      router.push(userData.role === "teacher" ? "/teacher" : "/student");
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    router.push("/auth/sign-in");
  };

  if (isAuthenticated) {
    return (
      <div>
        <p>Welcome, {user?.name}!</p>
        <button onClick={handleLogout}>Logout</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      <button type="submit" disabled={isLoading}>
        {isLoading ? "Logging in..." : "Login"}
      </button>
      {error && <p>Error: {JSON.stringify(error)}</p>}
    </form>
  );
}
```

## Next Steps

Once basic authentication works:

1. Test creating a class (teacher)
2. Test joining a class (student)
3. Test creating a quiz
4. Test submitting a quiz
5. Test viewing submissions

All of these use the Redux API slices already created!
