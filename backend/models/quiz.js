const mongoose = require("mongoose");

const optionSchema = new mongoose.Schema(
  {
    text: String,
    isCorrect: Boolean,
  },
  { _id: true }
);

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
    },
    options: [optionSchema],
    correctAnswer: {
      type: Number, // Index of correct option
      required: true,
    },
    marks: {
      type: Number,
      default: 1,
    },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: String,
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Class",
    required: true,
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  questions: [questionSchema],
  totalMarks: {
    type: Number,
    default: 0,
  },
  duration: {
    type: Number, // in minutes
    required: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ["draft", "scheduled", "active", "completed"],
    default: "draft",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Calculate total marks
quizSchema.pre("save", function (next) {
  const calculatedTotal = this.questions.reduce((sum, q) => {
    const marks = q.marks && q.marks > 0 ? q.marks : 1;
    console.log(
      `  Pre-save: Q marks = ${marks}, running total = ${sum + marks}`
    );
    return sum + marks;
  }, 0);
  console.log(
    `Pre-save hook: Setting totalMarks = ${calculatedTotal} (from ${this.questions.length} questions)`
  );
  this.totalMarks = calculatedTotal;
  next();
});

module.exports = mongoose.model("Quiz", quizSchema);
