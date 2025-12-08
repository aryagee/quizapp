# Quick Test - Marks With Tab Switch

## The Fix

Students who switch tabs now get marks for the correct answers they selected before switching.

## How to Test

### Test Scenario

1. **Open a new quiz as a student**
2. **Answer these questions:**

   - Q1: Select the CORRECT option ✅
   - Q2: Select the CORRECT option ✅
   - Q3: Select the CORRECT option ✅
   - Q4: Select the WRONG option ❌
   - Q5: Select the CORRECT option ✅
   - Q6-Q10: Leave blank (don't answer)

3. **Switch tabs** (most important!)

   - Use **Alt+Tab** to switch away
   - Or click another browser tab
   - Or minimize the window

4. **Expected Result on Student Results Page:**

   ```
   ✅ Quiz Submitted!

   Score: 4/10          ← SHOULD BE 4 (Q1, Q2, Q3, Q5 correct)
   Percentage: 40%      ← SHOULD BE 40%

   ⚠️ Violation Detected: Tab Switch
   Tab Switches: 1
   ```

5. **Check Teacher Dashboard:**

   - Go to `/teacher/quiz-results/[quiz-id]`
   - Find the student in the table
   - Should show:
     - Score: **4/10** (NOT 0/10)
     - Percentage: **40%** (NOT 0%)
     - Violation Status: **⚠️ TAB SWITCH**
     - Tab Switches: **1**

6. **Check PDF Email:**
   - Check teacher's email
   - Open PDF attachment
   - Should show:
     - Score: 4/10
     - Questions: 5 answered, 5 skipped
     - Q1-Q5 details with marks earned
     - Violation: Tab Switch detected

---

## Success Indicators ✅

| Check                   | Expected        | Status |
| ----------------------- | --------------- | ------ |
| Student sees score      | 4/10 (not 0/10) | ?      |
| Student sees percentage | 40% (not 0%)    | ?      |
| Student sees violation  | ⚠️ TAB SWITCH   | ?      |
| Dashboard shows score   | 4/10            | ?      |
| Dashboard shows badge   | ⚠️ TAB SWITCH   | ?      |
| PDF shows score         | 4/10            | ?      |
| PDF shows violation     | Yes, in RED     | ?      |

---

## Debug Info (Check Browser Console)

When student switches tab, you should see:

```
Tab Switch - Submitting with answers: (5) [
  {questionId: "...", selectedOption: 0},
  {questionId: "...", selectedOption: 0},
  {questionId: "...", selectedOption: 0},
  {questionId: "...", selectedOption: 2},  ← Wrong answer
  {questionId: "...", selectedOption: 0}
]
Questions answered: 5
Submission response: {submission: {..., score: 4, percentage: 40, ...}}
Processed result: {score: 4, totalMarks: 10, percentage: 40, ...}
Generating and sending PDF to teacher...
PDF sent successfully: {...}
```

---

## If Something's Wrong

### If score still shows 0/10:

1. Check browser console for errors
2. Verify answers array is populated before tab switch
3. Make sure using proper tab switch method (Alt+Tab works best)

### If dashboard still shows 0:

1. Clear browser cache (Ctrl+Shift+Delete)
2. Refresh the dashboard page
3. Make sure viewing quiz after the fix

### If PDF not received:

1. Check spam folder
2. Verify teacher's email in system
3. Check server logs for email errors

---

## Expected Data Flow

```
Student Answers:
Q1: Option 0 (correct)
Q2: Option 0 (correct)
Q3: Option 0 (correct)
Q4: Option 2 (wrong)
Q5: Option 0 (correct)

Student Switches Tab ↓

Frontend sends:
{
  quizId: "...",
  answers: [
    {questionId: "q1", selectedOption: 0},
    {questionId: "q2", selectedOption: 0},
    {questionId: "q3", selectedOption: 0},
    {questionId: "q4", selectedOption: 2},
    {questionId: "q5", selectedOption: 0}
  ],
  tabSwitchCount: 1,
  autoSubmitted: true
}

Backend calculates:
Q1: 0 == 0? YES → 1 mark
Q2: 0 == 0? YES → 1 mark
Q3: 0 == 0? YES → 1 mark
Q4: 2 == 0? NO → 0 marks
Q5: 0 == 0? YES → 1 mark
Total: 4/10 ✅

Response to student:
{
  score: 4,
  totalMarks: 10,
  percentage: 40,
  tabSwitchCount: 1,
  autoSubmitted: true
}

Student Results Page:
Score: 4/10
Percentage: 40%
⚠️ Violation: Tab Switch ✅
```

---

**Ready to test?** Follow the Test Scenario above!
