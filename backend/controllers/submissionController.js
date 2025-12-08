const Submission = require("../models/submission");
const Violation = require("../models/violation");
const Quiz = require("../models/quiz");
const User = require("../models/user");
const { checkAnswersWithAI } = require("../services/aiService");
const nodemailer = require("nodemailer");
const PDFDocument = require("pdfkit");

exports.submitQuiz = async (req, res) => {
  try {
    const { quizId, answers, tabSwitchCount, autoSubmitted, useAIChecking } =
      req.body;

    // CHECK: Prevent multiple submissions from same student
    const existingSubmission = await Submission.findOne({
      quizId: quizId,
      studentId: req.user._id,
    });

    if (existingSubmission) {
      return res.status(400).json({
        message:
          "You have already submitted this quiz. Only one attempt is allowed.",
      });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    let score = 0;
    let detailedFeedback = [];
    let aiAnalysis = null;

    console.log("=== SUBMISSION VALIDATION ===");
    console.log("Quiz Total Marks:", quiz.totalMarks);
    console.log("Total Questions:", quiz.questions.length);
    console.log("Answers Received:", answers.length);

    // Log each question's marks and full structure
    quiz.questions.forEach((q, idx) => {
      console.log(
        `Q${idx + 1}: marks=${q.marks}, correctAnswer=${
          q.correctAnswer
        }, questionText="${q.questionText?.substring(0, 50)}..."`
      );
      console.log(`  Full question object:`, JSON.stringify(q, null, 2));
    });

    // Standard answer checking - Fixed: correctly map answers to questions
    // IMPORTANT: Award marks to ALL students (including violators) based on correct answers
    const answerResults = answers.map((answer) => {
      const question = quiz.questions.id(answer.questionId);
      if (!question) {
        console.log("WARNING: Question not found for ID:", answer.questionId);
        return null;
      }

      // Ensure marks is always a number (default to 1 if missing)
      const questionMarks =
        question.marks && question.marks > 0 ? question.marks : 1;

      // Compare the selected option index with the correct answer index
      const isCorrect =
        parseInt(question.correctAnswer) === parseInt(answer.selectedOption);

      console.log(
        `Answer for Q${answer.questionId}: selected=${answer.selectedOption}, correct=${question.correctAnswer}, isCorrect=${isCorrect}, marks=${questionMarks}`
      );

      // Award marks if answer is correct (applies to ALL students, violators included)
      if (isCorrect) {
        score += questionMarks;
        console.log(
          `  ✓ CORRECT: Awarded ${questionMarks} marks. Total score now: ${score}`
        );
      } else {
        console.log(`  ✗ WRONG: No marks awarded. Total score still: ${score}`);
      }

      return {
        questionId: answer.questionId,
        selectedOption: answer.selectedOption,
        correctOption: question.correctAnswer,
        isCorrect,
        marks: questionMarks,
        earnedMarks: isCorrect ? questionMarks : 0,
      };
    });

    console.log("=== FINAL RESULT ===");
    console.log("Total Score:", score);
    console.log("Total Marks:", quiz.totalMarks);
    console.log("Percentage:", ((score / quiz.totalMarks) * 100).toFixed(2));
    console.log("==================");

    const percentage =
      quiz.totalMarks > 0 ? (score / quiz.totalMarks) * 100 : 0;

    // Use AI for detailed feedback ONLY (not for scoring)
    if (useAIChecking) {
      try {
        const studentAnswersArray = answers.map((a) => a.selectedOption);
        aiAnalysis = await checkAnswersWithAI(
          quiz.questions,
          studentAnswersArray
        );
        detailedFeedback = aiAnalysis.detailedFeedback;
        console.log("AI Analysis - Earned Marks:", aiAnalysis.earnedMarks);
        console.log("Manual Calculation - Earned Marks:", score);
        // NOTE: We use the manual score calculation, not AI's score
        // because our manual calculation is more reliable
      } catch (aiError) {
        console.error("AI checking failed:", aiError);
        // Continue without AI feedback
      }
    }

    const submission = await Submission.create({
      quizId,
      studentId: req.user._id,
      answers: answerResults.filter((a) => a !== null),
      score, // Use manually calculated score (most accurate)
      totalMarks: quiz.totalMarks,
      percentage,
      tabSwitchCount,
      autoSubmitted,
      detailedFeedback,
      aiAnalysis,
    });

    res.status(201).json({
      submission,
      message: "Quiz submitted successfully",
      score,
      totalMarks: quiz.totalMarks,
      percentage: percentage.toFixed(2),
      grade: getGrade(percentage), // Use grade from manual calculation
    });
  } catch (error) {
    console.error("Submission error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Helper function for grade calculation
function getGrade(percentage) {
  if (percentage >= 90) return "A+";
  if (percentage >= 85) return "A";
  if (percentage >= 80) return "A-";
  if (percentage >= 75) return "B+";
  if (percentage >= 70) return "B";
  if (percentage >= 65) return "B-";
  if (percentage >= 60) return "C+";
  if (percentage >= 55) return "C";
  if (percentage >= 50) return "C-";
  if (percentage >= 45) return "D";
  return "F";
}

exports.logViolation = async (req, res) => {
  try {
    const { quizId, type, submissionId } = req.body;

    const violation = await Violation.create({
      submissionId,
      studentId: req.user._id,
      quizId,
      type,
    });

    res.status(201).json(violation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSubmissionsByQuiz = async (req, res) => {
  try {
    const submissions = await Submission.find({ quizId: req.params.quizId })
      .populate("studentId", "name email")
      .sort("-submittedAt");

    // Group by studentId and get only the LATEST submission per student
    const latestSubmissions = {};
    const uniqueSubmissions = [];

    for (let submission of submissions) {
      const studentId = submission.studentId._id.toString();
      if (!latestSubmissions[studentId]) {
        latestSubmissions[studentId] = submission;
        uniqueSubmissions.push(submission);
      }
    }

    // Get violations for each unique submission
    for (let submission of uniqueSubmissions) {
      const violations = await Violation.find({ submissionId: submission._id });
      submission._doc.violations = violations;
    }

    res.json(uniqueSubmissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMySubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({ studentId: req.user._id })
      .populate("quizId", "title totalMarks")
      .sort("-submittedAt");

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Check if student has already submitted a quiz
exports.checkQuizSubmission = async (req, res) => {
  try {
    const { quizId } = req.params;

    const existingSubmission = await Submission.findOne({
      quizId: quizId,
      studentId: req.user._id,
    });

    res.json({
      submitted: !!existingSubmission,
      submission: existingSubmission || null,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Generate PDF with violation info and send to teacher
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
      violations,
      submission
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

// Helper function to generate PDF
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

      // Student Info
      doc.fontSize(12).font("Helvetica-Bold").text("Student Information");
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Name: ${submission.studentId.name}`);
      doc.text(`Email: ${submission.studentId.email}`);
      doc.moveDown();

      // Quiz Info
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

      // Violation Info
      if (violations.length > 0 || submission.tabSwitchCount > 0) {
        doc.fontSize(12).font("Helvetica-Bold").text("⚠️ VIOLATIONS DETECTED", {
          color: "#d32f2f",
        });
        doc.fontSize(10).font("Helvetica");

        const tabSwitches = violations.filter((v) => v.type === "tab-switch");
        const copyAttempts = violations.filter((v) => v.type === "copy-text");

        // Show tab switch count from submission document (primary source)
        if (submission.tabSwitchCount > 0) {
          doc.text(`❌ Tab Switches: ${submission.tabSwitchCount}`, {
            color: "#d32f2f",
            underline: true,
          });
        }

        if (copyAttempts.length > 0) {
          doc.text(`❌ Copy/Paste Attempts: ${copyAttempts.length}`, {
            color: "#d32f2f",
          });
        }

        if (submission.autoSubmitted) {
          doc.text("❌ Quiz was AUTO-SUBMITTED due to violation", {
            color: "#d32f2f",
          });
        }

        // IMPORTANT: Show that marks were still awarded
        doc.moveDown(0.5);
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .text("✓ MARKS AWARDED: Student received marks for correct answers", {
            color: "#2e7d32",
          });
        doc
          .fontSize(9)
          .font("Helvetica")
          .text(
            `Even with violation(s), the student earned ${submission.score}/${
              submission.totalMarks
            } marks (${submission.percentage.toFixed(2)}%)`,
            { color: "#2e7d32" }
          );
        doc.moveDown();
      }

      // Answers Detail
      doc.fontSize(12).font("Helvetica-Bold").text("Answer Details");
      doc.fontSize(9).font("Helvetica");

      submission.answers.forEach((answer, idx) => {
        const question = quiz.questions.find(
          (q) => q._id.toString() === answer.questionId.toString()
        );
        if (question) {
          doc.text(`Q${idx + 1}: ${question.questionText || "Question"}`, {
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
      doc.fontSize(8).text(`Generated on: ${new Date().toLocaleString()}`, {
        align: "center",
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// Helper function to send PDF to teacher via email
async function sendPDFToTeacher(
  teacher,
  student,
  quiz,
  pdfBuffer,
  violations,
  submission
) {
  // Check if email service is configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn("Email service not configured. Skipping email notification.");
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

    const violationCount = violations.length;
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
          <li><strong>Score:</strong> ${submission.score}/${
        submission.totalMarks
      } (${submission.percentage.toFixed(2)}%)</li>
          <li><strong>Status:</strong> ${
            submission.autoSubmitted
              ? "🚨 AUTO-SUBMITTED (Tab Switch Violation)"
              : "✓ Normal Submission"
          }</li>
        </ul>
        
        <h3>Violations Detected:</h3>
        <ul>
          <li><strong>Tab Switches:</strong> ${submission.tabSwitchCount}</li>
          <li><strong>Copy/Paste Attempts:</strong> ${copyAttempts}</li>
          <li><strong>Total Violation Records:</strong> ${violationCount}</li>
        </ul>
        
        <p><strong>⚠️ IMPORTANT NOTE:</strong></p>
        <ul>
          <li>✓ Student received marks for correct answers: ${
            submission.score
          }/${submission.totalMarks}</li>
          <li>🚨 Quiz was auto-submitted due to tab switch violation</li>
          <li>📋 Please review the submission details in attached PDF</li>
        </ul>
        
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
