"use client";
import { useState } from "react";
import {
  Plus,
  ArrowLeft,
  FolderOpen,
  Users,
  BarChart3,
  FileText,
  Calendar,
  AlertCircle,
  Loader,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useGetClassesQuery } from "@/lib/features/api/classApiSlice";

// --- UI COMPONENTS ---

const Button = ({
  className = "",
  variant = "primary",
  size = "default",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary:
      "bg-teal-500 text-white hover:bg-teal-600 shadow-sm shadow-teal-500/20",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700",
    ghost: "hover:bg-slate-100 text-slate-600",
  };

  const sizes = {
    default: "h-10 px-4 py-2 text-sm",
    sm: "h-8 px-3 text-xs",
    lg: "h-12 px-6 text-base",
    icon: "h-10 w-10",
  };

  return (
    <button
      className={`${base} ${variants[variant] || variants.primary} ${
        sizes[size] || sizes.default
      } ${className}`}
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

// --- MAIN COMPONENT ---

const TeacherDashboard = () => {
  const router = useRouter();
  const {
    data: classes = [],
    isLoading,
    isError,
    error,
  } = useGetClassesQuery();

  const handleCreateClass = () => {
    router.push("/teacher/create-class");
  };

  const handleManageClass = (classId) => {
    router.push(`/teacher/manage-class/${classId}`);
  };

  const handleLogout = () => {
    // Remove auth token from localStorage
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Redirect to login page
    router.push("/auth/teacher-signin");
  };

  const totalStudents = classes.reduce(
    (acc, cls) => acc + (cls.students?.length || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 md:px-6 py-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-0">
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                  Teacher Dashboard
                </h1>
                <p className="text-sm md:text-base text-slate-500">
                  Manage your classrooms and quizzes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <Button
                onClick={handleCreateClass}
                className="flex-1 md:flex-none flex items-center justify-center"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Classroom
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="icon"
                className="h-10 w-10 flex items-center justify-center"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8 space-y-10">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-teal-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Total Classrooms</p>
                <p className="text-4xl font-bold text-slate-900">
                  {classes.length}
                </p>
              </div>
              <div className="h-12 w-12 bg-teal-50 rounded-xl flex items-center justify-center">
                <FolderOpen className="h-6 w-6 text-teal-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-orange-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Total Students</p>
                <p className="text-4xl font-bold text-slate-900">
                  {totalStudents}
                </p>
              </div>
              <div className="h-12 w-12 bg-orange-50 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-emerald-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Status</p>
                <p className="text-2xl font-bold text-slate-900">
                  {isLoading ? "Loading..." : "Ready"}
                </p>
              </div>
              <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Classrooms Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Your Classrooms</h2>

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader className="h-8 w-8 text-teal-500 animate-spin" />
              <span className="ml-3 text-slate-600">Loading classrooms...</span>
            </div>
          )}

          {isError && (
            <Card className="p-6 bg-red-50 border-red-200">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <div>
                  <p className="font-semibold text-red-900">
                    Error loading classrooms
                  </p>
                  <p className="text-sm text-red-700">
                    {error?.data?.message || "Please try again later"}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {!isLoading && !isError && classes.length === 0 && (
            <Card className="p-12 text-center">
              <FolderOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 mb-4">No classrooms created yet</p>
              <Button onClick={handleCreateClass}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Classroom
              </Button>
            </Card>
          )}

          {!isLoading && !isError && classes.length > 0 && (
            <div className="grid md:grid-cols-3 gap-6">
              {classes.map((classroom) => (
                <Card
                  key={classroom._id}
                  className="overflow-hidden flex flex-col"
                >
                  <div className="h-1.5 w-full bg-teal-500" />

                  <div className="p-6 flex-1">
                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-slate-900">
                        {classroom.name}
                      </h3>
                      <p className="text-xs text-slate-400 uppercase tracking-wide mt-1">
                        Code: {classroom.code}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-slate-500">
                        <Users className="h-4 w-4 mr-3 text-slate-400" />
                        {classroom.students?.length || 0} Students
                      </div>
                      <div className="flex items-center text-sm text-slate-500">
                        <FileText className="h-4 w-4 mr-3 text-slate-400" />
                        Quizzes
                      </div>
                      <div className="flex items-center text-sm text-slate-500">
                        <Calendar className="h-4 w-4 mr-3 text-slate-400" />
                        {new Date(classroom.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    {classroom.description && (
                      <p className="text-xs text-slate-500 mt-4 line-clamp-2">
                        {classroom.description}
                      </p>
                    )}
                  </div>

                  <div className="p-4 pt-0 mt-auto">
                    <Button
                      variant="primary"
                      className="w-full h-11"
                      onClick={() => handleManageClass(classroom._id)}
                    >
                      Manage Classroom
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
