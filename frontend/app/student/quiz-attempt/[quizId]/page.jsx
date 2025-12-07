"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader,
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { useGetShuffledQuizQuery } from "@/lib/features/api/quizApiSlice";
import {
  useSubmitQuizMutation,
  useLogViolationMutation,
} from "@/lib/features/api/submissionApiSlice";
import { toast } from "react-toastify";

// --- UI COMPONENTS ---

const Button = ({
  className = "",
  variant = "primary",
  size = "default",
  children,
  disabled = false,
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary:
      "bg-cyan-500 text-white hover:bg-cyan-600 shadow-sm shadow-cyan-500/20",
    success:
      "bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/20",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700",
    ghost: "hover:bg-slate-100 text-slate-600",
    danger: "bg-red-500 text-white hover:bg-red-600",
  };

  const sizes = {
    default: "h-11 px-6 text-sm",
    sm: "h-9 px-3 text-xs",
    lg: "h-12 px-8 text-base",
    icon: "h-10 w-10",
  };

  return (
    <button
      className={`${base} ${variants[variant] || variants.primary} ${
        sizes[size] || sizes.default
      } ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

const Card = ({ className = "", children, ...props }) => (
  <div
    className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </div>
);

const QuizAttempt = () => {
  const router = useRouter();
  const params = useParams();
  const quizId = params?.quizId;

  // State
  const [timeLeft, setTimeLeft] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [submissionResult, setSubmissionResult] = useState(null);
  const tabSwitchCountRef = useRef(0);

  // API calls
  const {
    data: quiz,
    isLoading: quizLoading,
    isError: quizError,
  } = useGetShuffledQuizQuery(quizId, {
    skip: !quizId,
  });
  const [submitQuiz, { isLoading: isSubmitting }] = useSubmitQuizMutation();
  const [logViolation] = useLogViolationMutation();

  // Initialize timer
  useEffect(() => {
    if (quiz) {
      setTimeLeft(quiz.duration * 60);
      setAnswers({});
    }
  }, [quiz]);

  // Timer Logic
  useEffect(() => {
    if (timeLeft === null || submitted) return;

    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    if (timeLeft === 60) {
      toast.warning("1 minute remaining!");
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  // Anti-cheat: Track tab switches
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !submitted) {
        tabSwitchCountRef.current++;
        setTabSwitchCount(tabSwitchCountRef.current);
        logViolation({
          quizId,
          type: "tab-switch",
        }).catch((err) => console.error("Failed to log violation:", err));
        toast.warning(`Tab switch detected (${tabSwitchCountRef.current})`);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [quizId, submitted]);

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
  };

  const handleSelectAnswer = (optionIndex) => {
    if (submitted) return;
    setAnswers({
      ...answers,
      [currentQuestion]: optionIndex,
    });
  };

  const handleNextQuestion = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    if (!quiz) return;

    const submissionData = {
      quizId,
      answers: quiz.questions.map((q, idx) => ({
        questionId: q._id,
        selectedOption: answers[idx] !== undefined ? answers[idx] : -1,
      })),
      tabSwitchCount: tabSwitchCountRef.current,
      autoSubmitted: timeLeft === 0,
      useAIChecking: true,
    };

    try {
      const result = await submitQuiz(submissionData).unwrap();
      setSubmitted(true);
      setSubmissionResult(result);
      toast.success("Quiz submitted successfully!");
    } catch (error) {
      console.error("Submission error:", error);
      toast.error(error?.data?.message || "Failed to submit quiz");
    }
  };

  if (quizLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-cyan-500 mx-auto mb-4" />
          <p className="text-slate-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (quizError || !quiz) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="max-w-md p-8 text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-slate-700 font-semibold mb-4">
            Quiz not found or not available
          </p>
          <Button onClick={() => router.push("/student")}>
            Back to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  if (submitted && submissionResult) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="bg-white border-b border-slate-200">
          <div className="container mx-auto px-4 md:px-6 py-4">
            <h1 className="text-2xl font-bold text-slate-900">
              Quiz Submitted
            </h1>
          </div>
        </div>

        <div className="container mx-auto px-4 md:px-6 py-8 max-w-2xl">
          <Card className="p-8 text-center">
            <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-slate-900 mb-2">
              Submitted Successfully!
            </h2>
            <p className="text-slate-600 mb-6">
              Your quiz has been submitted and saved.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8 p-6 bg-slate-50 rounded-lg">
              <div>
                <p className="text-sm text-slate-600">Score</p>
                <p className="text-3xl font-bold text-cyan-600">
                  {submissionResult.score}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Marks</p>
                <p className="text-3xl font-bold text-slate-700">
                  {submissionResult.totalMarks}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Percentage</p>
                <p className="text-3xl font-bold text-emerald-600">
                  {submissionResult.percentage}%
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Grade</p>
                <p className="text-3xl font-bold text-slate-700">
                  {submissionResult.grade || "N/A"}
                </p>
              </div>
            </div>

            <Button onClick={() => router.push("/student")} className="w-full">
              Back to Dashboard
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];
  const selectedAnswer = answers[currentQuestion];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/student")}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-lg md:text-xl font-bold text-slate-900">
                  {quiz.title}
                </h1>
                <p className="text-xs md:text-sm text-slate-500">
                  Question {currentQuestion + 1} of {quiz.questions.length}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono ${
                timeLeft <= 300
                  ? "bg-red-50 text-red-600"
                  : "bg-cyan-50 text-cyan-600"
              }`}
            >
              <Clock className="h-4 w-4" />
              <span className="text-sm md:text-base font-bold">
                {formatTime(timeLeft)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 md:px-6 py-8 max-w-4xl">
        <div className="grid md:grid-cols-4 gap-6">
          {/* Question Panel */}
          <div className="md:col-span-3">
            <Card className="p-8">
              <div className="mb-8">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-2">
                  {question.questionText}
                </h2>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>Marks: {question.marks}</span>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3 mb-8">
                {question.options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectAnswer(idx)}
                    className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                      selectedAnswer === idx
                        ? "border-cyan-500 bg-cyan-50 font-semibold text-cyan-900"
                        : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                    }`}
                    disabled={submitted}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selectedAnswer === idx
                            ? "border-cyan-500 bg-cyan-500"
                            : "border-slate-300"
                        }`}
                      >
                        {selectedAnswer === idx && (
                          <div className="w-2 h-2 bg-white rounded-full" />
                        )}
                      </div>
                      <span>{option.text}</span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Navigation Buttons */}
              <div className="flex gap-4">
                <Button
                  variant="outline"
                  onClick={handlePreviousQuestion}
                  disabled={currentQuestion === 0 || submitted}
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Previous
                </Button>

                {currentQuestion === quiz.questions.length - 1 ? (
                  <Button
                    variant="success"
                    onClick={handleSubmit}
                    disabled={submitted || isSubmitting}
                    className="flex-1"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Quiz"
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleNextQuestion}
                    disabled={submitted}
                    className="flex-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* Question Navigator */}
          <div>
            <Card className="p-4 sticky top-24">
              <h3 className="font-semibold text-slate-900 mb-3 text-sm">
                Questions
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {quiz.questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentQuestion(idx)}
                    disabled={submitted}
                    className={`w-full aspect-square rounded-lg font-semibold text-xs transition-all ${
                      currentQuestion === idx
                        ? "bg-cyan-500 text-white ring-2 ring-cyan-300"
                        : answers[idx] !== undefined
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-600">
                <p className="mb-2">
                  <span className="inline-block w-3 h-3 rounded bg-slate-100 mr-2"></span>
                  Not Answered
                </p>
                <p>
                  <span className="inline-block w-3 h-3 rounded bg-emerald-100 mr-2"></span>
                  Answered
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizAttempt;
