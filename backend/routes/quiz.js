const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");
const { protect, restrictTo } = require("../middleware/auth");
const upload = require("../middleware/upload");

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

// Get quizzes by class
router.get("/class/:classId", protect, quizController.getQuizzesByClass);

// Get a specific quiz by ID
router.get("/:id", protect, quizController.getQuizById);

// Get shuffled quiz for student attempt (must be before :id route with /student suffix)
router.get(
  "/:id/student",
  protect,
  restrictTo("student"),
  quizController.getShuffledQuiz
);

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
