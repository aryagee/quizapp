# Tab Switch Auto-Submit with PDF Generation Feature

## Overview

When a student switches tabs or loses focus during a quiz, the system automatically submits the quiz with the following capabilities:

1. **Instant Submission**: Quiz is submitted immediately when tab switch detected
2. **Partial Marks**: Student receives marks for all MCQs they have attempted so far
3. **PDF Generation**: A comprehensive report PDF is generated showing:
   - Student information
   - Quiz details
   - Score and percentage
   - Questions attempted vs skipped
   - Detailed answer breakdown (question, selected, correct, marks)
   - **Violation Alert**: Clear indication that quiz was submitted due to tab switch violation
4. **Teacher Notification**: PDF is automatically emailed to the teacher with violation details

---

## Implementation Details

### Frontend Changes

#### 1. **Quiz Attempt Page** (`frontend/app/student/quiz-attempt/[id]/page.jsx`)

**Tab Switch Detection:**

```javascript
// Detects when student switches tabs or loses browser focus
const handleVisibilityChange = () => {
  if (document.hidden && !submitted) {
    // Auto-submit immediately
    handleSubmit();
  }
};

const handleFocusOut = () => {
  if (!submitted) {
    // Auto-submit on window blur
    handleSubmit();
  }
};
```

**Modified Submission Flow:**

- Calls `submitQuiz` mutation with partial answers (only attempted MCQs)
- Sets `autoSubmitted: true` when triggered by tab switch
- On successful submission, calls `generateAndSendPDF` mutation
- Displays violation warning in results screen

**Results Display:**

- Shows score/percentage for attempted questions only
- Displays red warning box: "⚠️ Violation Detected: Tab Switch"
- Informs student that a report was sent to instructor
- Shows tab switch count

#### 2. **RTK Query API Slice** (`frontend/lib/features/api/submissionApiSlice.ts`)

**New Mutation:**

```typescript
generateAndSendPDF: builder.mutation<
  { success: boolean; message: string; email: string },
  string
>({
  query: (submissionId) => ({
    url: `/submission/pdf/${submissionId}`,
    method: "POST",
  }),
  invalidatesTags: ["Submission"],
});
```

---

### Backend Changes

#### 1. **Submission Controller** (`backend/controllers/submissionController.js`)

**New Endpoint: `generateAndSendPDF`**

- Fetches submission with all populated data
- Retrieves violations for that submission
- Gets teacher information from quiz
- Generates PDF buffer
- Sends PDF via email to teacher

**Key Features:**

```javascript
// Get violations for specific submission
const violations = await Violation.find({ submissionId });

// Get teacher who created the quiz
const teacher = await User.findById(quiz.teacherId);

// Generate PDF with all details
const pdfBuffer = await generateSubmissionPDF(submission, quiz, violations);

// Send via email
await sendPDFToTeacher(teacher, student, quiz, pdfBuffer, violations);
```

**PDF Content:**

- Student name and email
- Quiz title and total questions
- Score: `X / TotalMarks`
- Percentage: `X.XX%`
- Questions attempted count
- Questions skipped count
- Violation details (tab switches, copy attempts)
- Auto-submit indicator
- Detailed answer breakdown:
  - Question text
  - Selected answer
  - Correct answer
  - Marks earned/total
  - Color-coded (green for correct, red for incorrect)
- Generated timestamp

**PDF Helper Function:**

```javascript
async function generateSubmissionPDF(submission, quiz, violations) {
  // Uses pdfkit library to create PDF
  // Returns Buffer that can be emailed or downloaded
}
```

**Email Helper Function:**

```javascript
async function sendPDFToTeacher(teacher, student, quiz, pdfBuffer, violations) {
  // Uses nodemailer to send email
  // Email contains:
  // - Student name and email
  // - Quiz title
  // - Violation details (tab switches, copy attempts)
  // - Auto-submit indicator
  // - PDF attachment with full report
}
```

#### 2. **Routes** (`backend/routes/submission.js`)

**New Route:**

```javascript
router.post(
  "/pdf/:submissionId",
  protect,
  submissionController.generateAndSendPDF
);
```

---

## Data Flow Diagram

