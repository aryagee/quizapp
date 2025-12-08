const Quiz = require("../models/quiz");
const Class = require("../models/class");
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

// Extract content from file (new endpoint for preview)
exports.extractContent = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().substring(1);
    const fileName = req.file.originalname;

    try {
      console.log(`Extracting content from ${fileName} (${ext})`);
      const content = await fileParser.parseFile(req.file.path, ext);

      // Return full extracted content for preview
      return res.json({
        success: true,
        fileName,
        fileType: ext,
        contentLength: content.length,
        content: content, // Send full content for preview
        preview: content.substring(0, 1000), // Also send preview
      });
    } catch (parseError) {
      console.error("File parsing error:", parseError.message);
      return res.status(400).json({
        success: false,
        message: `Failed to extract content from ${ext.toUpperCase()} file: ${
          parseError.message
        }`,
      });
    }
  } catch (error) {
    console.error("Extract content error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to extract content: " + error.message,
    });
  }
};

exports.uploadAndGenerate = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().substring(1);
    let content = "";
    let questions = [];

    // Try to parse file, if it fails use default content
    try {
      content = await fileParser.parseFile(req.file.path, ext);
      console.log(
        `✓ File parsed successfully. Content length: ${content.length}`
      );
    } catch (parseError) {
      console.error("File parsing error:", parseError.message);
      // Use a default content if file parsing fails
      content = `Document: ${req.file.originalname}. Unable to extract text. Generating sample questions based on file metadata.`;
    }

    const numberOfQuestions = parseInt(req.body.numberOfQuestions) || 10;

    // Try AI generation, fallback to mock questions
    try {
      console.log(
        `Attempting AI generation for ${numberOfQuestions} questions...`
      );
      questions = await aiService.generateMCQs(content, numberOfQuestions);
      console.log(`✓ AI generated ${questions.length} questions`);

      // Transform AI response to include correctAnswer index
      questions = questions.map((q) => ({
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.options.findIndex((opt) => opt.isCorrect),
        marks: q.marks || 1,
      }));
    } catch (aiError) {
      console.error("AI generation failed:", aiError.message);
      console.log(`Falling back to mock questions...`);
      // Return mock data if AI fails
      questions = generateMockQuestions(numberOfQuestions, content);
      console.log(`✓ Generated ${questions.length} mock questions`);
    }

    // Ensure we always have questions
    if (!questions || questions.length === 0) {
      questions = generateMockQuestions(numberOfQuestions, content);
    }

    console.log(`Responding with ${questions.length} questions`);
    return res.json({
      success: true,
      questions,
      content: content.substring(0, 500),
      message: "Questions generated successfully",
    });
  } catch (error) {
    console.error("Upload and generate error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to generate questions: " + error.message,
    });
  }
};

