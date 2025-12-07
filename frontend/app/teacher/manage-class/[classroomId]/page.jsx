"use client";
import { useState } from "react";
import {
  ArrowLeft,
  Users,
  FileText,
  BarChart3,
  Plus,
  Download,
  Clock,
  Calendar,
  MoreVertical,
  FileSpreadsheet,
  File,
  Search,
  AlertCircle,
  Loader,
  Copy,
  Check,
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { useGetClassByIdQuery } from "@/lib/features/api/classApiSlice";
import { useGetQuizzesByClassQuery } from "@/lib/features/api/quizApiSlice";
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
    "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none";

  const variants = {
    primary:
      "bg-teal-500 text-white hover:bg-teal-600 shadow-sm shadow-teal-500/20",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700",
    ghost: "hover:bg-slate-100 text-slate-600",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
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

const Badge = ({ children, className = "", variant = "default" }) => {
  const variants = {
    default: "bg-slate-100 text-slate-600",
    upcoming: "bg-orange-50 text-orange-600 border border-orange-100",
    completed: "bg-emerald-50 text-emerald-600 border border-emerald-100",
    teal: "bg-teal-50 text-teal-600 border border-teal-100",
  };
  return (
    <span
      className={`px-2.5 py-1 rounded-md text-xs font-medium ${
        variants[variant] || variants.default
      } ${className}`}
    >
      {children}
    </span>
  );
};

// --- MAIN COMPONENT ---

const ClassroomDetail = () => {
  const router = useRouter();
  const params = useParams();
  const classroomId = params?.classroomId;

  const [activeTab, setActiveTab] = useState("quizzes");
  const [copiedCode, setCopiedCode] = useState(false);

  const {
    data: classroom,
    isLoading,
    isError,
    error,
  } = useGetClassByIdQuery(classroomId, {
    skip: !classroomId,
  });

  const { data: quizzes = [], isLoading: quizzesLoading } =
    useGetQuizzesByClassQuery(classroomId, {
      skip: !classroomId,
    });

  const handleBack = () => {
    router.push("/teacher");
  };

  const handleCreateQuiz = () => {
    router.push(`/teacher/manage-class/${classroomId}/create-quiz`);
  };

  const copyClassCode = () => {
    if (classroom?.code) {
      navigator.clipboard.writeText(classroom.code);
      setCopiedCode(true);
      toast.success("Class code copied!");
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <Card className="max-w-2xl mx-auto mt-8 p-6 bg-red-50 border-red-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <div>
              <p className="font-semibold text-red-900">
                Error loading classroom
              </p>
              <p className="text-sm text-red-700">
                {error?.data?.message || "Please try again later"}
              </p>
            </div>
          </div>
          <Button onClick={handleBack} variant="outline" className="mt-4">
            Back to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="min-h-screen bg-slate-50 p-4">
        <Card className="max-w-2xl mx-auto mt-8 p-6 text-center">
          <p className="text-slate-500 mb-4">Classroom not found</p>
          <Button onClick={handleBack} variant="outline">
            Back to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const totalStudents = classroom.students?.length || 0;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                {classroom.name}
              </h1>
              <p className="text-xs md:text-sm text-slate-500">
                Code: {classroom.code}
              </p>
            </div>
            <Button onClick={handleCreateQuiz} className="flex items-center">
              <Plus className="h-4 w-4 mr-2" />
              Create Quiz
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8 space-y-8">
        {/* Class Code Card */}
        <Card className="p-6 bg-linear-to-r from-teal-50 to-blue-50 border-teal-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 font-medium">Class Code</p>
              <p className="text-2xl font-bold text-teal-600 mt-1">
                {classroom.code}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Share this code with students to join
              </p>
            </div>
            <Button
              variant="primary"
              size="icon"
              onClick={copyClassCode}
              className="h-12 w-12"
            >
              {copiedCode ? (
                <Check className="h-5 w-5" />
              ) : (
                <Copy className="h-5 w-5" />
              )}
            </Button>
          </div>
        </Card>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-teal-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Total Students</p>
                <p className="text-4xl font-bold text-slate-900">
                  {totalStudents}
                </p>
              </div>
              <div className="h-12 w-12 bg-teal-50 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6 text-teal-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-orange-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Quizzes Created</p>
                <p className="text-4xl font-bold text-slate-900">
                  {quizzes.length || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-orange-50 rounded-xl flex items-center justify-center">
                <FileText className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-emerald-500 rounded-l-xl" />
            <div className="flex items-center justify-between pl-2">
              <div>
                <p className="text-sm text-slate-500 mb-1">Created</p>
                <p className="text-lg font-bold text-slate-900">
                  {new Date(classroom.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center">
                <Calendar className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-slate-200">
          <button
            onClick={() => setActiveTab("quizzes")}
            className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "quizzes"
                ? "border-teal-500 text-teal-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4 inline mr-2" />
            Quizzes
          </button>
          <button
            onClick={() => setActiveTab("students")}
            className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "students"
                ? "border-teal-500 text-teal-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Students ({totalStudents})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "quizzes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Quizzes</h2>
              <Button onClick={handleCreateQuiz} className="flex items-center">
                <Plus className="h-4 w-4 mr-2" />
                New Quiz
              </Button>
            </div>

            {quizzesLoading ? (
              <Card className="p-8 text-center">
                <Loader className="h-8 w-8 text-teal-500 animate-spin mx-auto" />
              </Card>
            ) : quizzes.length === 0 ? (
              <Card className="p-12 text-center">
                <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 mb-4">No quizzes created yet</p>
                <p className="text-xs text-slate-400 mb-6">
                  Create your first quiz to get started
                </p>
                <Button onClick={handleCreateQuiz}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Quiz
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4">
                {quizzes.map((quiz) => {
                  const now = new Date();
                  const startTime = new Date(quiz.startTime);
                  const endTime = new Date(quiz.endTime);

                  let status = "scheduled";
                  if (now >= startTime && now <= endTime) {
                    status = "active";
                  } else if (now > endTime) {
                    status = "completed";
                  }

                  return (
                    <Card
                      key={quiz._id}
                      className="p-6 hover:shadow-lg transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-lg text-slate-900">
                              {quiz.title}
                            </h3>
                            <Badge
                              variant={
                                status === "active"
                                  ? "teal"
                                  : status === "scheduled"
                                  ? "blue"
                                  : "gray"
                              }
                            >
                              {status === "active"
                                ? "Active"
                                : status === "scheduled"
                                ? "Scheduled"
                                : "Completed"}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                            {quiz.description || "No description"}
                          </p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                            <div className="flex items-center gap-2 text-slate-600">
                              <FileText className="h-4 w-4" />
                              <span>
                                {quiz.questions?.length || 0} Questions
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <Clock className="h-4 w-4" />
                              <span>{quiz.duration} mins</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {new Date(quiz.startTime).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <Users className="h-4 w-4" />
                              <span>0 Submissions</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              router.push(`/teacher/quiz-results/${quiz._id}`)
                            }
                          >
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Results
                          </Button>
                          <Button size="sm" variant="ghost">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "students" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Enrolled Students</h2>

            {totalStudents === 0 ? (
              <Card className="p-12 text-center">
                <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 mb-4">No students enrolled yet</p>
                <p className="text-xs text-slate-400">
                  Share the class code to invite students
                </p>
              </Card>
            ) : (
              <Card>
                <div className="divide-y divide-slate-200">
                  {classroom.students?.map((student, index) => (
                    <div
                      key={index}
                      className="p-4 flex items-center justify-between hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                          <span className="text-teal-700 font-semibold text-sm">
                            {typeof student === "string"
                              ? student.charAt(0)
                              : student.name?.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {typeof student === "string"
                              ? student
                              : student.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {typeof student === "string"
                              ? "Student"
                              : student.email}
                          </p>
                        </div>
                      </div>
                      <Badge variant="teal">Active</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassroomDetail;
