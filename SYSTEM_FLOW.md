# Complete System Flow - AI Quiz Application

## Overview

Fully integrated frontend-backend system for AI-powered quiz generation, submission, and grading.

---

## 🎓 USER FLOWS

### TEACHER FLOW

```
1. Teacher Signs Up/In
   ↓
2. Creates Class
   - Gets unique class code (6-char alphanumeric)
   - Displays code for students to join
   ↓
3. Views Dashboard
   - See all created classes
   - Stats: Students enrolled, quizzes created
   ↓
4. Manage Class
   - See enrolled students
   - Create quizzes
   - View submissions
   ↓
5. Create Quiz
   - Option A: Manual Entry
     * Add questions one by one
     * Set correct answer for each
   - Option B: AI Generation
     * Upload PDF/DOC file
     * AI generates 10 questions (or mock if API down)
     * Edit and refine questions
   ↓
6. Set Quiz Timing
   - Title, description
   - Duration (minutes)
   - Start date/time
   - End date/time
   ↓
7. Save & Schedule
   - Quiz stored in MongoDB
   - Status: "scheduled"
   - Available to students within time window
   ↓
8. View Results
   - See student submissions
   - View scores, answers, explanations
   - Check violation logs
```

### STUDENT FLOW

```
1. Student Signs Up/In
   ↓
2. Dashboard
   - See "Join Class" button
   ↓
3. Join Class
   - Enter 6-character class code
   - System verifies code exists
   - Added to class student list
   ↓
4. View Available Quizzes
   - Quizzes in classes they joined
   - Status badges:
     * "Coming Soon" (shows countdown)
     * "Active Now" (clickable, shows "Start Quiz Now")
     * "Completed" (grayed out)
   ↓
5. Start Quiz
   - Click "Start Quiz Now" (only during active window)
   - Redirected to /student/quiz-attempt/[quizId]
   - Questions fetched and shuffled (deterministic per student)
   - Timer starts (duration × 60 seconds)
   ↓
6. Take Quiz
   - See question text
   - Select one of 4 options
   - Navigate: Previous / Next
   - Question navigator sidebar shows:
     * Current question (blue)
     * Answered questions (green)
     * Unanswered questions (gray)
   ↓
7. Tab Switch Detection
   - If student switches tabs: violation logged
   - Toast warning shown
   - Counter increments
   - System continues (doesn't block)
   ↓
8. Time Management
   - Real-time countdown timer
   - Warning at 1 minute remaining
   - Auto-submit when time = 0
   - Or manual submit before expiry
   ↓
9. Submit Quiz
   - Manual: Click "Submit Quiz" button
   - Auto: Triggered when timer reaches 0
   - Data sent:
     * All answers (question ID + selected option)
     * Tab switch count
     * Auto-submitted flag
   ↓
10. View Results
    - Immediate feedback:
      * Score (e.g., 8/10)
      * Total marks
      * Percentage (e.g., 80%)
      * Grade (A+, A, A-, B+, B, etc.)
    - Detailed feedback for each question:
      * What they selected
      * Correct answer
      * Marks earned
      * AI explanation (if enabled)
    ↓
11. Back to Dashboard
    - Can view results anytime
    - Cannot retake completed quiz
```

---

## 🔄 DETAILED API FLOWS

### Quiz Generation Flow (Teacher)

