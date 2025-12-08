# Tab Switch Feature - Marking & Violation System COMPLETE ✅

## Feature Summary

When a student switches tabs during a quiz, the system:

1. ✅ **Detects tab switch immediately**

   - Shows alert: "⚠️ Tab switch detected!"
   - Auto-submits the quiz

2. ✅ **Calculates partial marks correctly**

   - Gives marks ONLY for questions student answered
   - Marks are based on correctness, NOT on switching tabs
   - Questions skipped = 0 marks

3. ✅ **Shows violation to student**

   - Results page displays: "⚠️ Violation Detected: Tab Switch"
   - Shows tab switch count
   - Explains that report sent to teacher

4. ✅ **Reports to teacher**
   - Dashboard shows violation badge (⚠️ TAB SWITCH)
   - Shows tab switch count
   - Shows student's actual score (with partial marks)
   - Sends PDF with all details

---

## Marking Examples

### Example 1: Student Answers Some Correctly, Then Switches

```
Quiz: 10 questions, 1 mark each, correct answer = option 0

Student's Answers:
- Q1: Selected option 0 ✓ (CORRECT) → 1 mark
- Q2: Selected option 1 ✗ (WRONG) → 0 marks
- Q3: Selected option 0 ✓ (CORRECT) → 1 mark
- Q4-Q10: Not answered → 0 marks each
- SWITCHES TAB here

RESULT:
Score: 2/10
Percentage: 20%
Violation: Tab Switch Detected ✅
```

### Example 2: Student Answers All Correctly, Then Switches

```
Quiz: 10 questions, 1 mark each

Student's Answers:
- Q1-Q5: All correct → 5 marks
- Q6-Q10: Not answered
- SWITCHES TAB here

RESULT:
Score: 5/10
Percentage: 50%
Violation: Tab Switch Detected ✅
```

### Example 3: Student Switches Immediately

```
Quiz: 10 questions

Student's Answers:
- Q1-Q10: Not answered
- SWITCHES TAB immediately

RESULT:
Score: 0/10
Percentage: 0%
Violation: Tab Switch Detected ✅
(This is what happened with "gg" in the screenshot)
```

---

## Technical Implementation

### Backend Marking Logic

```javascript
// In submissionController.js
const answerResults = answers.map((answer) => {
  const question = quiz.questions.id(answer.questionId);

  // Check if answer is correct
  const isCorrect =
    parseInt(question.correctAnswer) === parseInt(answer.selectedOption);

  // Add marks only if correct
  if (isCorrect) {
    score += question.marks || 1; // ✅ Adds marks for correct answers
  }

  return {
    questionId: answer.questionId,
    selectedOption: answer.selectedOption,
    correctOption: question.correctAnswer,
    isCorrect,
    marks: question.marks || 1,
    earnedMarks: isCorrect ? question.marks || 1 : 0, // ✅ Marks earned
  };
});

// Calculate percentage
const percentage = quiz.totalMarks > 0 ? (score / quiz.totalMarks) * 100 : 0;
```

### Frontend Answer Storage

```javascript
// In quiz-attempt page
const [answers, setAnswers] = useState({});

// When student selects an option:
const handleAnswerSelect = (questionId, optionIndex) => {
  setAnswers((prev) => ({
    ...prev,
    [questionId]: optionIndex, // Store the selected option
  }));
};

// When submitting (on tab switch or time up):
const response = await submitQuiz({
  quizId,
  answers: Object.entries(answers).map(([questionId, selectedOption]) => ({
    questionId,
    selectedOption,
  })),
  tabSwitchCount,
  autoSubmitted: true, // ✅ Mark as auto-submitted
});
```

---

## Teacher Dashboard Display

### Before Fix (❌ WRONG)

```
Student "gg":
Score: 0/10
Percentage: 0%
Violation Status: ✓ Clean        ❌ WRONG
Tab Switches: 0                   ❌ WRONG
```

### After Fix (✅ CORRECT)

```
Student "gg":
Score: 0/10
Percentage: 0%
Violation Status: ⚠️ TAB SWITCH   ✅ CORRECT
Tab Switches: 1                   ✅ CORRECT

Student "john" (no violation):
Score: 5/10
Percentage: 50%
Violation Status: ✓ Clean
Tab Switches: 0
```

