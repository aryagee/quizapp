# Tab Switch Feature - Code Reference & Architecture

## 🏗️ System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     STUDENT BROWSER (FRONTEND)                  │
│                                                                   │
│  Quiz Attempt Page (/student/quiz-attempt/[id])                │
│  ├─ Display questions & options                                │
│  ├─ Detect tab switch (visibilitychange, blur events)          │
│  ├─ On tab switch → Auto-submit quiz                           │
│  │  └─ POST /submission/submit {answers, tabSwitchCount}       │
│  ├─ Receive submission response {submissionId, score}          │
│  ├─ Call generateAndSendPDF(submissionId)                      │
│  │  └─ POST /submission/pdf/{submissionId}                     │
│  └─ Display results with violation warning                     │
│                                                                   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                   (HTTPS/REST API)
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
        ▼                                       ▼
┌──────────────────────┐            ┌──────────────────────┐
│   BACKEND SERVER     │            │    EMAIL SERVICE     │
│   (Node.js Express)  │            │    (Gmail/Nodemailer)│
│                      │            │                      │
│  submissionController│            │  sendPDFToTeacher()  │
│  ├─ submitQuiz       │            │  └─ nodemailer       │
│  │  ├─ Check existing│            │     .sendMail()      │
│  │  ├─ Calc marks    │            │                      │
│  │  └─ Save submit   │            │  Sends to:           │
│  │                   │            │  teacher@example.com │
│  └─ generateAndSend  │            │  Subject: Quiz Alert │
│     PDF()            │            │  Attachment: PDF     │
│     ├─ Fetch submit  │            │                      │
│     ├─ Generate PDF  │            │                      │
│     │  (pdfkit)      │            │                      │
│     └─ Send email    │            │                      │
│                      │            │                      │
└───────┬──────────────┘            └──────────────────────┘
        │
        │ (MongoDB)
        │
        ▼
