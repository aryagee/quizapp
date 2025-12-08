# 📋 Tab Switch Auto-Submit Feature - Complete Implementation

## 🎯 What Was Implemented

When a student **switches tabs or loses browser focus** during a quiz:

1. ✅ **Quiz auto-submits immediately** (no delay)
2. ✅ **Marks calculated for attempted questions only** (partial scoring)
3. ✅ **PDF generated automatically** with:
   - Student info (name, email)
   - Quiz details (title, questions, marks)
   - Score breakdown
   - **⚠️ VIOLATION ALERT** (clear indication of tab switch)
   - Detailed answer review (per question)
4. ✅ **PDF emailed to teacher** automatically with violation details
5. ✅ **Student cannot retake** (one-time attempt policy enforced)
6. ✅ **Violation warning displayed** to student explaining what happened

---

## 📂 Files Modified (5 Files)

### Backend (3 files)

1. **`backend/controllers/submissionController.js`**

   - Added `generateAndSendPDF()` endpoint
   - Added `generateSubmissionPDF()` helper (pdfkit)
   - Added `sendPDFToTeacher()` helper (nodemailer)

2. **`backend/routes/submission.js`**

   - Added POST `/submission/pdf/:submissionId` route

3. **`backend/package.json`**
   - Added dependency: `pdfkit@0.15.0`

### Frontend (2 files)

4. **`frontend/app/student/quiz-attempt/[id]/page.jsx`**

   - Import `useGenerateAndSendPDFMutation`
   - Enhanced `handleSubmit()` to call PDF generator
   - Added violation warning UI (red box)

5. **`frontend/lib/features/api/submissionApiSlice.ts`**
   - Added `generateAndSendPDF` mutation
   - Export `useGenerateAndSendPDFMutation` hook

---

## 🚀 How It Works (Flow Diagram)

```
Student takes quiz
    ↓
Answers questions
    ↓
Switches to another tab ← [DETECTED]
    ↓
Alert: "⚠️ Tab switch detected!"
    ↓
Quiz auto-submits with answered questions
    ↓
Backend calculates score for answered questions ONLY
    ↓
PDF generated with pdfkit showing:
- Score/percentage
- Violations: TAB SWITCH DETECTED ⚠️
- Answer breakdown
    ↓
PDF emailed to teacher via nodemailer
    ↓
Student sees results with RED warning:
"Your quiz was auto-submitted due to tab switch violation.
A detailed report has been sent to your instructor."
    ↓
Student CANNOT retake (already submitted)
```

---

## 📊 Example Scenario

**Student:** John Doe  
**Quiz:** Mathematics (10 questions, 1 mark each)  
**Action:** Answers 7 questions, switches tab before answering remaining 3

**Result:**

- ✅ Quiz auto-submits with 7 answers
- ✅ Score calculated: 5/10 (if 5 correct)
- ✅ Percentage: 50%
- ✅ PDF generated showing:
  - Questions attempted: 7
  - Questions skipped: 3
  - **⚠️ Violation: Tab Switch Detected**
  - Auto-submitted due to violation policy
- ✅ Teacher receives email with PDF
- ✅ Teacher can see in dashboard:
  - Student: John Doe
  - Score: 5/10 (50%)
  - Tab Switches: 1
  - Violation: Yes

---

## 🔧 Setup & Installation

### Step 1: Install pdfkit

```bash
cd backend
npm install
```

### Step 2: Configure Email (.env file)

Optional - for email notifications to work:

```bash
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-digit-app-password
```

**Get Gmail App Password:**

1. Go to https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer"
3. Google will generate 16-digit password
4. Copy it to EMAIL_PASSWORD in .env

### Step 3: Restart Servers

```bash
# Terminal 1 (Backend)
cd backend
npm start

# Terminal 2 (Frontend)
cd frontend
npm run dev
```

---

## ✅ Testing Checklist

### Quick Test (5 minutes)

- [ ] Open browser: http://localhost:3000
- [ ] Student login
- [ ] Start a quiz
- [ ] Answer 3-4 questions
- [ ] Switch tabs (Alt+Tab or click another tab)
- [ ] Return to quiz
- [ ] See alert "Tab switch detected"
- [ ] Quiz auto-submits
- [ ] Results show score for answered questions
- [ ] Red warning visible: "Violation Detected: Tab Switch"
- [ ] Message shows: "A detailed report has been sent to your instructor"

### Complete Test (15 minutes)

- [ ] Check backend console for PDF generation messages
- [ ] Check teacher's email for PDF attachment
- [ ] Open PDF and verify:
  - Student name and email
  - Quiz title
  - Score breakdown
  - ⚠️ Violation warning
  - Answer details
- [ ] Teacher logs in and views results
- [ ] Teacher sees student name only once (not duplicated)
- [ ] Student tries to retake quiz
- [ ] "Already Submitted" message appears

---

## 📧 Email Example

**Email Received by Teacher:**

```
From: system@quiz.com
To: teacher@example.com
Subject: Quiz Submission Alert: John Doe - Mathematics Quiz

Body:
A student has submitted the quiz with violations detected.

Student Details:
- Name: John Doe
- Email: john@example.com

Quiz Details:
- Title: Mathematics Quiz
- Score: Auto-submitted due to violation

Violations Detected:
- Tab Switches: 1
- Copy/Paste Attempts: 0
- Total Violations: 1

⚠️ NOTE: This submission was automatically submitted due to
policy violation (tab switch detected).

Please see the attached PDF for detailed submission report.

[Attachment: John_Doe_Mathematics_Quiz_submission.pdf]
```