// Mock data generator for when AI API fails - generates questions from actual content
function generateMockQuestions(count, content) {
  // Extract meaningful sentences from the content
  const sentences = content
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30 && s.length < 200) // Filter for reasonable length sentences
    .slice(0, Math.max(count * 3, 20)); // Get enough sentences for questions

  // Extract key terms/words from content for options
  const words = content
    .split(/\s+/)
    .filter((w) => w.length > 5 && /^[a-zA-Z]+$/.test(w))
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const uniqueWords = [...new Set(words)].slice(0, 100);

  // Shuffle sentences to ensure variety
  const shuffledSentences = [...sentences].sort(() => Math.random() - 0.5);

  // Generate questions based on actual content
  const result = [];
  const usedSentences = new Set();

  for (let i = 0; i < count; i++) {
    // Find an unused sentence
    let sentence = null;
    for (const s of shuffledSentences) {
      if (!usedSentences.has(s)) {
        sentence = s;
        usedSentences.add(s);
        break;
      }
    }

    // Fallback if we run out of unique sentences
    if (!sentence) {
      sentence =
        shuffledSentences[i % shuffledSentences.length] ||
        content.substring(0, 100);
    }

    // Create a fill-in-the-blank style question
    const wordsInSentence = sentence.split(/\s+/).filter((w) => w.length > 4);
    let keyWord =
      wordsInSentence[Math.floor(wordsInSentence.length / 2)] || "concept";
    let cleanKeyWord = keyWord.replace(/[^a-zA-Z]/g, "");

    // If no good keyword, try different positions
    if (cleanKeyWord.length < 3) {
      keyWord =
        wordsInSentence[Math.floor(wordsInSentence.length / 4)] || "concept";
      cleanKeyWord = keyWord.replace(/[^a-zA-Z]/g, "");
    }
    if (cleanKeyWord.length < 3) {
      keyWord =
        wordsInSentence[Math.floor(wordsInSentence.length * 0.75)] || "concept";
      cleanKeyWord = keyWord.replace(/[^a-zA-Z]/g, "");
    }

    // Get random words from content for wrong options
    const wrongOptions = uniqueWords
      .filter((w) => w.toLowerCase() !== cleanKeyWord.toLowerCase())
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    // Ensure we have 3 wrong options
    while (wrongOptions.length < 3) {
      wrongOptions.push(
        `Option ${String.fromCharCode(65 + wrongOptions.length)}`
      );
    }

    // Create different question types to avoid repetition
    const questionTypes = [
      `Based on the content: "${sentence.substring(0, 80)}${
        sentence.length > 80 ? "..." : ""
      }" - What is the key concept discussed?`,
      `According to the content, the term "${cleanKeyWord}" is mainly related to which of the following?`,
      `Which of the following best describes "${cleanKeyWord}" in the provided content?`,
      `In the context of the content: "${sentence.substring(
        0,
        60
      )}..." - the key term is?`,
    ];

    const questionText = questionTypes[i % questionTypes.length];

    // Shuffle options with correct answer at random position
    const correctPosition = Math.floor(Math.random() * 4);
    const options = [];
    let wrongIndex = 0;

    for (let j = 0; j < 4; j++) {
      if (j === correctPosition) {
        options.push({ text: cleanKeyWord || "Main concept", isCorrect: true });
      } else {
        options.push({
          text: wrongOptions[wrongIndex] || `Alternative ${wrongIndex + 1}`,
          isCorrect: false,
        });
        wrongIndex++;
      }
    }

    result.push({
      questionText,
      options,
      correctAnswer: correctPosition,
      marks: 1,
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

    // Validate required fields
    if (!title) {
      return res
        .status(400)
        .json({ success: false, message: "Title is required" });
    }
    if (!classId) {
      return res
        .status(400)
        .json({ success: false, message: "Class is required" });
    }
    if (!questions || questions.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Questions are required" });
    }
    if (!duration || duration <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Valid duration is required" });
    }
    if (!startTime || !endTime) {
      return res
        .status(400)
        .json({ success: false, message: "Start and end times are required" });
    }

    // Validate that startTime is before endTime
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: "Start time must be before end time",
      });
    }

    // Validate questions structure
    const validQuestions = questions.every(
      (q) =>
        q.questionText &&
        q.options &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        q.correctAnswer !== undefined &&
        q.marks > 0
    );

    if (!validQuestions) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid question structure. Each question must have text, at least 2 options, a correct answer, and marks",
      });
    }

    console.log(`Creating quiz: "${title}" with ${questions.length} questions`);

    // Log each question structure to verify marks are included
    questions.forEach((q, idx) => {
      console.log(
        `Q${idx + 1}: marks=${q.marks}, correctAnswer=${
          q.correctAnswer
        }, options=${q.options.length}`
      );
    });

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

    console.log(`✓ Quiz created successfully with ID: ${quiz._id}`);
    console.log(
      `✓ Quiz Total Marks (calculated from questions): ${quiz.totalMarks}`
    );

    // Log saved questions to verify marks were persisted
    quiz.questions.forEach((q, idx) => {
      console.log(
        `  Saved Q${idx + 1}: marks=${q.marks}, correctAnswer=${
          q.correctAnswer
        }`
      );
    });

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      quiz,
    });
  } catch (error) {
    console.error("Create quiz error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create quiz: " + error.message,
    });
  }
};