```
USER ACTION: Teacher uploads PDF file

FRONTEND:
1. User selects file from computer
2. Clicks "Generate with AI"
3. Creates FormData with:
   - file: File object
   - numberOfQuestions: 10 (or user-selected)
4. Calls: POST /api/quiz/upload (multipart/form-data)

BACKEND:
1. Receives file in req.file
2. Validates file type (PDF, DOC, DOCX, PPT)
3. Parses file content:
   - PDF: Uses pdf-parse library
   - DOC/DOCX: Uses mammoth library
4. Passes content to aiService.generateMCQs()

AI SERVICE:
Option A - Real API:
1. If OPENAI_API_KEY is valid:
   - Sends prompt to OpenAI API
   - Receives JSON array of questions
   - Each question has: questionText, 4 options, isCorrect booleans
2. Validates format:
   - Is array with questions?
   - Does each have 4 options?
   - Does each have exactly 1 correct?
3. Returns valid questions

Option B - Fallback:
1. If API fails or key is placeholder:
   - Catches error
   - Generates mock questions
   - Each question has proper structure
2. Returns mock questions (system doesn't crash)

BACKEND:
1. Receives questions from AI
2. Transforms format:
   - isCorrect boolean → correctAnswer index
3. Returns JSON to frontend with questions + extracted content

FRONTEND:
1. Receives questions
2. Displays in form for editing
3. User can:
   - Edit question text
   - Edit option text
   - Mark different answer as correct
   - Delete questions
   - Add new questions
4. Clicks "Create Quiz"

FINAL SAVE:
1. Frontend sends: POST /api/quiz/create
2. Backend saves to MongoDB:
   - Quiz document created
   - Questions embedded
   - Status: "scheduled"
   - startTime, endTime stored
3. Returns created quiz to frontend
4. User redirected to manage class view
```

### Quiz Submission Flow (Student)

```
USER ACTION: Student submits quiz answers

FRONTEND:
1. User has answered questions (or left some blank)
2. Clicks "Submit Quiz" button (or time expires)
3. Collects data:
   - quizId: from URL parameter
   - answers: [ { questionId, selectedOption }, ... ]
   - tabSwitchCount: tracked throughout quiz
   - autoSubmitted: true/false
   - useAIChecking: true
4. Calls: POST /api/submission/submit

BACKEND - SUBMISSION CONTROLLER:
1. Validates quiz exists
2. Calculates score (standard checking):
   For each answer:
   - Find question by ID
   - Compare: answer.selectedOption === question.correctAnswer
   - If match: add marks to score
   - Track correct/incorrect/marks earned
3. Calculates percentage:
   - percentage = (score / totalMarks) × 100
4. Uses AI for detailed feedback (if useAIChecking = true):
   - Calls aiService.checkAnswersWithAI()
   - Gets detailed feedback per question
5. Creates Submission document:
   {
     quizId: "...",
     studentId: "...",
     answers: [...],
     score: 8,
     totalMarks: 10,
     percentage: 80.00,
     tabSwitchCount: 0,
     submittedAt: Date.now(),
     autoSubmitted: false
   }
6. Returns response:
   {
     submission: {...},
     message: "Quiz submitted successfully",
     score: 8,
     totalMarks: 10,
     percentage: "80.00",
     grade: "A-"
   }

VIOLATION LOGGING (Simultaneous):
If tabSwitchCount > 0:
- For each tab switch event:
  POST /api/submission/violation
  {
    quizId: "...",
    type: "tab-switch",
    studentId: "..."
  }
- Violation stored in database
- Can be reviewed by teacher later

FRONTEND RESULTS PAGE:
1. Receives response data
2. Displays results card:
   - Score: 8
   - Total: 10
   - Percentage: 80.00%
   - Grade: A-
3. Shows detailed feedback:
   For each question:
   - Question text
   - Student's answer
   - Correct answer
   - Marks earned
   - AI explanation
4. "Back to Dashboard" button
```

---

## 📊 DATA MODELS

### Quiz Document

```javascript
{
  _id: ObjectId,
  title: "Biology Quiz Chapter 5",
  description: "Testing knowledge of photosynthesis",
  classId: ObjectId,  // Reference to Class
  teacherId: ObjectId,  // Reference to User
  questions: [
    {
      _id: ObjectId,
      questionText: "What is the main product of photosynthesis?",
      options: [
        { text: "Glucose", isCorrect: true },
        { text: "Oxygen", isCorrect: false },
        { text: "Carbon Dioxide", isCorrect: false },
        { text: "Water", isCorrect: false }
      ],
      correctAnswer: 0,  // Index of correct option
      marks: 1
    },
    // ... more questions
  ],
  totalMarks: 10,  // Sum of all question marks
  duration: 30,  // Minutes
  startTime: Date,
  endTime: Date,
  status: "scheduled",  // or "active", "completed"
  createdAt: Date
}
```

### Submission Document

