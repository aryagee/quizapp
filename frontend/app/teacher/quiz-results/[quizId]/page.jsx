"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useGetSubmissionsByQuizQuery } from "@/lib/features/api/submissionApiSlice";
import { useGetQuizByIdQuery } from "@/lib/features/api/quizApiSlice";
import { Download, ArrowLeft, Loader } from "lucide-react";

export default function QuizResults() {
  const params = useParams();
  const router = useRouter();
  const quizId = params?.quizId;

  const { data: quiz, isLoading: quizLoading } = useGetQuizByIdQuery(quizId, {
    skip: !quizId,
  });

  const { data: submissions = [], isLoading: submissionsLoading } =
    useGetSubmissionsByQuizQuery(quizId, {
      skip: !quizId,
    });

  const [downloadingPDF, setDownloadingPDF] = useState(false);

  const generatePDF = () => {
    if (!quiz || !submissions.length) {
      alert("No data available to generate PDF");
      return;
    }

    setDownloadingPDF(true);

    try {
      console.log("Starting PDF generation...");

      // Create HTML content for PDF
      let htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { color: #1a1a1a; font-size: 24px; margin-bottom: 10px; }
              .info { margin: 15px 0; font-size: 12px; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th { background-color: #14b8a6; color: white; padding: 10px; text-align: left; font-size: 11px; }
              td { padding: 8px; border-bottom: 1px solid #ddd; font-size: 10px; }
              tr:nth-child(even) { background-color: #f0fdfa; }
              tr:hover { background-color: #e0f2f1; }
              .stats { margin-top: 20px; font-size: 11px; }
              .stat-item { margin: 5px 0; }
            </style>
          </head>
          <body>
            <h1>Quiz Results Report</h1>
            <div class="info">
              <p><strong>Quiz:</strong> ${quiz.title || "Untitled"}</p>
              <p><strong>Total Questions:</strong> ${
                quiz.questions?.length || 0
              }</p>
              <p><strong>Total Marks:</strong> ${quiz.totalMarks || 0}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Violation Status</th>
                  <th>Tab Switches</th>
                  <th>Submitted At</th>
                </tr>
              </thead>
              <tbody>
      `;

      // Add table rows
      submissions.forEach((submission) => {
        let submittedDate = "N/A";
        try {
          if (submission.submittedAt) {
            const date = new Date(submission.submittedAt);
            if (!isNaN(date.getTime())) {
              submittedDate = date.toLocaleDateString();
            }
          }
        } catch (e) {
          submittedDate = "N/A";
        }

        const studentName =
          submission.studentId?.name || submission.studentId?._id || "Unknown";
        const score = submission.score || 0;
        const percentage = submission.percentage || 0;
        const tabSwitches = submission.tabSwitchCount || 0;
        const violationStatus =
          tabSwitches > 0 ? "⚠️ TAB SWITCH DETECTED" : "✓ Clean";

        htmlContent += `
          <tr>
            <td>${studentName}</td>
            <td>${score}/${quiz.totalMarks || 0}</td>
            <td>${percentage}%</td>
            <td><strong>${violationStatus}</strong></td>
            <td>${tabSwitches}</td>
            <td>${submittedDate}</td>
          </tr>
        `;
      });

      // Calculate statistics
      const avgScore = submissions.length
        ? (
            submissions.reduce((sum, s) => sum + (s.score || 0), 0) /
            submissions.length
          ).toFixed(2)
        : 0;

      const avgPercentage = submissions.length
        ? (
            submissions.reduce((sum, s) => sum + (s.percentage || 0), 0) /
            submissions.length
          ).toFixed(2)
        : 0;

      htmlContent += `
              </tbody>
            </table>
            
            <div class="stats">
              <h3>Summary Statistics</h3>
              <div class="stat-item"><strong>Total Submissions:</strong> ${
                submissions.length
              }</div>
              <div class="stat-item"><strong>Average Score:</strong> ${avgScore}/${
        quiz.totalMarks || 0
      }</div>
              <div class="stat-item"><strong>Average Percentage:</strong> ${avgPercentage}%</div>
            </div>
            
            <div class="stats">
              <h3 style="color: red;">⚠️ Violation Summary</h3>
              ${submissions
                .filter((s) => s.tabSwitchCount > 0)
                .map((s) => {
                  const studentName =
                    s.studentId?.name || s.studentId?._id || "Unknown";
                  return `<div class="stat-item" style="color: red; font-weight: bold;">
                    • ${studentName}: ${
                    s.tabSwitchCount
                  } tab switch(es) - Score: ${s.score}/${quiz.totalMarks || 0}
                  </div>`;
                })
                .join("")}
              ${
                submissions.filter((s) => s.tabSwitchCount > 0).length === 0
                  ? '<div class="stat-item"><strong>✓ No violations detected</strong></div>'
                  : ""
              }
            </div>
          </body>
        </html>
      `;

      // Use browser's print-to-PDF feature
      const newWindow = window.open("", "", "width=900,height=600");
      if (newWindow) {
        newWindow.document.write(htmlContent);
        newWindow.document.close();
        newWindow.onload = function () {
          newWindow.print();
          setTimeout(() => {
            newWindow.close();
          }, 1000);
        };
      }

      console.log("PDF generation completed");
      alert("PDF print dialog opened. Click Print and select 'Save as PDF'");
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert(`Error generating PDF: ${error.message}`);
    } finally {
      setDownloadingPDF(false);
    }
  };

  if (quizLoading || submissionsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-8 w-8 animate-spin mx-auto mb-4 text-teal-600" />
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 hover:bg-gray-200 rounded-lg transition"
            >
              <ArrowLeft className="h-6 w-6 text-gray-600" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {quiz?.title}
              </h1>
              <p className="text-gray-600 mt-1">Quiz Results & Analytics</p>
            </div>
          </div>
          <button
            onClick={generatePDF}
            disabled={downloadingPDF || !submissions.length}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-400 transition"
          >
            <Download className="h-4 w-4" />
            {downloadingPDF ? "Generating..." : "Download PDF"}
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm font-medium">
              Total Submissions
            </p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {submissions.length}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm font-medium">Average Score</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {submissions.length > 0
                ? (
                    submissions.reduce((sum, s) => sum + (s.score || 0), 0) /
                    submissions.length
                  ).toFixed(1)
                : 0}
              /{quiz?.totalMarks}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm font-medium">Average %</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {submissions.length > 0
                ? (
                    submissions.reduce(
                      (sum, s) => sum + (s.percentage || 0),
                      0
                    ) / submissions.length
                  ).toFixed(1)
                : 0}
              %
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm font-medium">Total Questions</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {quiz?.questions.length || 0}
            </p>
          </div>
          <div
            className={`p-6 rounded-lg shadow ${
              submissions.some((s) => s.tabSwitchCount > 0)
                ? "bg-red-50 border-2 border-red-200"
                : "bg-green-50 border-2 border-green-200"
            }`}
          >
            <p
              className={`text-sm font-medium ${
                submissions.some((s) => s.tabSwitchCount > 0)
                  ? "text-red-600"
                  : "text-green-600"
              }`}
            >
              Violations Detected
            </p>
            <p
              className={`text-3xl font-bold mt-2 ${
                submissions.some((s) => s.tabSwitchCount > 0)
                  ? "text-red-900"
                  : "text-green-900"
              }`}
            >
              {submissions.filter((s) => s.tabSwitchCount > 0).length}
            </p>
            <p className="text-xs mt-2">
              {submissions.some((s) => s.tabSwitchCount > 0)
                ? "⚠️ Tab switches detected"
                : "✓ No violations"}
            </p>
          </div>
        </div>

        {/* Violations Summary Section */}
        {submissions.some((s) => s.tabSwitchCount > 0) && (
          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6 mt-8">
            <h2 className="text-xl font-bold text-red-800 mb-4">
              ⚠️ Violation Summary
            </h2>
            <div className="space-y-3">
              {submissions
                .filter((s) => s.tabSwitchCount > 0)
                .map((submission) => (
                  <div
                    key={submission._id}
                    className="bg-white p-4 rounded border-l-4 border-red-500"
                  >
                    <p className="font-semibold text-gray-900">
                      {submission.studentId?.name ||
                        submission.studentId ||
                        "Unknown"}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      <span className="font-bold text-red-600">
                        {submission.tabSwitchCount} tab switch(es)
                      </span>{" "}
                      detected
                    </p>
                    <p className="text-sm text-gray-600">
                      Score:{" "}
                      <span className="font-bold">
                        {submission.score}/{quiz?.totalMarks}
                      </span>{" "}
                      ({submission.percentage}%)
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Results Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Percentage
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Violation Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Tab Switches
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {submissions.length > 0 ? (
                  submissions.map((submission, idx) => (
                    <tr
                      key={submission._id || idx}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {submission.studentId?.name ||
                          submission.studentId ||
                          "Unknown"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                        {submission.score || 0}/{quiz?.totalMarks}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            submission.percentage >= 70
                              ? "bg-green-100 text-green-800"
                              : submission.percentage >= 50
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {submission.percentage || 0}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {submission.tabSwitchCount > 0 ? (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 flex items-center gap-1">
                            <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                            ⚠️ TAB SWITCH
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                            ✓ Clean
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {submission.tabSwitchCount > 0 ? (
                          <span className="font-bold text-red-600">
                            {submission.tabSwitchCount}
                          </span>
                        ) : (
                          <span className="text-gray-500">0</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {submission.submittedAt
                          ? new Date(
                              submission.submittedAt
                            ).toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      No submissions yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