```
Student takes quiz
    ↓
Student switches tab/loses focus
    ↓
Tab switch detected (visibilitychange or blur event)
    ↓
Log violation in database
    ↓
handleSubmit() called
    ↓
Calculate marks for attempted questions only
    ↓
Create submission record in database
    ↓
Return submission with score/percentage
    ↓
Call generateAndSendPDF(submissionId)
    ↓
Backend fetches submission + violations
    ↓
Generate PDF with pdfkit
    ↓
Send PDF to teacher via email (nodemailer)
    ↓
Display results to student with violation warning
```

---

## Marks Calculation for Partial Submissions

**Process:**

1. Frontend sends only answered questions in the `answers` array
2. Backend iterates through provided answers:
   ```javascript
   const answerResults = answers.map((answer) => {
     const question = quiz.questions.id(answer.questionId);
     const isCorrect =
       parseInt(question.correctAnswer) === parseInt(answer.selectedOption);
     if (isCorrect) {
       score += question.marks || 1;
     }
     // ... track earnedMarks vs marks
   });
   ```
3. Skipped questions count as 0 marks (not attempted)
4. Percentage calculated from attempted answers only:
   ```javascript
   const percentage = quiz.totalMarks > 0 ? (score / quiz.totalMarks) * 100 : 0;
   ```

**Example:**

- Quiz has 10 questions × 1 mark each = 10 total marks
- Student answers 7 questions before switching tabs
- 5 answers correct, 2 answers incorrect
- Score: 5/10 (percentage: 50%)
- PDF shows: "5 questions attempted, 3 skipped"

---

## Violation Tracking

**Violation Types:**

- `tab-switch`: Detected via `visibilitychange` or `blur` events
- `copy-text`: Attempted copy/paste during quiz

**Storage:**

```javascript
// Each violation recorded in Violation collection
{
  submissionId: ObjectId,
  studentId: ObjectId,
  quizId: ObjectId,
  type: "tab-switch" | "copy-text",
  createdAt: Date
}
```

**PDF Reporting:**

```
⚠️ Violations Detected
- Tab Switches: 2
- Copy/Paste Attempts: 0
- Auto-submitted due to violation policy
```

---

## Email Configuration

**Required Environment Variables (.env):**

```
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
```

**Email Content to Teacher:**

```
Subject: Quiz Submission Alert: [Student Name] - [Quiz Title]

Body:
- Student Details (Name, Email)
- Quiz Details (Title, Total Questions)
- Score (showing submission due to violation)
- Violations Detected (Tab Switches, Copy Attempts, Count)
- Important Note: This submission was auto-submitted due to violation
- PDF Attachment: Full submission report
```

---

## User Experience Flow

### For Student:

1. **During Quiz:**
   - Attempting questions normally
   - Copy/paste prevented
2. **Tab Switch Detected:**
   - Alert: "⚠️ Tab switch detected! Quiz will be submitted immediately."
   - Quiz auto-submits with current answers
3. **Results Screen:**
   - Shows score/percentage for attempted questions
   - **Red warning box:** "⚠️ Violation Detected: Tab Switch"
   - Message: "Your quiz was automatically submitted due to tab switch violation. A detailed report has been sent to your instructor."
   - Shows tab switch count
   - Shows time taken (partial)
   - Cannot retake quiz

### For Teacher:

1. **Email Notification:**
   - Receives email when student switches tab
   - Includes PDF attachment
   - Shows violation details
2. **In Dashboard:**
   - Can view student submissions with violation counts
   - Can see tab switch count in results table
   - Can review PDF report anytime

---

## Database Changes

### Violation Collection (Already Exists)

```javascript
{
  _id: ObjectId,
  submissionId: ObjectId,
  studentId: ObjectId,
  quizId: ObjectId,
  type: String,
  createdAt: Date
}
```

### Submission Collection (Updated Fields Used)

```javascript
{
  _id: ObjectId,
  quizId: ObjectId,
  studentId: ObjectId,
  answers: [ /* only attempted questions */ ],
  score: Number,          // Calculated from attempted answers
  totalMarks: Number,     // Quiz total marks
  percentage: Number,     // (score / totalMarks) * 100
  tabSwitchCount: Number, // Incremented each switch
  autoSubmitted: Boolean, // true if tab switch triggered
  submittedAt: Date,
  // ... other fields
}
```

---

## Testing Checklist

### ✅ Functionality Tests

**Test 1: Basic Tab Switch**

- [ ] Student starts quiz
- [ ] Student switches tabs
- [ ] Alert appears: "Tab switch detected"
- [ ] Quiz auto-submits
- [ ] Results show score for attempted questions
- [ ] Red violation warning displayed
- [ ] Tab switch count = 1