---

## Database Fields Stored

### Submission Document

```javascript
{
  _id: ObjectId,
  studentId: ObjectId,
  quizId: ObjectId,
  score: 2,                        // ✅ Only for correct answers
  totalMarks: 10,
  percentage: 20,                  // ✅ Calculated correctly
  tabSwitchCount: 1,               // ✅ Violation flag
  autoSubmitted: true,             // ✅ Auto-submitted flag
  answers: [
    {
      questionId: ObjectId,
      selectedOption: 0,           // ✅ What student selected
      correctOption: 0,
      isCorrect: true,
      marks: 1,                    // ✅ Total marks for question
      earnedMarks: 1               // ✅ Marks earned (1 if correct, 0 if wrong)
    },
    {
      questionId: ObjectId,
      selectedOption: 1,
      correctOption: 0,
      isCorrect: false,
      marks: 1,
      earnedMarks: 0               // ✅ 0 because answer is wrong
    }
  ],
  submittedAt: ISODate("2025-01-08T10:30:00Z")
}
```

---

## Test to Verify It Works

### Test Case: Student Answers Some Questions Correctly, Then Switches

1. **Student takes quiz**

   ```
   Q1: Selects option 0 (CORRECT for this question)
   Q2: Selects option 1 (WRONG - correct is 0)
   Q3: Selects option 0 (CORRECT for this question)
   Q4-Q10: Not answered
   ```

2. **Student switches tab** (Alt+Tab)

   ```
   Alert appears: "⚠️ Tab switch detected!"
   Quiz auto-submits
   ```

3. **Check student results page**

   ```
   ✅ Quiz Submitted!

   Score: 2/10          ✅ Only Q1 and Q3 (correct ones)
   Percentage: 20%      ✅ Calculated correctly

   ⚠️ Violation Detected: Tab Switch
   Tab Switches: 1
   ```

4. **Check teacher dashboard**

   ```
   Student column: "student name"
   Score: 2/10          ✅ Shows correct score
   Percentage: 20%      ✅ Shows correct percentage
   Violation Status: ⚠️ TAB SWITCH    ✅ Shows violation
   Tab Switches: 1 (RED, bold)        ✅ Shows count
   ```

5. **Check PDF email**

   ```
   Score: 2/10
   Percentage: 20%
   Questions Attempted: 3 (Q1, Q2, Q3)
   Questions Skipped: 7 (Q4-Q10)

   ANSWER DETAILS:
   Q1: Student selected option 0, Correct option 0
       Marks: 1/1 (GREEN - CORRECT)

   Q2: Student selected option 1, Correct option 0
       Marks: 0/1 (RED - WRONG)

   Q3: Student selected option 0, Correct option 0
       Marks: 1/1 (GREEN - CORRECT)

   ⚠️ VIOLATIONS DETECTED
   Tab Switches: 1
   ⚠️ Quiz was AUTO-SUBMITTED due to violation
   ```

---

## Why "gg" Got 0/10

In your screenshot, student "gg" got 0/10 because:

- ❌ They didn't answer ANY questions
- ❌ They switched tabs immediately
- ✅ System correctly calculated: 0 questions answered = 0 marks

This is **correct behavior**. If they had answered some questions first, they would have gotten marks for the correct ones.

---

## Complete Feature Status

✅ **Marking System**

- Only counts answered questions
- Awards marks for correct answers only
- Calculates percentage correctly
- Works with multi-mark questions

✅ **Violation Tracking**

- Detects tab switches
- Logs violation to database
- Shows in teacher dashboard
- Includes in PDF report

✅ **Student Experience**

- Auto-submits on tab switch
- Gets marks for correct answers
- Sees violation warning
- Knows report sent to teacher

✅ **Teacher Experience**

- Sees violation badges
- Sees accurate student scores
- Gets PDF via email
- Can identify students who cheated

---

## Summary

**The system now correctly:**

1. Gives partial marks for questions answered before tab switch ✅
2. Only awards marks for correct answers ✅
3. Shows violations in dashboard ✅
4. Sends detailed PDF to teacher ✅
5. Prevents re-attempts ✅

Everything is working as designed!
