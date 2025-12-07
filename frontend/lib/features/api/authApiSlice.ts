import { apiSlice } from "./apiSlice";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "teacher" | "student";
}

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: "teacher" | "student";
}

interface LoginRequest {
  email: string;
  password: string;
}

interface AuthResponse {
  _id: string;
  name: string;
  email: string;
  role: "teacher" | "student";
  token: string;
}

export const authApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (credentials) => ({
        url: "/auth/register",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["User"],
    }),
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useRegisterMutation, useLoginMutation } = authApiSlice;
