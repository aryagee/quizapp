# 🎯 Quick Test Guide - Quiz Attempt Feature

## What's New

✅ Click "Start Quiz Now" → Quiz loads properly (no more 404)
✅ Real quiz questions displayed
✅ Tab switch detection → Auto-submits quiz
✅ Copy/paste disabled
✅ Violation tracking

## How to Test (5 minutes)

### Step 1: Start Backend & Frontend

```powershell
# Terminal 1
cd backend
npm start

# Terminal 2 (new terminal)
cd frontend
npm run dev
```

Wait for both to be ready:

- Backend: "Server running on port 5000"
- Frontend: "Ready in X.Xs"

### Step 2: Login as Student

1. Open http://localhost:3000
2. Click "Sign In as Student"
3. **Email:** `junaidnaveed030000@gmail.com`
4. **Password:** `student123`
5. Click "Sign In"

### Step 3: Join Class

1. Click "Join Class" button
2. **Code:** `ALF5RS`
3. Click "Join Class"
4. Wait for page to refresh - should see quizzes

### Step 4: Start Quiz

1. Click "Start Quiz Now" on any quiz card
2. **Expected:** Quiz page loads with:
   - Quiz title at top
   - Current question with 4 options
   - Timer showing countdown
   - Previous/Next buttons
   - Question navigator showing Q1, Q2, etc.

### Step 5: Test Anti-Cheat Features

#### Test A: Answer & Submit Normally

1. Click option A on question 1
2. Click "Next Question"
3. Click option B on question 2
4. Click "Submit Quiz"
5. ✅ Should see: "Quiz Submitted!" with success checkmark

#### Test B: Tab Switch (Auto-Submit)

1. Go back and start the quiz again
2. Answer question 1
3. **Switch to another tab** (Alt+Tab or click another tab)
4. **Return to quiz**
5. ✅ Should see: "Quiz Submitted!" with message "⚠️ Tab switches detected: 1"

#### Test C: Copy Prevention

1. Start quiz again
2. Try to **select text** from question
3. ✅ Text should not select (appear grayed out)
4. Try **Ctrl+C** on option text
5. ✅ Copy should be blocked (no visual feedback but it's blocked)

### Step 6: Verify in Database

#### Check Backend Console

You should see:

```
[QUIZ] getShuffledQuiz: Returning quiz with X questions
[SUBMISSION] Quiz submitted successfully
[VIOLATION] Tab switch recorded (if you switched tabs)
```

#### Check Database (MongoDB Atlas)

1. Go to MongoDB Atlas console
2. Navigate to: `ac-6s2vdik` cluster → `ai_quiz_system` database
3. Check Collections:
   - **submissions**: New record with your answers
   - **violations**: Record showing tab_switch if you switched tabs

## Expected Results

### Successful Quiz Attempt

```
✅ Page loads with quiz
✅ Questions display correctly
✅ Timer counts down
✅ Navigation works
✅ Submit button functional
✅ Success message appears
✅ No violations (if you didn't switch tabs)
```

### Tab Switch Violation

```
✅ Tab switch detected
✅ Auto-submission triggered
✅ Success message shows: "Tab switches detected: 1"
✅ Violation record in database
```

### Copy/Paste Disabled

```
✅ Cannot select question text
✅ Cannot copy text (Ctrl+C blocked)
✅ Cannot paste (Ctrl+V blocked)
✅ But can still read and answer questions
```

## Troubleshooting Quick Fixes

### "Quiz not found" Error

- Check quiz start time in database
- Quiz must be in "scheduled" or "active" status
- If status is "draft", create a new quiz as teacher

### Page shows loading spinner forever

- Check backend is running on port 5000
- Check browser console for network errors
- Try refreshing page

### Tab switch doesn't trigger auto-submit

- Make sure you actually leave the tab/window
- Use Alt+Tab or click another application
- Doesn't work if using DevTools - toggle it off first

### Questions don't show up

- Check backend logs for errors
- Verify quiz has questions (not empty)
- Try different quiz if available

## Backend Logs to Look For

When you start quiz:

```
[QUIZ] getShuffledQuiz called for quiz: {quizId}
[QUIZ] Returning quiz with 2 questions to student
```

When you submit:

```
[SUBMISSION] submitQuiz called
[SUBMISSION] Quiz submitted successfully
Score: 50/100 (50%)
```

When you switch tabs:

```
[VIOLATION] Tab switch violation recorded
studentId: {studentId}
type: tab_switch
```

## Important Notes

1. **Quiz Must Be Active**: Quiz must have startTime in past and endTime in future
2. **Tab Switch = Auto-Submit**: Don't test this unless ready to submit
3. **Only One Quiz Allowed**: Can only start one quiz at a time
4. **Timer Is Real**: If you don't submit, quiz auto-submits when timer hits 0:00
5. **Violations Recorded**: All suspicious activities logged to backend

## Files Changed

This implementation modified:

- ✅ `/frontend/app/student/quiz-attempt/page.jsx` - Complete rewrite
- ✅ `/backend/models/submission.js` - Added new fields
- ⚪ Other files unchanged

## Next Steps After Testing

1. **Report any bugs** with exact error messages
2. **Suggest improvements** for UI/UX
3. **Test with teacher account** to create new quizzes
4. **Load test** with multiple students

## Quick Commands for Testing

```bash
# Kill backend if stuck
taskkill /F /IM node.exe

# Check if port 5000 is in use
Get-NetTCPConnection -LocalPort 5000

# Clear browser cache (Ctrl+Shift+Delete in Chrome)
# Then refresh page
```

## Success Indicators

### ✅ Everything Works When:

- Quiz loads in < 2 seconds
- Questions display clearly with options
- Timer counts down smoothly
- Clicking options works instantly
- Submit completes in < 1 second
- Success message appears
- No errors in browser console
- No errors in backend logs

### ⚠️ Issues to Report:

- Long loading times (> 5 seconds)
- Questions don't display
- Can't select answers
- Submit button unresponsive
- Success message doesn't appear
- Browser console errors
- Backend errors in logs

---

**Test it out and let me know if everything works!** 🎉