┌──────────────────────────┐
│   DATABASE (MongoDB)     │
├──────────────────────────┤
│  Submissions Collection  │
│  ├─ quizId              │
│  ├─ studentId           │
│  ├─ answers: [...]      │
│  ├─ score: 3            │
│  ├─ totalMarks: 10      │
│  ├─ percentage: 30      │
│  ├─ tabSwitchCount: 1   │
│  ├─ autoSubmitted: true │
│  └─ submittedAt: Date   │
│                          │
│  Violations Collection   │
│  ├─ submissionId        │
│  ├─ studentId           │
│  ├─ type: "tab-switch"  │
│  └─ createdAt: Date     │
└──────────────────────────┘
```

---

## 🔑 Key Code Snippets

### 1. Frontend: Tab Switch Detection

**File:** `frontend/app/student/quiz-attempt/[id]/page.jsx`

```jsx
// Detect when student switches tabs
useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.hidden && !submitted) {
      const newCount = tabSwitchCount + 1;
      setTabSwitchCount(newCount);

      alert(
        `⚠️ Tab switch detected!\n\nQuiz will be submitted immediately 
         due to tab switching policy.`
      );

      logViolation({
        quizId,
        type: "tab-switch",
        submissionId: null,
      });

      // Auto-submit immediately on first tab switch
      setTimeout(() => {
        handleSubmit();
      }, 500);
    }
  };

  const handleFocusOut = () => {
    if (!submitted) {
      const newCount = tabSwitchCount + 1;
      setTabSwitchCount(newCount);

      logViolation({
        quizId,
        type: "tab-switch",
        submissionId: null,
      });

      // Auto-submit immediately on window blur
      setTimeout(() => {
        handleSubmit();
      }, 500);
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("blur", handleFocusOut);

  return () => {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("blur", handleFocusOut);
  };
}, [submitted, quizId]);
```

### 2. Frontend: Submit and Send PDF

**File:** `frontend/app/student/quiz-attempt/[id]/page.jsx`

```jsx
const handleSubmit = async () => {
  try {
    setSubmitted(true);

    // Submit quiz with answers
    const response = await submitQuiz({
      quizId,
      answers: Object.entries(answers).map(([questionId, selectedOption]) => ({
        questionId,
        selectedOption,
      })),
      tabSwitchCount,
      autoSubmitted: timeLeft <= 0 || tabSwitchCount > 0,
      useAIChecking: true,
    }).unwrap();

    // Store results
    const resultData = {
      score: response.submission?.score || 0,
      totalMarks: response.submission?.totalMarks || quiz.totalMarks,
      percentage: response.submission?.percentage || 0,
      submissionId: response.submission?._id,
    };

    setSubmissionResult(resultData);

    // If tab switch occurred, generate and send PDF
    if (tabSwitchCount > 0 && response.submission?._id) {
      try {
        console.log("Generating and sending PDF to teacher...");
        const pdfResponse = await generateAndSendPDF(
          response.submission._id
        ).unwrap();
        console.log("PDF sent successfully:", pdfResponse);
      } catch (pdfError) {
        console.error("Error sending PDF:", pdfError);
        // Don't fail submission - continue even if PDF fails
      }
    }
  } catch (err) {
    console.error("Submission error:", err);
    setError(err.message || "Submission failed");
    setSubmitted(false);
  }
};
```

### 3. Backend: Generate and Send PDF

**File:** `backend/controllers/submissionController.js`

```javascript
// API Endpoint
exports.generateAndSendPDF = async (req, res) => {
  try {
    const { submissionId } = req.params;

    // Get submission with populated data
    const submission = await Submission.findById(submissionId)
      .populate("quizId")
      .populate("studentId", "name email");

    if (!submission) {
      return res.status(404).json({ message: "Submission not found" });
    }

    // Get violations for this submission
    const violations = await Violation.find({ submissionId });

    // Get quiz and teacher
    const quiz = submission.quizId;
    const teacher = await User.findById(quiz.teacherId);

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    // Generate PDF
    const pdfBuffer = await generateSubmissionPDF(submission, quiz, violations);

    // Send PDF via email to teacher
    await sendPDFToTeacher(
      teacher,
      submission.studentId,
      quiz,
      pdfBuffer,
      violations
    );

    res.json({
      success: true,
      message: "PDF generated and sent to teacher",
      email: teacher.email,
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    res.status(500).json({ message: error.message });
  }
};
```

### 4. Backend: PDF Generation Function

**File:** `backend/controllers/submissionController.js`

```javascript
async function generateSubmissionPDF(submission, quiz, violations) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument();
      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Title
      doc.fontSize(20).font("Helvetica-Bold").text("Quiz Submission Report", {
        align: "center",
      });
      doc.moveDown();

      // Student Information
      doc.fontSize(12).font("Helvetica-Bold").text("Student Information");
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Name: ${submission.studentId.name}`);
      doc.text(`Email: ${submission.studentId.email}`);
      doc.moveDown();

      // Quiz Information
      doc.fontSize(12).font("Helvetica-Bold").text("Quiz Information");
      doc.fontSize(10).font("Helvetica").text(`Quiz Title: ${quiz.title}`);
      doc.text(`Total Questions: ${quiz.questions.length}`);
      doc.text(`Total Marks: ${quiz.totalMarks}`);
      doc.moveDown();

      // Submission Details
      doc.fontSize(12).font("Helvetica-Bold").text("Submission Details");
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Score: ${submission.score}/${submission.totalMarks}`);
      doc.text(`Percentage: ${submission.percentage.toFixed(2)}%`);
      doc.text(`Questions Attempted: ${submission.answers.length}`);
      doc.text(
        `Questions Skipped: ${
          quiz.questions.length - submission.answers.length
        }`
      );
      doc.text(
        `Submitted At: ${new Date(submission.submittedAt).toLocaleString()}`
      );
      doc.moveDown();

      // Violation Information
      if (violations.length > 0) {
        doc.fontSize(12).font("Helvetica-Bold").text("⚠️ Violations Detected");
        doc.fontSize(10).font("Helvetica");

        const tabSwitches = violations.filter((v) => v.type === "tab-switch");
        const copyAttempts = violations.filter((v) => v.type === "copy-text");

        if (tabSwitches.length > 0) {
          doc.text(`Tab Switches: ${tabSwitches.length}`, { color: "red" });
        }
        if (copyAttempts.length > 0) {
          doc.text(`Copy/Paste Attempts: ${copyAttempts.length}`, {
            color: "red",
          });
        }

        if (submission.autoSubmitted) {
          doc.text(
            "⚠️ Quiz was AUTO-SUBMITTED due to violation (tab switch detected)",
            { color: "red", bold: true }
          );
        }
        doc.moveDown();
      }

      // Answer Details
      doc.fontSize(12).font("Helvetica-Bold").text("Answer Details");
      doc.fontSize(9).font("Helvetica");

      submission.answers.forEach((answer, idx) => {
        const question = quiz.questions.find(
          (q) => q._id.toString() === answer.questionId.toString()
        );
        if (question) {
          doc.text(`Q${idx + 1}: ${question.questionText}`, {
            underline: true,
          });
          doc.text(
            `Selected: ${
              question.options[answer.selectedOption] || "Not answered"
            }`
          );
          doc.text(`Correct: ${question.options[answer.correctOption]}`);
          doc.text(
            `Marks: ${answer.earnedMarks}/${answer.marks}`,
            answer.isCorrect ? { color: "green" } : { color: "red" }
          );
          doc.moveDown(0.3);
        }
      });

      // Footer
      doc
        .fontSize(8)
        .text(`Generated on: ${new Date().toLocaleString()}`, {
          align: "center",
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
```

### 5. Backend: Email Sending Function

**File:** `backend/controllers/submissionController.js`

```javascript
async function sendPDFToTeacher(teacher, student, quiz, pdfBuffer, violations) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn("Email service not configured. Skipping notification.");
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    const tabSwitches = violations.filter(
      (v) => v.type === "tab-switch"
    ).length;
    const copyAttempts = violations.filter(
      (v) => v.type === "copy-text"
    ).length;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: teacher.email,
      subject: `Quiz Submission Alert: ${student.name} - ${quiz.title}`,
      html: `
        <h2>Quiz Submission Report</h2>
        <p>A student has submitted the quiz with violations detected.</p>
        
        <h3>Student Details:</h3>
        <ul>
          <li><strong>Name:</strong> ${student.name}</li>
          <li><strong>Email:</strong> ${student.email}</li>
        </ul>
        
        <h3>Quiz Details:</h3>
        <ul>
          <li><strong>Title:</strong> ${quiz.title}</li>
          <li><strong>Score:</strong> Auto-submitted due to violation</li>
        </ul>
        
        <h3>Violations Detected:</h3>
        <ul>
          <li><strong>Tab Switches:</strong> ${tabSwitches}</li>
          <li><strong>Copy/Paste Attempts:</strong> ${copyAttempts}</li>
          <li><strong>Total Violations:</strong> ${violations.length}</li>
        </ul>
        
        <p><strong style="color:red;">⚠️ NOTE:</strong> This submission was 
        automatically submitted due to policy violation (tab switch detected).</p>
        
        <p>Please see the attached PDF for detailed submission report.</p>
      `,
      attachments: [
        {
          filename: `${student.name}_${quiz.title}_submission.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    };

    await transporter.sendMail(mailOptions);
    console.log(`PDF sent to teacher: ${teacher.email}`);
  } catch (emailError) {
    console.error("Error sending email:", emailError);
    // Don't throw - allow response even if email fails
  }
}
```

### 6. Frontend: Results Display with Violation Warning

**File:** `frontend/app/student/quiz-attempt/[id]/page.jsx`

```jsx
if (submitted) {
  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-4xl font-bold text-green-600 mb-6">
          ✅ Quiz Submitted!
        </h1>
        <div className="space-y-4 text-gray-700">
          {/* Score Display */}
          <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
            <p className="text-lg">
              <span className="font-bold text-green-700">Score:</span>{" "}
              <span className="text-2xl font-bold text-green-600">
                {submissionResult?.score || 0}
              </span>
              <span className="text-xl"> / {submissionResult?.totalMarks || quiz.totalMarks}</span>
            </p>
          </div>

          {/* Percentage Display */}
          <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
            <p className="text-lg">
              <span className="font-bold text-blue-700">Percentage:</span>{" "}
              <span className="text-2xl font-bold text-blue-600">
                {parseFloat(submissionResult?.percentage || 0).toFixed(2)}%
              </span>
            </p>
          </div>

          {/* Violation Warning */}
          {tabSwitchCount > 0 && (
            <div className="bg-red-50 p-4 rounded-lg border-2 border-red-200">
              <p className="text-lg font-semibold text-red-700">
                ⚠️ Violation Detected: Tab Switch
              </p>
              <p className="text-red-600 mt-2">
                Your quiz was automatically submitted due to tab switch
                violation. A detailed report has been sent to your instructor.
              </p>
            </div>
          )}

          {/* Violation Statistics */}
          <div className="space-y-2 mt-6 pt-6 border-t-2">
            <p>
              <span className="font-semibold">Time Taken:</span>{" "}
              {formatTime(quiz.duration * 60 - (timeLeft || 0))}
            </p>
            <p>
              <span className="font-semibold">Tab Switches:</span>{" "}
              <span
                className={tabSwitchCount > 0 ? "text-red-600 font-bold" : ""}
              >
                {tabSwitchCount}
              </span>
            </p>
            <p>
              <span className="font-semibold">Copy Attempts:</span>{" "}
              <span
                className={copyAttempts > 0 ? "text-red-600 font-bold" : ""}
              >
                {copyAttempts}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## 📋 API Routes

```javascript
// New Route
POST /submission/pdf/:submissionId
  - Auth: Required (JWT token)
  - Content-Type: application/json
  - Parameters:
    - submissionId (in URL path)
  - Response:
    {
      "success": true,
      "message": "PDF generated and sent to teacher",
      "email": "teacher@example.com"
    }
  - Side Effects:
    - Generates PDF document
    - Sends email with PDF attachment
    - Logs errors but doesn't fail if email fails
```

---

## 🔄 State Management Flow

### Frontend RTK Query

```typescript
// Query
useGetShuffledQuizQuery(quizId)
  ↓
// Mutations
useSubmitQuizMutation() → POST /submission/submit
useLogViolationMutation() → POST /submission/violation
useGenerateAndSendPDFMutation() → POST /submission/pdf/:submissionId
useCheckQuizSubmissionQuery() → GET /submission/check/:quizId

// Cache Invalidation
invalidatesTags: ["Submission"]
```

### Local Component State

```javascript
const [answers, setAnswers] = useState({});
const [submitted, setSubmitted] = useState(false);
const [submissionResult, setSubmissionResult] = useState(null);
const [tabSwitchCount, setTabSwitchCount] = useState(0);
const [timeLeft, setTimeLeft] = useState(null);
const [error, setError] = useState(null);
```

---

## 📊 Database Queries

### Create Violation

```javascript
await Violation.create({
  submissionId,
  studentId: req.user._id,
  quizId,
  type: "tab-switch",
});
```

### Fetch for PDF Generation

```javascript
const submission = await Submission.findById(submissionId)
  .populate("quizId")
  .populate("studentId", "name email");

const violations = await Violation.find({ submissionId });

const teacher = await User.findById(quiz.teacherId);
```

### Check for Duplicates

```javascript
const existingSubmission = await Submission.findOne({
  quizId: quizId,
  studentId: req.user._id,
});
```

---

## ⚙️ Configuration

### .env File

```bash
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-16-digit-password

# Database
MONGODB_URI=your-mongodb-connection-string

# Server
PORT=5000

# Auth
JWT_SECRET=your-jwt-secret
```

### package.json Dependencies

```json
{
  "dependencies": {
    "pdfkit": "^0.15.0",
    "nodemailer": "^7.0.10",
    "mongoose": "^8.20.0",
    "express": "^5.1.0"
  }
}
```

---

## 🎯 Key Implementation Points

1. **Immediate Submission**: First tab switch triggers auto-submit immediately
2. **Partial Marks**: Only attempted questions contribute to score
3. **Violation Tracking**: Each violation logged separately in database
4. **PDF with Violation**: Clear ⚠️ warning on PDF about auto-submission
5. **Teacher Notification**: Email sent automatically with PDF
6. **One-Time Attempt**: Submission record prevents retake
7. **Error Resilience**: Submission succeeds even if email fails
8. **User Feedback**: Red warning box tells student report sent to teacher

---

## 🚀 Ready to Test!

All code is implemented and both servers are running. You can now test the feature by:

1. Starting a quiz as a student
2. Answering some questions
3. Switching tabs
4. Observing auto-submit and violation handling
5. Checking teacher receives PDF email

Happy testing! 🎉
