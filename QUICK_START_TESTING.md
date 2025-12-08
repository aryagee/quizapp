# Tab Switch Feature - Quick Start Testing Guide

## Prerequisites

- Backend running on `http://localhost:5000`
- Frontend running on `http://localhost:3000`
- Student and Teacher accounts created
- At least one quiz created by a teacher

---

## Email Setup (Optional but Recommended)

To receive PDF emails, configure Gmail credentials in `.env`:

```bash
# backend/.env
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-digit-app-specific-password
```

**Note:** Use Gmail App Password, not your regular password

- Go to: https://myaccount.google.com/apppasswords
- Generate 16-digit password for "Mail"
- Paste in .env file

If not configured, submission will still work but teacher won't receive email.

---

## Testing Steps

### 1️⃣ Student Takes Quiz (Tab Switch Scenario)

**Steps:**

1. Log in as student: `http://localhost:3000/student`
2. Find and click on a quiz
3. Click "Start Quiz"
4. Answer 3-4 questions (don't answer all)
5. **Switch to another tab** (or press Alt+Tab)
6. Return to quiz tab

**Expected Result:**

- ✅ Alert appears: "⚠️ Tab switch detected! Quiz will be submitted immediately."
- ✅ Quiz auto-submits
- ✅ Results screen shows:
  - Score for answered questions only
  - Red warning: "⚠️ Violation Detected: Tab Switch"
  - Message: "A detailed report has been sent to your instructor"
  - Tab switch count = 1

---

### 2️⃣ Check PDF Generation (Backend Logs)

**Steps:**

1. Open terminal where backend is running
2. Look for console messages

**Expected Output:**

```
Generating and sending PDF to teacher...
PDF sent successfully: { success: true, message: "PDF generated and sent to teacher", email: "teacher@example.com" }
```

---

### 3️⃣ Check Teacher's Email (If Configured)

**Steps:**

1. Check teacher's email account
2. Look for email with subject: `Quiz Submission Alert: [Student Name] - [Quiz Title]`

**Expected Email Content:**

```
Subject: Quiz Submission Alert: John Doe - Mathematics Quiz

Body:
- Student: John Doe (john@example.com)
- Quiz: Mathematics Quiz
- Score: 3/10
- Violations:
  - Tab Switches: 1
  - Copy/Paste Attempts: 0
- NOTE: This submission was auto-submitted due to violation

Attachment: John_Doe_Mathematics_Quiz_submission.pdf
```

**PDF Inside Email:**

- Student name: John Doe
- Quiz: Mathematics Quiz
- Score: 3/10 (30%)
- Questions Attempted: 3
- Questions Skipped: 7
- Details: Shows each Q with selected/correct answer and marks

---

### 4️⃣ Verify Database Records

**Using MongoDB Compass or Terminal:**

```javascript
// Check Violations collection
db.violations.find({ type: "tab-switch" });
// Result: Should show tab-switch violation for this student/quiz

// Check Submission
db.submissions.findOne({ quizId: ObjectId("..."), studentId: ObjectId("...") });
// Result: Should have:
// - score: 3
// - totalMarks: 10
// - percentage: 30
// - tabSwitchCount: 1
// - autoSubmitted: true
// - answers: [3 questions only]
```

---

### 5️⃣ Teacher Views Results

**Steps:**

1. Log in as teacher: `http://localhost:3000/teacher`
2. Click "View Results" on the quiz
3. Look for the student's row

**Expected Result:**

- ✅ Student appears in results table once (not multiple times)
- ✅ Score shows: 3/10
- ✅ Percentage shows: 30%
- ✅ Tab Switches column shows: 1
- ✅ Date shows submission time

---

### 6️⃣ Download PDF from Teacher Dashboard

**Steps:**

1. In teacher results view, click "Download PDF" button
2. Print dialog opens in browser
3. Click "Save as PDF"

**Expected PDF:**

- Contains table with all students' scores
- Includes statistics (average score, average percentage)
- Professional formatting
- Accurate data

---

## Advanced Testing

### Test: Multiple Tab Switches

**Steps:**

1. Student starts quiz
2. Answer 2 questions
3. Switch tabs (1st violation)
4. Return and answer 2 more
5. Window blur event (lose focus)
6. Tab auto-submits

**Expected:**

- Auto-submit on first switch (not waiting for second)
- Score calculated for 4 answered questions
- PDF shows 1 tab switch violation
- Message: "Quiz was auto-submitted due to tab switch violation"

### Test: Copy Attempt + Tab Switch

**Steps:**

1. Student tries to copy text (violation logged)
2. Student switches tabs (violation logged)
3. Quiz auto-submits

**Expected:**

- Both violations recorded in database
- Email shows both violations:
  - Tab Switches: 1
  - Copy/Paste Attempts: 1
- PDF lists both violation types

### Test: Immediate Tab Switch

**Steps:**

1. Student starts quiz
2. Immediately switch tabs (before answering)
3. Return

**Expected:**

- Quiz submits with 0 answered questions
- Score: 0/10
- PDF generated correctly
- Shows "Questions Attempted: 0"
- Shows "Questions Skipped: 10"

---

## Troubleshooting

### ❌ "Quiz Already Submitted" screen appears

**Cause:** This is expected on second attempt!
**Solution:** This is the intended behavior. Student can only attempt once.

### ❌ PDF doesn't generate

**Check:**

1. Backend logs show errors?
2. pdfkit installed? `npm list pdfkit` in backend folder
3. Check console logs in browser (F12 > Console)

**Fix:**

```bash
cd backend
npm install pdfkit
npm start
```

### ❌ Email not received

**Check:**

1. Is EMAIL_USER set in `.env`?
2. Is EMAIL_PASSWORD set correctly (app-specific password)?
3. Check backend logs for email error

**Fix:**

1. Generate new Gmail app password
2. Update `.env` file
3. Restart backend: `npm start`
4. Try again

### ❌ Tab switch not detected

**Cause:** Event not firing properly
**Solution:**

1. Try `Alt+Tab` instead of browser tab click
2. Try clicking another window
3. Try clicking browser's address bar

### ❌ Results show 0/10 even though answered questions

**Cause:** Answer format issue
**Solution:**

1. Check browser console (F12 > Console)
2. Check backend console for errors
3. Verify quiz answers format in database

---

## Console Debugging

### Frontend Console (F12 > Console)

```javascript
// You should see:
"Submission response: {...}";
"Processed result: {...}";
"Generating and sending PDF to teacher...";
"PDF sent successfully: {...}";
```

### Backend Console

```
POST /submission/submit 201
Submission saved: ObjectId(...)
PDF generation completed
PDF sent to teacher: teacher@example.com
```

---

## Test Data Examples

### Scenario 1: Student Answers 5/10 Questions

```
Input:  Quiz has 10 questions (1 mark each)
        Student answers questions 1,3,5,7,9
        All answers correct
        Switches tab

Output: Score: 5/10
        Percentage: 50%
        Attempted: 5
        Skipped: 5
        PDF shows: 5 correct answers, 5 skipped
```

### Scenario 2: Mixed Difficulty Quiz

```
Input:  Quiz has:
        - Q1: 2 marks (student gets it)
        - Q2: 1 mark (student gets it)
        - Q3: 3 marks (student skips)
        - Total: 10 marks
        Switches after Q2

Output: Score: 3/10
        Percentage: 30%
        Earned: 2+1 = 3 marks
        Max possible: 10 marks
```

### Scenario 3: Immediate Switch

```
Input:  Student opens quiz, immediately switches tabs
        No questions answered

Output: Score: 0/10
        Percentage: 0%
        Attempted: 0
        Skipped: 10
        PDF shows: "No questions attempted"
```

---

## Success Indicators

✅ All of these should work:

1. **Tab Switch Detection**
   - [ ] Alert appears when switching tabs
   - [ ] Auto-submit triggers immediately
2. **Marks Calculation**
   - [ ] Partial marks calculated correctly
   - [ ] Only answered questions count
   - [ ] Skipped questions = 0 marks
3. **PDF Generation**
   - [ ] PDF generates without errors
   - [ ] Contains all required information
   - [ ] Shows violation clearly marked
4. **Email Notification**
   - [ ] Teacher receives email
   - [ ] Email has PDF attachment
   - [ ] Attachment opens correctly
5. **Student Experience**
   - [ ] Red warning displayed
   - [ ] Message explains violation sent to teacher
   - [ ] Tab switch count shown
6. **Database**
   - [ ] Violation recorded
   - [ ] Submission created (only 1 per student per quiz)
   - [ ] Score accurately reflects answered questions

---

## Next Steps After Successful Testing

1. **Verify with Multiple Students:**

   - Repeat test with 3-5 different students
   - Ensure each gets independent PDF
   - Check teacher receives all emails

2. **Performance Testing:**

   - Test with 50 students submitting simultaneously
   - Check server performance
   - Verify all PDFs generate

3. **Edge Cases:**

   - Very fast tab switch (0.1 seconds)
   - Slow internet (will auto-submit work?)
   - Very long quizzes (50+ questions)

4. **Integration Testing:**
   - Works with copy prevention?
   - Works with timer?
   - Works with AI marking?

---

## Contact & Support

If you encounter issues:

1. Check backend console for errors
2. Check frontend console (F12) for errors
3. Check MongoDB for data consistency
4. Review `TAB_SWITCH_FEATURE.md` for detailed documentation
5. Check email `.env` configuration

---

**Happy Testing! 🚀**