```javascript
{
  _id: ObjectId,
  quizId: ObjectId,
  studentId: ObjectId,
  answers: [
    {
      questionId: ObjectId,
      selectedOption: 0  // Index of selected option
    },
    // ... one per question
  ],
  score: 8,
  totalMarks: 10,
  percentage: 80.00,
  tabSwitchCount: 1,
  submittedAt: Date,
  autoSubmitted: false
}
```

### Violation Document

```javascript
{
  _id: ObjectId,
  submissionId: ObjectId,
  studentId: ObjectId,
  quizId: ObjectId,
  type: "tab-switch",  // or other types
  createdAt: Date
}
```

---

## 🛡️ Security & Anti-Cheat

### Tab Switch Detection

```
1. Browser visibilitychange event triggers
2. If document.hidden = true (user switched tab)
3. Event logged in frontend: tabSwitchCount++
4. Violation POST request sent to backend
5. Violation stored in database
6. Quiz continues (not blocked)
7. Final submission includes tabSwitchCount
```

### Questions Shuffling

```
1. System uses deterministic seeding
2. Same student always gets same order
3. Prevents cheating by comparing answers across students
4. Each student sees options shuffled differently
```

### Auto-Submit

```
1. Timer counts down from quiz.duration × 60 seconds
2. If timer reaches 0 before manual submit:
3. Automatically submits with autoSubmitted: true
4. Cannot be prevented by student
```

---

## 🎯 Key Success Paths

### ✅ Teacher Creates Quiz Successfully

1. Backend running ✅
2. File uploaded to /api/quiz/upload ✅
3. AI returns questions (real or mock) ✅
4. Questions transformed to correctAnswer format ✅
5. Quiz saved to MongoDB ✅
6. Returned to teacher ✅

### ✅ Student Takes Quiz Successfully

1. Quiz fetched with /api/quiz/:id/student ✅
2. Questions shuffled deterministically ✅
3. Timer runs and counts down ✅
4. Answers submitted with /api/submission/submit ✅
5. Score calculated correctly ✅
6. Results displayed immediately ✅

---

## 🚨 Error Handling

### AI API Fails

```
Scenario: OpenAI API down or key invalid
Solution:
- generateMCQs() catches error
- Generates mock questions
- Returns same format as real API
- Frontend doesn't know difference
- User gets questions either way
```

### Network Error

```
Scenario: Connection lost during submission
Solution:
- Frontend catches promise rejection
- Shows error toast to user
- Data not lost (still in state)
- User can retry with same answers
```

### Invalid Quiz State

```
Scenario: Student tries to take quiz outside time window
Solution:
- getShuffledQuiz endpoint checks timing
- Returns 403 "Quiz not available"
- Frontend redirects to dashboard
- Shows "Quiz Completed" status
```

---

## 📈 Performance Optimizations

1. **Deterministic Shuffling**: Same seed per student = no recalculations
2. **Lazy Loading**: Questions loaded only when quiz starts
3. **Pagination**: Teacher dashboards paginate submissions
4. **Indexing**: MongoDB indexes on frequently queried fields
5. **Caching**: RTK Query caches quiz data

---

## 📋 Checklist for Full System Test

- [ ] Backend starts without crashes
- [ ] MongoDB connects successfully
- [ ] Teacher can sign up
- [ ] Teacher can create class
- [ ] Teacher can create quiz manually
- [ ] Teacher can upload file for AI generation
- [ ] Questions are generated (real or mock)
- [ ] Quiz is saved to database
- [ ] Student can sign up
- [ ] Student can join class with code
- [ ] Student sees quiz on dashboard
- [ ] Student can click "Start Quiz Now"
- [ ] Quiz timer counts down
- [ ] Questions display with options
- [ ] Student can select answers
- [ ] Student can navigate questions
- [ ] Tab switch is detected and logged
- [ ] Student can submit quiz
- [ ] Or quiz auto-submits on time expiry
- [ ] Results display with score, percentage, grade
- [ ] Teacher can view student submissions
- [ ] All data persists in MongoDB

---

**System Status**: ✅ Ready for Testing & Deployment
**Last Updated**: December 7, 2025
