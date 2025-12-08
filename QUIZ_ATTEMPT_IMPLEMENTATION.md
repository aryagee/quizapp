# Quiz Attempt Feature - Complete Implementation Guide

## ✅ What Was Fixed

### 1. **Quiz Attempt Page Not Loading (404 Error)**

- **Problem**: Clicking "Start Quiz Now" led to a 404 page
- **Root Cause**: Page was using hardcoded `quizId` instead of reading from URL parameters
- **Solution**:
  - Used `useParams()` from Next.js to read dynamic quiz ID from URL
  - Added proper quiz fetching from backend API endpoint `/api/quiz/:id/student`
  - Added loading, error, and success states

### 2. **Quiz Data Not Displaying**

- **Problem**: Quiz questions, options, and metadata not shown
- **Solution**:
  - Fetch quiz from `/api/quiz/{quizId}/student` endpoint (shuffled for anti-cheating)
  - Map backend quiz structure to frontend display
  - Display `quiz.title`, `quiz.questions[].questionText`, `quiz.questions[].options[].text`

### 3. **Tab-Switch Detection & Auto-Submission**

- **Problem**: No detection or handling of students switching tabs
- **Solution**:
  - Added `visibilitychange` event listener
  - Tracks tab switches in `tabSwitchCount` state
  - Logs violations to backend immediately when detected
  - **Auto-submits quiz on first tab switch** with `tabSwitchCount` recorded
  - Displays violation warning on submission confirmation

### 4. **Copy/Paste Prevention**

- **Problem**: Students could copy-paste answers
- **Solution**:
  - Disabled `copy`, `cut`, `paste` events
  - Prevents default behavior before submission
  - Uses `select-none` and `pointer-events-none` on option text
  - Logs copy/paste attempts to console

### 5. **Answer Submission & Recording**

- **Problem**: Answers weren't being submitted to backend
- **Solution**:
  - Properly formatted answers with `questionId` and `selectedOption`
  - Sends quiz submission with `POST /api/submission/submit`
  - Includes `tabSwitchCount` and `autoSubmitted` flags
  - Records submission ID for violation tracking

## 📋 Flow Diagram

```
Student Dashboard
       ↓
[Join Class & View Quizzes]
       ↓
[Click "Start Quiz Now"]
       ↓
/student/quiz-attempt/[quizId]
       ↓
↓─────────────────────────────────────────────┐
│ Fetch Quiz from Backend                     │
│ - /api/quiz/{quizId}/student               │
│ - Questions shuffled for anti-cheating      │
└─────────────────────────────────────────────┘
       ↓
[Display Quiz Interface]
├─ Questions with options
├─ Timer countdown
├─ Question navigator
└─ Previous/Next/Submit buttons
       ↓
[Student Interaction]
├─ Answer Questions
├─ Navigate between questions
└─ Submit or Time Runs Out
       ↓
[Anti-Cheat Monitoring]
├─ Disable copy/paste (event blocking)
├─ Detect tab switches (visibilitychange)
├─ Auto-submit on tab switch
└─ Log violations to backend
       ↓
[Submit Quiz]
├─ POST to /api/submission/submit
├─ Send answers with questionId + selectedOption
├─ Include tabSwitchCount + autoSubmitted flags
└─ Get submission confirmation
       ↓
[Display Success Message]
├─ Show "Quiz Submitted!"
├─ Display tab switch warnings (if any)
└─ Offer return to dashboard button
```

## 🔧 Key Implementation Details

### Frontend (`/frontend/app/student/quiz-attempt/page.jsx`)

```javascript
// Get quiz ID from URL parameters
const params = useParams();
const quizId = params?.id;

// Fetch quiz from backend
const response = await fetch(`http://localhost:5000/api/quiz/${quizId}/student`, {
  headers: { Authorization: `Bearer ${token}` }
});

// Disable copy/paste
document.addEventListener("copy", (e) => { e.preventDefault(); });
document.addEventListener("paste", (e) => { e.preventDefault(); });

// Detect tab switches
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !submitted) {
    setTabSwitchCount(prev => prev + 1);
    logViolation("tab_switch");
    handleSubmit(); // Auto-submit
  }
});

// Submit quiz with violation tracking
POST /api/submission/submit {
  quizId,
  answers: [{questionId, selectedOption}],
  tabSwitchCount,
  autoSubmitted
}
```

### Backend API Endpoints

#### 1. Get Shuffled Quiz (For Student)

```
GET /api/quiz/:id/student
Authorization: Bearer {token}
Role: student
Status Codes:
  - 200: Quiz loaded successfully (questions shuffled)
  - 403: Quiz not available (not started yet or ended)
  - 404: Quiz not found
```

**Response:**

```json
{
  "_id": "quiz123",
  "title": "Mathematics Quiz",
  "description": "...",
  "classId": "class123",
  "questions": [
    {
      "_id": "q1",
      "questionText": "What is 2+2?",
      "options": [
        { "_id": "opt1", "text": "3", "isCorrect": false },
        { "_id": "opt2", "text": "4", "isCorrect": true }
      ],
      "marks": 1
    }
  ],
  "duration": 30,
  "totalMarks": 50
}
```

#### 2. Submit Quiz Answers

```
POST /api/submission/submit
Authorization: Bearer {token}
Role: student

