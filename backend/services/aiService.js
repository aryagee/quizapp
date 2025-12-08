const OpenAI = require("openai");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Initialize Google Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Determine which AI model to use based on configuration
const AI_PROVIDER = process.env.AI_PROVIDER || "openai"; // 'openai' or 'gemini'

/**
 * Generate MCQs using AI from provided content
 * @param {string} content - The content to generate questions from
 * @param {number} numberOfQuestions - Number of questions to generate
 * @returns {Array} Array of generated questions
 */
exports.generateMCQs = async (content, numberOfQuestions = 10) => {
  const prompt = `
Generate ${numberOfQuestions} multiple choice questions from the following content.

Content:
${content}

Requirements:
- Each question must have exactly 4 options
- Each question must have exactly 1 correct answer
- Make questions educational and test understanding
- Questions should vary in difficulty (easy, medium, hard)
- Include diverse question types (factual, conceptual, application-based)
- Return response in valid JSON format only, no additional text

Format your response as a JSON array like this:
[
  {
    "questionText": "Question here?",
    "options": [
      {"text": "Option 1", "isCorrect": false},
      {"text": "Option 2", "isCorrect": true},
      {"text": "Option 3", "isCorrect": false},
      {"text": "Option 4", "isCorrect": false}
    ],
    "marks": 1
  }
]
`;

  try {
    let result;

    if (AI_PROVIDER === "gemini" && process.env.GEMINI_API_KEY) {
      try {
        // Use Google Gemini - try gemini-pro first (more stable)
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const geminiResult = await model.generateContent(prompt);
        result = geminiResult.response.text();
      } catch (geminiError) {
        console.warn(
          "Gemini API failed, falling back to OpenAI",
          geminiError.message
        );
        throw new Error("Gemini unavailable");
      }
    } else {
      // Use OpenAI (default)
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert educator creating high-quality multiple choice questions. Always respond with valid JSON only.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      });
      result = response.choices[0].message.content;
    }

    // Extract JSON from response (handle markdown code blocks)
    let jsonText = result;
    const codeBlockMatch = result.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1];
    } else {
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        jsonText = jsonMatch[0];
      }
    }

    const questions = JSON.parse(jsonText.trim());

    // Validate question format
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("Generated questions are not in valid format");
    }

    // Ensure all questions have required fields
    const validatedQuestions = questions.map((q, index) => {
      if (!q.questionText || !q.options || q.options.length !== 4) {
        throw new Error(`Question ${index + 1} is missing required fields`);
      }

      // Find the correct answer index
      const correctAnswerIndex = q.options.findIndex((opt) => opt.isCorrect);
      if (correctAnswerIndex === -1) {
        throw new Error(
          `Question ${index + 1} must have exactly 1 correct answer`
        );
      }

      // Ensure exactly one correct answer
      const correctCount = q.options.filter((opt) => opt.isCorrect).length;
      if (correctCount !== 1) {
        throw new Error(
          `Question ${index + 1} must have exactly 1 correct answer`
        );
      }

      return {
        questionText: q.questionText,
        options: q.options,
        correctAnswer: correctAnswerIndex,
        marks: q.marks || 1,
      };
    });

    return validatedQuestions;
  } catch (error) {
    console.error("AI generation error:", error);
    throw new Error("AI generation failed: " + error.message);
  }
};

/**
 * Check and provide feedback on student answers using AI
 * @param {Array} questions - Array of questions with correct answers
 * @param {Array} studentAnswers - Array of student's answers
 * @returns {Object} Detailed feedback and score
 */
