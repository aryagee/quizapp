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
      providesTags: (result, error, quizId) => [{ type: "Submission", id: quizId }],
    }),

    // Get my submissions (student)
    getMySubmissions: builder.query<Submission[], void>({
      query: () => "/submission/my-submissions",
      providesTags: ["Submission"],
    }),
  }),
});

export const {
  useSubmitQuizMutation,
  useLogViolationMutation,
  useGetSubmissionsByQuizQuery,
  useGetMySubmissionsQuery,
} = submissionApiSlice;
        body: data,
      }),
    }),
  }),
});

export const {
  useSubmitQuizMutation,
  useGetSubmissionQuery,
  useGetAllSubmissionsQuery,
  useReportViolationMutation,
} = submissionApiSlice;