// Get all quizzes (for student dashboard - return scheduled/active/completed quizzes from joined classes)
exports.getAllQuizzes = async (req, res) => {
  try {
    console.log(`[Quiz] ========== GET ALL QUIZZES ==========`);
    console.log(`[Quiz] Student ID: ${req.user._id}`);
    console.log(`[Quiz] Student Role: ${req.user.role}`);

    // Get all quizzes that are scheduled, active, or completed
    const quizzes = await Quiz.find({
      status: { $in: ["scheduled", "active", "completed"] },
    })
      .populate("classId")
      .populate("teacherId", "name email")
      .sort({ startTime: -1 });

    console.log(`[Quiz] Found ${quizzes.length} total quizzes in database`);

    if (quizzes.length === 0) {
      console.log(`[Quiz] No quizzes found, returning empty array`);
      return res.json([]);
    }

    // Filter to only include quizzes from classes the student has joined
    const filteredQuizzes = [];

    for (const quiz of quizzes) {
      console.log(`\n[Quiz] Processing: "${quiz.title}"`);
      console.log(`       Quiz ID: ${quiz._id}`);
      console.log(`       Status: ${quiz.status}`);

      if (!quiz.classId) {
        console.warn(`       ✗ No classId found, skipping`);
        continue;
      }

      console.log(
        `       Class: ${quiz.classId.name} (ID: ${quiz.classId._id})`
      );

      if (!quiz.classId.students || !Array.isArray(quiz.classId.students)) {
        console.warn(`       ✗ Class has no students array, skipping`);
        continue;
      }

      console.log(
        `       Total students in class: ${quiz.classId.students.length}`
      );

      // Check if user is in the class
      const userIdStr = req.user._id.toString();
      const isInClass = quiz.classId.students.some(
        (sid) => sid.toString() === userIdStr
      );

      if (isInClass) {
        console.log(`       ✓ Student IS in this class`);
        filteredQuizzes.push(quiz);
      } else {
        console.log(`       ✗ Student NOT in this class`);
        quiz.classId.students.forEach((sid, idx) => {
          console.log(`         Student ${idx + 1}: ${sid.toString()}`);
        });
      }
    }

    console.log(
      `\n[Quiz] Filtered to ${filteredQuizzes.length} quizzes for this student`
    );

    // Map classId to ensure it's serialized correctly
    const result = filteredQuizzes.map((quiz) => {
      const quizObj = quiz.toObject();
      return {
        ...quizObj,
        classId: quizObj.classId._id.toString(),
      };
    });

    console.log(
      `[Quiz] ========== RETURNING ${result.length} QUIZZES ==========\n`
    );
    res.json(result);
  } catch (error) {
    console.error("[Quiz] Get all quizzes error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

exports.getQuizzesByClass = async (req, res) => {
  try {
    const { classId } = req.params;

    // Verify user is either teacher or student in this class
    const userClass = await Class.findOne({
      _id: classId,
      $or: [
        { teacherId: req.user._id }, // User is the teacher
        { students: req.user._id }, // User is a student
      ],
    });

    if (!userClass) {
      return res.status(403).json({ message: "Not a member of this class" });
    }

    // Get quizzes for this class that are scheduled, active, or completed
    const quizzes = await Quiz.find({
      classId: classId,
      status: { $in: ["scheduled", "active", "completed"] },
    })
      .populate("teacherId", "name email")
      .sort({ startTime: -1 });

    res.json(quizzes);
  } catch (error) {
    console.error("Get quizzes by class error:", error.message);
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
