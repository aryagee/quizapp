# 🎓 AI Quiz System - Redux Toolkit Integration Complete

A full-stack quiz management system with AI-powered features, built with Next.js, Express.js, and Redux Toolkit for seamless state management.

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (running locally or connection string)
- npm or yarn

### Installation

1. **Clone and Install Backend**

```powershell
cd backend
npm install
```

2. **Clone and Install Frontend**

```powershell
cd frontend
npm install
```

3. **Configure Environment Variables**

**Backend** (`backend/.env`):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-quiz-system
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES=30d
```

**Frontend** (`frontend/.env.local`):

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Running the Application

**Terminal 1 - Start Backend:**

```powershell
cd backend
npm start
# Server will run on http://localhost:5000
```

**Terminal 2 - Start Frontend:**

```powershell
cd frontend
npm run dev
# App will run on http://localhost:3000
```

## 📁 Project Structure

```
AI-Quiz-System/
├── backend/                    # Express.js backend
│   ├── config/
│   │   └── db.js              # Database configuration
│   ├── controllers/           # Route controllers
│   │   ├── userController.js
│   │   ├── classController.js
│   │   ├── quizController.js
│   │   └── submissionController.js
│   ├── models/                # MongoDB models
│   │   ├── user.js
│   │   ├── class.js
│   │   ├── quiz.js
│   │   ├── submission.js
│   │   └── violation.js
│   ├── routes/                # API routes
│   ├── middleware/            # Custom middleware
│   └── server.js              # Entry point
│
├── frontend/                  # Next.js frontend
│   ├── app/                   # Next.js 13+ app directory
│   │   ├── auth/             # Authentication pages
│   │   ├── student/          # Student dashboard
│   │   ├── teacher/          # Teacher dashboard
│   │   └── layout.tsx        # Root layout with Redux Provider
│   ├── lib/                  # Redux & utilities
│   │   ├── store.ts          # Redux store configuration
│   │   ├── hooks.ts          # Typed Redux hooks
│   │   ├── constants.ts      # App constants
│   │   ├── StoreProvider.tsx # Redux Provider wrapper
│   │   └── features/         # Redux features
│   │       ├── auth/         # Auth state slice
│   │       └── api/          # RTK Query API slices
│   └── components/           # Reusable components
│
├── INTEGRATION_SUMMARY.md    # ✅ Complete integration overview
├── REDUX_SETUP.md            # ✅ Redux setup documentation
└── TESTING_GUIDE.md          # ✅ Testing instructions
```

## 🔌 Redux Toolkit Integration

### State Management

- **Redux Toolkit** for centralized state management
- **RTK Query** for efficient API calls with automatic caching
- **TypeScript** support for type-safe development

### Features

✅ User authentication (login/register)  
✅ JWT token management  
✅ Automatic token injection in API requests  
✅ State persistence across page refreshes  
✅ Role-based access control (Teacher/Student)  
✅ Protected routes  
✅ Error handling and loading states  
✅ Optimistic UI updates

### Redux Slices

#### 1. Auth Slice (`authSlice.ts`)

Manages user authentication state:

- User information
- JWT token
- Login/logout actions
- State persistence

#### 2. API Slices (RTK Query)

- **Auth API**: Registration and login
- **Class API**: Class CRUD operations
- **Quiz API**: Quiz management
- **Submission API**: Quiz submissions and results

### Available Hooks

```tsx
// Authentication
import {
  useLoginMutation,
  useRegisterMutation,
} from "@/lib/features/api/authApiSlice";

// Classes
import {
  useGetClassesQuery,
  useCreateClassMutation,
  useJoinClassMutation,
} from "@/lib/features/api/classApiSlice";

// Quizzes
import {
  useGetQuizzesQuery,
  useCreateQuizMutation,
} from "@/lib/features/api/quizApiSlice";

// Submissions
import {
  useSubmitQuizMutation,
  useGetSubmissionQuery,
} from "@/lib/features/api/submissionApiSlice";

