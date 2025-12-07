import { apiSlice } from "./apiSlice";

interface Class {
  _id: string;
  name: string;
  description: string;
  code: string;
  teacherId: string;
  students: string[];
  createdAt: string;
}

interface CreateClassRequest {
  name: string;
  description?: string;
}

interface JoinClassRequest {
  code: string;
}

export const classApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get all classes for the logged-in user
    getClasses: builder.query<Class[], void>({
      query: () => "/classes",
      providesTags: ["Class"],
    }),

    // Get a specific class by ID
    getClassById: builder.query<Class, string>({
      query: (id) => `/classes/${id}`,
      providesTags: (result, error, id) => [{ type: "Class", id }],
    }),

    // Create a new class (teacher only)
    createClass: builder.mutation<Class, CreateClassRequest>({
      query: (classData) => ({
        url: "/classes",
        method: "POST",
        body: classData,
      }),
      invalidatesTags: ["Class"],
    }),

    // Join an existing class (student only)
    joinClass: builder.mutation<Class, JoinClassRequest>({
      query: (data) => ({
        url: "/classes/join",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Class"],
    }),
  }),
});

export const {
  useGetClassesQuery,
  useGetClassByIdQuery,
  useCreateClassMutation,
  useJoinClassMutation,
} = classApiSlice;
