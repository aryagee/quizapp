const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");
const { protect, restrictTo } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Extract content from file for preview (teacher)
router.post(
  "/extract-content",
  protect,
  restrictTo("teacher"),
  upload.single("file"),
  quizController.extractContent
);

// Upload and generate quiz from file (teacher)
router.post(
  "/upload",
  protect,
  restrictTo("teacher"),
  upload.single("file"),
  quizController.uploadAndGenerate
);

// Create a new quiz (teacher)
router.post(
  "/create",
  protect,
  restrictTo("teacher"),
  quizController.createQuiz
);

// Get all quizzes (student - for dashboard)
router.get("/", protect, quizController.getAllQuizzes);

// Get shuffled quiz for student attempt (MUST BE BEFORE /:id route)
router.get(
  "/:id/student",
  protect,
  restrictTo("student"),
  quizController.getShuffledQuiz
);

// Get quizzes by class
router.get("/class/:classId", protect, quizController.getQuizzesByClass);

// Get a specific quiz by ID (teacher)
router.get("/:id", protect, restrictTo("teacher"), quizController.getQuizById);

// AI-powered question improvement (teacher)
router.post(
  "/improve",
  protect,
  restrictTo("teacher"),
  quizController.improveQuizQuestions
);

// Get AI explanation for answer
router.post("/explain-answer", protect, quizController.getAnswerExplanation);

module.exports = router;
router.post(
  "/improve",
  protect,
  restrictTo("teacher"),
  quizController.improveQuizQuestions
);

// Get AI explanation for answer
router.post("/explain-answer", protect, quizController.getAnswerExplanation);

module.exports = router;