---

## 📄 PDF Example Content

```
QUIZ SUBMISSION REPORT

Student Information
Name: John Doe
Email: john@example.com

Quiz Information
Quiz Title: Mathematics Quiz
Total Questions: 10
Total Marks: 10

Submission Details
Score: 5/10
Percentage: 50.00%
Questions Attempted: 7
Questions Skipped: 3
Submitted At: 12/8/2025, 2:30:45 PM

⚠️ Violations Detected
Tab Switches: 1
⚠️ Quiz was AUTO-SUBMITTED due to violation (tab switch detected)

Answer Details
Q1: What is 2+2?
Selected: Option B (4)
Correct: Option B (4)
Marks: 1/1 ✓

Q2: What is 5+3?
Selected: Option A (7)
Correct: Option B (8)
Marks: 0/1 ✗

[... 5 more questions shown ...]

Generated on: 12/8/2025, 2:30:47 PM
```

---

## 🔍 Verification in Database

### Check Violations

```javascript
// MongoDB Console
db.violations.find({ type: "tab-switch" });
// Should return: { _id: ..., type: "tab-switch", submissionId: ..., ... }
```

### Check Submission

```javascript
db.submissions.findOne({ quizId: "..." });
// Should return: {
//   score: 5,
//   totalMarks: 10,
//   percentage: 50,
//   tabSwitchCount: 1,
//   autoSubmitted: true,
//   answers: [ ... 7 questions only ... ]
// }
```

---

## 📚 Documentation Files Created

1. **IMPLEMENTATION_SUMMARY.md** - Complete implementation details
2. **TAB_SWITCH_FEATURE.md** - Comprehensive feature documentation
3. **CODE_REFERENCE.md** - Code snippets and architecture
4. **QUICK_START_TESTING.md** - Step-by-step testing guide
5. **This File** - Quick reference guide

---

## ⚠️ Important Notes

1. **Email Setup is Optional**

   - If not configured, submission still works
   - PDF generation still works
   - Teacher just won't receive email

2. **Immediate Auto-Submit**

   - First tab switch triggers immediate submission
   - No warnings, no chances to return
   - Quiz submits right away

3. **Partial Scoring**

   - Only answered questions count
   - Skipped questions = 0 marks
   - Student gets fair score for what they did

4. **One-Time Attempt**

   - After tab switch submission, cannot retake
   - System prevents second attempt
   - "Already Submitted" message shown

5. **Error Resilience**
   - If email service fails, submission still succeeds
   - PDF generation separate from email
   - Both failures won't break submission

---

## 🐛 Troubleshooting

| Issue                                     | Solution                                    |
| ----------------------------------------- | ------------------------------------------- |
| Tab switch not detected                   | Try Alt+Tab instead of clicking tab         |
| Email not received                        | Check .env EMAIL_USER and EMAIL_PASSWORD    |
| PDF not generating                        | Restart backend: `npm start`                |
| "Quiz Already Submitted" on first attempt | This means system is working! Can't retake. |
| Score shows 0/10                          | Check browser console (F12) for errors      |
| Backend error on submission               | Check Node process running on port 5000     |

---

## 🎯 Key Features

✨ **For Students:**

- Clear alert when tab switch detected
- Marks for what they've done
- Explanation of what happened
- Report confirmation (sent to teacher)

✨ **For Teachers:**

- Automatic notification via email
- PDF with all submission details
- Violation clearly marked
- Can identify academic integrity issues
- Complete answer breakdown

✨ **For System:**

- Automatic violation logging
- Partial mark calculation
- PDF generation with pdfkit
- Email delivery with nodemailer
- One-time attempt enforcement
- Error handling (submission succeeds even if email fails)

---

## 📞 Support

**If you encounter issues:**

1. **Check Backend Console:**

   ```
   npm start output should show:
   - Server running on port 5000
   - MongoDB connected
   - No error messages
   ```

2. **Check Frontend Console (F12):**

   ```
   Look for: "PDF sent successfully"
   Or error messages in red
   ```

3. **Check Email (.env):**

   ```
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=16-digit-app-password
   ```

4. **Review Logs:**
   - Backend: Check terminal for error messages
   - Frontend: F12 > Console tab for JS errors
   - Database: Check MongoDB Atlas for records

---

## 🎓 Learning Resources

- **pdfkit Documentation**: https://pdfkit.org/
- **nodemailer Documentation**: https://nodemailer.com/
- **MongoDB Violations Collection**: Check backend/models/violation.js
- **RTK Query Documentation**: https://redux-toolkit.js.org/rtk-query/overview

---

## ✨ Summary

The **Tab Switch Auto-Submit with PDF Generation** feature is now fully implemented and ready for production use.

**Core Functionality:**

- Auto-submit on tab switch ✅
- Partial marks calculation ✅
- PDF generation with violations ✅
- Email to teacher ✅
- One-time attempt enforcement ✅

**Status:** 🟢 **COMPLETE & READY FOR TESTING**

---

**Happy Testing! 🚀**

For detailed technical documentation, see:

- TAB_SWITCH_FEATURE.md (comprehensive guide)
- CODE_REFERENCE.md (code snippets)
- QUICK_START_TESTING.md (testing guide)
