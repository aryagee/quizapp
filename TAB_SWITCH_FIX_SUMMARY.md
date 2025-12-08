# Tab Switch Detection & Violation Tracking - Complete Flow

## Problem Identified

Users "gg" and "awais fateh" were showing violations but the dashboard showed "Clean" (Tab Switches: 0)

- This means either: data wasn't being sent to backend OR data wasn't being saved correctly

## Root Cause

**In `/frontend/app/student/quiz-attempt/[id]/page.jsx`:**
The tab switch event handler was using `tabSwitchCount` from state closure, but state updates are asynchronous. When `handleSubmit()` was called immediately after, it would use the OLD value of `tabSwitchCount` (still 0), not the incremented value (1).

```javascript
// WRONG (old code):
const newCount = tabSwitchCount + 1; // Increment locally
setTabSwitchCount(newCount); // Schedule state update (async)
setTimeout(() => {
  handleSubmit(); // Uses OLD tabSwitchCount from closure!
}, 500);
```

## Solution Implemented

**Two-part fix:**

### Part 1: Use State Updater Function

Use the function form of setState to get the current value and increment it:

```javascript
setTabSwitchCount((prevCount) => {
  const newCount = prevCount + 1;
  handleSubmitWithCount(newCount); // Pass the NEW count
  return newCount;
});
```

### Part 2: New Helper Function

Created `handleSubmitWithCount(tabCount)` that accepts the tab count as a parameter, so it doesn't depend on state closure.

```javascript
const handleSubmitWithCount = async (tabCount) => {
  // ... submit with tabCount parameter
  const response = await submitQuiz({
    quizId,
    answers: [...],
    tabSwitchCount: tabCount,  // Use parameter, not state
    autoSubmitted: tabCount > 0,
    useAIChecking: true,
  }).unwrap();

  // If violation, generate PDF
  if (tabCount > 0 && response.submission?._id) {
    await generateAndSendPDF(response.submission._id).unwrap();
  }
};
```

## Complete Flow (After Fix)

### 1. Student Switches Tab

```
User leaves/minimizes browser tab
    ↓
visibilitychange or blur event fires
    ↓
handleVisibilityChange() called
    ↓
Alert shown: "Tab switch detected"
    ↓
logViolation() sent to backend
    ↓
setTabSwitchCount((prevCount) => {
  const newCount = prevCount + 1;  // e.g., 0 → 1
  handleSubmitWithCount(newCount);   // Pass 1 to submit
  return newCount;
})
```

### 2. Backend Receives Submission

```
Backend submitQuiz controller receives:
{
  quizId: "...",
  answers: [...],
  tabSwitchCount: 1,              // ✅ CORRECT VALUE
  autoSubmitted: true,
  useAIChecking: true
}
    ↓
Calculate partial marks for answered questions
    ↓
Create Submission document:
{
  quizId: "...",
  studentId: "...",
  score: 3,                        // Marks only for attempted Qs
  totalMarks: 10,
  percentage: 30,
  tabSwitchCount: 1,              // ✅ SAVED
  autoSubmitted: true,
  submittedAt: Date.now()
}
    ↓
Return submission to frontend
```

### 3. Frontend Receives Response

```
Response:
{
  submission: {
    _id: "...",
    score: 3,
    totalMarks: 10,
    percentage: 30,
    tabSwitchCount: 1             // ✅ Received
  },
  message: "Quiz submitted successfully"
}
    ↓
Set submissionResult and display:
- Score: 3/10 (30%)
- Tab Switches: 1
- ⚠️ Violation Detected: Tab Switch
- "A detailed report has been sent to your instructor"
```

### 4. PDF Generated & Sent to Teacher

```
Frontend calls: generateAndSendPDF(submissionId)
    ↓
Backend generateAndSendPDF controller:
  - Fetches submission (with tabSwitchCount: 1)
  - Fetches violations (tab-switch type)
  - Generates PDF with pdfkit showing:
    * Student name
    * Questions answered
    * Marks earned
    * ⚠️ VIOLATION DETECTED: Tab Switch (1 switches)
    * Score: 3/10 (30%)
  - Sends PDF to teacher via email
```

### 5. Teacher Sees Dashboard

```
Teacher views: /teacher/quiz-results/[quizId]
    ↓
Fetches: getSubmissionsByQuiz(quizId)
    ↓
For each submission, checks tabSwitchCount:
  - If tabSwitchCount > 0:
    * Table shows: ⚠️ TAB SWITCH badge (red)
    * Tab Switches column shows: 1 (bold red)
  - If tabSwitchCount === 0:
    * Table shows: ✓ Clean badge (green)
    * Tab Switches column shows: 0 (gray)
    ↓
Statistics card shows: "Violations Detected: X"
(X = count of students with tabSwitchCount > 0)
    ↓
Violation Summary section shows:
- Student name: "awais fateh"
- Tab switches: 1
- Score: 3/10 (30%)
```

## Files Modified

1. **`/frontend/app/student/quiz-attempt/[id]/page.jsx`**
   - Fixed tab switch detection logic
   - Added `handleSubmitWithCount()` helper function
   - Ensures correct `tabSwitchCount` is sent to backend

## Testing Checklist

- [ ] Student switches tab → Alert appears
- [ ] Violation logged to database
- [ ] Submission created with `tabSwitchCount: 1`
- [ ] Student sees "⚠️ Violation Detected: Tab Switch"
- [ ] Dashboard shows "⚠️ TAB SWITCH" badge
- [ ] Dashboard shows correct tab switch count (not 0)
- [ ] PDF generated and sent to teacher email
- [ ] PDF shows violation details clearly

## Expected Behavior After Fix

- "gg" student: Tab Switches = 1, Badge = ⚠️ TAB SWITCH
- "awais fateh" student: Tab Switches = 1, Badge = ⚠️ TAB SWITCH
- NOT showing: Tab Switches = 0, Badge = ✓ Clean
