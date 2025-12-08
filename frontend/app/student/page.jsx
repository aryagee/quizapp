"use client";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlayCircle,
  Plus,
  Loader,
  Copy,
  Check,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useGetClassesQuery,
  useJoinClassMutation,
} from "@/lib/features/api/classApiSlice";
import { useGetQuizzesQuery } from "@/lib/features/api/quizApiSlice";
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
    primary: "bg-orange-500 text-white hover:bg-orange-600 shadow-sm",
    success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700",
    ghost: "hover:bg-slate-100 text-slate-600",
    disabled: "bg-slate-100 text-slate-500 border border-slate-200",
  };

  const sizes = {
    default: "h-11 px-6 text-sm",
    icon: "h-10 w-10",
    sm: "h-9 px-4 text-xs",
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

const Input = ({ className = "", ...props }) => (
  <div className="relative w-full">
    <input
      className={`flex h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/20 focus-visible:border-orange-500 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ${className}`}
      {...props}
    />
  </div>
);

const Card = ({ className = "", children, ...props }) => (
  <div
    className={`bg-white rounded-xl border border-slate-100 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </div>
);

const Badge = ({ variant = "default", children, className = "" }) => {
  const variants = {
    warning: "bg-amber-50 text-amber-600 border-amber-100",
    success: "bg-emerald-50 text-emerald-600 border-emerald-100",
    info: "bg-cyan-50 text-cyan-600 border-cyan-100",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
        variants[variant] || variants.info
      } ${className}`}
    >
      {children}
    </span>
  );
};

// --- MAIN COMPONENT ---

const StudentDashboard = () => {
  const router = useRouter();
  const [classCode, setClassCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const { data: joinedClasses = [], isLoading: classesLoading } =
    useGetClassesQuery();
  const { data: allQuizzes = [], isLoading: quizzesLoading } =
    useGetQuizzesQuery();
  const [joinClass] = useJoinClassMutation();

  const handleJoinClass = async () => {
    if (!classCode.trim()) {
      toast.error("Please enter a class code");
      return;
    }

    setIsJoining(true);
    try {
      const result = await joinClass({
        code: classCode.toUpperCase(),
      }).unwrap();
      toast.success("Successfully joined the class!");
      setClassCode("");
      setShowJoinModal(false);
    } catch (error) {
      const errorMsg = error?.data?.message || "Failed to join class";
      toast.error(errorMsg);
    } finally {
      setIsJoining(false);
    }
  };

  const getQuizzesByClass = (classId) => {
    return allQuizzes.filter((quiz) => {
      // Handle both string IDs and object IDs
      const quizClassId =
        typeof quiz.classId === "string" ? quiz.classId : quiz.classId?._id;
      return quizClassId === classId;
    });
  };

  const calculateTimeLeft = (startTime) => {
    const now = new Date();
    const start = new Date(startTime);
    const diff = start - now;

    if (diff <= 0) return null;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h left`;
    }
    return `${hours}h ${minutes}m left`;
  };

  const getQuizStatus = (quiz) => {
    const now = new Date();
    const startTime = new Date(quiz.startTime);
    const endTime = new Date(quiz.endTime);

    if (now < startTime) {
      const timeLeft = calculateTimeLeft(startTime);
      return {
        status: "coming-soon",
        label: `Coming Soon - ${timeLeft}`,
        variant: "warning",
      };
    }
    if (now > endTime) {
      return { status: "completed", label: "Completed", variant: "info" };
    }
    return { status: "active", label: "Active Now", variant: "success" };
  };

  const handleStartQuiz = (quizId) => {
    router.push(`/student/quiz-attempt/${quizId}`);
  };

  const handleLogout = () => {
    // Remove auth token from localStorage
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Redirect to login page
    router.push("/auth/student-signin");
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                Student Dashboard
              </h1>
              <p className="text-sm text-slate-500">View and attempt quizzes</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setShowJoinModal(true)}
                className="flex items-center"
              >
                <Plus className="h-4 w-4 mr-2" />
                Join Class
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
        {/* Join Class Modal */}
        {showJoinModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md p-6 mx-4">
              <h2 className="text-xl font-bold mb-4">Join a Class</h2>
              <p className="text-sm text-slate-600 mb-4">
                Enter the class code provided by your teacher
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-900 block mb-2">
                    Class Code
                  </label>
                  <Input
                    placeholder="e.g., ABC123"
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                    maxLength="6"
                    disabled={isJoining}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowJoinModal(false)}
                    disabled={isJoining}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleJoinClass}
                    disabled={isJoining}
                  >
                    {isJoining ? (
                      <>
                        <Loader className="h-4 w-4 mr-2 animate-spin" />
                        Joining...
                      </>
                    ) : (
                      "Join Class"
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {classesLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader className="h-8 w-8 text-orange-500 animate-spin mr-3" />
            <span className="text-slate-600">Loading your classes...</span>
          </div>
        ) : joinedClasses.length === 0 ? (
          <Card className="p-12 text-center">
            <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">No classes joined yet</p>
            <p className="text-sm text-slate-400 mb-6">
              Ask your teacher for a class code to get started
            </p>
            <Button onClick={() => setShowJoinModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Join a Class
            </Button>
          </Card>
        ) : (
          <div className="space-y-8">
            {joinedClasses.map((classroom) => {
              const classQuizzes = getQuizzesByClass(classroom._id);
              return (
                <div key={classroom._id} className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {classroom.name}
                    </h2>
                    <p className="text-sm text-slate-500">
                      Taught by {classroom.teacherId?.name || "Unknown Teacher"}
                    </p>
                  </div>

                  {classQuizzes.length === 0 ? (
                    <Card className="p-8 text-center border-dashed">
                      <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-slate-500">
                        No quizzes available in this class yet
                      </p>
                    </Card>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {classQuizzes.map((quiz) => {
                        const quizStatus = getQuizStatus(quiz);
                        return (
                          <Card key={quiz._id} className="p-6 flex flex-col">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex-1">
                                <h3 className="font-bold text-slate-900">
                                  {quiz.title}
                                </h3>
                                <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                                  <Clock className="h-3 w-3" />
                                  {quiz.duration} mins
                                </div>
                              </div>
                              <Badge variant={quizStatus.variant}>
                                {quizStatus.label}
                              </Badge>
                            </div>

                            {quiz.description && (
                              <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                                {quiz.description}
                              </p>
                            )}

                            <div className="mt-auto pt-4 border-t border-slate-200">
                              {quizStatus.status === "coming-soon" && (
                                <Button
                                  variant="disabled"
                                  className="w-full"
                                  disabled
                                >
                                  Available Later
                                </Button>
                              )}
                              {quizStatus.status === "active" && (
                                <Button
                                  variant="success"
                                  className="w-full"
                                  onClick={() => handleStartQuiz(quiz._id)}
                                >
                                  <PlayCircle className="h-4 w-4 mr-2" />
                                  Start Quiz Now
                                </Button>
                              )}
                              {quizStatus.status === "completed" && (
                                <Button
                                  variant="outline"
                                  className="w-full"
                                  disabled
                                >
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Quiz Completed
                                </Button>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
