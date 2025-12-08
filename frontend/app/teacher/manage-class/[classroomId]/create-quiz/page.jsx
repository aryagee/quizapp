"use client";
import { useState } from "react";
import {
  ArrowLeft,
  Save,
  Loader,
  Plus,
  Upload,
  Trash2,
  Clock,
  Calendar,
  X,
  Eye,
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import {
  useCreateQuizMutation,
  useExtractContentMutation,
  useUploadAndGenerateQuizMutation,
} from "@/lib/features/api/quizApiSlice";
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
    danger: "bg-red-500 text-white hover:bg-red-600",
  };

  const sizes = {
    default: "h-11 px-6 text-sm",
    sm: "h-9 px-3 text-xs",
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

const Input = ({ className = "", ...props }) => (
  <input
    className={`flex h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/20 focus-visible:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ${className}`}
    {...props}
  />
);

const Textarea = ({ className = "", ...props }) => (
  <textarea
    className={`flex min-h-[100px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/20 focus-visible:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 resize-y ${className}`}
    {...props}
  />
);

const Label = ({ className = "", children, ...props }) => (
  <label
    className={`text-sm font-semibold text-slate-900 mb-2 block ${className}`}
    {...props}
  >
    {children}
  </label>
);

const Card = ({ className = "", children, ...props }) => (
  <div
    className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </div>
);

// --- MAIN COMPONENT ---

const CreateQuiz = () => {
  const router = useRouter();
  const params = useParams();
  const classroomId = params?.classroomId;

  const [createQuiz, { isLoading: isCreating }] = useCreateQuizMutation();
  const [extractContent, { isLoading: isExtracting }] =
    useExtractContentMutation();
  const [uploadAndGenerate, { isLoading: isUploading }] =
    useUploadAndGenerateQuizMutation();

  const [step, setStep] = useState("method"); // method, manual, ai-upload
  const [showContentModal, setShowContentModal] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: 30,
    startTime: "",
    startTimeHour: "10",
    startTimeMin: "00",
    endTime: "",
    endTimeHour: "11",
    endTimeMin: "00",
  });

  const [questions, setQuestions] = useState([]);
  const [file, setFile] = useState(null);
  const [numQuestionsAI, setNumQuestionsAI] = useState(10);
  const [errors, setErrors] = useState({});

  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ];

    if (!validTypes.includes(uploadedFile.type)) {
      toast.error("Please upload a PDF, DOC, DOCX, or PPT file");
      return;
    }

    setFile(uploadedFile);
    // Automatically extract and preview content
    handlePreviewContent(uploadedFile);
  };

  const handlePreviewContent = async (uploadedFile) => {
    const formDataToSend = new FormData();
    formDataToSend.append("file", uploadedFile);

    try {
      const result = await extractContent(formDataToSend).unwrap();
      setExtractedData(result);
      setShowContentModal(true);
    } catch (error) {
      console.error("Content extraction error:", error);
      toast.error(
        error?.data?.message || "Failed to extract content from document"
      );
    }
  };

  const handleGenerateWithAI = async () => {
    if (!file) {
      toast.error("Please upload a file");
      return;
    }

    const formDataToSend = new FormData();
    formDataToSend.append("file", file);
    formDataToSend.append("numberOfQuestions", numQuestionsAI);

    try {
      const result = await uploadAndGenerate(formDataToSend).unwrap();

      // Check if generation was successful
      if (result.success === false) {
        toast.error(result.message || "Failed to generate questions");
        return;
      }

      const generatedQuestions = (result.questions || []).map((q) => ({
        questionText: q.questionText,
        options: q.options || [],
        correctAnswer: q.correctAnswer !== undefined ? q.correctAnswer : 0,
        marks: q.marks || 1,
      }));

      setQuestions(generatedQuestions);
      setStep("manual");
      setFile(null);

      // Check if mock questions were used as fallback
      if (result.questions && result.questions.length > 0) {
        toast.success(
          `Generated ${generatedQuestions.length} questions successfully!`
        );
      }
    } catch (error) {
      console.error("Generation error:", error);
      const errorMessage =
        error?.data?.message ||
        error?.message ||
        "Failed to generate questions";
      toast.error(errorMessage);
    }
  };

  const handleAddQuestion = () => {
    setQuestions([
      ...questions,
      {
        questionText: "",
        options: [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ],
        correctAnswer: 0,
        marks: 1,
      },
    ]);
  };

  const handleQuestionChange = (index, field, value) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index] = { ...updatedQuestions[index], [field]: value };
    setQuestions(updatedQuestions);
  };

  const handleOptionChange = (qIndex, oIndex, field, value) => {
    const updatedQuestions = [...questions];
    updatedQuestions[qIndex].options[oIndex] = {
      ...updatedQuestions[qIndex].options[oIndex],
      [field]: value,
    };
    setQuestions(updatedQuestions);
  };

  const handleRemoveQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Quiz title is required";
    if (!formData.duration || formData.duration <= 0)
      newErrors.duration = "Duration must be greater than 0";
    if (!formData.startTime) newErrors.startTime = "Start date is required";
    if (!formData.endTime) newErrors.endTime = "End date is required";
    if (questions.length === 0)
      newErrors.questions = "At least one question is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateQuiz = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    try {
      const startDateTime = `${formData.startTime}T${formData.startTimeHour}:${formData.startTimeMin}:00`;
      const endDateTime = `${formData.endTime}T${formData.endTimeHour}:${formData.endTimeMin}:00`;

      const payload = {
        title: formData.title,
        description: formData.description,
        classId: classroomId,
        questions,
        duration: parseInt(formData.duration),
        startTime: new Date(startDateTime).toISOString(),
        endTime: new Date(endDateTime).toISOString(),
      };

      // Log payload to verify marks are included
      console.log("=== CREATING QUIZ ===");
      console.log("Payload:", payload);
      console.log("Questions with marks:");
      payload.questions.forEach((q, idx) => {
        console.log(
          `  Q${idx + 1}: marks=${q.marks}, options=${q.options.length}`
        );
      });
      console.log("====================");

      const result = await createQuiz(payload).unwrap();

      console.log("Quiz created successfully:", result);
      toast.success("Quiz created successfully!");

      setTimeout(() => {
        router.push(`/teacher/manage-class/${classroomId}`);
      }, 1500);
    } catch (error) {
      console.error("Create quiz error:", error);
      const errorMessage =
        error?.data?.message || error?.message || "Failed to create quiz";
      toast.error(errorMessage);
    }
  };

  const handleBack = () => {
    if (step === "method") {
      router.push(`/teacher/manage-class/${classroomId}`);
    } else {
      setStep("method");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Content Preview Modal */}
      {showContentModal && extractedData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-3xl max-h-[80vh] mx-4 flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold">Extracted Content Preview</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {extractedData.fileName} (
                  {extractedData.fileType.toUpperCase()})
                </p>
              </div>
              <button
                onClick={() => {
                  setShowContentModal(false);
                  setExtractedData(null);
                }}
                className="text-slate-500 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body - Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="text-sm text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
                  {extractedData.content}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-200 bg-white flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowContentModal(false);
                  setExtractedData(null);
                  setFile(null);
                }}
              >
                Upload Different File
              </Button>
              <Button
                onClick={() => {
                  setShowContentModal(false);
                }}
              >
                <Eye className="h-4 w-4 mr-2" />
                Proceed to Generate Questions
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl md:text-2xl font-bold">Create Quiz</h1>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8 max-w-4xl">
        {step === "method" && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold mb-6">
              Choose How to Create Your Quiz
            </h2>

            <Card
              className="p-8 cursor-pointer hover:border-teal-500 hover:shadow-lg transition-all"
              onClick={() => setStep("manual")}
            >
              <h3 className="text-xl font-bold mb-2">Create Manually</h3>
              <p className="text-slate-600">Add questions one by one</p>
            </Card>

            <Card
              className="p-8 cursor-pointer hover:border-teal-500 hover:shadow-lg transition-all"
              onClick={() => setStep("ai-upload")}
            >
              <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                <span>AI-Generated from Document</span>
                <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded">
                  RECOMMENDED
                </span>
              </h3>
              <p className="text-slate-600">
                Upload PDF, Word, or PowerPoint to generate questions
              </p>
            </Card>
          </div>
        )}

        {step === "ai-upload" && (
          <div className="space-y-6">
            <Card className="p-8">
              <Label className="mb-4">Upload Document</Label>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-teal-500 transition-colors">
                <Upload className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600 mb-2">
                  Drag and drop your file here, or click to select
                </p>
                <p className="text-xs text-slate-500 mb-4">
                  Supported: PDF, DOC, DOCX, PPT
                </p>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  className="hidden"
                  id="fileInput"
                  disabled={isExtracting}
                />
                <Button
                  onClick={() => document.getElementById("fileInput").click()}
                  disabled={isExtracting}
                >
                  {isExtracting ? (
                    <>
                      <Loader className="h-4 w-4 mr-2 animate-spin" />
                      Extracting Content...
                    </>
                  ) : (
                    "Select File"
                  )}
                </Button>
                {file && (
                  <p className="text-sm text-teal-600 mt-4">✓ {file.name}</p>
                )}
              </div>
            </Card>

            {file && extractedData && (
              <>
                <Card className="p-6 border-teal-200 bg-teal-50">
                  <div className="flex items-start gap-3">
                    <Eye className="h-5 w-5 text-teal-600 mt-0.5 shrink-0" />
                    <div>
                      <h3 className="font-semibold text-teal-900">
                        Content Preview Ready
                      </h3>
                      <p className="text-sm text-teal-700 mt-1">
                        {extractedData.contentLength} characters extracted.
                        Click the button below to view the full content and then
                        generate questions.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="p-6">
                  <Label htmlFor="numQuestions">Number of Questions</Label>
                  <Input
                    id="numQuestions"
                    type="number"
                    min="1"
                    max="50"
                    value={numQuestionsAI}
                    onChange={(e) =>
                      setNumQuestionsAI(parseInt(e.target.value))
                    }
                  />
                </Card>
              </>
            )}

            <div className="flex gap-4">
              <Button variant="outline" onClick={handleBack} className="flex-1">
                Back
              </Button>
              <Button
                onClick={handleGenerateWithAI}
                disabled={!file || isUploading || !extractedData}
                className="flex-1"
              >
                {isUploading ? (
                  <>
                    <Loader className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Generate Questions from Content"
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "manual" && (
          <div className="space-y-6">
            {/* Quiz Details */}
            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-bold">Quiz Details</h2>

              <div>
                <Label htmlFor="title">Quiz Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Chapter 5 Quiz"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
                {errors.title && (
                  <p className="text-red-500 text-xs mt-1">{errors.title}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional quiz description..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData({ ...formData, duration: e.target.value })
                    }
                  />
                  {errors.duration && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.duration}
                    </p>
                  )}
                </div>
              </div>

              {/* Date & Time Picker */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Schedule
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={formData.startTime}
                      onChange={(e) =>
                        setFormData({ ...formData, startTime: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label>Start Time</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="23"
                        value={formData.startTimeHour}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            startTimeHour: e.target.value,
                          })
                        }
                        placeholder="HH"
                      />
                      <span className="self-center">:</span>
                      <Input
                        type="number"
                        min="0"
                        max="59"
                        value={formData.startTimeMin}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            startTimeMin: e.target.value,
                          })
                        }
                        placeholder="MM"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={formData.endTime}
                      onChange={(e) =>
                        setFormData({ ...formData, endTime: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label>End Time</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="23"
                        value={formData.endTimeHour}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            endTimeHour: e.target.value,
                          })
                        }
                        placeholder="HH"
                      />
                      <span className="self-center">:</span>
                      <Input
                        type="number"
                        min="0"
                        max="59"
                        value={formData.endTimeMin}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            endTimeMin: e.target.value,
                          })
                        }
                        placeholder="MM"
                      />
                    </div>
                  </div>
                </div>

                {errors.startTime && (
                  <p className="text-red-500 text-xs">{errors.startTime}</p>
                )}
                {errors.endTime && (
                  <p className="text-red-500 text-xs">{errors.endTime}</p>
                )}
              </div>
            </Card>

            {/* Questions */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  Questions ({questions.length})
                </h2>
                <Button onClick={handleAddQuestion} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Question
                </Button>
              </div>

              {errors.questions && (
                <p className="text-red-500 text-xs">{errors.questions}</p>
              )}

              <div className="space-y-6">
                {questions.map((q, qIndex) => (
                  <Card key={qIndex} className="p-4 bg-slate-50 border">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-semibold">Question {qIndex + 1}</h3>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemoveQuestion(qIndex)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <Label>Question Text</Label>
                    <Textarea
                      value={q.questionText}
                      onChange={(e) =>
                        handleQuestionChange(
                          qIndex,
                          "questionText",
                          e.target.value
                        )
                      }
                      placeholder="Enter the question..."
                      className="mb-4"
                    />

                    <Label>Options</Label>
                    <div className="space-y-2 mb-4">
                      {q.options.map((opt, oIndex) => (
                        <div key={oIndex} className="flex gap-2">
                          <Input
                            value={opt.text}
                            onChange={(e) =>
                              handleOptionChange(
                                qIndex,
                                oIndex,
                                "text",
                                e.target.value
                              )
                            }
                            placeholder={`Option ${oIndex + 1}`}
                          />
                          <label className="flex items-center gap-2 whitespace-nowrap">
                            <input
                              type="radio"
                              name={`correct-${qIndex}`}
                              checked={q.correctAnswer === oIndex}
                              onChange={() =>
                                handleQuestionChange(
                                  qIndex,
                                  "correctAnswer",
                                  oIndex
                                )
                              }
                            />
                            <span className="text-sm">Correct</span>
                          </label>
                        </div>
                      ))}
                    </div>

                    <Label htmlFor={`marks-${qIndex}`}>Marks</Label>
                    <Input
                      id={`marks-${qIndex}`}
                      type="number"
                      min="1"
                      value={q.marks}
                      onChange={(e) =>
                        handleQuestionChange(
                          qIndex,
                          "marks",
                          parseInt(e.target.value)
                        )
                      }
                    />
                  </Card>
                ))}
              </div>
            </Card>

            {/* Actions */}
            <div className="flex gap-4">
              <Button variant="outline" onClick={handleBack} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleCreateQuiz}
                disabled={isCreating}
                className="flex-1"
              >
                {isCreating ? (
                  <>
                    <Loader className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Create Quiz
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateQuiz;
