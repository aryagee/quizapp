const Quiz = require("../models/quiz");
const path = require("path");
const fileParser = require("../services/fileParser");
const aiService = require("../services/aiService");

// Shuffle function
function shuffleArray(array, seed) {
  const random = (seed) => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  let currentIndex = array.length;
  let randomIndex;
  const shuffled = [...array];

  while (currentIndex !== 0) {
    randomIndex = Math.floor(random(seed) * currentIndex);
    currentIndex--;
    [shuffled[currentIndex], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[currentIndex],
    ];
    seed++;
  }

  return shuffled;
}

exports.uploadAndGenerate = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().substring(1);
    const content = await fileParser.parseFile(req.file.path, ext);

    const numberOfQuestions = parseInt(req.body.numberOfQuestions) || 10;
    let questions;

    try {
      questions = await aiService.generateMCQs(content, numberOfQuestions);
      // Transform AI response to include correctAnswer index
      questions = questions.map((q) => ({
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.options.findIndex((opt) => opt.isCorrect),
        marks: q.marks || 1,
      }));
    } catch (aiError) {
      console.error("AI generation failed:", aiError.message);
      // Return mock data if AI fails
      questions = generateMockQuestions(numberOfQuestions, content);
    }

    res.json({ questions, content: content.substring(0, 500) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mock data generator for when AI API fails
function generateMockQuestions(count, content) {
  const mockQuestions = [
    {
      questionText: "What is the main topic of the provided content?",
      options: [
        { text: "Important concept 1", isCorrect: true },
        { text: "Unrelated concept A", isCorrect: false },
        { text: "Unrelated concept B", isCorrect: false },
        { text: "Unrelated concept C", isCorrect: false },
      ],
      correctAnswer: 0,
      marks: 1,
    },
    {
      questionText: "Which statement best describes the content?",
      options: [
        { text: "Statement A", isCorrect: false },
        { text: "Statement B (Correct)", isCorrect: true },
        { text: "Statement C", isCorrect: false },
        { text: "Statement D", isCorrect: false },
      ],
      correctAnswer: 1,
      marks: 1,
    },
  ];

  // Return requested number of mock questions
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push({
      ...mockQuestions[i % mockQuestions.length],
      questionText: `Question ${i + 1}: ${mockQuestions[i % mockQuestions.length].questionText}`,
    });
  }
  return result;
}

exports.createQuiz = async (req, res) => {
  try {
    const {
      title,
      description,
      classId,
      questions,
      duration,
      startTime,
      endTime,
    } = req.body;

    const quiz = await Quiz.create({
      title,
      description,
      classId,
      teacherId: req.user._id,
      questions,
      duration,
      startTime,
      endTime,
      status: "scheduled",
    });

    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all quizzes (for student dashboard - only active/scheduled quizzes)
exports.getAllQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({
      status: { $in: ["scheduled", "active", "completed"] },
    })
      .populate("classId", "name code")
      .populate("teacherId", "name email")
      .sort({ startTime: -1 });

    res.json(quizzes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getQuizzesByClass = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ classId: req.params.classId })
      .populate("teacherId", "name email")
      .sort({ startTime: -1 });

    res.json(quizzes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate("classId", "name code")
      .populate("teacherId", "name email");

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }
    res.json(quiz);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getShuffledQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    const now = new Date();
    if (now < quiz.startTime || now > quiz.endTime) {
      return res.status(403).json({ message: "Quiz not available" });
    }

    // Create seed from student ID
    const seed = parseInt(req.user._id.toString().substring(0, 8), 16);

    // Shuffle questions
    const shuffledQuestions = shuffleArray(quiz.questions, seed);

    // Shuffle options for each question
    const shuffledQuiz = shuffledQuestions.map((q, idx) => ({
      ...q.toObject(),
      options: shuffleArray(q.options, seed + idx),
    }));

    res.json({
      ...quiz.toObject(),
      questions: shuffledQuiz,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// AI-powered question improvement
exports.improveQuizQuestions = async (req, res) => {
  try {
    const { questions } = req.body;

    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({ message: "Questions array required" });
    }

    const suggestions = await aiService.improveQuestions(questions);
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get AI explanation for a specific answer
exports.getAnswerExplanation = async (req, res) => {
  try {
    const { quizId, questionId, selectedAnswer } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    const question = quiz.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    const explanation = await aiService.explainAnswer(question, selectedAnswer);
    res.json({ explanation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
