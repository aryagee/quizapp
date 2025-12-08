import { apiSlice } from "./apiSlice";

interface Question {
  questionText: string;
  options: Array<{ text: string; isCorrect: boolean }>;
  correctAnswer: number;
  marks: number;
}

interface Quiz {
  _id: string;
  title: string;
  description?: string;
  classId: string;
  teacherId: string;
  questions: Question[];
  duration: number;
  totalMarks: number;
  startTime: string;
  endTime: string;
  status: "draft" | "scheduled" | "active" | "completed";
  createdAt: string;
}

interface CreateQuizRequest {
  title: string;
  description?: string;
  classId: string;
  questions: Question[];
  duration: number;
  startTime: string;
  endTime: string;
}

export const quizApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get all quizzes (student dashboard)
    getQuizzes: builder.query<Quiz[], void>({
      query: () => "/quiz",
      providesTags: ["Quiz"],
    }),

    // Get quizzes for a specific class
    getQuizzesByClass: builder.query<Quiz[], string>({
      query: (classId) => `/quiz/class/${classId}`,
      providesTags: (result, error, classId) => [{ type: "Quiz", id: classId }],
    }),

    // Get a specific quiz by ID
    getQuizById: builder.query<Quiz, string>({
      query: (id) => `/quiz/${id}`,
      providesTags: (result, error, id) => [{ type: "Quiz", id }],
    }),

    // Get shuffled quiz for student attempt
    getShuffledQuiz: builder.query<Quiz, string>({
      query: (id) => `/quiz/${id}/student`,
      providesTags: (result, error, id) => [{ type: "Quiz", id }],
    }),

    // Create a new quiz
    createQuiz: builder.mutation<Quiz, CreateQuizRequest>({
      query: (quizData) => ({
        url: "/quiz/create",
        method: "POST",
        body: quizData,
      }),
      invalidatesTags: ["Quiz"],
    }),

    // Extract content from file for preview
    extractContent: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: "/quiz/extract-content",
        method: "POST",
        body: formData,
      }),
    }),

    // Upload file and generate quiz
    uploadAndGenerateQuiz: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: "/quiz/upload",
        method: "POST",
        body: formData,
      }),
    }),

    // AI-powered question improvement
    improveQuizQuestions: builder.mutation<any, { questions: Question[] }>({
      query: (data) => ({
        url: "/quiz/improve",
        method: "POST",
        body: data,
      }),
    }),

    // Get AI explanation for answer
    getAnswerExplanation: builder.mutation<
      { explanation: string },
      { quizId: string; questionId: string; selectedAnswer: number }
    >({
      query: (data) => ({
        url: "/quiz/explain-answer",
        method: "POST",
        body: data,
      }),
    }),
  }),
});

export const {
  useGetQuizzesQuery,
  useGetQuizzesByClassQuery,
  useGetQuizByIdQuery,
  useGetShuffledQuizQuery,
  useCreateQuizMutation,
  useExtractContentMutation,
  useUploadAndGenerateQuizMutation,
  useImproveQuizQuestionsMutation,
  useGetAnswerExplanationMutation,
} = quizApiSlice;
