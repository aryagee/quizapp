const Submission = require("../models/submission");
const Violation = require("../models/violation");
const Quiz = require("../models/quiz");
const { checkAnswersWithAI } = require("../services/aiService");

exports.submitQuiz = async (req, res) => {
  try {
    const { quizId, answers, tabSwitchCount, autoSubmitted, useAIChecking } =
      req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    let score = 0;
    let detailedFeedback = [];
    let aiAnalysis = null;

    // Standard answer checking
    const answerResults = answers.map((answer) => {
      const question = quiz.questions.id(answer.questionId);
      if (!question) return null;

      const isCorrect = question.correctAnswer === answer.selectedOption;
      if (isCorrect) {
        score += question.marks || 1;
      }

      return {
        questionId: answer.questionId,
        selectedOption: answer.selectedOption,
        correctOption: question.correctAnswer,
        isCorrect,
        marks: question.marks || 1,
        earnedMarks: isCorrect ? question.marks || 1 : 0,
      };
    });

    const percentage = (score / quiz.totalMarks) * 100;

    // Use AI for detailed feedback (optional, can be toggled)
    if (useAIChecking) {
      try {
        const studentAnswersArray = answers.map((a) => a.selectedOption);
        aiAnalysis = await checkAnswersWithAI(
          quiz.questions,
          studentAnswersArray
        );
        detailedFeedback = aiAnalysis.detailedFeedback;
      } catch (aiError) {
        console.error("AI checking failed:", aiError);
        // Continue without AI feedback
      }
    }

    const submission = await Submission.create({
      quizId,
      studentId: req.user._id,
      answers: answerResults.filter((a) => a !== null),
      score,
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
      grade: aiAnalysis?.grade || getGrade(percentage),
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

    // Get violations for each submission
    for (let submission of submissions) {
      const violations = await Violation.find({ submissionId: submission._id });
      submission._doc.violations = violations;
    }

    res.json(submissions);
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
