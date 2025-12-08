# Complete Testing Guide - Tab Switch Violation Feature

## What Was Fixed

Fixed a React state closure bug that prevented `tabSwitchCount` from being correctly passed to the backend when a student switched tabs.

### The Bug

```javascript
// OLD (BROKEN):
const newCount = tabSwitchCount + 1; // Local increment
setTabSwitchCount(newCount); // Async state update
setTimeout(() => {
  handleSubmit(); // Uses OLD tabSwitchCount (still 0)!
}, 500);
```

### The Fix

```javascript
// NEW (FIXED):
setTabSwitchCount((prevCount) => {
  const newCount = prevCount + 1; // Get current value
  handleSubmitWithCount(newCount); // Pass new value directly
  return newCount;
});
```

---

## Complete Flow Test

### Step 1: Student Takes Quiz

1. Student logs in and opens a quiz
2. Answers 1-3 questions (doesn't matter if correct)
3. Notes: Should see "Time Remaining" at top right

### Step 2: Trigger Tab Switch

**DO ONE of these:**

- **Alt+Tab** to switch away from browser
- **Click another browser tab**
- **Minimize the browser window**
- **Click on another application**

### Step 3: Expected Student Experience

✅ **Immediate Alert:**

```
⚠️ Tab switch detected!

Quiz will be submitted immediately due to tab switching policy.
```

✅ **Results Page Shows:**

```
✅ Quiz Submitted!

Score: X/[total]                           ← Only for attempted questions
Percentage: XX%

⚠️ Violation Detected: Tab Switch
Your quiz was automatically submitted due to tab switch violation.
A detailed report has been sent to your instructor.

Time Taken: M:SS
Tab Switches: 1                            ← Shows as RED and BOLD
Copy Attempts: 0
```

✅ **Data Saved to Database:**

```json
{
  "_id": "...",
  "studentId": "gg" or "awais fateh",
  "quizId": "...",
  "score": 1,              // Only questions attempted
  "totalMarks": 10,
  "percentage": 10,
  "tabSwitchCount": 1,     // ✅ MUST BE 1, NOT 0
  "autoSubmitted": true,
  "submittedAt": "2025-01-08T10:30:00Z"
}
```

### Step 4: Teacher Views Dashboard

1. Teacher navigates to `/teacher/quiz-results/[quizId]`
2. Looks at results table

#### ✅ Expected to See:

```
STATISTICS CARDS (Top):
┌─────────────────┬──────────────┐
│ Total Subs: 2   │ Avg Score: X │
│ Avg %: XX%      │ Total Q: 10  │
│ Violations: 1   │ (Red card)   │
└─────────────────┴──────────────┘

⚠️ VIOLATION SUMMARY SECTION:
┌──────────────────────────────────┐
│ Student: gg                      │
│ ⚠️ 1 tab switch(es) detected    │
│ Score: 1/10 (10%)               │
└──────────────────────────────────┘

RESULTS TABLE:
┌─────────────┬──────┬──────┬──────────────┬──────────┬───────┐
│ Student     │Score │Perc% │Violation Stat│Tab Sw.   │Submit │
├─────────────┼──────┼──────┼──────────────┼──────────┼───────┤
│ gg          │1/10  │10%   │⚠️TAB SWITCH  │1 (red)   │...    │ ✅
│ awais fateh │5/10  │50%   │✓ Clean       │0 (gray)  │...    │
└─────────────┴──────┴──────┴──────────────┴──────────┴───────┘
```

#### ❌ NOT Expected to See:

```
Tab Switches: 0                    ← WRONG (bug manifestation)
✓ Clean badge                      ← WRONG (should be ⚠️ TAB SWITCH)
Violations: 0                      ← WRONG (should be 1)
```

### Step 5: Teacher Downloads PDF

1. Teacher clicks "Download PDF" button
2. Browser opens print dialog
3. Teacher selects "Save as PDF" and saves

#### ✅ Expected PDF Content:

```
═══════════════════════════════════
    QUIZ SUBMISSION REPORT
═══════════════════════════════════

STUDENT INFORMATION
Name: gg
Email: gg@example.com

QUIZ INFORMATION
Quiz Title: [quiz title]
Total Questions: 10
Total Marks: 10

SUBMISSION DETAILS
Score: 1/10
Percentage: 10.00%
Questions Attempted: 1
Questions Skipped: 9
Submitted At: Jan 8, 2025, 10:30:00 AM

⚠️ VIOLATIONS DETECTED (RED TEXT)
Tab Switches: 1
⚠️ Quiz was AUTO-SUBMITTED due to violation

ANSWER DETAILS
Q1: [Question text]
Selected: [student's answer]
Correct: [correct answer]
Marks: 1/1 (Green - Correct)

Q2: Not attempted
Q3: Not attempted
...
═══════════════════════════════════
```

### Step 6: Email Verification

Check the teacher's email inbox:

- **Subject:** Contains student name and "Submission Report"
- **Attachment:** PDF file with violation clearly marked
- **Content:** Shows violation details and marks

---

## Detailed Test Cases

### Test Case 1: Single Tab Switch

**Setup:** Student takes quiz, answers some questions
**Action:** Switch tab once
**Expected:**

- tabSwitchCount = 1
- Badge = ⚠️ TAB SWITCH
- PDF shows "Tab Switches: 1"

### Test Case 2: Multiple Quiz Submissions

**Setup:** Two students in same quiz
**Action:**

- Student A: Answers 3Q, switches tab → tabSwitchCount=1
- Student B: Answers all Q normally → tabSwitchCount=0
  **Expected:**
- Dashboard shows A with violation, B without
- Violation count = 1
- A's score calculated only from 3 questions

### Test Case 3: Partial Answers + Violation

**Setup:** Quiz with 10 questions (1 mark each)
**Action:** Student answers 4 questions correctly, then switches tab
**Expected:**

- Score = 4
- Percentage = 40%
- tabSwitchCount = 1
- Results show: "4/10 (40%)" + Violation badge

### Test Case 4: Time Out + Tab Switch

**Setup:** Quiz with 2-minute duration
**Action:**

- Student answers 2Q correctly
- Time runs out
- If still visible, switch tab
  **Expected:**
- Auto-submit triggers on timeout (not tab switch)
- tabSwitchCount = 0 (if tab switch after timeout doesn't register)
- OR tabSwitchCount = 1 (if tab switch before timeout)

---

## Database Verification

### Check Submissions Collection

```javascript
// In MongoDB, run:
db.submissions.findOne({
  studentId: ObjectId("...for gg..."),
  quizId: ObjectId("...quiz id...")
})

// Should show:
{
  _id: ObjectId("..."),
  studentId: ObjectId("..."),
  quizId: ObjectId("..."),
  score: 1,                 // Only attempted
  totalMarks: 10,
  percentage: 10,
  tabSwitchCount: 1,        // ✅ MUST BE 1
  autoSubmitted: true,
  answers: [
    {
      questionId: ObjectId("..."),
      selectedOption: 1,
      correctOption: 2,
      isCorrect: false,
      marks: 1,
      earnedMarks: 0
    }
    // Only 1 answer, not 10
  ],
  submittedAt: ISODate("2025-01-08T10:30:00.000Z")
}
```

### Check Violations Collection

```javascript
// In MongoDB, run:
db.violations.find({
  studentId: ObjectId("...for gg..."),
  quizId: ObjectId("...quiz id..."),
})[
  // Should show:
  {
    _id: ObjectId("..."),
    submissionId: ObjectId("..."),
    studentId: ObjectId("..."),
    quizId: ObjectId("..."),
    type: "tab-switch",
    createdAt: ISODate("2025-01-08T10:30:00.000Z"),
  }
];
```

---

## Browser Console Logs (For Debugging)

When student switches tab, check browser console for:

```javascript
// Expected logs in order:
"⚠️ Tab switch detected!"; // Alert shown
// handleSubmitWithCount called with count=1
"Submission response: {...}";
"Processed result: {...}";
"Generating and sending PDF to teacher...";
"PDF sent successfully: {...}";
```

Check Network tab for:

1. POST `/submission/submit` with `tabSwitchCount: 1`
2. POST `/submission/violation`
3. POST `/submission/pdf/[submissionId]`

---

## Common Issues & Solutions

### Issue 1: "Tab Switches: 0" Still Showing

**Cause:** Old data in database before fix
**Solution:**

1. Delete old test submissions from database
2. Have student take quiz fresh
3. Trigger tab switch again

### Issue 2: PDF Not Received

**Cause:** Email configuration issue or teacher email not saved correctly
**Solution:**

1. Check backend `.env` for SMTP settings
2. Verify teacher's email in User collection
3. Check server logs for email errors

### Issue 3: Violation Alert Not Appearing

**Cause:** Tab switch event not firing
**Solution:**

1. Make sure using Alt+Tab or switching browser tab
2. Not all methods trigger events (minimize sometimes doesn't)
3. Check browser console for JavaScript errors

---

## Success Criteria ✅

After running these tests, you should see:

- [ ] Violation badge (⚠️ TAB SWITCH) in teacher dashboard table
- [ ] Tab switch count (1, 2, etc.) not showing as 0
- [ ] Dashboard shows correct violation count
- [ ] PDF includes violation information clearly marked in RED
- [ ] Student receives confirmation message
- [ ] Teacher receives email with PDF
- [ ] Score calculated only for attempted questions

---

## Files Modified

1. `/frontend/app/student/quiz-attempt/[id]/page.jsx`

   - Fixed: Tab switch detection and count passing
   - Added: `handleSubmitWithCount()` helper function

2. `/backend/controllers/submissionController.js`
   - Enhanced: PDF violation display to use `tabSwitchCount` field
   - Improved: Violation info formatting in PDF (RED styling)

---