exports.checkAnswersWithAI = async (questions, studentAnswers) => {
  try {
    let correctCount = 0;
    let totalMarks = 0;
    let earnedMarks = 0;
    const detailedFeedback = [];

    console.log("=== AI ANSWER CHECKING ===");
    console.log("Total Questions:", questions.length);
    console.log("Student Answers:", studentAnswers);

    questions.forEach((question, index) => {
      const studentAnswer = studentAnswers[index];
      // FIX: Use correctAnswer index, not isCorrect field
      // The correct answer is stored as an index number in question.correctAnswer
      const correctAnswerIndex = question.correctAnswer;
      const isCorrect = studentAnswer === correctAnswerIndex;

      // Use question marks if available, default to 1
      const questionMarks =
        question.marks && question.marks > 0 ? question.marks : 1;

      totalMarks += questionMarks;
      if (isCorrect) {
        correctCount++;
        earnedMarks += questionMarks;
        console.log(
          `Q${index + 1}: ✓ CORRECT - Awarded ${questionMarks} marks`
        );
      } else {
        console.log(
          `Q${
            index + 1
          }: ✗ WRONG - No marks awarded (marks per Q: ${questionMarks})`
        );
      }

      detailedFeedback.push({
        questionNumber: index + 1,
        question: question.questionText,
        studentAnswer: question.options[studentAnswer]?.text || "Not answered",
        correctAnswer: question.options[correctAnswerIndex]?.text,
        isCorrect,
        marks: questionMarks,
        earnedMarks: isCorrect ? questionMarks : 0,
      });
    });

    const percentage = (earnedMarks / totalMarks) * 100;

    console.log("=== AI CHECKING RESULT ===");
    console.log("Total Marks:", totalMarks);
    console.log("Earned Marks:", earnedMarks);
    console.log("Percentage:", percentage.toFixed(2) + "%");
    console.log("=========================");

    return {
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      wrongAnswers: questions.length - correctCount,
      totalMarks,
      earnedMarks,
      percentage: percentage.toFixed(2),
      detailedFeedback,
      grade: getGrade(percentage),
    };
  } catch (error) {
    throw new Error("Answer checking failed: " + error.message);
  }
};

/**
 * Get AI-powered suggestions for improving questions
 * @param {Array} questions - Array of questions to improve
 * @returns {Object} Suggestions for improvement
 */
exports.improveQuestions = async (questions) => {
  const prompt = `
Review these multiple choice questions and provide suggestions for improvement:

${JSON.stringify(questions, null, 2)}

Analyze:
1. Question clarity and wording
2. Distractor quality (incorrect options)
3. Difficulty level
4. Potential ambiguity
5. Educational value

Provide constructive feedback in JSON format:
{
  "overallScore": 8.5,
  "suggestions": [
    {
      "questionNumber": 1,
      "issues": ["Issue description"],
      "improvements": ["Suggestion for improvement"]
    }
  ]
}
`;

  try {
    let result;

    if (AI_PROVIDER === "gemini" && process.env.GEMINI_API_KEY) {
      try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const geminiResult = await model.generateContent(prompt);
        result = geminiResult.response.text();
      } catch (geminiError) {
        console.warn(
          "Gemini API failed, falling back to OpenAI",
          geminiError.message
        );
        throw new Error("Gemini unavailable");
      }
    } else {
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert educator reviewing quiz questions. Provide constructive feedback in JSON format.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
      });
      result = response.choices[0].message.content;
    }

    // Extract JSON
    const codeBlockMatch = result.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonText = codeBlockMatch ? codeBlockMatch[1] : result;
    const feedback = JSON.parse(jsonText.trim());

    return feedback;
  } catch (error) {
    throw new Error("Question improvement analysis failed: " + error.message);
  }
};

/**
 * Generate explanation for why an answer is correct/incorrect
 * @param {Object} question - The question object
 * @param {number} selectedAnswer - Index of selected answer
 * @returns {string} AI-generated explanation
 */
exports.explainAnswer = async (question, selectedAnswer) => {
  const correctIndex = question.options.findIndex((opt) => opt.isCorrect);
  const isCorrect = selectedAnswer === correctIndex;

  const prompt = `
Question: ${question.questionText}

Options:
${question.options.map((opt, i) => `${i + 1}. ${opt.text}`).join("\n")}

Student selected: ${question.options[selectedAnswer]?.text}
Correct answer: ${question.options[correctIndex]?.text}
Student is ${isCorrect ? "CORRECT" : "INCORRECT"}

Provide a brief, educational explanation (2-3 sentences) about why the correct answer is right${
    !isCorrect ? " and why the student's answer is incorrect" : ""
  }.
`;

  try {
    let result;

    if (AI_PROVIDER === "gemini" && process.env.GEMINI_API_KEY) {
      try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const geminiResult = await model.generateContent(prompt);
        result = geminiResult.response.text();
      } catch (geminiError) {
        console.warn(
          "Gemini API failed, falling back to OpenAI",
          geminiError.message
        );
        throw new Error("Gemini unavailable");
      }
    } else {
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful tutor explaining quiz answers clearly and concisely.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.6,
        max_tokens: 200,
      });
      result = response.choices[0].message.content;
    }

    return result.trim();
  } catch (error) {
    return "Unable to generate explanation at this time.";
  }
};

// Helper function to determine grade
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