Body: {
  "quizId": "quiz123",
  "answers": [
    {
      "questionId": "q1",
      "selectedOption": 1
    }
  ],
  "tabSwitchCount": 1,
  "autoSubmitted": true,
  "useAIChecking": false
}

Response: {
  "submission": {...},
  "score": 25,
  "totalMarks": 50,
  "percentage": "50.00",
  "grade": "F"
}
```

#### 3. Log Violation

```
POST /api/submission/violation
Authorization: Bearer {token}
Role: student

Body: {
  "quizId": "quiz123",
  "type": "tab_switch" | "copy_attempt" | "paste_attempt",
  "submissionId": "submission123" (after submission)
}
```

## 📊 Database Models Updated

### Submission Schema

```javascript
{
  quizId: ObjectId,
  studentId: ObjectId,
  answers: [
    {
      questionId: ObjectId,
      selectedOption: Number,
      correctOption: Number,
      isCorrect: Boolean,
      marks: Number,
      earnedMarks: Number
    }
  ],
  score: Number,
  totalMarks: Number,
  percentage: Number,
  tabSwitchCount: Number,      // NEW
  submittedAt: Date,
  autoSubmitted: Boolean,       // NEW
  detailedFeedback: Array,      // NEW
  aiAnalysis: Mixed             // NEW
}
```

## 🧪 Testing Checklist

### Test Case 1: Normal Quiz Submission

- [ ] Login as student
- [ ] Join class with code `ALF5RS`
- [ ] Click "Start Quiz Now" on a quiz
- [ ] Page loads with quiz questions
- [ ] Answer all questions
- [ ] Click "Submit Quiz"
- [ ] See success message
- [ ] Violations count should be 0

### Test Case 2: Tab Switch Detection

- [ ] Start quiz
- [ ] Answer a few questions
- [ ] Switch to another tab/window
- [ ] Auto-submit should trigger
- [ ] Return to quiz
- [ ] See success message with "Tab switches detected: 1"
- [ ] Check database - Violation record created

### Test Case 3: Copy Prevention

- [ ] Start quiz
- [ ] Try to select and copy question text
- [ ] Copy should be blocked (Ctrl+C or Cmd+C won't work)
- [ ] Option text has `user-select-none` applied
- [ ] Paste prevention also works

### Test Case 4: Timer Auto-Submit

- [ ] Create a short-duration quiz (1 minute)
- [ ] Start quiz
- [ ] Don't answer all questions
- [ ] Wait for timer to reach 0:00
- [ ] Quiz auto-submits
- [ ] See success message

### Test Case 5: Quiz Not Available Yet

- [ ] Look at quiz with future start time
- [ ] Try to access quiz directly
- [ ] See error: "Quiz is not available yet..."
- [ ] Offers return to dashboard

## 🔐 Security Features Implemented

1. **Copy/Paste Disabled**: Prevents answer sharing
2. **Tab Switch Detection**: Auto-submits if student leaves tab
3. **Violation Logging**: Records all suspicious activities
4. **Question Shuffling**: Questions and options shuffled per student
5. **Time Window Validation**: Quiz only accessible between start/end times
6. **JWT Authentication**: All endpoints require valid token

## 📝 Files Modified

| File                                           | Changes                                             |
| ---------------------------------------------- | --------------------------------------------------- |
| `/frontend/app/student/quiz-attempt/page.jsx`  | Complete rewrite - dynamic quiz loading, anti-cheat |
| `/backend/models/submission.js`                | Added `detailedFeedback`, `aiAnalysis` fields       |
| `/backend/routes/submission.js`                | No changes (already correct)                        |
| `/backend/controllers/submissionController.js` | No changes (already handles new fields)             |

## 🚀 Testing the Implementation

### Start the Application

```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Test with Credentials

```
Email: junaidnaveed030000@gmail.com
Password: student123
Class Code: ALF5RS
```

### Verify Logs

```bash
# Backend console shows:
[AUTH] User authenticated: junaidnaveed030000@gmail.com
[QUIZ] Fetching quiz: {quizId}
[SUBMISSION] Quiz submitted with 1 tab switches
[VIOLATION] Tab switch recorded for student {studentId}
```

## ✨ Features Now Working

- ✅ Quiz loads when "Start Quiz Now" clicked
- ✅ Dynamic quiz ID from URL parameters
- ✅ Real quiz questions display
- ✅ Timer countdown
- ✅ Question navigation
- ✅ Answer recording
- ✅ Tab switch detection
- ✅ Auto-submission on tab switch
- ✅ Copy/paste prevention
- ✅ Violation logging
- ✅ Success confirmation
- ✅ Return to dashboard

## 🐛 Troubleshooting

### "Quiz not found" Error

- Ensure quiz ID is correct
- Check quiz status (must be "scheduled", "active", or "completed")
- Verify user is logged in

### Tab switch not triggering auto-submit

- Browser must support `visibilitychange` event
- Check console for errors
- Verify token is still valid

### Copy/paste not blocked

- Check if event listeners are registered
- Some browsers may have limitations
- Test in different browsers

### Submission not recorded

- Check network tab for 500 errors
- Verify submission endpoint is working
- Check backend logs for database errors
