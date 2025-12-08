import { apiSlice } from "./apiSlice";

interface Answer {
  questionId: string;
  selectedOption: number;
}

interface Submission {
  _id: string;
  quizId: string;
  studentId: string;
  answers: Answer[];
  score: number;
  totalMarks: number;
  percentage: number;
  tabSwitchCount: number;
  submittedAt: string;
  autoSubmitted: boolean;
}

interface SubmitQuizRequest {
  quizId: string;
  answers: Answer[];
  tabSwitchCount: number;
  autoSubmitted: boolean;
  useAIChecking?: boolean;
}

interface LogViolationRequest {
  quizId: string;
  type: "tab-switch" | "copy-text" | "fullscreen-exit" | "other";
  submissionId?: string;
}

export const submissionApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Submit quiz answers
    submitQuiz: builder.mutation<Submission, SubmitQuizRequest>({
      query: (data) => ({
        url: "/submission/submit",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Submission"],
    }),

    // Log a violation
    logViolation: builder.mutation<any, LogViolationRequest>({
      query: (data) => ({
        url: "/submission/violation",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Submission"],
    }),

    // Get submissions for a quiz (teacher)
    getSubmissionsByQuiz: builder.query<Submission[], string>({
      query: (quizId) => `/submission/quiz/${quizId}`,
      providesTags: (result, error, quizId) => [
        { type: "Submission", id: quizId },
      ],
    }),

    // Get my submissions (student)
    getMySubmissions: builder.query<Submission[], void>({
      query: () => "/submission/my-submissions",
      providesTags: ["Submission"],
    }),

    // Check if student has already submitted a quiz
    checkQuizSubmission: builder.query<{ submitted: boolean }, string>({
      query: (quizId) => `/submission/check/${quizId}`,
      providesTags: (result, error, quizId) => [
        { type: "Submission", id: `check-${quizId}` },
      ],
    }),

    // Generate PDF and send to teacher
    generateAndSendPDF: builder.mutation<
      { success: boolean; message: string; email: string },
      string
    >({
      query: (submissionId) => ({
        url: `/submission/pdf/${submissionId}`,
        method: "POST",
      }),
      invalidatesTags: ["Submission"],
    }),
  }),
});

export const {
  useSubmitQuizMutation,
  useLogViolationMutation,
  useGetSubmissionsByQuizQuery,
  useGetMySubmissionsQuery,
  useCheckQuizSubmissionQuery,
  useGenerateAndSendPDFMutation,
} = submissionApiSlice;
