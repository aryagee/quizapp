"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGetShuffledQuizQuery } from "@/lib/features/api/quizApiSlice";
import {
  useSubmitQuizMutation,
  useLogViolationMutation,
  useCheckQuizSubmissionQuery,
  useGenerateAndSendPDFMutation,
} from "@/lib/features/api/submissionApiSlice";

export default function QuizAttempt() {
  const params = useParams();
  const quizId = params?.id;

  // RTK Query hooks
  const {
    data: quiz,
    isLoading,
    error: fetchError,
  } = useGetShuffledQuizQuery(quizId, {
    skip: !quizId,
  });

  // Check if student has already submitted this quiz
  const {
    data: submissionCheck,
    isLoading: checkLoading,
    error: checkError,
  } = useCheckQuizSubmissionQuery(quizId, {
    skip: !quizId,
  });

  const [submitQuiz, { isLoading: submitting }] = useSubmitQuizMutation();
  const [logViolation] = useLogViolationMutation();
  const [generateAndSendPDF] = useGenerateAndSendPDFMutation();

  // Local state
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [copyAttempts, setCopyAttempts] = useState(0);
  const [error, setError] = useState(null);

  // Initialize timer with server-based duration
  useEffect(() => {
    if (quiz && !submitted && timeLeft === null) {
      // Calculate time left based on quiz start time and duration
      const now = new Date();
      const quizStartTime = new Date(quiz.startTime);
      const quizEndTime = new Date(quiz.endTime);

      // Time elapsed since quiz started (in seconds)
      const elapsedSeconds = Math.floor((now - quizStartTime) / 1000);
      const totalDurationSeconds = quiz.duration * 60; // Convert minutes to seconds

      // Calculate remaining time
      const remainingSeconds = Math.max(
        0,
        totalDurationSeconds - elapsedSeconds
      );

      console.log(`Quiz started: ${quizStartTime}`);
      console.log(`Total duration: ${totalDurationSeconds}s`);
      console.log(`Elapsed: ${elapsedSeconds}s`);
      console.log(`Remaining: ${remainingSeconds}s`);

      if (remainingSeconds <= 0) {
        // Time is already up
        setTimeout(() => {
          handleSubmit();
        }, 500);
      } else {
        setTimeLeft(remainingSeconds);
      }
    }
  }, [quiz, submitted]);

  // Timer countdown
  useEffect(() => {
    if (!quiz || submitted || timeLeft === null) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [quiz, submitted, timeLeft]);

  // Tab switch detection - Auto-submit on FIRST switch
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !submitted) {
        alert(
          `⚠️ Tab switch detected!\n\nQuiz will be submitted immediately due to tab switching policy.`
        );

        logViolation({
          quizId,
          type: "tab-switch",
          submissionId: null,
        });

        // Auto-submit immediately on first tab switch with incremented count
        setTabSwitchCount((prevCount) => {
          const newCount = prevCount + 1;

          // Submit quiz with updated tab switch count
          handleSubmitWithCount(newCount);

          return newCount;
        });
      }
    };

    const handleFocusOut = () => {
      if (!submitted) {
        logViolation({
          quizId,
          type: "tab-switch",
          submissionId: null,
        });

        // Auto-submit immediately on window blur with incremented count
        setTabSwitchCount((prevCount) => {
          const newCount = prevCount + 1;

          // Submit quiz with updated tab switch count
          handleSubmitWithCount(newCount);

          return newCount;
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleFocusOut);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleFocusOut);
    };
  }, [submitted, quizId]);

  // New helper function to handle submission with explicit tab switch count
  const handleSubmitWithCount = async (tabCount) => {
    try {
      setSubmitted(true);

      // Convert answers to array format for submission
      const answersArray = Object.entries(answers).map(
        ([questionId, selectedOption]) => ({
          questionId,
          selectedOption:
            typeof selectedOption === "number"
              ? selectedOption
              : parseInt(selectedOption),
        })
      );

      console.log("=== TAB SWITCH SUBMISSION ===");
      console.log("Questions answered:", answersArray.length);
      console.log("All answers object:", answers);
      console.log("Answers Array:", answersArray);
      console.log("Tab Switch Count:", tabCount);

      // Log quiz info
      if (quiz) {
        console.log("Quiz Total Marks:", quiz.totalMarks);
        console.log("Total Questions in Quiz:", quiz.questions.length);
        quiz.questions.forEach((q, idx) => {
          console.log(
            `Q${idx + 1}: marks=${q.marks}, correctAnswer=${q.correctAnswer}`
          );
        });
      }

      const response = await submitQuiz({
        quizId,
        answers: answersArray,
        tabSwitchCount: tabCount, // Use the passed count, not state
        autoSubmitted: timeLeft <= 0 || tabCount > 0,
        useAIChecking: true,
      }).unwrap();

      console.log("Submission response:", response);

      // Handle response structure properly
      const resultData = {
        score: response.submission?.score || response.score || 0,
        totalMarks:
          response.submission?.totalMarks ||
          response.totalMarks ||
          quiz.totalMarks,
        percentage: response.submission?.percentage || response.percentage || 0,
        message: response.message || "Quiz submitted successfully",
        submissionId: response.submission?._id,
      };

      setSubmissionResult(resultData);
      console.log("Processed result:", resultData);

      // If tab switch occurred, generate PDF and send to teacher
      if (tabCount > 0 && response.submission?._id) {
        try {
          console.log("Generating and sending PDF to teacher...");
          const pdfResponse = await generateAndSendPDF(
            response.submission._id
          ).unwrap();
          console.log("PDF sent successfully:", pdfResponse);
        } catch (pdfError) {
          console.error("Error sending PDF:", pdfError);
          // Don't fail submission, just log the error
        }
      }
    } catch (err) {
      console.error("Submission error:", err);
      setError(err.message || "Submission failed");
      setSubmitted(false); // Allow retry on error
    }
  };

  // Copy/Cut/Paste prevention
  useEffect(() => {
    const handleCopy = (e) => {
      e.preventDefault();
      setCopyAttempts((prev) => prev + 1);
      logViolation({
        quizId,
        type: "copy-text",
        submissionId: null,
      });
      alert("Copying is not allowed during the quiz!");
      return false;
    };

    const handleCut = (e) => {
      e.preventDefault();
      setCopyAttempts((prev) => prev + 1);
      logViolation({
        quizId,
        type: "copy-text",
        submissionId: null,
      });
      alert("Cutting is not allowed during the quiz!");
      return false;
    };

    const handlePaste = (e) => {
      e.preventDefault();
      setCopyAttempts((prev) => prev + 1);
      logViolation({
        quizId,
        type: "copy-text",
        submissionId: null,
      });
      alert("Pasting is not allowed during the quiz!");
      return false;
    };

    const handleSelectStart = (e) => {
      e.preventDefault();
      return false;
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      alert("Right-click is not allowed during the quiz!");
      return false;
    };

    document.addEventListener("copy", handleCopy);
    document.addEventListener("cut", handleCut);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("selectstart", handleSelectStart);
    document.addEventListener("contextmenu", handleContextMenu);

    // Add CSS to prevent text selection
    const style = document.createElement("style");
    style.textContent = `
      body { user-select: none !important; -webkit-user-select: none !important; }
      * { user-select: none !important; -webkit-user-select: none !important; }
    `;
    document.head.appendChild(style);

    return () => {
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("cut", handleCut);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("selectstart", handleSelectStart);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.head.removeChild(style);
    };
  }, [quizId]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async () => {
    try {
      setSubmitted(true); // Prevent multiple submissions

      // Convert answers to array format for submission
      const answersArray = Object.entries(answers).map(
        ([questionId, selectedOption]) => ({
          questionId,
          selectedOption:
            typeof selectedOption === "number"
              ? selectedOption
              : parseInt(selectedOption),
        })
      );

      console.log("=== MANUAL SUBMISSION ===");
      console.log("Questions answered:", answersArray.length);
      console.log("All answers object:", answers);
      console.log("Answers Array:", answersArray);
      console.log("Tab Switch Count:", tabSwitchCount);

      // Log quiz info
      if (quiz) {
        console.log("Quiz Total Marks:", quiz.totalMarks);
        console.log("Total Questions in Quiz:", quiz.questions.length);
        quiz.questions.forEach((q, idx) => {
          console.log(
            `Q${idx + 1}: marks=${q.marks}, correctAnswer=${q.correctAnswer}`
          );
        });
      }

      const response = await submitQuiz({
        quizId,
        answers: answersArray,
        tabSwitchCount,
        autoSubmitted: timeLeft <= 0 || tabSwitchCount > 0,
        useAIChecking: true,
      }).unwrap();

      console.log("Submission response:", response);

      // Handle response structure properly
      const resultData = {
        score: response.submission?.score || response.score || 0,
        totalMarks:
          response.submission?.totalMarks ||
          response.totalMarks ||
          quiz.totalMarks,
        percentage: response.submission?.percentage || response.percentage || 0,
        message: response.message || "Quiz submitted successfully",
        submissionId: response.submission?._id,
      };

      setSubmissionResult(resultData);
      console.log("Processed result:", resultData);

      // If tab switch occurred, generate PDF and send to teacher
      if (tabSwitchCount > 0 && response.submission?._id) {
        try {
          console.log("Generating and sending PDF to teacher...");
          const pdfResponse = await generateAndSendPDF(
            response.submission._id
          ).unwrap();
          console.log("PDF sent successfully:", pdfResponse);
        } catch (pdfError) {
          console.error("Error sending PDF:", pdfError);
          // Don't fail submission, just log the error
        }
      }
    } catch (err) {
      console.error("Submission error:", err);
      setError(err.message || "Submission failed");
      setSubmitted(false); // Allow retry on error
    }
  };

  if (isLoading || checkLoading)
    return <div className="p-8 text-center">Loading quiz...</div>;
  if (fetchError)
    return (
      <div className="p-8 text-red-600">
        Error: {fetchError.message || "Failed to load quiz"}
      </div>
    );
  if (!quiz) return <div className="p-8 text-center">Quiz not found</div>;

  // Check if student has already submitted this quiz
  if (submissionCheck?.submitted) {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-4xl font-bold text-red-600 mb-6">
            ⛔ Quiz Already Submitted
          </h1>
          <div className="space-y-4 text-gray-700">
            <div className="bg-red-50 p-6 rounded-lg border-2 border-red-200">
              <p className="text-lg font-semibold text-red-700 mb-2">
                You have already attempted this quiz!
              </p>
              <p className="text-gray-700 mb-4">
                Each student is allowed to attempt a quiz only once. You cannot
                retake this quiz.
              </p>
              <div className="bg-white p-4 rounded border border-red-200 mt-4">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">Quiz:</span> {quiz.title}
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  <span className="font-semibold">Submission Date:</span>{" "}
                  {submissionCheck.submission?.submittedAt
                    ? new Date(
                        submissionCheck.submission.submittedAt
                      ).toLocaleString()
                    : "N/A"}
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  <span className="font-semibold">Your Score:</span>{" "}
                  {submissionCheck.submission?.score || 0}/
                  {submissionCheck.submission?.totalMarks || 0} (
                  {parseFloat(
                    submissionCheck.submission?.percentage || 0
                  ).toFixed(2)}
                  %)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-4xl font-bold text-green-600 mb-6">
            ✅ Quiz Submitted!
          </h1>
          <div className="space-y-4 text-gray-700">
            <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
              <p className="text-lg">
                <span className="font-bold text-green-700">Score:</span>{" "}
                <span className="text-2xl font-bold text-green-600">
                  {submissionResult?.score || 0}
                </span>
                <span className="text-xl">
                  {" "}
                  / {submissionResult?.totalMarks || quiz.totalMarks}
                </span>
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
              <p className="text-lg">
                <span className="font-bold text-blue-700">Percentage:</span>{" "}
                <span className="text-2xl font-bold text-blue-600">
                  {parseFloat(submissionResult?.percentage || 0).toFixed(2)}%
                </span>
              </p>
            </div>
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
            {error && (
              <div className="text-red-600 mt-4 font-semibold">{error}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{quiz.title}</h1>
            <p className="text-gray-600 mt-2">{quiz.description}</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600">Time Remaining</div>
            <div
              className={`text-4xl font-bold ${
                timeLeft <= 60 ? "text-red-600" : "text-green-600"
              }`}
            >
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-6">
          {quiz.questions.map((question, index) => (
            <div
              key={question._id}
              className="bg-white rounded-lg shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {index + 1}. {question.questionText || question.question}
              </h3>

              <div className="space-y-3">
                {question.options.map((option, optionIndex) => (
                  <label
                    key={optionIndex}
                    className="flex items-center p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-blue-50 transition"
                  >
                    <input
                      type="radio"
                      name={question._id}
                      value={optionIndex}
                      checked={answers[question._id] === optionIndex}
                      onChange={(e) =>
                        setAnswers({
                          ...answers,
                          [question._id]: parseInt(e.target.value),
                        })
                      }
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="ml-3 text-gray-700">
                      {option.text || option}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mt-6 p-4 bg-red-100 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-8 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition"
        >
          {submitting ? "Submitting..." : "Submit Quiz"}
        </button>
      </div>
    </div>
  );
}