// Redux state
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
```

## 🎯 Key Features

### For Teachers

- 👤 Register and login as teacher
- 📚 Create and manage classes
- 📝 Create quizzes with multiple questions
- 📊 View student submissions and grades
- 🔍 Monitor quiz violations

### For Students

- 👤 Register and login as student
- 🎓 Join classes with class code
- ✍️ Attempt quizzes
- 📈 View quiz results
- ⏱️ Timed quiz sessions

### AI Features (Future Enhancement)

- 🤖 AI-generated quiz questions
- 📄 Quiz generation from documents
- 🔍 Intelligent violation detection

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Protected API routes
- Token expiration handling
- Secure CORS configuration

## 📝 Usage Examples

### Login Example

```tsx
'use client';
import { useLoginMutation } from '@/lib/features/api/authApiSlice';
import { useAppDispatch } from '@/lib/hooks';
import { setCredentials } from '@/lib/features/auth/authSlice';

export default function LoginPage() {
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();

  const handleLogin = async (email: string, password: string) => {
    try {
      const userData = await login({ email, password }).unwrap();
      dispatch(setCredentials({ user: userData, token: userData.token }));
      // Navigate to dashboard
    } catch (error) {
      // Handle error
    }
  };

  return (/* Your JSX */);
}
```

### Fetch Data Example

```tsx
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

### Protected Route Example

```tsx
import ProtectedRoute from "@/components/ProtectedRoute";

export default function TeacherDashboard() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]}>
      <div>Teacher Dashboard Content</div>
    </ProtectedRoute>
  );
}
```

## 🧪 Testing

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for detailed testing instructions.

Quick test:

1. Start backend and frontend
2. Navigate to `http://localhost:3000/auth/student-signup`
3. Register a new student
4. Verify automatic login and redirect
5. Check localStorage for token

## 📚 Documentation

- **[INTEGRATION_SUMMARY.md](./INTEGRATION_SUMMARY.md)** - Complete overview of the integration
- **[REDUX_SETUP.md](./REDUX_SETUP.md)** - Detailed Redux setup guide with examples
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Step-by-step testing instructions

## 🛠️ Tech Stack

### Frontend

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Redux Toolkit** - State management
- **RTK Query** - Data fetching
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

### Backend

- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **CORS** - Cross-origin requests

## 🔄 API Endpoints

| Method | Endpoint              | Description     | Auth Required |
| ------ | --------------------- | --------------- | ------------- |
| POST   | `/api/auth/register`  | Register user   | No            |
| POST   | `/api/auth/login`     | Login user      | No            |
| GET    | `/api/classes`        | Get all classes | Yes           |
| POST   | `/api/classes`        | Create class    | Yes (Teacher) |
| POST   | `/api/classes/join`   | Join class      | Yes (Student) |
| GET    | `/api/quiz/class/:id` | Get quizzes     | Yes           |
| POST   | `/api/quiz`           | Create quiz     | Yes (Teacher) |
| POST   | `/api/submission`     | Submit quiz     | Yes (Student) |

## 🐛 Debugging

### Redux DevTools

Install the Redux DevTools browser extension to inspect:

- State changes
- Action history
- API cache

### Common Issues

**Issue: CORS errors**

```javascript
// backend/server.js
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
```

**Issue: Token not sent**
Check RTK Query base query configuration in `apiSlice.ts`

**Issue: State not persisting**
Ensure `initializeAuth()` is called in `ProtectedRoute`

## 📈 Future Enhancements

- [ ] Refresh token implementation
- [ ] Email verification
- [ ] Password reset functionality
- [ ] Real-time quiz updates with WebSockets
- [ ] AI-powered quiz generation
- [ ] Advanced analytics dashboard
- [ ] Mobile app version
- [ ] Offline support
- [ ] Unit and integration tests

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Developer

Built with ❤️ using Redux Toolkit for seamless frontend-backend integration.

---

## 🎉 Ready to Go!

Your AI Quiz System is now fully integrated with Redux Toolkit!

- ✅ Frontend and backend connected
- ✅ Authentication working
- ✅ API calls optimized with caching
- ✅ State management implemented
- ✅ Type-safe development enabled

Start the servers and begin building amazing features! 🚀