**Test 2: Marks Calculation**

- [ ] Student answers 5/10 questions correctly
- [ ] Student switches tabs
- [ ] Score shows: 5/10 (50%)
- [ ] All 5 correct answers marked green in PDF
- [ ] 5 skipped questions shown as "Not attempted"

**Test 3: Email Notification**

- [ ] Teacher receives email with PDF attachment
- [ ] Email subject: "Quiz Submission Alert: [Student] - [Quiz]"
- [ ] Email body shows violation details
- [ ] PDF attachment opens correctly
- [ ] PDF shows violation warning

**Test 4: Violation Details in PDF**

- [ ] PDF shows student name and email
- [ ] PDF shows quiz details
- [ ] PDF shows attempted vs skipped count
- [ ] PDF shows each answer with marks
- [ ] PDF shows "⚠️ Auto-submitted due to tab switch violation"
- [ ] Timestamp shows generation time

**Test 5: One-Time Attempt Enforcement**

- [ ] After tab switch submission, student cannot retake
- [ ] "Quiz Already Submitted" message shown on second access
- [ ] Cannot attempt quiz again

**Test 6: Multiple Violations**

- [ ] Tab switch triggers: auto-submit
- [ ] Copy attempt before submit: violation logged
- [ ] Both violations show in PDF

### ✅ Edge Cases

**Test 7: Quick Tab Switch**

- [ ] Student switches tab immediately
- [ ] Score: 0/10 (no answers)
- [ ] PDF still generated correctly

**Test 8: Tab Switch Then Retry**

- [ ] Student switches tabs (auto-submit)
- [ ] Student tries to refresh and retake
- [ ] Blocked with "Already Submitted" message

**Test 9: Email Failure**

- [ ] If email service down, submission still created
- [ ] Console shows warning about email
- [ ] API returns success (doesn't fail submission)

**Test 10: Partial Marks**

- [ ] Quiz has mixed mark values (1, 2, 5 mark questions)
- [ ] Student answers 2 questions correctly (1+2 marks) before switching
- [ ] Score shows: 3/totalMarks
- [ ] Percentage calculated correctly

---

## Installed Dependencies

**Backend New Packages:**

```
pdfkit@0.15.0   - PDF generation library
nodemailer@7.0.10 - Email service (already installed)
```

**Installation Command:**

```bash
cd backend
npm install pdfkit
```

---

## Configuration Files Modified

1. **`backend/package.json`** - Added pdfkit dependency
2. **`backend/controllers/submissionController.js`** - Added PDF generation and email functions
3. **`backend/routes/submission.js`** - Added new `/pdf/:submissionId` endpoint
4. **`frontend/lib/features/api/submissionApiSlice.ts`** - Added `generateAndSendPDF` mutation
5. **`frontend/app/student/quiz-attempt/[id]/page.jsx`** - Added PDF trigger logic and violation warning display

---

## Error Handling

**PDF Generation Fails:**

- Submission still created and marked as successful
- PDF error logged to console
- Teacher receives email notification that PDF failed
- Student sees success but PDF wasn't generated

**Email Fails:**

- Submission and PDF generation succeed
- Email error logged to console
- API returns success (doesn't fail submission)
- Teacher doesn't receive notification but can access PDF in dashboard

**Submission Fails:**

- Student sees error message
- Can retry submission
- No PDF generated

---

## Future Enhancements

1. **PDF Download Option**: Add option for student to download their own PDF
2. **SMS Notification**: Alert teacher via SMS in addition to email
3. **Dashboard Widget**: Show recent violations in teacher dashboard
4. **Violation Severity**: Weight violations differently (1st switch = warning, 2nd = score reduction)
5. **Appeal Process**: Allow students to appeal tab switch violations with explanation
6. **Screenshots**: Capture screenshot when violation detected (if permissions allow)

---

## Summary

The tab switch auto-submit feature provides:

- **Immediate Protection**: Prevents cheating by auto-submitting when tab switch detected
- **Fair Grading**: Students get marks for what they attempted
- **Teacher Accountability**: Detailed PDF report sent to instructor
- **Comprehensive Reporting**: PDF includes all submission details and violation info
- **Seamless Integration**: Works with existing anti-cheat measures (copy prevention)

This ensures academic integrity while maintaining fairness to students.
