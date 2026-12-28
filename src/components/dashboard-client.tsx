"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AttendanceStudentRow from "./attendance-student-row";

type DashboardUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "TUTOR" | "STUDENT" | "PARENT";
};

type TutorProfile = {
  id?: string;
  userId?: string;
  bio: string | null;
  subjects: string | null;
  experienceYears: number | null;
  qualification: string | null;
  teachingLanguage: string | null;
};

type StudentProfile = {
  id?: string;
  userId?: string;
  className: string | null;
  school: string | null;
};

type ParentProfile = Record<string, never>;

type ProfileResponse = {
  success: boolean;
  role: DashboardUser["role"];
  user: DashboardUser;
  profile: TutorProfile | StudentProfile | ParentProfile | null;
  error?: string;
};

type AssignmentRecord = {
  id: string;
  batchId: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  maxMarks: number;
  durationMinutes: number | null;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  status: "DRAFT" | "PUBLISHED" | string;
  submissionMode?: "PDF_UPLOAD" | "QUESTION_BASED" | string;
  hasQuestionPdf?: boolean;
  questionPaperAttachmentId?: string | null;
  createdAt: string;
  updatedAt: string;
  submission?: AssignmentSubmissionRecord | null;
};

type AssignmentQuestionType =
  | "MCQ_SINGLE"
  | "MCQ_MULTIPLE"
  | "SHORT_ANSWER"
  | "LONG_ANSWER"
  | "NUMERICAL"
  | "IMAGE_BASED";

type StudentExamOption = {
  id: string;
  optionId: string;
  text: string;
  position: number;
};

type StudentExamQuestion = {
  id: string;
  questionId: string;
  type: AssignmentQuestionType;
  prompt: string;
  marks: number;
  negativeMarks: number;
  position: number;
  options: StudentExamOption[];
};

type StudentExamAttempt = {
  id: string;
  assignmentId: string;
  submissionMode?: "PDF_UPLOAD" | "QUESTION_BASED" | string;
  attemptNumber: number;
  status: string;
  startedAt: string | null;
  expiresAt: string | null;
  submittedAt: string | null;
  maxScore: number | null;
  score?: number | null;
  feedback?: string | null;
  hasUploadedAnswerSheet?: boolean;
  questions: StudentExamQuestion[];
};

type StudentExamAnswerDraft = {
  answerText: string;
  selectedOptionIds: string[];
};

type AssignmentQuestionOption = {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
  position: number;
};

type AssignmentQuestion = {
  id: string;
  assignmentId: string;
  type: AssignmentQuestionType;
  prompt: string;
  explanation: string | null;
  marks: number;
  negativeMarks: number;
  position: number;
  isRequired: boolean;
  options: AssignmentQuestionOption[];
};

type QuestionBankOption = {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
  position: number;
};

type QuestionBankItem = {
  id: string;
  tutorId: string;
  subject: string | null;
  className: string | null;
  topic: string | null;
  difficulty: string | null;
  type: AssignmentQuestionType;
  prompt: string;
  explanation: string | null;
  marks: number;
  negativeMarks: number;
  createdAt: string;
  updatedAt: string;
  options: QuestionBankOption[];
};

type AssignmentMaterialRecord = {
  id: string;
  filename: string;
  sizeBytes: number;
  createdAt: string;
  viewUrl: string;
  downloadUrl: string;
  expiresInSeconds: number;
};

type StudentStudyMaterialItem = AssignmentMaterialRecord & {
  assignmentId: string;
  assignmentTitle: string;
  batchId: string;
  className: string;
};

type StudentAttendanceRecord = {
  id: string;
  batchId: string;
  batchName: string;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
  note: string | null;
  createdAt: string;
};

type StudentAttendanceResponse = {
  success: boolean;
  count: number;
  summary: {
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendancePercentage: number;
  };
  attendance: StudentAttendanceRecord[];
};

type AssignmentModelAnswerRecord = {
  id: string;
  filename: string;
  sizeBytes: number;
  createdAt: string;
  viewUrl: string;
  downloadUrl: string;
  expiresInSeconds: number;
};


type AssignmentQuestionPaperRecord = {
  id: string;
  filename: string;
  sizeBytes: number;
  createdAt: string;
  extraction: {
    status: "PENDING" | "PROCESSING" | "NEEDS_REVIEW" | "APPROVED" | "FAILED";
    extractedText: string | null;
    errorMessage: string | null;
    reviewedAt: string | null;
  } | null;
};

type StudentQuestionPaperLink = {
  id: string;
  filename: string;
  sizeBytes: number;
  createdAt: string;
  viewUrl: string;
  downloadUrl: string;
  expiresInSeconds: number;
};

type StudentAnswerSheetRecord = {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  url: string;
  urlExpiresInSeconds: number;
};

type QuestionPaperReviewDraft = {
  type: AssignmentQuestionType;
  prompt: string;
  explanation: string;
  marks: string;
  negativeMarks: string;
  isRequired: boolean;
  options: { text: string; isCorrect: boolean }[];
};

type AssignmentSubmissionRecord = {
  id: string;
  assignmentId: string;
  studentId: string;
  answerText: string | null;
  submittedAt: string | null;
  marksAwarded: number | null;
  feedback: string | null;
  reviewedAt: string | null;
  student?: {
    id: string;
    name: string;
    email: string;
  } | null;
};

type ExamAttemptQuestionReview = {
  answerId: string | null;
  attemptQuestionId: string;
  type: string;
  prompt: string;
  answerText: string;
  maxMarks: number;
  marksAwarded: number | null;
  feedback: string | null;
  pendingReview: boolean;
};

type ExamAttemptAnswerSheet = {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  url: string;
  urlExpiresInSeconds: number;
};

type ExamAttemptReview = {
  id: string;
  student: {
    id: string;
    name: string;
    email: string;
  } | null;
  attemptNumber: number;
  status: "SUBMITTED" | "AUTO_SUBMITTED" | "EVALUATED" | string;
  startedAt: string | null;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  submissionMode: "PDF_UPLOAD" | "QUESTION_BASED" | string;
  hasUploadedAnswerSheet?: boolean;
  pendingManualReviews: number;
  sheets: ExamAttemptAnswerSheet[];
  questions: ExamAttemptQuestionReview[];
};

type BatchPerformanceRow = {
  studentId: string;
  name: string;
  email: string;
  totalAwarded: number;
  totalPossible: number;
  reviewedCount: number;
  pendingCount: number;
  percentage: number;
  rank: number | null;
  isProvisional: boolean;
  scoreHistory: {
    assignmentId: string;
    assignmentTitle: string;
    reviewedAt: string;
    percentage: number;
  }[];
  trend: "IMPROVING" | "DECLINING" | "STABLE";
  trendChange: number;
};

type BatchAssignmentInsight = {
  assignmentId: string;
  title: string;
  reviewedCount: number;
  totalAwarded: number;
  totalPossible: number;
  averagePercentage: number;
};

type ManagedBatch = {
  id: string;
  tutorId: string;
  name: string;
  subject: string | null;
  className: string | null;
  description: string | null;
  schedule: string | null;
  mode: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type StudentClass = {
  id: string;
  name: string;
  subject: string | null;
  className: string | null;
  description: string | null;
  schedule: string | null;
  mode: string;
  enrollmentStatus: string;
  joinedAt: string;
  tutor: {
    id: string;
    name: string;
  };
  schedules: {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    mode: string;
    location: string | null;
    meetingUrl: string | null;
  }[];
};

type ManagedStudent = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  profile: StudentProfile | null;
  status: string;
  joinedAt: string;
  alreadyConnected?: boolean;
  requestPending?: boolean;
  incomingRequestPending?: boolean;
  isConnectedToTutor?: boolean;
  alreadyInBatch?: boolean;
};

type ManagedAchievement = {
  id: string;
  category: "QUALIFICATION_AWARD" | "COMPETITIVE_EXAM" | "STUDENT_SUCCESS";
  title: string;
  institution: string | null;
  examName: string | null;
  year: number | null;
  result: string | null;
  description: string | null;
  evidenceRef: string | null;
  verificationStatus: "PENDING" | "VERIFIED" | "UNVERIFIED";
  isPublic: boolean;
  studentConsentGranted: boolean;
  studentDisplayName: string | null;
  archivedAt: string | null;
};

type PublicTutorAchievement = {
  id: string;
  category: "QUALIFICATION_AWARD" | "COMPETITIVE_EXAM" | "STUDENT_SUCCESS";
  title: string;
  institution: string | null;
  examName: string | null;
  year: number | null;
  result: string | null;
  description: string | null;
  verificationStatus: "VERIFIED";
};

type ConnectionRequest = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
  direction: "INCOMING" | "OUTGOING";
  otherUser: {
    id: string;
    name: string;
    role: "TUTOR" | "STUDENT" | "PARENT";
  } | null;
};

type PublicTutor = {
  id: string;
  name: string;
  bio: string | null;
  subjects: string | null;
  experienceYears: number | null;
  qualification: string | null;
  teachingLanguage: string | null;
  achievements: PublicTutorAchievement[];
};

type MessageContact = {
  id: string;
  name: string;
  role: "TUTOR" | "STUDENT";
  lastMessage: {
    body: string;
    createdAt: string;
    senderId: string;
  } | null;
};

type DirectMessageRecord = {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};

type AttendanceRecord = {
  id: string;
  batchId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
  membershipStatus: "ACTIVE" | "INACTIVE" | "REMOVED";
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

type AttendanceSummary = {
  total: number;
  totalStudents: number;
  marked: number;
  unmarked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  completionPercentage: number;
  attendancePercentage: number;
};


type ScheduleRecord = {
  id: string;
  batchId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  mode: "OFFLINE" | "ONLINE" | "HYBRID";
  location: string | null;
  meetingUrl: string | null;
  status: "ACTIVE" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
};

type FeePlanRecord = {
  id: string;
  studentId: string;
  batchId: string;
  title: string;
  amount: number;
  billingCycle: "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "ONE_TIME";
  dueDay: number | null;
  discount: number;
  status: "ACTIVE" | "PAUSED" | "CANCELLED";
  startDate: string;
  endDate: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  student?: {
    id: string;
    name: string;
    email: string;
  };
  batch?: {
    id: string;
    name: string;
    subject: string | null;
  };
};

type FeePaymentRecord = {
  id: string;
  studentId: string;
  feePlanId: string;
  student?: {
    id: string;
    name: string;
    email: string;
  };
  feePlan?: {
    id: string;
    title: string;
    amount: number;
    discount: number;
    billingCycle: FeePlanRecord["billingCycle"];
    status: FeePlanRecord["status"];
  };
  amount: number;
  paymentDate: string;
  paymentMethod: "CASH" | "UPI" | "BANK_TRANSFER" | "CARD" | "CHEQUE" | "OTHER";
  reference: string | null;
  note: string | null;
  status: "PAID" | "PENDING" | "FAILED" | "REFUNDED";
  createdAt: string;
  updatedAt: string;
};

const menuItemsByRole = {
  TUTOR: [
    { label: "Dashboard", icon: "⌂" },
    { label: "Students", icon: "👨‍🎓" },
    { label: "Batches", icon: "▦" },
    { label: "Attendance", icon: "✓" },
    { label: "Assignments", icon: "📝" },
    { label: "Fees", icon: "₹" },
    { label: "Schedule", icon: "◷" },
    { label: "Messages", icon: "✉" },
  ],
  STUDENT: [
    { label: "Dashboard", icon: "⌂" },
    { label: "My Learning", icon: "📚" },
    { label: "Find Tutors", icon: "🔎" },
    { label: "Classes", icon: "🎓" },
    { label: "Study Materials", icon: "📖" },
    { label: "Assignments", icon: "📝" },
    { label: "Attendance", icon: "✓" },
    { label: "Messages", icon: "✉" },
    { label: "Profile", icon: "👤" },
  ],
  PARENT: [
    { label: "Dashboard", icon: "⌂" },
    { label: "Child Progress", icon: "📈" },
    { label: "Attendance", icon: "✓" },
    { label: "Fees", icon: "₹" },
    { label: "Messages", icon: "✉" },
    { label: "Profile", icon: "👤" },
  ],
} as const;

const roleLabels = {
  TUTOR: "Tutor",
  STUDENT: "Student",
  PARENT: "Parent",
} as const;


function parseQuestionPaperDrafts(extractedText: string): QuestionPaperReviewDraft[] {
  const lines = extractedText
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const questionStart = /^(?:Q(?:UESTION)?\s*)?(\d{1,3})\s*[.)]\s*(.*)$/i;
  const optionStart = /^(?:\(([A-J])\)|([A-J])[.)])\s*(.+)$/i;

  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (questionStart.test(line)) {
      if (current.length) blocks.push(current);
      current = [line.replace(questionStart, "$2").trim()];
    } else if (current.length) {
      current.push(line);
    }
  }

  if (current.length) blocks.push(current);

  if (!blocks.length) {
    return [{
      type: "LONG_ANSWER",
      prompt: lines.join("\n"),
      explanation: "",
      marks: "1",
      negativeMarks: "0",
      isRequired: true,
      options: [],
    }];
  }

  return blocks.slice(0, 200).map((block): QuestionPaperReviewDraft => {
    const promptLines: string[] = [];
    const options: { text: string; isCorrect: boolean }[] = [];
    let readingOptions = false;

    for (const line of block) {
      const optionMatch = line.match(optionStart);
      if (optionMatch) {
        readingOptions = true;
        options.push({ text: optionMatch[3].trim(), isCorrect: false });
      } else if (readingOptions && options.length) {
        options[options.length - 1].text += ` ${line}`;
      } else {
        promptLines.push(line);
      }
    }

    const prompt = promptLines.join("\n").trim();
    const marksMatch = block.join(" ").match(/\b(\d{1,4})\s*(?:marks?|pts?)\b/i);
    const marks = marksMatch ? marksMatch[1] : "1";
    const isMcq = options.length >= 2;

    return {
      type: isMcq ? "MCQ_SINGLE" : "SHORT_ANSWER",
      prompt,
      explanation: "",
      marks,
      negativeMarks: "0",
      isRequired: true,
      options: isMcq ? options.slice(0, 10) : [],
    };
  }).filter((draft) => draft.prompt.length > 0);
}

export default function DashboardClient({
  user: initialUser,
}: {
  user: DashboardUser;
}) {
  const router = useRouter();

  const [user, setUser] = useState(initialUser);
  const [active, setActive] = useState("Dashboard");
  const [loggingOut, setLoggingOut] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    const timeoutId = window.setTimeout(updateTime, 0);
    const intervalId = window.setInterval(updateTime, 60_000);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  const [profile, setProfile] = useState<
    TutorProfile | StudentProfile | ParentProfile | null
  >(null);

  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState("");
  const [profileSaveSuccess, setProfileSaveSuccess] = useState("");

  const [achievements, setAchievements] = useState<ManagedAchievement[]>([]);
  const [achievementsLoading, setAchievementsLoading] = useState(false);
  const [achievementSaving, setAchievementSaving] = useState(false);
  const [achievementError, setAchievementError] = useState("");
  const [achievementMessage, setAchievementMessage] = useState("");
  const [editingAchievementId, setEditingAchievementId] = useState<string | null>(null);
  const [achievementCategory, setAchievementCategory] = useState<
    ManagedAchievement["category"]
  >("QUALIFICATION_AWARD");
  const [achievementTitle, setAchievementTitle] = useState("");
  const [achievementInstitution, setAchievementInstitution] = useState("");
  const [achievementExamName, setAchievementExamName] = useState("");
  const [achievementYear, setAchievementYear] = useState("");
  const [achievementResult, setAchievementResult] = useState("");
  const [achievementDescription, setAchievementDescription] = useState("");
  const [achievementIsPublic, setAchievementIsPublic] = useState(false);
  const [certificateBusyId, setCertificateBusyId] = useState<string | null>(null);
  const [certificateError, setCertificateError] = useState("");
  const [certificateMessage, setCertificateMessage] = useState("");
  const [certificateLinks, setCertificateLinks] = useState<Record<string, string>>({});
  const [achievementStudentConsent, setAchievementStudentConsent] = useState(false);


  const [phone, setPhone] = useState(user.phone || "");

  const [bio, setBio] = useState("");
  const [subjects, setSubjects] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [qualification, setQualification] = useState("");
  const [teachingLanguage, setTeachingLanguage] = useState("");

  const [className, setClassName] = useState("");
  const [school, setSchool] = useState("");

  const [messageContacts, setMessageContacts] = useState<MessageContact[]>([]);
  const [messages, setMessages] = useState<DirectMessageRecord[]>([]);
  const [selectedMessageContact, setSelectedMessageContact] =
    useState<MessageContact | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [messageSending, setMessageSending] = useState(false);
  const [messagesError, setMessagesError] = useState("");
  const [messageContactsError, setMessageContactsError] = useState("");
  const [messageSuccess, setMessageSuccess] = useState("");
  const messageContactsRequestRef = useRef(0);
  const conversationRequestRef = useRef(0);

  const [connectionRequests, setConnectionRequests] = useState<ConnectionRequest[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [connectionsError, setConnectionsError] = useState("");
  const [connectionActionId, setConnectionActionId] = useState("");
  const [connectionActionError, setConnectionActionError] = useState("");
  const [connectionActionSuccess, setConnectionActionSuccess] = useState("");

  const [tutorSearch, setTutorSearch] = useState("");
  const [publicTutors, setPublicTutors] = useState<PublicTutor[]>([]);
  const [selectedTutor, setSelectedTutor] = useState<PublicTutor | null>(null);
  const [tutorsLoading, setTutorsLoading] = useState(false);
  const [tutorsError, setTutorsError] = useState("");
  const [tutorsSearched, setTutorsSearched] = useState(false);

  const [studentClasses, setStudentClasses] = useState<StudentClass[]>([]);
  const [studentClassesLoading, setStudentClassesLoading] = useState(false);
  const [studentClassesError, setStudentClassesError] = useState("");
  const studentClassesRequestId = useRef(0);

  const [assignmentBatchId, setAssignmentBatchId] = useState("");
  const [assignmentRecords, setAssignmentRecords] = useState<AssignmentRecord[]>([]);
  const [studentExamAttempts, setStudentExamAttempts] = useState<Record<string, StudentExamAttempt>>({});
  const [studentExamAttemptCounts, setStudentExamAttemptCounts] = useState<Record<string, number>>({});
  const [studentExamAnswers, setStudentExamAnswers] = useState<Record<string, Record<string, StudentExamAnswerDraft>>>({});
  const [studentExamActiveQuestion, setStudentExamActiveQuestion] = useState<Record<string, number>>({});
  const [studentExamRemainingSeconds, setStudentExamRemainingSeconds] = useState<Record<string, number>>({});
  const [studentExamLoadingId, setStudentExamLoadingId] = useState("");
  const [studentExamSavingIds, setStudentExamSavingIds] = useState<string[]>([]);
  const [studentExamSubmittingId, setStudentExamSubmittingId] = useState("");
  const [studentExamError, setStudentExamError] = useState("");
  const [studentExamSuccess, setStudentExamSuccess] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentQuestionPapers, setStudentQuestionPapers] = useState<
    Record<string, StudentQuestionPaperLink>
  >({});
  const [studentQuestionPaperLoadingId, setStudentQuestionPaperLoadingId] = useState("");
  const [studentAnswerSheets, setStudentAnswerSheets] = useState<
    Record<string, StudentAnswerSheetRecord[]>
  >({});
  const [studentAnswerSheetUploadingId, setStudentAnswerSheetUploadingId] = useState("");
  const [studentAnswerSheetError, setStudentAnswerSheetError] = useState("");
  const [studentAnswerSheetSuccess, setStudentAnswerSheetSuccess] = useState("");
  const studentExamDraftsRef = useRef<Record<string, Record<string, StudentExamAnswerDraft>>>({});
  const studentExamSaveQueuesRef = useRef<Map<string, Promise<void>>>(new Map());
  const studentExamSaveVersionsRef = useRef<Map<string, number>>(new Map());
  const studentExamAutoSubmitRef = useRef<Set<string>>(new Set());
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const assignmentLoadRequestId = useRef(0);
  const [assignmentSuccess, setAssignmentSuccess] = useState("");
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [publishingAssignmentId, setPublishingAssignmentId] = useState("");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentDueAt, setAssignmentDueAt] = useState("");
  const [assignmentMaxMarks, setAssignmentMaxMarks] = useState("100");
  const [assignmentExamDuration, setAssignmentExamDuration] = useState("");
  const [assignmentMaxAttempts, setAssignmentMaxAttempts] = useState("1");
  const [assignmentShuffleQuestions, setAssignmentShuffleQuestions] = useState(false);
  const [assignmentShuffleOptions, setAssignmentShuffleOptions] = useState(false);
  const [assignmentFormOpen, setAssignmentFormOpen] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [questionRecords, setQuestionRecords] = useState<
    Record<string, AssignmentQuestion[]>
  >({});
  const [questionLoadingId, setQuestionLoadingId] = useState("");
  const [questionSaving, setQuestionSaving] = useState(false);
  const [questionPanelAssignmentId, setQuestionPanelAssignmentId] = useState("");
  const [questionError, setQuestionError] = useState("");
  const [questionSuccess, setQuestionSuccess] = useState("");
  const [questionEditingId, setQuestionEditingId] = useState("");
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionType, setQuestionType] =
    useState<AssignmentQuestionType>("MCQ_SINGLE");
  const [questionExplanation, setQuestionExplanation] = useState("");
  const [questionMarks, setQuestionMarks] = useState("1");
  const [questionNegativeMarks, setQuestionNegativeMarks] = useState("0");
  const [questionRequired, setQuestionRequired] = useState(true);
  const [questionBankItems, setQuestionBankItems] = useState<QuestionBankItem[]>([]);
  const [questionBankLoading, setQuestionBankLoading] = useState(false);
  const [questionBankSearch, setQuestionBankSearch] = useState("");
  const [questionBankSaving, setQuestionBankSaving] = useState(false);
  const [questionBankAddingId, setQuestionBankAddingId] = useState("");
  const [questionCreationMethod, setQuestionCreationMethod] = useState<"MANUAL" | "BANK" | "PDF" | "PHOTO" | "AI">("MANUAL");
  const [questionOptions, setQuestionOptions] = useState<
    { text: string; isCorrect: boolean }[]
  >([
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
  ]);
  const assignmentSubmissionRequestId = useRef(0);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState<AssignmentSubmissionRecord[]>([]);
  const [assignmentSubmissionsLoading, setAssignmentSubmissionsLoading] = useState(false);
  const [assignmentSubmissionsError, setAssignmentSubmissionsError] = useState("");
  const [examAttemptReviews, setExamAttemptReviews] = useState<ExamAttemptReview[]>([]);
  const [examAttemptReviewsLoading, setExamAttemptReviewsLoading] = useState(false);
  const [examAttemptReviewsError, setExamAttemptReviewsError] = useState("");
  const [examReviewMarks, setExamReviewMarks] = useState<Record<string, string>>({});
  const [examReviewFeedback, setExamReviewFeedback] = useState<Record<string, string>>({});
  const [examReviewSavingId, setExamReviewSavingId] = useState("");
  const examAttemptReviewRequestId = useRef(0);
  const [batchPerformanceRows, setBatchPerformanceRows] = useState<BatchPerformanceRow[]>([]);
  const [interventionStatuses, setInterventionStatuses] = useState<Record<string, "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "FOLLOW_UP">>({});
  const [interventionStorageLoadedKey, setInterventionStorageLoadedKey] = useState<string | null>(null);
  const [batchAssignmentInsights, setBatchAssignmentInsights] = useState<BatchAssignmentInsight[]>([]);
  const [batchPerformanceLoading, setBatchPerformanceLoading] = useState(false);
  const [batchPerformanceError, setBatchPerformanceError] = useState("");
  const [batchPerformanceLoaded, setBatchPerformanceLoaded] = useState(false);
  const [batchPerformanceReportBatchId, setBatchPerformanceReportBatchId] = useState<string | null>(null);
  const batchPerformanceRequestId = useRef(0);
  const [reviewMarks, setReviewMarks] = useState<Record<string, string>>({});
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});
  const [reviewSavingId, setReviewSavingId] = useState("");
  const [studentAssignmentAnswers, setStudentAssignmentAnswers] = useState<Record<string, string>>({});
  const [studentAssignmentSavingId, setStudentAssignmentSavingId] = useState("");
  const [assignmentMaterials, setAssignmentMaterials] = useState<
    Record<string, AssignmentMaterialRecord[]>
  >({});
  const [studentStudyMaterials, setStudentStudyMaterials] = useState<StudentStudyMaterialItem[]>([]);
  const [studentStudyMaterialsLoading, setStudentStudyMaterialsLoading] = useState(false);
  const [studentStudyMaterialsError, setStudentStudyMaterialsError] = useState("");
  const studentStudyMaterialsRequestId = useRef(0);
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendanceRecord[]>([]);
  const [studentAttendanceLoading, setStudentAttendanceLoading] = useState(false);
  const [studentAttendanceError, setStudentAttendanceError] = useState("");
  const studentAttendanceRequestId = useRef(0);
const [assignmentModelAnswers, setAssignmentModelAnswers] = useState<
    Record<string, AssignmentModelAnswerRecord | null>
  >({});
  const [assignmentModelAnswerLoaded, setAssignmentModelAnswerLoaded] = useState<
    Record<string, boolean>
  >({});
  const [assignmentModelAnswerUnavailable, setAssignmentModelAnswerUnavailable] = useState<
    Record<string, string>
  >({});
  const [assignmentModelAnswerLoadingId, setAssignmentModelAnswerLoadingId] = useState("");
  const [assignmentModelAnswerUploadId, setAssignmentModelAnswerUploadId] = useState("");
  const [assignmentModelAnswerDeleteId, setAssignmentModelAnswerDeleteId] = useState("");
  const [assignmentModelAnswerError, setAssignmentModelAnswerError] = useState("");
  const [assignmentModelAnswerSuccess, setAssignmentModelAnswerSuccess] = useState("");
  const [assignmentMaterialsLoadingId, setAssignmentMaterialsLoadingId] = useState("");
  const [assignmentMaterialUploadId, setAssignmentMaterialUploadId] = useState("");
  const [assignmentMaterialError, setAssignmentMaterialError] = useState("");
  const [assignmentMaterialSuccess, setAssignmentMaterialSuccess] = useState("");
  const [questionPapers, setQuestionPapers] = useState<
    Record<string, AssignmentQuestionPaperRecord[]>
  >({});
  const [questionPapersLoadingId, setQuestionPapersLoadingId] = useState("");
  const [questionPaperUploadId, setQuestionPaperUploadId] = useState("");
  const [questionPaperDeletingId, setQuestionPaperDeletingId] = useState("");
  const [questionPaperError, setQuestionPaperError] = useState("");
  const [questionPaperSuccess, setQuestionPaperSuccess] = useState("");
  const [questionPaperWarning, setQuestionPaperWarning] = useState("");

  const [questionPaperReviewId, setQuestionPaperReviewId] = useState("");
  const [questionPaperReviewAssignmentId, setQuestionPaperReviewAssignmentId] = useState("");
  const [questionPaperReviewDrafts, setQuestionPaperReviewDrafts] = useState<
    QuestionPaperReviewDraft[]
  >([]);
  const [questionPaperDefaultMarks, setQuestionPaperDefaultMarks] = useState("1");
  const [questionPaperReviewSavingId, setQuestionPaperReviewSavingId] = useState("");
  const [questionPaperReviewError, setQuestionPaperReviewError] = useState("");
  const [questionPaperReviewSuccess, setQuestionPaperReviewSuccess] = useState("");


  const [batches, setBatches] = useState<ManagedBatch[]>([]);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [batchesError, setBatchesError] = useState("");
  const [batchSearch, setBatchSearch] = useState("");
  const [batchStatusFilter, setBatchStatusFilter] = useState("ALL");
  const [batchSubjectFilter, setBatchSubjectFilter] = useState("ALL");


  const [batchCreateOpen, setBatchCreateOpen] = useState(false);
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [batchCreateError, setBatchCreateError] = useState("");
  const [batchCreateSuccess, setBatchCreateSuccess] = useState("");

  const [batchName, setBatchName] = useState("");
  const [batchSubject, setBatchSubject] = useState("");
  const [batchClassName, setBatchClassName] = useState("");
  const [batchDescription, setBatchDescription] = useState("");
  const [batchSchedule, setBatchSchedule] = useState("");
  const [batchMode, setBatchMode] = useState("OFFLINE");

  const [editingBatch, setEditingBatch] = useState<ManagedBatch | null>(null);
  const [updatingBatch, setUpdatingBatch] = useState(false);
  const [batchEditError, setBatchEditError] = useState("");
  const [batchEditSuccess, setBatchEditSuccess] = useState("");

  const [archivingBatchId, setArchivingBatchId] = useState("");
  const [batchActionError, setBatchActionError] = useState("");

const [selectedBatch, setSelectedBatch] = useState<ManagedBatch | null>(null);

  const interventionStorageKey =
    user.role === "TUTOR" && selectedBatch?.id
      ? `tuition-platform:interventions:${user.id}:${selectedBatch.id}`
      : null;

  useEffect(() => {
    if (!interventionStorageKey || interventionStorageLoadedKey !== interventionStorageKey) {
      return;
    }

    try {
      window.localStorage.setItem(
        interventionStorageKey,
        JSON.stringify(interventionStatuses)
      );
    } catch {
      // Storage may be unavailable or full; keep the current session state.
    }
  }, [interventionStorageKey, interventionStorageLoadedKey, interventionStatuses]);
const [batchStudents, setBatchStudents] = useState<ManagedStudent[]>([]);
const [batchStudentsLoading, setBatchStudentsLoading] = useState(false);
const [batchStudentsError, setBatchStudentsError] = useState("");
const [batchStudentActionId, setBatchStudentActionId] = useState("");
const [batchStudentActionError, setBatchStudentActionError] = useState("");

const [batchStudentSearch, setBatchStudentSearch] = useState("");
const [batchStudentSearchResults, setBatchStudentSearchResults] =
  useState<ManagedStudent[]>([]);
const [batchStudentSearchLoading, setBatchStudentSearchLoading] =
  useState(false);
const [batchStudentSearchError, setBatchStudentSearchError] = useState("");

  const [students, setStudents] = useState<ManagedStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentSearchResults, setStudentSearchResults] = useState<ManagedStudent[]>([]);
  const [studentSearchLoading, setStudentSearchLoading] = useState(false);
  const [studentSearchError, setStudentSearchError] = useState("");
  const [addingStudentId, setAddingStudentId] = useState("");
  const [addStudentError, setAddStudentError] = useState("");
  const [addStudentSuccess, setAddStudentSuccess] = useState("");

  const [attendanceBatchId, setAttendanceBatchId] = useState("");

  const [feeBatchId, setFeeBatchId] = useState("");
  const [feePlans, setFeePlans] = useState<FeePlanRecord[]>([]);
  const [feePayments, setFeePayments] = useState<FeePaymentRecord[]>([]);
  const [feePaymentsLoading, setFeePaymentsLoading] = useState(false);
  const feePaymentsRequestRef = useRef(0);
  const [feesLoading, setFeesLoading] = useState(false);
  const [feesError, setFeesError] = useState("");
  const [feesSuccess, setFeesSuccess] = useState("");
  const [feeFormOpen, setFeeFormOpen] = useState(false);
  const [editingFeePlanId, setEditingFeePlanId] = useState<string | null>(null);
  const [feeSaving, setFeeSaving] = useState(false);
  const [feeTitle, setFeeTitle] = useState("");
  const [feeStudentId, setFeeStudentId] = useState("");
  const [feeStudents, setFeeStudents] = useState<ManagedStudent[]>([]);
  const [feeStudentsLoading, setFeeStudentsLoading] = useState(false);
  const [feeAmount, setFeeAmount] = useState("");
  const [feeDiscount, setFeeDiscount] = useState("0");
  const [feeBillingCycle, setFeeBillingCycle] =
    useState<FeePlanRecord["billingCycle"]>("MONTHLY");
  const [feeDueDay, setFeeDueDay] = useState("");
  const [feeStartDate, setFeeStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [feeNote, setFeeNote] = useState("");

  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentConfirmingId, setPaymentConfirmingId] = useState<string | null>(null);
  const [paymentStudentId, setPaymentStudentId] = useState("");
  const [paymentFeePlanId, setPaymentFeePlanId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<FeePaymentRecord["paymentMethod"]>("CASH");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNote, setPaymentNote] = useState("");


  const [scheduleBatchId, setScheduleBatchId] = useState("");
  const scheduleRequestIdRef = useRef(0);
  const [scheduleRecords, setScheduleRecords] = useState<ScheduleRecord[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const [scheduleSuccess, setScheduleSuccess] = useState("");
  const [scheduleFormOpen, setScheduleFormOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [scheduleDayOfWeek, setScheduleDayOfWeek] = useState("MONDAY");
  const [scheduleStartTime, setScheduleStartTime] = useState("18:00");
  const [scheduleEndTime, setScheduleEndTime] = useState("19:00");
  const [scheduleMode, setScheduleMode] =
    useState<ScheduleRecord["mode"]>("OFFLINE");
  const [scheduleLocation, setScheduleLocation] = useState("");
  const [scheduleMeetingUrl, setScheduleMeetingUrl] = useState("");
  const [scheduleStatus, setScheduleStatus] =
    useState<ScheduleRecord["status"]>("ACTIVE");
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleDeletingId, setScheduleDeletingId] = useState<string | null>(
    null
  );
  const [attendanceDate, setAttendanceDate] = useState(() => {
    const now = new Date();
    const localOffsetMs = now.getTimezoneOffset() * 60_000;
    return new Date(now.getTime() - localOffsetMs)
      .toISOString()
      .slice(0, 10);
  });
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary>({
    total: 0,
    totalStudents: 0,
    marked: 0,
    unmarked: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    completionPercentage: 0,
    attendancePercentage: 0,
  });
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceSuccess, setAttendanceSuccess] = useState("");
const [attendanceStudents, setAttendanceStudents] = useState<ManagedStudent[]>([]);
const [attendanceStudentsLoading, setAttendanceStudentsLoading] = useState(false);
const [attendanceStudentsError, setAttendanceStudentsError] = useState("");
const [markingAttendanceStudentId, setMarkingAttendanceStudentId] = useState("");
const [attendanceNotes, setAttendanceNotes] = useState<Record<string, string>>({});
  const attendanceRequestId = useRef(0);
  const attendanceStudentsRequestId = useRef(0);
  const attendanceStudentsBatchIdRef = useRef<string | null>(null);

  const [attendanceHistoryRecords, setAttendanceHistoryRecords] =
    useState<AttendanceRecord[]>([]);
  const [attendanceHistoryLoading, setAttendanceHistoryLoading] =
    useState(false);
  const [attendanceHistoryError, setAttendanceHistoryError] = useState("");
  const attendanceHistoryRequestId = useRef(0);
  const [deletingAttendanceId, setDeletingAttendanceId] = useState("");

  const attendanceHistoryDays = Object.values(
    attendanceHistoryRecords.reduce<
      Record<string, {
        date: string;
        records: AttendanceRecord[];
        present: number;
        absent: number;
        late: number;
        excused: number;
      }>
    >((days, record) => {
      const date = record.attendanceDate.slice(0, 10);

      if (!days[date]) {
        days[date] = {
          date,
          records: [],
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
        };
      }

      days[date].records.push(record);

      if (record.status === "PRESENT") days[date].present += 1;
      if (record.status === "ABSENT") days[date].absent += 1;
      if (record.status === "LATE") days[date].late += 1;
      if (record.status === "EXCUSED") days[date].excused += 1;

      return days;
    }, {})
  ).sort((a, b) => b.date.localeCompare(a.date));

  function openBatchEditor(batch: ManagedBatch) {
    setBatchEditError("");
    setBatchEditSuccess("");
    setBatchActionError("");

    setBatchName(batch.name);
    setBatchSubject(batch.subject || "");
    setBatchClassName(batch.className || "");
    setBatchDescription(batch.description || "");
    setBatchSchedule(batch.schedule || "");
    setBatchMode(batch.mode || "OFFLINE");

    setEditingBatch(batch);
  }

  function closeBatchEditor() {
    if (updatingBatch) return;

    setEditingBatch(null);
    setBatchEditError("");
    setBatchEditSuccess("");
  }

  async function updateBatch() {
    if (!editingBatch || updatingBatch) return;

    const name = batchName.trim();

    if (!name) {
      setBatchEditError("Batch name is required.");
      return;
    }

    setUpdatingBatch(true);
    setBatchEditError("");
    setBatchEditSuccess("");

    try {
      const response = await fetch("/api/batches", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: editingBatch.id,
          name,
          subject: batchSubject.trim() || null,
          className: batchClassName.trim() || null,
          description: batchDescription.trim() || null,
          schedule: batchSchedule.trim() || null,
          mode: batchMode,
          status: editingBatch.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to update batch.");
      }

      setBatchEditSuccess(
        data.message || "Batch updated successfully."
      );

      await loadBatches();

      setTimeout(() => {
        setEditingBatch(null);
        setBatchEditSuccess("");
      }, 600);
    } catch (error) {
      console.error("UPDATE BATCH FAILED:", error);

      setBatchEditError(
        error instanceof Error
          ? error.message
          : "Unable to update batch."
      );
    } finally {
      setUpdatingBatch(false);
    }
  }

  async function searchBatchStudents() {
  const query = batchStudentSearch.trim();

  if (!query) {
    setBatchStudentSearchResults([]);
    setBatchStudentSearchError("");
    return;
  }

  setBatchStudentSearchLoading(true);
  setBatchStudentSearchError("");

  try {
    const response = await fetch(
      `/api/students?search=${encodeURIComponent(query)}&batchId=${encodeURIComponent(selectedBatch?.id ?? "")}`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to search students.");
    }

    const results = Array.isArray(data.students)
      ? data.students.map((student: ManagedStudent) => ({
          ...student,
          status: student.status || "ACTIVE",
          joinedAt: student.joinedAt || new Date().toISOString(),
        }))
      : [];

    setBatchStudentSearchResults(results);
  } catch (error) {
    console.error("BATCH STUDENT SEARCH FAILED:", error);

    setBatchStudentSearchResults([]);
    setBatchStudentSearchError(
      error instanceof Error
        ? error.message
        : "Unable to search students."
    );
  } finally {
    setBatchStudentSearchLoading(false);
  }
}

async function loadBatchStudents(batchId: string) {
  setBatchStudentsLoading(true);
  setBatchStudentsError("");
  setBatchStudentActionError("");

  try {
    const response = await fetch(
      `/api/batches/students?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load batch students.");
    }

    setBatchStudents(data.students || []);
  } catch (error) {
    console.error("LOAD BATCH STUDENTS FAILED:", error);

    setBatchStudents([]);
    setBatchStudentsError(
      error instanceof Error
        ? error.message
        : "Unable to load batch students."
    );
  } finally {
    setBatchStudentsLoading(false);
  }
}

async function removeStudentFromBatch(studentId: string) {
  if (!selectedBatch || batchStudentActionId) return;

  setBatchStudentActionId(studentId);
  setBatchStudentActionError("");

  try {
    const response = await fetch(
      `/api/batches/students?batchId=${encodeURIComponent(
        selectedBatch.id
      )}&studentId=${encodeURIComponent(studentId)}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "Unable to remove student from batch."
      );
    }

    await loadBatchStudents(selectedBatch.id);

    setBatchStudentSearchResults((current) =>
      current.map((student) =>
        student.id === studentId
          ? { ...student, alreadyInBatch: false }
          : student
      )
    );
  } catch (error) {
    console.error("REMOVE STUDENT FROM BATCH FAILED:", error);

    setBatchStudentActionError(
      error instanceof Error
        ? error.message
        : "Unable to remove student from batch."
    );
  } finally {
    setBatchStudentActionId("");
  }
}

async function addStudentToBatch(studentId: string) {
  if (!selectedBatch || batchStudentActionId) return;

  setBatchStudentActionId(studentId);
  setBatchStudentActionError("");

  try {
    const response = await fetch("/api/batches/students", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        batchId: selectedBatch.id,
        studentId,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "Unable to add student to batch."
      );
    }

    await loadBatchStudents(selectedBatch.id);
    setBatchStudentSearchResults((current) =>
      current.map((student) =>
        student.id === studentId
          ? { ...student, alreadyInBatch: true }
          : student
      )
    );
  } catch (error) {
    console.error("ADD STUDENT TO BATCH FAILED:", error);

    setBatchStudentActionError(
      error instanceof Error
        ? error.message
        : "Unable to add student to batch."
    );
  } finally {
    setBatchStudentActionId("");
  }
}

function openBatchDetails(batch: ManagedBatch) {
  const storageKey = `tuition-platform:interventions:${user.id}:${batch.id}`;
  const validStatuses = ["PLANNED", "IN_PROGRESS", "COMPLETED", "FOLLOW_UP"];
  let savedStatuses: Record<string, "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "FOLLOW_UP"> = {};

  try {
    const saved = window.localStorage.getItem(storageKey);
    const parsed: unknown = saved ? JSON.parse(saved) : {};

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      savedStatuses = Object.fromEntries(
        Object.entries(parsed).filter(
          ([, value]) => typeof value === "string" && validStatuses.includes(value)
        )
      ) as Record<string, "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "FOLLOW_UP">;
    }
  } catch {
    // Ignore malformed or unavailable local storage and start with empty statuses.
  }

  setInterventionStatuses(savedStatuses);
  setInterventionStorageLoadedKey(storageKey);
  setSelectedBatch(batch);
  setBatchStudents([]);
  setBatchStudentsError("");
  setBatchStudentActionError("");
  void loadBatchStudents(batch.id);
}

function closeBatchDetails() {
  if (batchStudentsLoading || batchStudentActionId) return;

  setInterventionStatuses({});
  setInterventionStorageLoadedKey(null);
  setSelectedBatch(null);
  setBatchStudents([]);
  setBatchStudentsError("");
  setBatchStudentActionError("");
}

async function archiveBatch(batch: ManagedBatch) {
    if (archivingBatchId) return;

    const restoring = batch.status === "ARCHIVED";

    setArchivingBatchId(batch.id);
    setBatchActionError("");

    try {
      const response = await fetch(
        `/api/batches?id=${encodeURIComponent(batch.id)}${
          restoring ? "&restore=true" : ""
        }`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ||
            (restoring
              ? "Unable to restore batch."
              : "Unable to archive batch.")
        );
      }

      await loadBatches();
    } catch (error) {
      console.error("BATCH ACTION FAILED:", error);

      setBatchActionError(
        error instanceof Error
          ? error.message
          : "Unable to update batch status."
      );
    } finally {
      setArchivingBatchId("");
    }
  }

  async function createBatch() {
    const name = batchName.trim();

    if (!name) {
      setBatchCreateError("Batch name is required.");
      return;
    }

    setCreatingBatch(true);
    setBatchCreateError("");
    setBatchCreateSuccess("");

    try {
      const response = await fetch("/api/batches", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          subject: batchSubject.trim() || null,
          className: batchClassName.trim() || null,
          description: batchDescription.trim() || null,
          schedule: batchSchedule.trim() || null,
          mode: batchMode,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to create batch.");
      }

      setBatchCreateSuccess(
        data.message || "Batch created successfully."
      );

      setBatchName("");
      setBatchSubject("");
      setBatchClassName("");
      setBatchDescription("");
      setBatchSchedule("");
      setBatchMode("OFFLINE");

      await loadBatches();
    } catch (error) {
      console.error("CREATE BATCH FAILED:", error);
      setBatchCreateError(
        error instanceof Error
          ? error.message
          : "Unable to create batch."
      );
    } finally {
      setCreatingBatch(false);
    }
  }

  async function loadStudentPdfAttempt(assignmentId: string, requestId: number) {
    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts`,
        { method: "GET", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to restore PDF assignment attempt.");
      }
      if (requestId !== assignmentLoadRequestId.current) return;

      const attempts = Array.isArray(data.attempts)
        ? data.attempts as StudentExamAttempt[]
        : [];
      setStudentExamAttemptCounts((previous) => ({
        ...previous,
        [assignmentId]: attempts.length,
      }));

      const attempt = data.attempt as StudentExamAttempt | null;
      if (!attempt) {
        setStudentExamAttempts((previous) => {
          const next = { ...previous };
          delete next[assignmentId];
          return next;
        });
        return;
      }

      setStudentExamAttempts((previous) => ({
        ...previous,
        [assignmentId]: attempt,
      }));

      if (attempt.status === "IN_PROGRESS" && attempt.submissionMode === "PDF_UPLOAD") {
        await loadStudentAnswerSheets(assignmentId, attempt.id);
        if (requestId !== assignmentLoadRequestId.current) return;

        const expiresAt = attempt.expiresAt
          ? new Date(attempt.expiresAt).getTime()
          : null;
        setStudentExamRemainingSeconds((previous) => ({
          ...previous,
          [attempt.id]: expiresAt
            ? Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
            : 0,
        }));
      }
    } catch (error) {
      console.error("STUDENT PDF ATTEMPT RESTORE FAILED:", error);
    }
  }

  async function loadAssignments(batchId = assignmentBatchId) {
    const requestId = ++assignmentLoadRequestId.current;

    if (!batchId) {
      setAssignmentRecords([]);
      setAssignmentError("");
      setAssignmentLoading(false);
      return;
    }

    setAssignmentLoading(true);
    setAssignmentError("");

    try {
      const response = await fetch(
        `/api/assignments?batchId=${encodeURIComponent(batchId)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (requestId !== assignmentLoadRequestId.current) return;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load assignments.");
      }

      const assignments = data.assignments ?? [];
      setAssignmentRecords(assignments);

      if (user.role === "STUDENT") {
        const pdfAssignments = assignments.filter(
          (assignment: AssignmentRecord) =>
            assignment.submissionMode === "PDF_UPLOAD" ||
            assignment.hasQuestionPdf ||
            assignment.durationMinutes !== null
        );
        await Promise.all(
          pdfAssignments.map((assignment: AssignmentRecord) =>
            loadStudentPdfAttempt(assignment.id, requestId)
          )
        );
      }
    } catch (error) {
      if (requestId !== assignmentLoadRequestId.current) return;

      console.error("ASSIGNMENTS LOAD FAILED:", error);
      setAssignmentError(
        error instanceof Error ? error.message : "Unable to load assignments."
      );
      setAssignmentRecords([]);
    } finally {
      if (requestId === assignmentLoadRequestId.current) {
        setAssignmentLoading(false);
      }
    }
  }

  async function loadAssignmentQuestions(assignmentId: string) {
    if (!assignmentId) return;

    setQuestionLoadingId(assignmentId);
    setQuestionError("");

    try {
      const response = await fetch(
        `/api/assignments/questions?assignmentId=${encodeURIComponent(assignmentId)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load assignment questions.");
      }

      setQuestionRecords((current) => ({
        ...current,
        [assignmentId]: Array.isArray(data.questions) ? data.questions : [],
      }));
    } catch (error) {
      console.error("ASSIGNMENT QUESTIONS LOAD FAILED:", error);
      setQuestionError(
        error instanceof Error
          ? error.message
          : "Unable to load assignment questions."
      );
    } finally {
      setQuestionLoadingId((current) =>
        current === assignmentId ? "" : current
      );
    }
  }

  function resetQuestionEditor() {
    setQuestionEditingId("");
    setQuestionPrompt("");
    setQuestionType("MCQ_SINGLE");
    setQuestionExplanation("");
    setQuestionMarks("1");
    setQuestionNegativeMarks("0");
    setQuestionRequired(true);
    setQuestionOptions([
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
    ]);
  }

  function startNewQuestion(assignmentId: string) {
    setQuestionPanelAssignmentId(assignmentId);
    setQuestionError("");
    setQuestionSuccess("");
    resetQuestionEditor();
  }

  function startEditQuestion(question: AssignmentQuestion) {
    setQuestionEditingId(question.id);
    setQuestionPrompt(question.prompt);
    setQuestionType(question.type);
    setQuestionExplanation(question.explanation ?? "");
    setQuestionMarks(String(question.marks));
    setQuestionNegativeMarks(String(question.negativeMarks));
    setQuestionRequired(question.isRequired);
    setQuestionOptions(
      question.options.map((option) => ({
        text: option.text,
        isCorrect: option.isCorrect,
      }))
    );
    setQuestionError("");
    setQuestionSuccess("");
  }

  async function saveAssignmentQuestion(assignmentId: string) {
    const prompt = questionPrompt.trim();
    const marks = Number(questionMarks);
    const negativeMarks = Number(questionNegativeMarks);
    const isMcq =
      questionType === "MCQ_SINGLE" || questionType === "MCQ_MULTIPLE";
    const options = isMcq
      ? questionOptions.map((option) => ({
          text: option.text.trim(),
          isCorrect: option.isCorrect,
        }))
      : [];

    if (!prompt || prompt.length > 10000) {
      setQuestionError("Enter a question between 1 and 10000 characters.");
      return;
    }
    if (!Number.isInteger(marks) || marks < 1 || marks > 100000) {
      setQuestionError("Marks must be an integer between 1 and 100000.");
      return;
    }
    if (
      !Number.isInteger(negativeMarks) ||
      negativeMarks < 0 ||
      negativeMarks > marks
    ) {
      setQuestionError("Negative marks must be between 0 and the question marks.");
      return;
    }
    if (questionExplanation.length > 5000) {
      setQuestionError("Explanation cannot exceed 5000 characters.");
      return;
    }
    if (isMcq) {
      if (options.length < 2 || options.length > 10) {
        setQuestionError("MCQ questions need between 2 and 10 options.");
        return;
      }
      if (options.some((option) => !option.text || option.text.length > 2000)) {
        setQuestionError("Every option must contain 1–2000 characters.");
        return;
      }
      const correctCount = options.filter((option) => option.isCorrect).length;
      if (
        (questionType === "MCQ_SINGLE" && correctCount !== 1) ||
        (questionType === "MCQ_MULTIPLE" && correctCount < 1)
      ) {
        setQuestionError(
          questionType === "MCQ_SINGLE"
            ? "Select exactly one correct answer."
            : "Select at least one correct answer."
        );
        return;
      }
    }

    setQuestionSaving(true);
    setQuestionError("");
    setQuestionSuccess("");

    try {
      const existingQuestions = questionRecords[assignmentId] ?? [];
      const existingQuestion = existingQuestions.find(
        (item) => item.id === questionEditingId
      );
      const payload = {
        prompt,
        explanation: questionExplanation.trim() || null,
        marks,
        negativeMarks,
        position: existingQuestion?.position ?? existingQuestions.length,
        isRequired: questionRequired,
        options,
        ...(!questionEditingId
          ? { assignmentId, type: questionType }
          : {}),
      };

      const response = await fetch(
        questionEditingId
          ? `/api/assignments/questions/${encodeURIComponent(questionEditingId)}`
          : "/api/assignments/questions",
        {
          method: questionEditingId ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save question.");
      }

      setQuestionSuccess(
        data.message ||
          (questionEditingId
            ? "Question updated successfully."
            : "Question created successfully.")
      );
      resetQuestionEditor();
      await loadAssignmentQuestions(assignmentId);
    } catch (error) {
      console.error("ASSIGNMENT QUESTION SAVE FAILED:", error);
      setQuestionError(
        error instanceof Error ? error.message : "Unable to save question."
      );
    } finally {
      setQuestionSaving(false);
    }
  }

  async function loadQuestionBank() {
    setQuestionBankLoading(true);
    setQuestionError("");
    try {
      const response = await fetch(
        `/api/question-bank?q=${encodeURIComponent(questionBankSearch)}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load question bank.");
      }
      setQuestionBankItems(Array.isArray(data.questions) ? data.questions : []);
    } catch (error) {
      setQuestionError(error instanceof Error ? error.message : "Unable to load question bank.");
    } finally {
      setQuestionBankLoading(false);
    }
  }

  async function saveCurrentQuestionToBank() {
    const prompt = questionPrompt.trim();
    const marks = Number(questionMarks);
    const negativeMarks = Number(questionNegativeMarks);
    const isMcq = questionType === "MCQ_SINGLE" || questionType === "MCQ_MULTIPLE";
    const options = isMcq
      ? questionOptions.map((option) => ({
          text: option.text.trim(),
          isCorrect: option.isCorrect,
        }))
      : [];

    if (!prompt || prompt.length > 10000) {
      setQuestionError("Enter a question between 1 and 10000 characters.");
      return;
    }
    if (!Number.isInteger(marks) || marks < 1 || marks > 100000 ||
        !Number.isInteger(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) {
      setQuestionError("Check the marks and negative marks values.");
      return;
    }
    if (isMcq) {
      const correct = options.filter((option) => option.isCorrect).length;
      if (options.length < 2 || options.length > 10 ||
          options.some((option) => !option.text) ||
          (questionType === "MCQ_SINGLE" ? correct !== 1 : correct < 1)) {
        setQuestionError("Complete the MCQ options and select the correct answer(s).");
        return;
      }
    }

    setQuestionBankSaving(true);
    setQuestionError("");
    setQuestionSuccess("");
    try {
      const response = await fetch("/api/question-bank", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          prompt,
          type: questionType,
          explanation: questionExplanation.trim() || null,
          marks,
          negativeMarks,
          options,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save question to bank.");
      }
      setQuestionSuccess("Question saved to your Question Bank.");
      setQuestionCreationMethod("BANK");
      await loadQuestionBank();
    } catch (error) {
      setQuestionError(error instanceof Error ? error.message : "Unable to save question to bank.");
    } finally {
      setQuestionBankSaving(false);
    }
  }

  async function addBankQuestionToAssignment(assignmentId: string, questionId: string) {
    setQuestionBankAddingId(questionId);
    setQuestionError("");
    setQuestionSuccess("");
    try {
      const response = await fetch(
        `/api/question-bank/${encodeURIComponent(questionId)}/add-to-assignment`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ assignmentId }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to add bank question.");
      }
      setQuestionSuccess("A separate copy was added to this assignment.");
      await loadAssignmentQuestions(assignmentId);
    } catch (error) {
      setQuestionError(error instanceof Error ? error.message : "Unable to add bank question.");
    } finally {
      setQuestionBankAddingId("");
    }
  }

  async function deleteAssignmentQuestion(
    assignmentId: string,
    questionId: string
  ) {
    if (!window.confirm("Delete this question? This action cannot be undone.")) {
      return;
    }

    setQuestionError("");
    setQuestionSuccess("");

    try {
      const response = await fetch(
        `/api/assignments/questions/${encodeURIComponent(questionId)}`,
        {
          method: "DELETE",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete question.");
      }

      if (questionEditingId === questionId) resetQuestionEditor();
      setQuestionSuccess(data.message || "Question deleted successfully.");
      await loadAssignmentQuestions(assignmentId);
    } catch (error) {
      console.error("ASSIGNMENT QUESTION DELETE FAILED:", error);
      setQuestionError(
        error instanceof Error ? error.message : "Unable to delete question."
      );
    }
  }

  async function publishAssignment(assignmentId: string) {
    if (!assignmentId) return;

    setPublishingAssignmentId(assignmentId);
    setAssignmentError("");
    setAssignmentSuccess("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/publish`,
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to publish assignment.");
      }

      setAssignmentSuccess(data.message || "Assignment published successfully.");
      await loadAssignments(assignmentBatchId);
    } catch (error) {
      console.error("ASSIGNMENT PUBLISH FAILED:", error);
      setAssignmentError(
        error instanceof Error ? error.message : "Unable to publish assignment."
      );
    } finally {
      setPublishingAssignmentId("");
    }
  }

  async function loadAssignmentQuestionPapers(assignmentId: string) {
    if (!assignmentId) return;
    setQuestionPapersLoadingId(assignmentId);
    setQuestionPaperError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/question-papers`,
        { method: "GET", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load question papers.");
      }
      setQuestionPapers((previous) => ({
        ...previous,
        [assignmentId]: Array.isArray(data.papers) ? data.papers : [],
      }));
    } catch (error) {
      console.error("QUESTION PAPERS LOAD FAILED:", error);
      setQuestionPaperError(
        error instanceof Error ? error.message : "Unable to load question papers."
      );
    } finally {
      setQuestionPapersLoadingId((current) =>
        current === assignmentId ? "" : current
      );
    }
  }

  async function deleteAssignmentQuestionPaper(
    assignmentId: string,
    paper: AssignmentQuestionPaperRecord
  ) {
    if (!assignmentId || !paper.id || questionPaperDeletingId) return;

    if (paper.extraction?.status === "APPROVED") {
      setQuestionPaperError(
        "This PDF has approved questions and cannot be deleted."
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete "${paper.filename}"? This will permanently remove the uploaded PDF and its extraction record.`
    );
    if (!confirmed) return;

    setQuestionPaperDeletingId(paper.id);
    setQuestionPaperError("");
    setQuestionPaperSuccess("");
    setQuestionPaperWarning("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/question-papers/${encodeURIComponent(paper.id)}`,
        { method: "DELETE", credentials: "include" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete question paper.");
      }

      if (questionPaperReviewId === paper.id) {
        closeQuestionPaperReview();
      }

      if (data.cleanupWarning === true) {
        setQuestionPaperWarning(data.message || "Question paper deleted, but storage cleanup needs attention.");
      } else {
        setQuestionPaperSuccess(data.message || "Question paper deleted successfully.");
      }
      await loadAssignmentQuestionPapers(assignmentId);
    } catch (error) {
      console.error("QUESTION PAPER DELETE FAILED:", error);
      setQuestionPaperError(
        error instanceof Error ? error.message : "Unable to delete question paper."
      );
    } finally {
      setQuestionPaperDeletingId("");
    }
  }

  async function uploadAssignmentQuestionPaper(assignmentId: string, file: File) {
    if (!assignmentId || !file) return;
    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setQuestionPaperError("Please select a PDF question paper.");
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setQuestionPaperError("PDF size must be between 1 byte and 10 MB.");
      return;
    }

    setQuestionPaperUploadId(assignmentId);
    setQuestionPaperError("");
    setQuestionPaperSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/question-papers`,
        { method: "POST", credentials: "include", body: formData }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to upload question paper.");
      }
      setQuestionPaperSuccess(
        data.message || "Question paper uploaded and extraction completed."
      );
      await loadAssignmentQuestionPapers(assignmentId);
    } catch (error) {
      console.error("QUESTION PAPER UPLOAD FAILED:", error);
      setQuestionPaperError(
        error instanceof Error ? error.message : "Unable to upload question paper."
      );
    } finally {
      setQuestionPaperUploadId("");
    }
  }


  function startQuestionPaperReview(
    assignmentId: string,
    paper: AssignmentQuestionPaperRecord
  ) {
    if (paper.extraction?.status !== "NEEDS_REVIEW" || !paper.extraction.extractedText) {
      setQuestionPaperReviewError("This question paper is not ready for review.");
      return;
    }

    setQuestionPaperReviewAssignmentId(assignmentId);
    setQuestionPaperReviewId(paper.id);
    setQuestionPaperReviewDrafts(
      parseQuestionPaperDrafts(paper.extraction.extractedText)
    );
    setQuestionPaperReviewError("");
    setQuestionPaperReviewSuccess("");
  }

  function closeQuestionPaperReview() {
    setQuestionPaperReviewId("");
    setQuestionPaperReviewAssignmentId("");
    setQuestionPaperReviewDrafts([]);
    setQuestionPaperReviewError("");
  }

  function updateQuestionPaperReviewDraft(
    index: number,
    updates: Partial<QuestionPaperReviewDraft>
  ) {
    setQuestionPaperReviewDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, ...updates } : draft
      )
    );
  }

  function addQuestionPaperReviewDraft() {
    setQuestionPaperReviewDrafts((current) => [
      ...current,
      {
        type: "MCQ_SINGLE",
        prompt: "",
        explanation: "",
        marks: "1",
        negativeMarks: "0",
        isRequired: true,
        options: [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ],
      },
    ]);
  }

  function removeQuestionPaperReviewDraft(index: number) {
    setQuestionPaperReviewDrafts((current) =>
      current.filter((_, draftIndex) => draftIndex !== index)
    );
  }

  function applyQuestionPaperDefaultMarks() {
    const marks = Number(questionPaperDefaultMarks);
    if (!Number.isFinite(marks) || marks <= 0) {
      setQuestionPaperReviewError("Default marks must be greater than zero.");
      return;
    }

    setQuestionPaperReviewDrafts((current) =>
      current.map((draft) => ({ ...draft, marks: String(marks) }))
    );
    setQuestionPaperReviewError("");
  }

  function updateQuestionPaperReviewOption(
    questionIndex: number,
    optionIndex: number,
    updates: Partial<{ text: string; isCorrect: boolean }>
  ) {
    setQuestionPaperReviewDrafts((current) =>
      current.map((draft, draftIndex) => {
        if (draftIndex !== questionIndex) return draft;

        return {
          ...draft,
          options: draft.options.map((option, currentIndex) => ({
            ...option,
            ...(currentIndex === optionIndex ? updates : {}),
            ...(updates.isCorrect === true &&
            draft.type === "MCQ_SINGLE" &&
            currentIndex !== optionIndex
              ? { isCorrect: false }
              : {}),
          })),
        };
      })
    );
  }

  function addQuestionPaperReviewOption(questionIndex: number) {
    setQuestionPaperReviewDrafts((current) =>
      current.map((draft, index) =>
        index === questionIndex && draft.options.length < 10
          ? { ...draft, options: [...draft.options, { text: "", isCorrect: false }] }
          : draft
      )
    );
  }

  function removeQuestionPaperReviewOption(
    questionIndex: number,
    optionIndex: number
  ) {
    setQuestionPaperReviewDrafts((current) =>
      current.map((draft, index) =>
        index === questionIndex
          ? {
              ...draft,
              options: draft.options.filter((_, optionIndexNow) => optionIndexNow !== optionIndex),
            }
          : draft
      )
    );
  }

  async function submitQuestionPaperReview() {
    const assignmentId = questionPaperReviewAssignmentId;
    const attachmentId = questionPaperReviewId;

    if (!assignmentId || !attachmentId || questionPaperReviewDrafts.length === 0) {
      setQuestionPaperReviewError("Add at least one question before approval.");
      return;
    }

    if (questionPaperReviewDrafts.length > 200) {
      setQuestionPaperReviewError("A question paper can contain at most 200 questions.");
      return;
    }

    const questions: {
      type: AssignmentQuestionType;
      prompt: string;
      explanation: string | null;
      marks: number;
      negativeMarks: number;
      isRequired: boolean;
      options: { text: string; isCorrect: boolean }[];
    }[] = [];

    for (let index = 0; index < questionPaperReviewDrafts.length; index += 1) {
      const draft = questionPaperReviewDrafts[index];
      const prompt = draft.prompt.trim();
      const marks = Number(draft.marks);
      const negativeMarks = Number(draft.negativeMarks);
      const isMcq = draft.type === "MCQ_SINGLE" || draft.type === "MCQ_MULTIPLE";
      const options = isMcq
        ? draft.options.map((option) => ({
            text: option.text.trim(),
            isCorrect: option.isCorrect,
          }))
        : [];

      if (!prompt || prompt.length > 10000) {
        setQuestionPaperReviewError(`Question ${index + 1}: enter a prompt between 1 and 10000 characters.`);
        return;
      }

      if (!Number.isInteger(marks) || marks < 1 || marks > 100000) {
        setQuestionPaperReviewError(`Question ${index + 1}: marks must be a positive integer.`);
        return;
      }

      if (!Number.isInteger(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) {
        setQuestionPaperReviewError(`Question ${index + 1}: negative marks must be between 0 and its marks.`);
        return;
      }

      if (draft.explanation.length > 5000) {
        setQuestionPaperReviewError(`Question ${index + 1}: explanation cannot exceed 5000 characters.`);
        return;
      }

      if (isMcq) {
        if (options.length < 2 || options.length > 10) {
          setQuestionPaperReviewError(`Question ${index + 1}: MCQ needs between 2 and 10 options.`);
          return;
        }

        if (options.some((option) => !option.text || option.text.length > 2000)) {
          setQuestionPaperReviewError(`Question ${index + 1}: every option must contain 1–2000 characters.`);
          return;
        }

        const correctCount = options.filter((option) => option.isCorrect).length;
        if (
          (draft.type === "MCQ_SINGLE" && correctCount !== 1) ||
          (draft.type === "MCQ_MULTIPLE" && correctCount < 1)
        ) {
          setQuestionPaperReviewError(
            draft.type === "MCQ_SINGLE"
              ? `Question ${index + 1}: select exactly one correct answer.`
              : `Question ${index + 1}: select at least one correct answer.`
          );
          return;
        }
      }

      questions.push({
        type: draft.type,
        prompt,
        explanation: draft.explanation.trim() || null,
        marks,
        negativeMarks,
        isRequired: draft.isRequired,
        options,
      });
    }

    setQuestionPaperReviewSavingId(attachmentId);
    setQuestionPaperReviewError("");
    setQuestionPaperReviewSuccess("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/question-papers/${encodeURIComponent(attachmentId)}/review`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ questions }),
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to approve question paper.");
      }

      setQuestionPaperReviewSuccess(
        data.message || "Question paper reviewed and approved successfully."
      );
      closeQuestionPaperReview();

      await Promise.all([
        loadAssignmentQuestionPapers(assignmentId),
        loadAssignmentQuestions(assignmentId),
      ]);
    } catch (error) {
      console.error("QUESTION PAPER REVIEW FAILED:", error);
      setQuestionPaperReviewError(
        error instanceof Error ? error.message : "Unable to approve question paper."
      );
    } finally {
      setQuestionPaperReviewSavingId("");
    }
  }

  async function loadStudentQuestionPaper(assignmentId: string, attachmentId: string) {
    if (!assignmentId || !attachmentId) return;
    setStudentQuestionPaperLoadingId(assignmentId);
    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/question-papers/${encodeURIComponent(attachmentId)}`,
        { method: "GET", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok || !data.success || !data.paper) {
        throw new Error(data.error || "Unable to load the question paper.");
      }
      setStudentQuestionPapers((previous) => ({
        ...previous,
        [assignmentId]: data.paper as StudentQuestionPaperLink,
      }));
    } catch (error) {
      console.error("STUDENT QUESTION PAPER LOAD FAILED:", error);
      setStudentExamError(error instanceof Error ? error.message : "Unable to load the question paper.");
    } finally {
      setStudentQuestionPaperLoadingId((current) => current === assignmentId ? "" : current);
    }
  }

  async function loadStudentAnswerSheets(assignmentId: string, attemptId: string) {
    if (!assignmentId || !attemptId) return;
    setStudentAnswerSheetError("");
    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/attachments`,
        { method: "GET", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load uploaded answer sheets.");
      }
      setStudentAnswerSheets((previous) => ({
        ...previous,
        [attemptId]: Array.isArray(data.sheets) ? data.sheets : [],
      }));
    } catch (error) {
      console.error("STUDENT ANSWER SHEETS LOAD FAILED:", error);
      setStudentAnswerSheetError(error instanceof Error ? error.message : "Unable to load answer sheets.");
    } finally {
    }
  }

  async function uploadStudentAnswerSheet(
    assignmentId: string,
    attempt: StudentExamAttempt,
    file: File,
  ) {
    if (!assignmentId || !attempt?.id || !file) return;
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setStudentAnswerSheetError("Only PDF, JPEG, PNG and WebP files are allowed.");
      return;
    }
    if (file.size < 1 || file.size > 10 * 1024 * 1024) {
      setStudentAnswerSheetError("Each answer sheet must be between 1 byte and 10 MB.");
      return;
    }
    if ((studentAnswerSheets[attempt.id]?.length ?? 0) >= 10) {
      setStudentAnswerSheetError("You can upload a maximum of 10 answer-sheet files.");
      return;
    }

    setStudentAnswerSheetUploadingId(attempt.id);
    setStudentAnswerSheetError("");
    setStudentAnswerSheetSuccess("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attempt.id)}/attachments`,
        { method: "POST", credentials: "include", body: formData }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to upload the answer sheet.");
      }
      setStudentAnswerSheetSuccess(data.message || "Answer sheet uploaded successfully.");
      await loadStudentAnswerSheets(assignmentId, attempt.id);
    } catch (error) {
      console.error("STUDENT ANSWER SHEET UPLOAD FAILED:", error);
      setStudentAnswerSheetError(error instanceof Error ? error.message : "Unable to upload the answer sheet.");
    } finally {
      setStudentAnswerSheetUploadingId("");
    }
  }

  async function loadAssignmentMaterials(assignmentId: string) {
    if (!assignmentId) return;

    setAssignmentMaterialsLoadingId(assignmentId);
    setAssignmentMaterialError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/materials`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load study materials.");
      }

      setAssignmentMaterials((previous) => ({
        ...previous,
        [assignmentId]: Array.isArray(data.materials) ? data.materials : [],
      }));
    } catch (error) {
      console.error("ASSIGNMENT MATERIALS LOAD FAILED:", error);
      setAssignmentMaterialError(
        error instanceof Error ? error.message : "Unable to load study materials."
      );
    } finally {
      setAssignmentMaterialsLoadingId((current) =>
        current === assignmentId ? "" : current
      );
    }
  }

  async function uploadAssignmentMaterial(assignmentId: string, file: File) {
    if (!assignmentId || !file) return;

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setAssignmentMaterialError("Please select a PDF file.");
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setAssignmentMaterialError("PDF size must be between 1 byte and 10 MB.");
      return;
    }

    setAssignmentMaterialUploadId(assignmentId);
    setAssignmentMaterialError("");
    setAssignmentMaterialSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/materials`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to upload PDF.");
      }

      setAssignmentMaterialSuccess(data.message || "Study material uploaded.");
      await loadAssignmentMaterials(assignmentId);
    } catch (error) {
      console.error("ASSIGNMENT MATERIAL UPLOAD FAILED:", error);
      setAssignmentMaterialError(
        error instanceof Error ? error.message : "Unable to upload PDF."
      );
    } finally {
      setAssignmentMaterialUploadId("");
    }
  }

  async function deleteAssignmentMaterial(
    assignmentId: string,
    attachmentId: string,
  ) {
    if (
      !window.confirm("Delete this study material PDF? Students will no longer be able to access it.")
    ) {
      return;
    }

    setAssignmentMaterialError("");
    setAssignmentMaterialSuccess("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/materials?attachmentId=${encodeURIComponent(attachmentId)}`,
        {
          method: "DELETE",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete study material.");
      }

      setAssignmentMaterialSuccess("Study material deleted.");
      await loadAssignmentMaterials(assignmentId);
    } catch (error) {
      console.error("ASSIGNMENT MATERIAL DELETE FAILED:", error);
      setAssignmentMaterialError(
        error instanceof Error ? error.message : "Unable to delete study material."
      );
    }
  }

  async function loadAssignmentModelAnswer(assignmentId: string) {
    if (!assignmentId) return;

    setAssignmentModelAnswerLoadingId(assignmentId);
    setAssignmentModelAnswerError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/model-answer`,
        { method: "GET", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load model answer.");
      }

      const record = data.available && data.modelAnswer
        ? data.modelAnswer as AssignmentModelAnswerRecord
        : null;

      setAssignmentModelAnswers((previous) => ({
        ...previous,
        [assignmentId]: record,
      }));
      setAssignmentModelAnswerUnavailable((previous) => ({
        ...previous,
        [assignmentId]: record
          ? ""
          : (data.message || "Your tutor has not uploaded the model answer sheet yet."),
      }));
      setAssignmentModelAnswerLoaded((previous) => ({
        ...previous,
        [assignmentId]: true,
      }));
    } catch (error) {
      console.error("MODEL ANSWER LOAD FAILED:", error);
      setAssignmentModelAnswerError(
        error instanceof Error ? error.message : "Unable to load model answer."
      );
    } finally {
      setAssignmentModelAnswerLoadingId((current) =>
        current === assignmentId ? "" : current
      );
    }
  }

  async function uploadAssignmentModelAnswer(assignmentId: string, file: File) {
    if (!assignmentId || !file) return;

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setAssignmentModelAnswerError("Please select a PDF file.");
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setAssignmentModelAnswerError("PDF size must be between 1 byte and 10 MB.");
      return;
    }

    setAssignmentModelAnswerUploadId(assignmentId);
    setAssignmentModelAnswerError("");
    setAssignmentModelAnswerSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/model-answer`,
        { method: "POST", credentials: "include", body: formData }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to upload model answer.");
      }

      setAssignmentModelAnswerSuccess(
        data.message || "Model answer PDF uploaded successfully."
      );
      await loadAssignmentModelAnswer(assignmentId);
    } catch (error) {
      console.error("MODEL ANSWER UPLOAD FAILED:", error);
      setAssignmentModelAnswerError(
        error instanceof Error ? error.message : "Unable to upload model answer."
      );
    } finally {
      setAssignmentModelAnswerUploadId("");
    }
  }

  async function deleteAssignmentModelAnswer(
    assignmentId: string,
    attachmentId: string,
  ) {
    if (!window.confirm("Delete this model answer PDF? Students will no longer be able to access it.")) {
      return;
    }

    setAssignmentModelAnswerDeleteId(assignmentId);
    setAssignmentModelAnswerError("");
    setAssignmentModelAnswerSuccess("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/model-answer?attachmentId=${encodeURIComponent(attachmentId)}`,
        { method: "DELETE", credentials: "include", cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete model answer.");
      }

      setAssignmentModelAnswerSuccess(
        data.message || "Model answer deleted successfully."
      );
      setAssignmentModelAnswers((previous) => ({
        ...previous,
        [assignmentId]: null,
      }));
      setAssignmentModelAnswerLoaded((previous) => ({
        ...previous,
        [assignmentId]: true,
      }));
    } catch (error) {
      console.error("MODEL ANSWER DELETE FAILED:", error);
      setAssignmentModelAnswerError(
        error instanceof Error ? error.message : "Unable to delete model answer."
      );
    } finally {
      setAssignmentModelAnswerDeleteId("");
    }
  }

  async function createAssignment() {
    const title = assignmentTitle.trim();
    const parsedMarks = Number(assignmentMaxMarks);
    const parsedExamDuration =
      assignmentExamDuration.trim() === "" ? null : Number(assignmentExamDuration);
    const parsedMaxAttempts = Number(assignmentMaxAttempts);

    if (!assignmentBatchId) {
      setAssignmentError("Select a batch first.");
      return;
    }
    if (!title) {
      setAssignmentError("Enter an assignment title.");
      return;
    }
    if (!Number.isInteger(parsedMarks) || parsedMarks < 1 || parsedMarks > 100000) {
      setAssignmentError("Maximum marks must be an integer between 1 and 100000.");
      return;
    }
    if (
      parsedExamDuration !== null &&
      (!Number.isInteger(parsedExamDuration) ||
        parsedExamDuration < 1 ||
        parsedExamDuration > 1440)
    ) {
      setAssignmentError("Exam duration must be between 1 and 1440 minutes.");
      return;
    }
    if (
      !Number.isInteger(parsedMaxAttempts) ||
      parsedMaxAttempts < 1 ||
      parsedMaxAttempts > 10
    ) {
      setAssignmentError("Maximum attempts must be an integer between 1 and 10.");
      return;
    }

    setAssignmentSaving(true);
    setAssignmentError("");
    setAssignmentSuccess("");

    try {
      let dueAt: string | null = null;
      if (assignmentDueAt) {
        const parsedDate = new Date(assignmentDueAt);
        if (Number.isNaN(parsedDate.getTime())) {
          throw new Error("Choose a valid deadline.");
        }
        dueAt = parsedDate.toISOString();
      }

      const response = await fetch("/api/assignments", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: assignmentBatchId,
          title,
          description: assignmentDescription.trim() || null,
          dueAt,
          maxMarks: parsedMarks,
          durationMinutes: parsedExamDuration,
          maxAttempts: parsedMaxAttempts,
          shuffleQuestions: assignmentShuffleQuestions,
          shuffleOptions: assignmentShuffleOptions,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to create assignment.");
      }

      setAssignmentSuccess(data.message || "Assignment created successfully.");
      setAssignmentTitle("");
      setAssignmentDescription("");
      setAssignmentDueAt("");
      setAssignmentMaxMarks("100");
      setAssignmentExamDuration("");
      setAssignmentMaxAttempts("1");
      setAssignmentShuffleQuestions(false);
      setAssignmentShuffleOptions(false);
      setAssignmentFormOpen(false);
      await loadAssignments(assignmentBatchId);
    } catch (error) {
      console.error("ASSIGNMENT CREATE FAILED:", error);
      setAssignmentError(
        error instanceof Error ? error.message : "Unable to create assignment."
      );
    } finally {
      setAssignmentSaving(false);
    }
  }

  async function loadAssignmentSubmissions(assignmentId: string) {
    if (!assignmentId) return;

    const requestId = ++assignmentSubmissionRequestId.current;
    setSelectedAssignmentId(assignmentId);
    setAssignmentSubmissions([]);
    setReviewMarks({});
    setReviewFeedback({});
    setAssignmentSubmissionsLoading(true);
    setAssignmentSubmissionsError("");

    try {
      const response = await fetch(
        `/api/assignments/submissions?assignmentId=${encodeURIComponent(assignmentId)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load submissions.");
      }

      if (requestId !== assignmentSubmissionRequestId.current) return;

      const records: AssignmentSubmissionRecord[] = data.submissions ?? [];
      setAssignmentSubmissions(records);
      setReviewMarks(
        Object.fromEntries(
          records.map((record) => [
            record.id,
            record.marksAwarded === null || record.marksAwarded === undefined
              ? ""
              : String(record.marksAwarded),
          ])
        )
      );
      setReviewFeedback(
        Object.fromEntries(
          records.map((record) => [record.id, record.feedback ?? ""])
        )
      );
    } catch (error) {
      if (requestId !== assignmentSubmissionRequestId.current) return;
      console.error("ASSIGNMENT SUBMISSIONS LOAD FAILED:", error);
      setAssignmentSubmissionsError(
        error instanceof Error ? error.message : "Unable to load submissions."
      );
      setAssignmentSubmissions([]);
    } finally {
      if (requestId === assignmentSubmissionRequestId.current) {
        setAssignmentSubmissionsLoading(false);
      }
    }
  }

  async function loadExamAttemptReviews(assignmentId: string) {
    if (!assignmentId) return;

    const requestId = ++examAttemptReviewRequestId.current;
    setExamAttemptReviews([]);
    setExamReviewMarks({});
    setExamReviewFeedback({});
    setExamAttemptReviewsLoading(true);
    setExamAttemptReviewsError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load examination attempts.");
      }

      if (requestId !== examAttemptReviewRequestId.current) return;

      const attempts: ExamAttemptReview[] = data.attempts ?? [];

      const records: ExamAttemptReview[] = await Promise.all(
        attempts.map(async (attempt) => {
          const sheetsResponse = await fetch(
            `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attempt.id)}/attachments`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
            }
          );

          const sheetsData = await sheetsResponse.json();

          if (!sheetsResponse.ok || !sheetsData.success) {
            throw new Error(
              sheetsData.error || `Unable to load answer sheets for attempt ${attempt.id}.`
            );
          }

          return {
            ...attempt,
            sheets: sheetsData.sheets ?? [],
          };
        })
      );

      if (requestId !== examAttemptReviewRequestId.current) return;

      setExamAttemptReviews(records);

      const marks: Record<string, string> = {};
      const feedback: Record<string, string> = {};

      for (const attempt of records) {
        if (attempt.submissionMode === "PDF_UPLOAD") {
          const key = `pdf:${attempt.id}`;
          marks[key] =
            attempt.score === null || attempt.score === undefined
              ? ""
              : String(attempt.score);
          feedback[key] = attempt.feedback ?? "";
        }

        for (const question of attempt.questions) {
          if (!question.answerId) continue;

          const key = `${attempt.id}:${question.answerId}`;
          marks[key] =
            question.marksAwarded === null ||
            question.marksAwarded === undefined
              ? ""
              : String(question.marksAwarded);
          feedback[key] = question.feedback ?? "";
        }
      }

      setExamReviewMarks(marks);
      setExamReviewFeedback(feedback);
    } catch (error) {
      if (requestId !== examAttemptReviewRequestId.current) return;

      console.error("EXAM ATTEMPTS LOAD FAILED:", error);
      setExamAttemptReviewsError(
        error instanceof Error
          ? error.message
          : "Unable to load examination attempts."
      );
      setExamAttemptReviews([]);
    } finally {
      if (requestId === examAttemptReviewRequestId.current) {
        setExamAttemptReviewsLoading(false);
      }
    }
  }

  async function evaluateExamAnswer(
    assignmentId: string,
    attemptId: string,
    question: ExamAttemptQuestionReview
  ) {
    if (!question.answerId || !question.pendingReview) {
      setExamAttemptReviewsError("This answer is not awaiting manual review.");
      return;
    }

    const key = `${attemptId}:${question.answerId}`;
    const rawMarks = examReviewMarks[key]?.trim() ?? "";
    const marksAwarded = Number(rawMarks);

    if (
      !rawMarks ||
      !Number.isInteger(marksAwarded) ||
      marksAwarded < 0 ||
      marksAwarded > question.maxMarks
    ) {
      setExamAttemptReviewsError(
        `Enter a whole-number mark between 0 and ${question.maxMarks}.`
      );
      return;
    }

    setExamReviewSavingId(key);
    setExamAttemptReviewsError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/evaluate`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answerId: question.answerId,
            marksAwarded,
            feedback: examReviewFeedback[key]?.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save examination review.");
      }

      await loadExamAttemptReviews(assignmentId);
    } catch (error) {
      console.error("EXAM ANSWER EVALUATION FAILED:", error);
      setExamAttemptReviewsError(
        error instanceof Error
          ? error.message
          : "Unable to save examination review."
      );
    } finally {
      setExamReviewSavingId("");
    }
  }

  async function evaluatePdfAttempt(
    assignmentId: string,
    attempt: ExamAttemptReview
  ) {
    const key = `pdf:${attempt.id}`;
    const rawMarks = examReviewMarks[key]?.trim() ?? "";
    const maxMarks = attempt.maxScore;

    if (
      maxMarks === null ||
      !Number.isInteger(maxMarks) ||
      maxMarks < 1
    ) {
      setExamAttemptReviewsError("The assignment maximum marks are unavailable.");
      return;
    }

    const marksAwarded = Number(rawMarks);

    if (
      !rawMarks ||
      !Number.isInteger(marksAwarded) ||
      marksAwarded < 0 ||
      marksAwarded > maxMarks
    ) {
      setExamAttemptReviewsError(
        `Enter a whole-number mark between 0 and ${maxMarks}.`
      );
      return;
    }

    setExamReviewSavingId(key);
    setExamAttemptReviewsError("");

    try {
      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attempt.id)}/evaluate`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            marksAwarded,
            feedback: examReviewFeedback[key]?.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save PDF examination review.");
      }

      await loadExamAttemptReviews(assignmentId);
    } catch (error) {
      console.error("PDF ATTEMPT EVALUATION FAILED:", error);
      setExamAttemptReviewsError(
        error instanceof Error
          ? error.message
          : "Unable to save PDF examination review."
      );
    } finally {
      setExamReviewSavingId("");
    }
  }

  async function loadBatchPerformanceReport(
    batchId: string,
    assignments: AssignmentRecord[]
  ) {
    const requestId = ++batchPerformanceRequestId.current;

    if (!batchId || assignments.length === 0) {
      setBatchPerformanceRows([]);
      setBatchAssignmentInsights([]);
      setBatchPerformanceLoaded(false);
      setBatchPerformanceReportBatchId(null);
      setBatchPerformanceError("");
      return;
    }

    setBatchPerformanceLoading(true);
    setBatchPerformanceError("");
    setBatchPerformanceLoaded(false);
    setBatchPerformanceReportBatchId(null);
    setBatchPerformanceRows([]);
    setBatchAssignmentInsights([]);

    try {
      const results = await Promise.all(
        assignments.map(async (assignment) => {
          const response = await fetch(
            `/api/assignments/submissions?assignmentId=${encodeURIComponent(assignment.id)}`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
            }
          );
          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.error || `Unable to load submissions for ${assignment.title}.`);
          }

          if (data.assignment?.batchId !== batchId) {
            throw new Error("A submission response did not match the selected batch.");
          }

          return {
            assignment,
            submissions: (data.submissions ?? []) as AssignmentSubmissionRecord[],
          };
        })
      );

      if (requestId !== batchPerformanceRequestId.current) return;

      const assignmentInsights: BatchAssignmentInsight[] = results.map((result) => {
        const reviewedSubmissions = result.submissions.filter(
          (submission) =>
            Boolean(submission.reviewedAt) &&
            submission.marksAwarded !== null &&
            submission.marksAwarded !== undefined &&
            Number.isFinite(submission.marksAwarded) &&
            result.assignment.maxMarks > 0
        );

        const totalAwarded = reviewedSubmissions.reduce(
          (sum, submission) => sum + (submission.marksAwarded ?? 0),
          0
        );
        const totalPossible = reviewedSubmissions.length * result.assignment.maxMarks;

        return {
          assignmentId: result.assignment.id,
          title: result.assignment.title,
          reviewedCount: reviewedSubmissions.length,
          totalAwarded,
          totalPossible,
          averagePercentage:
            totalPossible > 0 ? (totalAwarded / totalPossible) * 100 : 0,
        };
      }).filter((item) => item.reviewedCount > 0)
        .sort((a, b) => a.averagePercentage - b.averagePercentage);

      setBatchAssignmentInsights(assignmentInsights);

      const rosterResponse = await fetch(
        `/api/batches/students?batchId=${encodeURIComponent(batchId)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const rosterData = await rosterResponse.json();

      if (!rosterResponse.ok || !rosterData.success) {
        throw new Error(rosterData.error || "Unable to load active batch students.");
      }

      if (requestId !== batchPerformanceRequestId.current) return;

      const byStudent = new Map<string, BatchPerformanceRow>();

      for (const student of (rosterData.students ?? []) as ManagedStudent[]) {
        if (student.status !== "ACTIVE") continue;

        byStudent.set(student.id, {
          studentId: student.id,
          name: student.name || "Student",
          email: student.email || "",
          totalAwarded: 0,
          totalPossible: 0,
          reviewedCount: 0,
          pendingCount: 0,
          percentage: 0,
          rank: null,
          isProvisional: false,
          scoreHistory: [],
          trend: "STABLE",
          trendChange: 0,
        });
      }

      for (const result of results) {
        for (const submission of result.submissions) {
          if (!submission.submittedAt) continue;

          const student = submission.student;
          const studentId = submission.studentId;
          const existing = byStudent.get(studentId) ?? {
            studentId,
            name: student?.name || "Student",
            email: student?.email || "",
            totalAwarded: 0,
            totalPossible: 0,
            reviewedCount: 0,
            pendingCount: 0,
            percentage: 0,
            rank: null,
            isProvisional: false,
            scoreHistory: [],
            trend: "STABLE",
            trendChange: 0,
          };

          if (
            submission.reviewedAt &&
            submission.marksAwarded !== null &&
            submission.marksAwarded !== undefined &&
            Number.isFinite(submission.marksAwarded) &&
            result.assignment.maxMarks > 0
          ) {
            existing.totalAwarded += submission.marksAwarded;
            existing.totalPossible += result.assignment.maxMarks;
            existing.reviewedCount += 1;
            existing.scoreHistory.push({
              assignmentId: result.assignment.id,
              assignmentTitle: result.assignment.title,
              reviewedAt: submission.reviewedAt,
              percentage:
                (submission.marksAwarded / result.assignment.maxMarks) * 100,
            });
          } else if (!submission.reviewedAt) {
            existing.pendingCount += 1;
          }

          byStudent.set(studentId, existing);
        }
      }

      const preparedRows = [...byStudent.values()].map((row) => {
        const scoreHistory = [...row.scoreHistory].sort(
          (a, b) =>
            new Date(a.reviewedAt).getTime() -
            new Date(b.reviewedAt).getTime()
        );
        const firstScore = scoreHistory[0]?.percentage ?? 0;
        const latestScore =
          scoreHistory[scoreHistory.length - 1]?.percentage ?? firstScore;
        const trendChange = latestScore - firstScore;
        const hasReviewedMarks = row.reviewedCount > 0 && row.totalPossible > 0;

        return {
          ...row,
          scoreHistory,
          percentage: hasReviewedMarks
            ? (row.totalAwarded / row.totalPossible) * 100
            : 0,
          trend: !hasReviewedMarks
            ? "STABLE" as const
            : trendChange > 1
              ? "IMPROVING" as const
              : trendChange < -1
                ? "DECLINING" as const
                : "STABLE" as const,
          trendChange: hasReviewedMarks ? trendChange : 0,
        };
      });

      const rankedRows = preparedRows
        .filter((row) => row.reviewedCount > 0 && row.totalPossible > 0)
        .sort((a, b) => b.percentage - a.percentage)
        .map((row, index, sortedRows) => {
          const currentPercentage = Number(row.percentage.toFixed(2));
          const previousPercentage =
            index > 0 ? Number(sortedRows[index - 1].percentage.toFixed(2)) : null;

          return {
            ...row,
            rank:
              previousPercentage !== null && currentPercentage === previousPercentage
                ? sortedRows[index - 1].rank
                : index + 1,
            isProvisional: row.pendingCount > 0,
          };
        });

      const rankedStudentIds = new Set(rankedRows.map((row) => row.studentId));
      const unrankedRows = preparedRows
        .filter((row) => !rankedStudentIds.has(row.studentId))
        .map((row) => ({ ...row, rank: null, isProvisional: false }));
      const rows = [...rankedRows, ...unrankedRows];

      setBatchPerformanceRows(rows);
      setBatchPerformanceReportBatchId(batchId);
      setBatchPerformanceLoaded(true);
    } catch (error) {
      if (requestId !== batchPerformanceRequestId.current) return;
      setBatchPerformanceError(
        error instanceof Error ? error.message : "Unable to generate batch performance report."
      );
      setBatchPerformanceReportBatchId(null);
      setBatchPerformanceLoaded(false);
      setBatchPerformanceRows([]);
      setBatchAssignmentInsights([]);
    } finally {
      if (requestId === batchPerformanceRequestId.current) {
        setBatchPerformanceLoading(false);
      }
    }
  }

  async function reviewAssignmentSubmission(submissionId: string) {
    const rawMarks = reviewMarks[submissionId]?.trim() ?? "";
    const marksAwarded = Number(rawMarks);

    if (!rawMarks || !Number.isInteger(marksAwarded) || marksAwarded < 0) {
      setAssignmentSubmissionsError("Enter a valid non-negative whole-number mark.");
      return;
    }

    const selectedAssignment = assignmentRecords.find(
      (item) => item.id === selectedAssignmentId
    );

    if (!selectedAssignment) {
      setAssignmentSubmissionsError("Selected assignment could not be found. Reload submissions and try again.");
      return;
    }

    if (marksAwarded > selectedAssignment.maxMarks) {
      setAssignmentSubmissionsError(
        `Marks cannot exceed the maximum of ${selectedAssignment.maxMarks}.`
      );
      return;
    }

    setReviewSavingId(submissionId);
    setAssignmentSubmissionsError("");

    try {
      const response = await fetch("/api/assignments/submissions", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          marksAwarded,
          feedback: reviewFeedback[submissionId]?.trim() || null,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save review.");
      }

      await loadAssignmentSubmissions(selectedAssignmentId);
    } catch (error) {
      console.error("ASSIGNMENT REVIEW FAILED:", error);
      setAssignmentSubmissionsError(
        error instanceof Error ? error.message : "Unable to save review."
      );
    } finally {
      setReviewSavingId("");
    }
  }

  async function submitStudentAssignment(assignmentId: string) {
    const answerText = studentAssignmentAnswers[assignmentId]?.trim() ?? "";
    const existingSubmission = assignmentRecords
      .find((assignment) => assignment.id === assignmentId)?.submission;

    if (
      existingSubmission?.reviewedAt &&
      !window.confirm(
        "This submission has already been reviewed. Updating it will reset the previous marks and tutor feedback. Continue?"
      )
    ) {
      return;
    }

    if (!answerText) {
      setAssignmentError("Write your answer before submitting.");
      return;
    }

    setStudentAssignmentSavingId(assignmentId);
    setAssignmentError("");
    setAssignmentSuccess("");

    try {
      const response = await fetch("/api/assignments/submissions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId, answerText }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to submit assignment.");
      }

      setAssignmentSuccess(data.message || "Assignment submitted successfully.");
      await loadAssignments(assignmentBatchId);
    } catch (error) {
      console.error("ASSIGNMENT SUBMISSION FAILED:", error);
      setAssignmentError(
        error instanceof Error ? error.message : "Unable to submit assignment."
      );
    } finally {
      setStudentAssignmentSavingId("");
    }
  }

  async function startOrResumeStudentExam(assignmentId: string) {
    if (studentExamLoadingId === assignmentId) return;

    setStudentExamLoadingId(assignmentId);
    setStudentExamError("");
    setStudentExamSuccess("");

    try {
      const attemptResponse = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts`,
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        }
      );
      const attemptData = await attemptResponse.json();

      if (!attemptResponse.ok || !attemptData.success || !attemptData.attempt) {
        throw new Error(attemptData.error || "Unable to start or resume examination.");
      }

      const attempt = attemptData.attempt as StudentExamAttempt;

      setStudentExamAttemptCounts((previous) => ({
        ...previous,
        [assignmentId]: Math.max(
          previous[assignmentId] ?? 0,
          attempt.attemptNumber
        ),
      }));

      if (attempt.submissionMode === "PDF_UPLOAD") {
        setStudentExamAttempts((previous) => ({
          ...previous,
          [assignmentId]: attempt,
        }));

        studentExamDraftsRef.current = {
          ...studentExamDraftsRef.current,
          [attempt.id]: {},
        };

        setStudentExamAnswers((previous) => ({
          ...previous,
          [attempt.id]: {},
        }));

        setStudentExamActiveQuestion((previous) => ({
          ...previous,
          [attempt.id]: 0,
        }));

        await loadStudentAnswerSheets(assignmentId, attempt.id);

        const expiresAt = attempt.expiresAt
          ? new Date(attempt.expiresAt).getTime()
          : null;

        setStudentExamRemainingSeconds((previous) => ({
          ...previous,
          [attempt.id]: expiresAt
            ? Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
            : 0,
        }));

        setStudentExamSuccess(
          attemptData.resumed
            ? "Your previous PDF assignment attempt has been resumed."
            : "Your PDF assignment attempt has started successfully."
        );
        return;
      }

      const answersResponse = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attempt.id)}/answers`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const answersData = await answersResponse.json();

      if (!answersResponse.ok || !answersData.success) {
        throw new Error(answersData.error || "Unable to load saved examination answers.");
      }

      const drafts: Record<string, StudentExamAnswerDraft> = {};

      for (const question of attempt.questions) {
        drafts[question.id] = {
          answerText: "",
          selectedOptionIds: [],
        };
      }

      for (const answer of answersData.answers ?? []) {
        const questionId = answer.attemptQuestionId;

        if (!drafts[questionId]) continue;

        drafts[questionId] = {
          answerText: answer.answerText ?? "",
          selectedOptionIds: Array.isArray(answer.selectedOptionIds)
            ? answer.selectedOptionIds
            : [],
        };
      }

      setStudentExamAttempts((previous) => ({
        ...previous,
        [assignmentId]: attempt,
      }));

      studentExamDraftsRef.current = {
        ...studentExamDraftsRef.current,
        [attempt.id]: drafts,
      };

      setStudentExamAnswers((previous) => ({
        ...previous,
        [attempt.id]: drafts,
      }));

      setStudentExamActiveQuestion((previous) => ({
        ...previous,
        [attempt.id]: 0,
      }));

      const expiresAt = attempt.expiresAt
        ? new Date(attempt.expiresAt).getTime()
        : null;

      setStudentExamRemainingSeconds((previous) => ({
        ...previous,
        [attempt.id]: expiresAt
          ? Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
          : 0,
      }));

      setStudentExamSuccess(
        attemptData.resumed
          ? "Your previous examination attempt has been resumed."
          : "Your examination has started successfully."
      );
    } catch (error) {
      console.error("STUDENT EXAM START/RESUME FAILED:", error);
      setStudentExamError(
        error instanceof Error
          ? error.message
          : "Unable to start or resume examination."
      );

      // A 409 may mean the previous attempt was just auto-submitted.
      // Reload the server's latest attempt state before rendering the next action.
      await loadStudentPdfAttempt(
        assignmentId,
        assignmentLoadRequestId.current
      );
    } finally {
      setStudentExamLoadingId("");
    }
  }

  async function saveStudentExamAnswer(
    assignmentId: string,
    attempt: StudentExamAttempt,
    question: StudentExamQuestion,
  ) {
    const attemptId = attempt.id;
    const questionId = question.id;
    const queueKey = `${attemptId}:${questionId}`;

    const version =
      (studentExamSaveVersionsRef.current.get(queueKey) ?? 0) + 1;
    studentExamSaveVersionsRef.current.set(queueKey, version);

    const previous =
      studentExamSaveQueuesRef.current.get(queueKey) ??
      Promise.resolve();

    const saveTask = previous.catch(() => undefined).then(async () => {
      if (
        studentExamSaveVersionsRef.current.get(queueKey) !== version
      ) {
        return;
      }

      const draft =
        studentExamDraftsRef.current[attemptId]?.[questionId];

      if (!draft) return;

      const isMcq =
        question.type === "MCQ_SINGLE" ||
        question.type === "MCQ_MULTIPLE";

      const body = isMcq
        ? {
            attemptQuestionId: questionId,
            selectedOptionIds: draft.selectedOptionIds,
          }
        : {
            attemptQuestionId: questionId,
            answerText: draft.answerText,
          };

      setStudentExamSavingIds((previous) =>
        previous.includes(queueKey) ? previous : [...previous, queueKey]
      );
      setStudentExamError("");

      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/answers`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save examination answer.");
      }
    });

    studentExamSaveQueuesRef.current.set(queueKey, saveTask);

    try {
      await saveTask;
    } catch (error) {
      console.error("STUDENT EXAM ANSWER SAVE FAILED:", error);
      setStudentExamError(
        error instanceof Error
          ? error.message
          : "Unable to save examination answer."
      );
      throw error;
    } finally {
      if (
        studentExamSaveQueuesRef.current.get(queueKey) === saveTask
      ) {
        setStudentExamSavingIds((previous) =>
          previous.filter((key) => key !== queueKey)
        );
      }
    }
  }

  function updateStudentExamAnswer(
    assignmentId: string,
    attempt: StudentExamAttempt,
    question: StudentExamQuestion,
    draft: StudentExamAnswerDraft,
  ) {
    const attemptId = attempt.id;
    const questionId = question.id;

    const updatedDrafts = {
      ...(studentExamDraftsRef.current[attemptId] ?? {}),
      [questionId]: draft,
    };

    studentExamDraftsRef.current = {
      ...studentExamDraftsRef.current,
      [attemptId]: updatedDrafts,
    };

    setStudentExamAnswers((previous) => ({
      ...previous,
      [attemptId]: updatedDrafts,
    }));

    void saveStudentExamAnswer(assignmentId, attempt, question).catch(
      () => undefined
    );
  }

  async function flushStudentExamSaves(attemptId: string) {
    while (true) {
      const pending = Array.from(
        studentExamSaveQueuesRef.current.entries()
      )
        .filter(([key]) => key.startsWith(`${attemptId}:`))
        .map(([, promise]) => promise);

      if (pending.length === 0) return;

      const results = await Promise.allSettled(pending);
      if (results.some((result) => result.status === "rejected")) {
        throw new Error(
          "Some answers could not be saved. Please retry before submitting."
        );
      }

      const remaining = Array.from(
        studentExamSaveQueuesRef.current.entries()
      ).filter(([key]) => key.startsWith(`${attemptId}:`));

      if (remaining.length === 0) return;

      const hasNewQueue = remaining.some(
        ([, promise]) => !pending.includes(promise)
      );

      if (!hasNewQueue) return;
    }
  }

  async function submitStudentExam(
    assignmentId: string,
    attempt: StudentExamAttempt,
    automatic = false,
  ) {
    const attemptId = attempt.id;

    if (studentExamSubmittingId === attemptId) return;
    if (studentExamAutoSubmitRef.current.has(attemptId)) return;

    if (!automatic) {
      const confirmed = window.confirm(
        "Are you sure you want to submit this examination? You cannot change your answers after submission."
      );
      if (!confirmed) return;
    }

    studentExamAutoSubmitRef.current.add(attemptId);
    setStudentExamSubmittingId(attemptId);
    setStudentExamError("");

    try {
      if (attempt.submissionMode !== "PDF_UPLOAD") {
        await flushStudentExamSaves(attemptId);
      }

      const response = await fetch(
        `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/submit`,
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to submit examination.");
      }

      setStudentExamAttempts((previous) => ({
        ...previous,
        [assignmentId]: {
          ...attempt,
          status: data.attempt?.status ?? "SUBMITTED",
          submittedAt: data.attempt?.submittedAt ?? new Date().toISOString(),
        },
      }));

      setStudentExamSuccess(
        data.message || "Examination submitted successfully."
      );
    } catch (error) {
      if (!automatic) {
        studentExamAutoSubmitRef.current.delete(attemptId);
      }
      console.error("STUDENT EXAM SUBMISSION FAILED:", error);
      setStudentExamError(
        error instanceof Error
          ? error.message
          : "Unable to submit examination."
      );
    } finally {
      setStudentExamSubmittingId("");
    }
  }

  const studentExamSubmitRef = useRef(submitStudentExam);

  useEffect(() => {
    studentExamSubmitRef.current = submitStudentExam;
  });

  useEffect(() => {
    const activeAttempts = Object.entries(studentExamAttempts).filter(
      ([, attempt]) => attempt.status === "IN_PROGRESS" && attempt.expiresAt
    );

    if (activeAttempts.length === 0) return;

    const updateTimers = () => {
      const now = Date.now();

      for (const [assignmentId, attempt] of activeAttempts) {
        const remaining = Math.max(
          0,
          Math.ceil((new Date(attempt.expiresAt as string).getTime() - now) / 1000)
        );

        setStudentExamRemainingSeconds((previous) => ({
          ...previous,
          [attempt.id]: remaining,
        }));

        if (
          remaining === 0 &&
          !studentExamAutoSubmitRef.current.has(attempt.id)
        ) {
          void studentExamSubmitRef.current(assignmentId, attempt, true);
        }
      }
    };

    updateTimers();
    const timerId = window.setInterval(updateTimers, 1000);

    return () => window.clearInterval(timerId);
  }, [studentExamAttempts]);

  async function loadBatches() {
    setBatchesLoading(true);
    setBatchesError("");

    try {
      const response = await fetch("/api/batches", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load batches.");
      }

      const loadedBatches: ManagedBatch[] = data.batches ?? [];
      setBatches(loadedBatches);

      if (user.role === "TUTOR" && loadedBatches.length > 0) {
        const firstActiveBatch =
          loadedBatches.find((batch) => batch.status === "ACTIVE") ?? loadedBatches[0];

        if (active === "Attendance") {
          setAttendanceBatchId((current) => current || firstActiveBatch.id);
        } else if (active === "Assignments") {
          setAssignmentBatchId((current) => current || firstActiveBatch.id);
        } else if (active === "Schedule") {
          setScheduleBatchId((current) => current || firstActiveBatch.id);
        } else if (active === "Fees") {
          setFeeBatchId((current) => current || firstActiveBatch.id);
        }
      }
    } catch (error) {
      console.error("BATCHES LOAD FAILED:", error);
      setBatchesError(
        error instanceof Error
          ? error.message
          : "Unable to load batches."
      );
    } finally {
      setBatchesLoading(false);
    }
  }

  async function searchStudents() {
    const query = studentSearch.trim();

    if (!query) {
      setStudentSearchResults([]);
      setStudentSearchError("");
      return;
    }

    setStudentSearchLoading(true);
    setStudentSearchError("");

    try {
      const response = await fetch(
        `/api/students?search=${encodeURIComponent(query)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to search students.");
      }

      setStudentSearchResults(data.students ?? []);
    } catch (error) {
      console.error("STUDENT SEARCH FAILED:", error);
      setStudentSearchError(
        error instanceof Error ? error.message : "Unable to search students."
      );
      setStudentSearchResults([]);
    } finally {
      setStudentSearchLoading(false);
    }
  }

  async function addStudent(studentId: string) {
    setAddingStudentId(studentId);
    setAddStudentError("");
    setAddStudentSuccess("");

    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ targetUserId: studentId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to send connection request.");
      }

      setAddStudentSuccess(data.message || "Connection request sent.");
      await Promise.all([
        loadConnectionRequests(),
        searchStudents(),
      ]);
    } catch (error) {
      console.error("CONNECTION REQUEST SEND FAILED:", error);
      setAddStudentError(
        error instanceof Error
          ? error.message
          : "Unable to send connection request."
      );
    } finally {
      setAddingStudentId("");
    }
  }

  async function loadStudents() {
    setStudentsLoading(true);
    setStudentsError("");

    try {
      const response = await fetch("/api/students", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load students.");
      }

      const refreshedStudents: ManagedStudent[] = data.students ?? [];
      const connectedIds = new Set(
        refreshedStudents.map((student) => student.id)
      );

      setStudents(refreshedStudents);
      setSelectedStudentIds((current) =>
        current.filter((id) => connectedIds.has(id))
      );
    } catch (error) {
      console.error("STUDENTS LOAD FAILED:", error);
      setStudentsError(
        error instanceof Error
          ? error.message
          : "Unable to load students."
      );
    } finally {
      setStudentsLoading(false);
    }
  }

  async function markAttendance(
  studentId: string,
  status: AttendanceRecord["status"],
  note: string | null = null
) {
  if (!attendanceBatchId || !attendanceDate) {
    setAttendanceError("Please select a batch and date.");
    return;
  }

  const selectedBatch = batches.find((batch) => batch.id === attendanceBatchId);
  if (!selectedBatch || selectedBatch.status !== "ACTIVE") {
    setAttendanceError("Attendance can only be changed in active batches.");
    return;
  }

  setMarkingAttendanceStudentId(studentId);
  setAttendanceError("");
  setAttendanceSuccess("");

  try {
    const response = await fetch("/api/attendance", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        batchId: attendanceBatchId,
        studentId,
        attendanceDate,
        status,
        note,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to mark attendance.");
    }

    setAttendanceSuccess("Attendance marked successfully.");
    setAttendanceNotes((current) => {
      const remainingNotes = { ...current };
      delete remainingNotes[studentId];
      return remainingNotes;
    });
    await loadAttendance(attendanceBatchId, attendanceDate);
    await loadAttendanceHistory(attendanceBatchId);
  } catch (error) {
    console.error("ATTENDANCE MARK FAILED:", error);
    setAttendanceError(
      error instanceof Error
        ? error.message
        : "Unable to mark attendance."
    );
  } finally {
    setMarkingAttendanceStudentId("");
  }
}

async function updateAttendance(
  attendanceId: string,
  studentId: string,
  status: AttendanceRecord["status"]
) {
  const selectedBatch = batches.find((batch) => batch.id === attendanceBatchId);
  if (!selectedBatch || selectedBatch.status !== "ACTIVE") {
    setAttendanceError("Attendance can only be changed in active batches.");
    return;
  }

  setMarkingAttendanceStudentId(studentId);
  setAttendanceError("");
  setAttendanceSuccess("");

  try {
    const response = await fetch("/api/attendance", {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: attendanceId,
        status,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to update attendance.");
    }

    setAttendanceSuccess("Attendance updated successfully.");
    await loadAttendance(attendanceBatchId, attendanceDate);
    await loadAttendanceHistory(attendanceBatchId);
  } catch (error) {
    console.error("ATTENDANCE UPDATE FAILED:", error);
    setAttendanceError(
      error instanceof Error
        ? error.message
        : "Unable to update attendance."
    );
  } finally {
    setMarkingAttendanceStudentId("");
  }
}

async function deleteAttendance(attendanceId: string) {
  if (!attendanceId || deletingAttendanceId) return;

  if (!window.confirm("Permanently delete this attendance record?")) return;

  setDeletingAttendanceId(attendanceId);
  setAttendanceError("");
  setAttendanceSuccess("");

  try {
    const response = await fetch(
      `/api/attendance?id=${encodeURIComponent(attendanceId)}`,
      { method: "DELETE", credentials: "include" }
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to delete attendance.");
    }

    setAttendanceSuccess("Attendance record deleted successfully.");
    await loadAttendance(attendanceBatchId, attendanceDate);
    await loadAttendanceHistory(attendanceBatchId);
  } catch (error) {
    console.error("ATTENDANCE DELETE FAILED:", error);
    setAttendanceError(
      error instanceof Error ? error.message : "Unable to delete attendance."
    );
  } finally {
    setDeletingAttendanceId("");
  }
}

async function loadAttendanceStudents(batchId = attendanceBatchId) {
  const requestId = ++attendanceStudentsRequestId.current;

  if (!batchId) {
    attendanceStudentsBatchIdRef.current = null;
    setAttendanceStudents([]);
    setAttendanceStudentsError("");
    setAttendanceStudentsLoading(false);
    return;
  }

  if (attendanceStudentsBatchIdRef.current !== batchId) {
    attendanceStudentsBatchIdRef.current = batchId;
    setAttendanceStudents([]);
  }

  setAttendanceStudentsLoading(true);
  setAttendanceStudentsError("");

  try {
    const response = await fetch(
      `/api/batches/students?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (requestId !== attendanceStudentsRequestId.current) return;

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load batch students.");
    }

    setAttendanceStudents(
      (data.students ?? []).filter(
        (student: ManagedStudent) =>
          student.status?.trim().toUpperCase() === "ACTIVE"
      )
    );
  } catch (error) {
    if (requestId !== attendanceStudentsRequestId.current) return;

    console.error("ATTENDANCE STUDENTS LOAD FAILED:", error);
    setAttendanceStudentsError(
      error instanceof Error
        ? error.message
        : "Unable to load batch students."
    );
    setAttendanceStudents([]);
  } finally {
    if (requestId === attendanceStudentsRequestId.current) {
      setAttendanceStudentsLoading(false);
    }
  }
}

async function saveSchedule() {
  if (!scheduleBatchId) {
    setScheduleError("Please select a batch first.");
    return;
  }

  if (!scheduleStartTime || !scheduleEndTime) {
    setScheduleError("Start time and end time are required.");
    return;
  }

  setScheduleSaving(true);
  setScheduleError("");
  setScheduleSuccess("");

  try {
    const payload = {
      batchId: scheduleBatchId,
      dayOfWeek: scheduleDayOfWeek,
      startTime: scheduleStartTime,
      endTime: scheduleEndTime,
      mode: scheduleMode,
      location: scheduleLocation,
      meetingUrl: scheduleMeetingUrl,
      status: scheduleStatus,
    };

    const response = await fetch("/api/schedules", {
      method: editingScheduleId ? "PATCH" : "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        editingScheduleId
          ? { id: editingScheduleId, ...payload }
          : payload
      ),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error ||
          (editingScheduleId
            ? "Unable to update schedule."
            : "Unable to create schedule.")
      );
    }

    setScheduleSuccess(
      editingScheduleId
        ? "Schedule updated successfully."
        : "Schedule created successfully."
    );

    setScheduleFormOpen(false);
    setEditingScheduleId(null);

    await loadSchedules(scheduleBatchId);
  } catch (error) {
    setScheduleError(
      error instanceof Error
        ? error.message
        : "Unable to save schedule."
    );
  } finally {
    setScheduleSaving(false);
  }
}

async function deleteSchedule(scheduleId: string) {
  if (!scheduleId) {
    return;
  }

  setScheduleDeletingId(scheduleId);
  setScheduleError("");
  setScheduleSuccess("");

  try {
    const response = await fetch(
      `/api/schedules?id=${encodeURIComponent(scheduleId)}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to delete schedule.");
    }

    setScheduleSuccess("Schedule deleted successfully.");

    if (editingScheduleId === scheduleId) {
      setEditingScheduleId(null);
      setScheduleFormOpen(false);
    }

    await loadSchedules(scheduleBatchId);
  } catch (error) {
    setScheduleError(
      error instanceof Error
        ? error.message
        : "Unable to delete schedule."
    );
  } finally {
    setScheduleDeletingId(null);
  }
}

async function loadFeeStudents(batchId: string) {
  if (!batchId) {
    setFeeStudents([]);
    return;
  }

  setFeeStudentsLoading(true);

  try {
    const response = await fetch(
      `/api/batches/students?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load students for this batch.");
    }

    setFeeStudents(data.students ?? []);
  } catch (error) {
    console.error("FEE STUDENTS LOAD FAILED:", error);
    setFeeStudents([]);
    setFeesError(
      error instanceof Error
        ? error.message
        : "Unable to load students for this batch."
    );
  } finally {
    setFeeStudentsLoading(false);
  }
}

async function loadFeePlans(batchId = feeBatchId) {
  if (!batchId) {
    setFeePlans([]);
    return;
  }

  setFeesLoading(true);
  setFeesError("");
  setFeesSuccess("");

  try {
    const response = await fetch(
      `/api/fees/plans?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load fee plans.");
    }

    setFeePlans(data.plans ?? []);
  } catch (error) {
    setFeePlans([]);
    setFeesError(
      error instanceof Error
        ? error.message
        : "Unable to load fee plans."
    );
  } finally {
    setFeesLoading(false);
  }
}


function exportFeePaymentsCsv() {
  if (feePayments.length === 0) {
    setFeesError("There are no payments to export for this batch.");
    return;
  }

  const csvCell = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = [
    ["Student", "Student Email", "Fee Plan", "Amount (INR)", "Payment Date", "Method", "Status", "Reference", "Note"],
    ...feePayments.map((payment) => [
      payment.student?.name || "Unknown student",
      payment.student?.email || "",
      payment.feePlan?.title || "Fee plan",
      payment.amount,
      payment.paymentDate,
      payment.paymentMethod,
      payment.status,
      payment.reference || "",
      payment.note || "",
    ]),
  ];

  const csv = "\uFEFF" + rows
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fee-payments-${feeBatchId || "batch"}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  setFeesError("");
  setFeesSuccess(`Exported ${feePayments.length} payment records.`);
}

const feePaymentTotals = feePayments.reduce(
  (totals, payment) => {
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount < 0) return totals;

    if (payment.status === "PAID") totals.paid += amount;
    else if (payment.status === "PENDING") totals.pending += amount;
    else if (payment.status === "FAILED") totals.failed += amount;
    else if (payment.status === "REFUNDED") totals.refunded += amount;

    return totals;
  },
  { paid: 0, pending: 0, failed: 0, refunded: 0 }
);

async function loadFeePayments(batchId = feeBatchId) {
  const requestId = ++feePaymentsRequestRef.current;

  if (!batchId) {
    setFeePayments([]);
    setFeePaymentsLoading(false);
    return;
  }

  setFeePaymentsLoading(true);

  try {
    const response = await fetch(
      `/api/fees/payments?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load fee payments.");
    }

    if (requestId === feePaymentsRequestRef.current) {
      setFeePayments(data.payments ?? []);
    }
  } catch (error) {
    console.error("FEE PAYMENTS LOAD FAILED:", error);

    if (requestId === feePaymentsRequestRef.current) {
      setFeePayments([]);
      setFeesError(
        error instanceof Error
          ? error.message
          : "Unable to load fee payments."
      );
    }
  } finally {
    if (requestId === feePaymentsRequestRef.current) {
      setFeePaymentsLoading(false);
    }
  }
}



async function confirmCashPayment(paymentId: string) {
  if (!window.confirm("Confirm that you have received this cash payment from the student?")) {
    return;
  }

  setPaymentConfirmingId(paymentId);
  setFeesError("");

  try {
    const response = await fetch("/api/fees/payments/confirm", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: paymentId }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to confirm cash payment.");
    }

    await loadFeePayments(feeBatchId);
  } catch (error) {
    setFeesError(
      error instanceof Error
        ? error.message
        : "Unable to confirm cash payment."
    );
  } finally {
    setPaymentConfirmingId(null);
  }
}

async function loadSchedules(batchId = scheduleBatchId) {
  const requestId = ++scheduleRequestIdRef.current;

  if (!batchId) {
    setScheduleRecords([]);
    setScheduleLoading(false);
    setScheduleError("");
    return;
  }

  setScheduleLoading(true);
  setScheduleError("");
  setScheduleSuccess("");

  try {
    const response = await fetch(
      `/api/schedules?batchId=${encodeURIComponent(batchId)}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (requestId !== scheduleRequestIdRef.current) return;

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load schedules.");
    }

    setScheduleRecords(data.schedules ?? []);
  } catch (error) {
    if (requestId !== scheduleRequestIdRef.current) return;

    setScheduleRecords([]);
    setScheduleError(
      error instanceof Error
        ? error.message
        : "Unable to load schedules."
    );
  } finally {
    if (requestId === scheduleRequestIdRef.current) {
      setScheduleLoading(false);
    }
  }
}

async function loadAttendance(batchId = attendanceBatchId, date = attendanceDate) {
    const requestId = ++attendanceRequestId.current;

    if (!batchId) {
      setAttendanceRecords([]);
      setAttendanceLoading(false);
      setAttendanceSummary({
        total: 0,
        totalStudents: 0,
        marked: 0,
        unmarked: 0,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        completionPercentage: 0,
        attendancePercentage: 0,
      });
      return;
    }

    setAttendanceLoading(true);
    setAttendanceError("");
    setAttendanceSuccess("");

    try {
      const params = new URLSearchParams({
        batchId,
      });

      if (date) {
        params.set("date", date);
      }

      const response = await fetch(
        `/api/attendance?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (requestId !== attendanceRequestId.current) return;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load attendance.");
      }

      setAttendanceRecords(data.attendance ?? []);
      setAttendanceSummary(
        data.summary ?? {
          total: 0,
          totalStudents: 0,
          marked: 0,
          unmarked: 0,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          completionPercentage: 0,
          attendancePercentage: 0,
        }
      );
    } catch (error) {
      if (requestId !== attendanceRequestId.current) return;

      console.error("ATTENDANCE LOAD FAILED:", error);
      setAttendanceError(
        error instanceof Error
          ? error.message
          : "Unable to load attendance."
      );
      setAttendanceRecords([]);
      setAttendanceSummary({
        total: 0,
        totalStudents: 0,
        marked: 0,
        unmarked: 0,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        completionPercentage: 0,
        attendancePercentage: 0,
      });
    } finally {
      if (requestId === attendanceRequestId.current) {
        setAttendanceLoading(false);
      }
    }
  }

  async function loadAttendanceHistory(batchId = attendanceBatchId) {
    const requestId = ++attendanceHistoryRequestId.current;

    if (!batchId) {
      setAttendanceHistoryRecords([]);
      setAttendanceHistoryError("");
      setAttendanceHistoryLoading(false);
      return;
    }

    setAttendanceHistoryLoading(true);
    setAttendanceHistoryError("");

    try {
      const params = new URLSearchParams({ batchId });
      const response = await fetch(
        `/api/attendance?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (requestId !== attendanceHistoryRequestId.current) return;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load attendance history.");
      }

      setAttendanceHistoryRecords(data.attendance ?? []);
    } catch (error) {
      if (requestId !== attendanceHistoryRequestId.current) return;

      console.error("ATTENDANCE HISTORY LOAD FAILED:", error);
      setAttendanceHistoryError(
        error instanceof Error
          ? error.message
          : "Unable to load attendance history."
      );
      setAttendanceHistoryRecords([]);
    } finally {
      if (requestId === attendanceHistoryRequestId.current) {
        setAttendanceHistoryLoading(false);
      }
    }
  }

  function exportConnectedStudentsCsv(selectedOnly = false) {
    const exportStudents = selectedOnly
      ? filteredStudents.filter((student) => selectedStudentIds.includes(student.id))
      : filteredStudents;

    if (exportStudents.length === 0) {
      setStudentsError(
        selectedOnly
          ? "Select at least one visible student to export."
          : "There are no connected students matching these filters to export."
      );
      return;
    }

    const csvCell = (value: unknown) => {
      let text = String(value ?? "");
      if (/^[\s]*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = [
      ["Name", "Email", "Phone", "Class", "School", "Status", "Joined Date"],
      ...exportStudents.map((student) => [
        student.name,
        student.email,
        student.phone ?? "",
        student.profile?.className ?? "",
        student.profile?.school ?? "",
        student.status,
        student.joinedAt ?? "",
      ]),
    ];

    const csv = "\uFEFF" + rows
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedOnly
      ? "selected-connected-students.csv"
      : "connected-students.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStudentsError("");
  }

  function exportAttendanceCsv() {
    if (attendanceRecords.length === 0) {
      setAttendanceError("There are no attendance records to export.");
      return;
    }

    const csvCell = (value: unknown) => {
      let text = String(value ?? "");
      if (/^[\s]*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = [
      ["Date", "Student Name", "Student Email", "Status", "Membership Status", "Note"],
      ...attendanceRecords.map((record) => [
        attendanceDate || record.attendanceDate.slice(0, 10),
        record.studentName,
        record.studentEmail,
        record.status,
        record.membershipStatus,
        record.note ?? "",
      ]),
    ];

    const csv = "\uFEFF" + rows
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${attendanceDate || "all"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setAttendanceError("");
    setAttendanceSuccess(
      `Exported ${attendanceRecords.length} attendance records to CSV.`
    );
  }

  async function loadTutors(searchTerm = tutorSearch) {
    setTutorsLoading(true);
    setTutorsError("");
    setTutorsSearched(true);

    try {
      const params = new URLSearchParams();
      const trimmedSearch = searchTerm.trim();

      if (trimmedSearch) {
        params.set("search", trimmedSearch);
      }

      const query = params.toString();
      const response = await fetch(
        query ? `/api/tutors?${query}` : "/api/tutors",
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load tutors.");
      }

      setPublicTutors(data.tutors ?? []);
    } catch (error) {
      console.error("TUTOR DIRECTORY LOAD FAILED:", error);
      setTutorsError(
        error instanceof Error
          ? error.message
          : "Unable to load tutors."
      );
      setPublicTutors([]);
    } finally {
      setTutorsLoading(false);
    }
  }

  async function loadConnectionRequests() {
    setConnectionsLoading(true);
    setConnectionsError("");

    try {
      const response = await fetch("/api/connections", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load connection requests.");
      }

      setConnectionRequests(
        Array.isArray(data.requests) ? data.requests : []
      );
    } catch (error) {
      console.error("CONNECTION REQUEST LOAD FAILED:", error);
      setConnectionsError(
        error instanceof Error
          ? error.message
          : "Unable to load connection requests."
      );
    } finally {
      setConnectionsLoading(false);
    }
  }

  async function loadMessageContacts() {
    const requestId = ++messageContactsRequestRef.current;

    setMessagesLoading(true);
    setMessagesError("");
    setMessageContactsError("");

    try {
      const response = await fetch("/api/messages", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = await response.json();

      if (requestId !== messageContactsRequestRef.current) return;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load message contacts.");
      }

      const contacts: MessageContact[] = Array.isArray(data.contacts)
        ? data.contacts
        : [];

      setMessageContacts(contacts);

      setSelectedMessageContact((current) => {
        if (!current) return null;

        const refreshedContact = contacts.find(
          (contact) => contact.id === current.id
        );

        if (!refreshedContact) {
          conversationRequestRef.current += 1;
          setMessages([]);
          setConversationLoading(false);
        }

        return refreshedContact ?? null;
      });
    } catch (error) {
      if (requestId !== messageContactsRequestRef.current) return;

      console.error("MESSAGE CONTACT LOAD FAILED:", error);
      setMessageContactsError(
        error instanceof Error ? error.message : "Unable to load message contacts."
      );
      setMessagesError(
        error instanceof Error ? error.message : "Unable to load messages."
      );
    } finally {
      if (requestId === messageContactsRequestRef.current) {
        setMessagesLoading(false);
      }
    }
  }

  async function loadConversation(contactId: string) {
    const requestId = ++conversationRequestRef.current;

    setConversationLoading(true);
    setMessagesError("");
    setMessageSuccess("");

    try {
      const response = await fetch(
        `/api/messages?withUserId=${encodeURIComponent(contactId)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );
      const data = await response.json();

      if (
        requestId !== conversationRequestRef.current ||
        !response.ok ||
        !data.success
      ) {
        if (requestId !== conversationRequestRef.current) return;
        throw new Error(data.error || "Unable to load conversation.");
      }

      setMessages(
        Array.isArray(data.messages) ? data.messages : []
      );

      const conversationWith = data.conversationWith;
      if (conversationWith?.id === contactId) {
        setSelectedMessageContact((previous) => {
          if (previous?.id !== contactId) return previous;

          const contact = messageContacts.find(
            (item) => item.id === conversationWith.id
          );

          return contact ?? {
            id: conversationWith.id,
            name: conversationWith.name,
            role: conversationWith.role,
            lastMessage: previous?.lastMessage ?? null,
          };
        });
      }
    } catch (error) {
      if (requestId !== conversationRequestRef.current) return;

      console.error("CONVERSATION LOAD FAILED:", error);
      setMessagesError(
        error instanceof Error ? error.message : "Unable to load conversation."
      );
    } finally {
      if (requestId === conversationRequestRef.current) {
        setConversationLoading(false);
      }
    }
  }

  async function sendMessage() {
    const recipientId = selectedMessageContact?.id;
    const body = messageDraft.trim();

    if (!recipientId) {
      setMessagesError("Select a tutor or student first.");
      return;
    }

    if (!body) {
      setMessagesError("Write a message before sending.");
      return;
    }

    if (body.length > 2000) {
      setMessagesError("Message cannot exceed 2000 characters.");
      return;
    }

    setMessageSending(true);
    setMessagesError("");
    setMessageSuccess("");

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId, body }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to send message.");
      }

      setMessageDraft("");
      await loadConversation(recipientId);
      await loadMessageContacts();
      setMessageSuccess("Message sent.");
    } catch (error) {
      console.error("MESSAGE SEND FAILED:", error);
      setMessagesError(
        error instanceof Error ? error.message : "Unable to send message."
      );
    } finally {
      setMessageSending(false);
    }
  }

  async function sendConnectionRequest(targetUserId: string) {
    setConnectionActionId(targetUserId);
    setConnectionActionError("");
    setConnectionActionSuccess("");

    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to send connection request.");
      }

      setConnectionActionSuccess(data.message || "Connection request updated.");
      await Promise.all([
        loadConnectionRequests(),
        loadTutors(tutorSearch),
      ]);
    } catch (error) {
      console.error("CONNECTION REQUEST SEND FAILED:", error);
      setConnectionActionError(
        error instanceof Error
          ? error.message
          : "Unable to send connection request."
      );
    } finally {
      setConnectionActionId("");
    }
  }

  async function updateConnectionRequest(
    requestId: string,
    action: "ACCEPT" | "REJECT" | "CANCEL"
  ) {
    setConnectionActionId(requestId);
    setConnectionActionError("");
    setConnectionActionSuccess("");

    try {
      const response = await fetch(
        `/api/connections/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to update connection request.");
      }

      setConnectionActionSuccess(data.message || "Connection request updated.");
      await Promise.all([
        loadConnectionRequests(),
        loadTutors(tutorSearch),
        user.role === "TUTOR"
          ? Promise.all([searchStudents(), loadStudents()])
          : Promise.resolve(),
      ]);
    } catch (error) {
      console.error("CONNECTION REQUEST UPDATE FAILED:", error);
      setConnectionActionError(
        error instanceof Error
          ? error.message
          : "Unable to update connection request."
      );
    } finally {
      setConnectionActionId("");
    }
  }

  async function loadStudentClasses() {
    await Promise.resolve();
    const requestId = ++studentClassesRequestId.current;
    setStudentClassesLoading(true);
    setStudentClassesError("");

    try {
      const response = await fetch("/api/student/classes", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (requestId !== studentClassesRequestId.current) return;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load your classes.");
      }

      const loadedClasses: StudentClass[] = data.classes ?? [];
      setStudentClasses(loadedClasses);

      if (active === "Assignments" && !assignmentBatchId) {
        const firstActiveClass = loadedClasses.find(
          (item) => item.enrollmentStatus === "ACTIVE"
        );
        if (firstActiveClass) {
          setAssignmentBatchId(firstActiveClass.id);
        }
      }

    } catch (error) {
      if (requestId !== studentClassesRequestId.current) return;

      console.error("STUDENT CLASSES LOAD FAILED:", error);
      setStudentClassesError(
        error instanceof Error
          ? error.message
          : "Unable to load your classes."
      );
      setStudentClasses([]);
    } finally {
      if (requestId === studentClassesRequestId.current) {
        setStudentClassesLoading(false);
      }
    }
  }

  async function loadStudentStudyMaterials() {
    const requestId = ++studentStudyMaterialsRequestId.current;
    setStudentStudyMaterialsLoading(true);
    setStudentStudyMaterialsError("");

    try {
      const classesResponse = await fetch("/api/student/classes", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const classesData = await classesResponse.json();

      if (!classesResponse.ok || !classesData.success) {
        throw new Error(classesData.error || "Unable to load your classes.");
      }

      const activeClasses: StudentClass[] = (classesData.classes ?? []).filter(
        (item: StudentClass) => item.enrollmentStatus === "ACTIVE"
      );

      const assignmentGroups = await Promise.all(
        activeClasses.map(async (classItem) => {
          const response = await fetch(
            `/api/assignments?batchId=${encodeURIComponent(classItem.id)}`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
            }
          );
          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.error || `Unable to load assignments for ${classItem.name}.`);
          }

          return (data.assignments ?? []).map((assignment: AssignmentRecord) => ({
            assignment,
            classItem,
          }));
        })
      );

      const publishedAssignments = assignmentGroups.flat();

      const materialGroups = await Promise.all(
        publishedAssignments.map(async ({ assignment, classItem }) => {
          const response = await fetch(
            `/api/assignments/${encodeURIComponent(assignment.id)}/materials`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
            }
          );
          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.error || `Unable to load materials for ${assignment.title}.`);
          }

          return (Array.isArray(data.materials) ? data.materials : []).map(
            (material: AssignmentMaterialRecord) => ({
              ...material,
              assignmentId: assignment.id,
              assignmentTitle: assignment.title,
              batchId: classItem.id,
              className: classItem.name,
            })
          );
        })
      );

      if (requestId !== studentStudyMaterialsRequestId.current) return;

      setStudentStudyMaterials(
        materialGroups.flat().sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    } catch (error) {
      if (requestId !== studentStudyMaterialsRequestId.current) return;

      console.error("STUDENT STUDY MATERIALS LOAD FAILED:", error);
      setStudentStudyMaterialsError(
        error instanceof Error ? error.message : "Unable to load study materials."
      );
      setStudentStudyMaterials([]);
    } finally {
      if (requestId === studentStudyMaterialsRequestId.current) {
        setStudentStudyMaterialsLoading(false);
      }
    }
  }

  async function loadStudentAttendance() {
    const requestId = ++studentAttendanceRequestId.current;
    setStudentAttendanceLoading(true);
    setStudentAttendanceError("");

    try {
      const response = await fetch("/api/student/attendance", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = (await response.json()) as StudentAttendanceResponse;

      if (requestId !== studentAttendanceRequestId.current) return;

      if (!response.ok || !data.success) {
        throw new Error(
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to load your attendance."
        );
      }

      setStudentAttendance(
        Array.isArray(data.attendance) ? data.attendance : []
      );
    } catch (error) {
      if (requestId !== studentAttendanceRequestId.current) return;

      console.error("STUDENT ATTENDANCE LOAD FAILED:", error);
      setStudentAttendanceError(
        error instanceof Error
          ? error.message
          : "Unable to load your attendance."
      );
      setStudentAttendance([]);
    } finally {
      if (requestId === studentAttendanceRequestId.current) {
        setStudentAttendanceLoading(false);
      }
    }
  }

  async function loadProfile() {
    setProfileLoading(true);
    setProfileError("");

    try {
      const response = await fetch("/api/profile", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = (await response.json()) as ProfileResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load profile.");
      }

      setUser(data.user);
      setProfile(data.profile);
      setPhone(data.user.phone || "");

      if (data.role === "TUTOR" && data.profile) {
        const tutor = data.profile as TutorProfile;
        setBio(tutor.bio || "");
        setSubjects(tutor.subjects || "");
        setQualification(tutor.qualification || "");
        setTeachingLanguage(tutor.teachingLanguage || "");
        setExperienceYears(
          tutor.experienceYears === null ||
          tutor.experienceYears === undefined
            ? ""
            : String(tutor.experienceYears)
        );
      }

      if (data.role === "STUDENT" && data.profile) {
        const student = data.profile as StudentProfile;
        setClassName(student.className || "");
        setSchool(student.school || "");
      }
    } catch (error) {
      console.error("PROFILE LOAD FAILED:", error);
      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to load profile data."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialProfile() {
      setProfileLoading(true);
      setProfileError("");

      try {
        const response = await fetch("/api/profile", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = (await response.json()) as ProfileResponse;

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Unable to load profile.");
        }

        if (cancelled) return;

        setUser(data.user);
        setProfile(data.profile);
        setPhone(data.user.phone || "");

        if (data.role === "TUTOR" && data.profile) {
          const tutor = data.profile as TutorProfile;
          setBio(tutor.bio || "");
          setSubjects(tutor.subjects || "");
        setQualification(tutor.qualification || "");
        setTeachingLanguage(tutor.teachingLanguage || "");
          setExperienceYears(
            tutor.experienceYears === null ||
            tutor.experienceYears === undefined
              ? ""
              : String(tutor.experienceYears)
          );
        }

        if (data.role === "STUDENT" && data.profile) {
          const student = data.profile as StudentProfile;
          setClassName(student.className || "");
          setSchool(student.school || "");
        }
      } catch (error) {
        console.error("PROFILE LOAD FAILED:", error);

        if (!cancelled) {
          setProfileError(
            error instanceof Error
              ? error.message
              : "Unable to load profile data."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    loadInitialProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  async function loadAchievements() {
    if (user.role !== "TUTOR") return;

    setAchievementsLoading(true);
    setAchievementError("");

    try {
      const response = await fetch("/api/tutor/achievements", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = (await response.json()) as {
        success?: boolean;
        error?: string;
        achievements?: ManagedAchievement[];
      };

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load achievements.");
      }

      setAchievements(data.achievements ?? []);
    } catch (error) {
      console.error("ACHIEVEMENTS LOAD FAILED:", error);
      setAchievementError(
        error instanceof Error
          ? error.message
          : "Unable to load achievements."
      );
    } finally {
      setAchievementsLoading(false);
    }
  }


  const loadActiveSectionData = useEffectEvent(() => {
    if (
      active === "Messages" &&
      (user.role === "TUTOR" || user.role === "STUDENT")
    ) {
      void loadMessageContacts();
    }

    if (active === "Dashboard" && user.role === "TUTOR") {
      void loadAchievements();
      void loadStudents();
    }

    if (
      (active === "Dashboard" ||
        active === "Classes" ||
        active === "Assignments") &&
      user.role === "STUDENT"
    ) {
      void loadStudentClasses();
    }

    if (active === "Study Materials" && user.role === "STUDENT") {
      void loadStudentStudyMaterials();
    }

    if (active === "Attendance" && user.role === "STUDENT") {
      void loadStudentAttendance();
    }

    if (active === "Find Tutors" && user.role === "STUDENT") {
      void loadTutors();
      void loadConnectionRequests();
    }

    if (active === "Students" && user.role === "TUTOR") {
      void loadConnectionRequests();
    }

    if (
      (
        active === "Dashboard" ||
        active === "Batches" ||
        active === "Attendance" ||
        active === "Assignments" ||
        active === "Schedule" ||
        active === "Fees"
      ) &&
      user.role === "TUTOR"
    ) {
      void loadBatches();
    }

    if (active === "Attendance" && user.role === "TUTOR" && attendanceBatchId) {
      void loadAttendanceStudents(attendanceBatchId);
      void loadAttendance(attendanceBatchId, attendanceDate);
      void loadAttendanceHistory(attendanceBatchId);
    }

    if (active === "Assignments" && assignmentBatchId) {
      void loadAssignments(assignmentBatchId);
    }

    if (
      active === "Schedule" &&
      user.role === "TUTOR" &&
      scheduleBatchId
    ) {
      void loadSchedules(scheduleBatchId);
    }

    if (
      active === "Fees" &&
      user.role === "TUTOR" &&
      feeBatchId
    ) {
      void loadFeePlans(feeBatchId);
      void loadFeeStudents(feeBatchId);
      void loadFeePayments(feeBatchId);
    }
  });

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (!cancelled) {
        loadActiveSectionData();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    active,
    user.role,
    attendanceBatchId,
    attendanceDate,
    scheduleBatchId,
    feeBatchId,
    assignmentBatchId,
  ]);






  function resetAchievementForm() {
    setEditingAchievementId(null);
    setAchievementCategory("QUALIFICATION_AWARD");
    setAchievementTitle("");
    setAchievementInstitution("");
    setAchievementExamName("");
    setAchievementYear("");
    setAchievementResult("");
    setAchievementDescription("");
    setAchievementIsPublic(false);
    setAchievementStudentConsent(false);
    setAchievementError("");
  }

  function beginEditAchievement(item: ManagedAchievement) {
    setEditingAchievementId(item.id);
    setAchievementCategory(item.category);
    setAchievementTitle(item.title);
    setAchievementInstitution(item.institution ?? "");
    setAchievementExamName(item.examName ?? "");
    setAchievementYear(item.year == null ? "" : String(item.year));
    setAchievementResult(item.result ?? "");
    setAchievementDescription(item.description ?? "");
    setAchievementIsPublic(item.isPublic);
    setAchievementStudentConsent(item.studentConsentGranted);
    setAchievementError("");
    setAchievementMessage("");
  }

  async function handleSaveAchievement(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setAchievementError("");
    setAchievementMessage("");

    if (!achievementTitle.trim()) {
      setAchievementError("Please enter an achievement title.");
      return;
    }

    if (
      achievementCategory === "STUDENT_SUCCESS" &&
      achievementIsPublic &&
      !achievementStudentConsent
    ) {
      setAchievementError(
        "Student consent is required before publishing a student success story."
      );
      return;
    }

    const parsedYear = achievementYear.trim()
      ? Number(achievementYear)
      : null;

    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) ||
        parsedYear < 1900 ||
        parsedYear > new Date().getFullYear() + 1)
    ) {
      setAchievementError("Please enter a valid achievement year.");
      return;
    }

    const payload = {
      category: achievementCategory,
      title: achievementTitle.trim(),
      institution: achievementInstitution.trim() || null,
      examName: achievementExamName.trim() || null,
      year: parsedYear,
      result: achievementResult.trim() || null,
      description: achievementDescription.trim() || null,
      isPublic: achievementIsPublic,
      studentConsentGranted:
        achievementCategory === "STUDENT_SUCCESS"
          ? achievementStudentConsent
          : false,
    };

    setAchievementSaving(true);

    try {
      const editingId = editingAchievementId;
      const response = await fetch(
        editingId
          ? `/api/tutor/achievements?id=${encodeURIComponent(editingId)}`
          : "/api/tutor/achievements",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save achievement.");
      }

      setAchievementMessage(data.message || "Achievement saved.");
      resetAchievementForm();
      await loadAchievements();
    } catch (error) {
      setAchievementError(
        error instanceof Error ? error.message : "Unable to save achievement."
      );
    } finally {
      setAchievementSaving(false);
    }
  }

  async function handleCertificateUpload(id: string, file: File) {
    setCertificateError("");
    setCertificateMessage("");
    setCertificateLinks((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setCertificateError("Choose a PDF, JPG, PNG or WebP certificate.");
      return;
    }

    if (file.size < 1 || file.size > 10 * 1024 * 1024) {
      setCertificateError("Certificate must be smaller than 10 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("achievementId", id);
    formData.append("file", file);

    setCertificateBusyId(id);

    try {
      const response = await fetch("/api/tutor/achievement-certificate", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Certificate upload failed.");
      }

      setCertificateMessage(data.message || "Certificate uploaded securely.");
      await loadAchievements();
    } catch (error) {
      setCertificateError(
        error instanceof Error ? error.message : "Certificate upload failed."
      );
    } finally {
      setCertificateBusyId(null);
    }
  }

  async function handleCertificateAccess(id: string) {
    setCertificateError("");
    setCertificateMessage("");

    try {
      const response = await fetch(
        `/api/tutor/achievement-certificate/access?achievementId=${encodeURIComponent(id)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = (await response.json()) as {
        success?: boolean;
        signedUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.success || !data.signedUrl) {
        throw new Error(data.error || "Unable to create a secure download link.");
      }

      setCertificateLinks((current) => ({
        ...current,
        [id]: data.signedUrl!,
      }));
    } catch (error) {
      setCertificateError(
        error instanceof Error
          ? error.message
          : "Unable to create a secure download link."
      );
    }
  }

  async function handleArchiveAchievement(id: string, restore = false) {
    const confirmed = window.confirm(
      restore
        ? "Restore this achievement to your active achievements?"
        : "Archive this achievement? It will be hidden from your public profile and can be restored later."
    );
    if (!confirmed) return;

    setAchievementError("");
    setAchievementMessage("");
    setAchievementSaving(true);

    try {
      const url = `/api/tutor/achievements?id=${encodeURIComponent(id)}${restore ? "&restore=true" : ""}`;
      const response = await fetch(url, {
        method: "DELETE",
        credentials: "include",
      });

      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || (restore ? "Unable to restore achievement." : "Unable to archive achievement.")
        );
      }

      if (!restore && editingAchievementId === id) {
        resetAchievementForm();
      }

      setAchievementMessage(
        data.message || (restore ? "Achievement restored successfully." : "Achievement archived successfully.")
      );
      await loadAchievements();
    } catch (error) {
      setAchievementError(
        error instanceof Error
          ? error.message
          : restore
            ? "Unable to restore achievement."
            : "Unable to archive achievement."
      );
    } finally {
      setAchievementSaving(false);
    }
  }

  function openProfileEditor() {
    setProfileSaveError("");
    setProfileSaveSuccess("");

    setPhone(user.phone || "");

    if (user.role === "TUTOR") {
      const tutor = profile as TutorProfile | null;
      setBio(tutor?.bio || "");
      setSubjects(tutor?.subjects || "");
      setQualification(tutor?.qualification || "");
      setTeachingLanguage(tutor?.teachingLanguage || "");
      setExperienceYears(
        tutor?.experienceYears === null ||
        tutor?.experienceYears === undefined
          ? ""
          : String(tutor.experienceYears)
      );
    }

    if (user.role === "STUDENT") {
      const student = profile as StudentProfile | null;
      setClassName(student?.className || "");
      setSchool(student?.school || "");
    }

    setEditingProfile(true);
  }

  function closeProfileEditor() {
    if (savingProfile) return;

    setEditingProfile(false);
    setProfileSaveError("");
  }

  async function handleSaveProfile() {
    if (savingProfile) return;

    setSavingProfile(true);
    setProfileSaveError("");
    setProfileSaveSuccess("");

    try {
      let body: Record<string, unknown>;

      if (user.role === "TUTOR") {
        const trimmedExperience = experienceYears.trim();

        let parsedExperience: number | null = null;

        if (trimmedExperience !== "") {
          const parsed = Number(trimmedExperience);

          if (!Number.isInteger(parsed) || parsed < 0 || parsed > 80) {
            setProfileSaveError(
              "Experience must be a whole number between 0 and 80."
            );
            return;
          }

          parsedExperience = parsed;
        }

        body = {
          bio: bio.trim() || null,
          subjects: subjects.trim() || null,
          experienceYears: parsedExperience,
          qualification: qualification.trim() || null,
          teachingLanguage: teachingLanguage.trim() || null,
        };
      } else if (user.role === "STUDENT") {
        body = {
          className: className.trim() || null,
          school: school.trim() || null,
        };
      } else {
        setProfileSaveError(
          "Parent profile editing is not available yet."
        );
        return;
      }

      const response = await fetch("/api/profile", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = (await response.json()) as ProfileResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to update profile.");
      }

      if (user.role === "TUTOR") {
        const updatedProfile = data.profile as TutorProfile;

        setProfile(updatedProfile);
      }

      if (user.role === "STUDENT") {
        const updatedProfile = data.profile as StudentProfile;

        setProfile(updatedProfile);
      }

      setProfileSaveSuccess("Profile updated successfully.");
      setEditingProfile(false);

      await loadProfile();router.refresh();
    } catch (error) {
      console.error("PROFILE SAVE FAILED:", error);

      setProfileSaveError(
        error instanceof Error
          ? error.message
          : "Unable to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("LOGOUT REQUEST FAILED:", error);
      setLoggingOut(false);
    }
  }


  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const roleLabel = roleLabels[user.role];
  const menuItems = menuItemsByRole[user.role];

  const tutorProfile =
    user.role === "TUTOR" ? (profile as TutorProfile | null) : null;

  const studentProfile =
    user.role === "STUDENT" ? (profile as StudentProfile | null) : null;


  const filteredBatches = batches.filter((batch) => {
    const query = batchSearch.trim().toLowerCase();
    const text = [
      batch.name, batch.subject, batch.className,
      batch.schedule, batch.description, batch.mode, batch.status,
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesSearch = !query || text.includes(query);
    const matchesStatus =
      batchStatusFilter === "ALL" ||
      (batchStatusFilter === "ACTIVE" && batch.status !== "ARCHIVED") ||
      (batchStatusFilter === "ARCHIVED" && batch.status === "ARCHIVED");
    const matchesSubject =
      batchSubjectFilter === "ALL" ||
      (batch.subject || "").trim().toLowerCase() === batchSubjectFilter;

    return matchesSearch && matchesStatus && matchesSubject;
  });

  const [connectedStudentSearch, setConnectedStudentSearch] = useState("");
  const [connectedStudentStatus, setConnectedStudentStatus] = useState("ALL");
  const [connectedStudentClass, setConnectedStudentClass] = useState("ALL");
  const [selectedStudentDetails, setSelectedStudentDetails] = useState<ManagedStudent | null>(null);


  const connectedStudentClassOptions = Array.from(
    new Set(
      students
        .map((student) => student.profile?.className?.trim())
        .filter((className): className is string => Boolean(className))
    )
  ).sort((a, b) => a.localeCompare(b));

  const filteredStudents = students.filter((student) => {
    const query = connectedStudentSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      [student.name, student.email, student.phone || "", student.profile?.school || "", student.profile?.className || ""]
        .some((value) => value.toLowerCase().includes(query));
    const matchesStatus =
      connectedStudentStatus === "ALL" ||
      student.status.toUpperCase() === connectedStudentStatus;
    const matchesClass =
      connectedStudentClass === "ALL" ||
      student.profile?.className?.trim() === connectedStudentClass;

    return matchesSearch && matchesStatus && matchesClass;
  });

  return (
    <main className={`progoti-dashboard progoti-dashboard--${user.role.toLowerCase()} min-h-screen bg-slate-50 text-slate-900`}>
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
          <div className="border-b border-slate-200 px-6 py-6">
            <p className="text-xl font-black tracking-tight progoti-role-text">
              <span className="text-slate-900">Progoti</span>
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Smart tuition management
            </p>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {menuItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActive(item.label)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  active === item.label
                    ? "progoti-nav-active"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="w-6 text-center">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="border-t border-slate-200 p-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                CURRENT ACCOUNT
              </p>

              <p className="mt-2 font-bold">{user.name}</p>

              <p className="text-xs text-slate-500">{roleLabel}</p>

              <p className="mt-2 truncate text-xs text-slate-400">
                {user.email}
              </p>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider progoti-role-text">
                {roleLabel} Dashboard
              </p>

              <h1 className="mt-1 text-xl font-bold md:text-2xl">
                {active === "Dashboard"
                  ? user.role === "TUTOR"
                    ? "Teaching overview"
                    : user.role === "STUDENT"
                      ? "Learning overview"
                      : "Family overview"
                  : active}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled
                aria-label="Notifications coming soon"
                title="Notifications will be available in a future update."
                className="hidden cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-400 opacity-80 md:block"
              >
                🔔 Notifications
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wide">
                  Soon
                </span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-full progoti-role-avatar font-bold text-white">
                {initials || "U"}
              </div>
            </div>
          </header>

          <nav
            aria-label="Mobile dashboard navigation"
            className="grid grid-cols-4 gap-2 border-b border-slate-200 bg-white p-3 md:hidden"
          >
            {menuItems.map((item) => (
              <button
                key={`mobile-${item.label}`}
                type="button"
                onClick={() => setActive(item.label)}
                aria-current={active === item.label ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-semibold transition ${
                  active === item.label
                    ? "progoti-nav-active"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>

          {active === "Dashboard" && (
          <div className="p-5 md:p-8">
            {user.role === "TUTOR" && (
              <section className="mb-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                      TEACHER WORKSPACE
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                      Your teaching, at a glance
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Here is an overview of your teaching activity.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {studentsLoading || batchesLoading
                      ? "Updating your workspace..."
                      : "Workspace overview"}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm font-medium text-slate-500">Connected students</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                      {studentsLoading ? "—" : students.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Students connected to your account
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm font-medium text-slate-500">Active batches</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                      {batchesLoading
                        ? "—"
                        : batches.filter((batch) => batch.status === "ACTIVE").length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Batches currently marked active
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm font-medium text-slate-500">Total batches</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                      {batchesLoading ? "—" : batches.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      All batches in your account
                    </p>
                  </div>
                </div>

                {(studentsError || batchesError) && (
                  <p className="mt-3 text-sm text-red-600" role="status">
                    {studentsError || batchesError}
                  </p>
                )}

                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Quick actions
                  </h3>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActive("Students")}
                      className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      View students
                    </button>
                    <button
                      type="button"
                      onClick={() => setActive("Batches")}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      Manage batches
                    </button>
                    <button
                      type="button"
                      onClick={() => setActive("Assignments")}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      Assignments
                    </button>
                  </div>
                </div>
              </section>
            )}

            {user.role === "STUDENT" && (
              <section className="space-y-6">
                <div className="rounded-2xl border border-blue-100 bg-white p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                    YOUR LEARNING SPACE
                  </p>
                  <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                        Welcome back, {user.name.split(" ")[0]}.
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                        Your classes, tutors and assignments—all in one place.
                      </p>
                    </div>
                    <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                      Student account
                    </span>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-blue-50/70 p-4">
                      <p className="text-sm font-medium text-slate-600">Active classes</p>
                      <p className="mt-2 text-3xl font-bold tracking-tight text-blue-800">
                        {studentClassesLoading ? "—" : studentClasses.filter((item) => item.enrollmentStatus === "ACTIVE").length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-sm font-medium text-slate-600">Total enrolled classes</p>
                      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {studentClassesLoading ? "—" : studentClasses.length}
                      </p>
                    </div>
                  </div>

                  {studentClassesError && (
                    <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      <p>{studentClassesError}</p>
                      <button
                        type="button"
                        onClick={() => void loadStudentClasses()}
                        className="mt-2 font-semibold underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActive("Classes")}
                      className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      View my classes
                    </button>
                    <button
                      type="button"
                      onClick={() => setActive("Assignments")}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View assignments
                    </button>
                    <button
                      type="button"
                      onClick={() => setActive("Find Tutors")}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Find a tutor
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Your classes</h3>
                      <p className="mt-1 text-sm text-slate-500">Classes linked to your student account.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActive("Classes")}
                      className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                    >
                      See all
                    </button>
                  </div>

                  {studentClassesLoading ? (
                    <p role="status" className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                      Loading your classes...
                    </p>
                  ) : studentClassesError ? (
                    <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                      Class information is temporarily unavailable.
                    </p>
                  ) : studentClasses.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6">
                      <h4 className="font-semibold text-slate-800">No classes linked yet</h4>
                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        When a tutor adds you to a class, it will appear here.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActive("Find Tutors")}
                        className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
                      >
                        Explore tutors
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 divide-y divide-slate-100">
                      {studentClasses.slice(0, 3).map((item) => (
                        <div key={item.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{item.name}</p>
                            <p className="mt-1 text-sm text-slate-500">
                              {item.subject || "Tuition class"} · Tutor: {item.tutor.name}
                            </p>
                          </div>
                          <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                            item.enrollmentStatus === "ACTIVE"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-100 text-slate-600"
                          }`}>
                            {item.enrollmentStatus === "ACTIVE" ? "Active" : item.enrollmentStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {user.role === "PARENT" && (
              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                      ACCOUNT CONNECTED
                    </p>
                    <h2 className="mt-3 text-2xl font-black">
                      Your Progoti workspace is ready.
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                      You are signed in as a {roleLabel.toLowerCase()}. Your account identity and profile are connected.
                    </p>
                  </div>
                  <span className="inline-flex w-fit rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                    {profileLoading ? "Loading profile" : "Profile connected"}
                  </span>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">NAME</p>
                    <p className="mt-1 font-bold">{user.name}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">ROLE</p>
                    <p className="mt-1 font-bold">{roleLabel}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">ACCOUNT</p>
                    <p className="mt-1 truncate font-bold">{user.email}</p>
                  </div>
                </div>
              </section>
            )}

            {user.role !== "STUDENT" && (
            <div className="mt-6">
              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">My Profile</h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Live profile information from the database
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {roleLabel}
                    </span>

                    {user.role !== "PARENT" && (
                      <button
                        type="button"
                        onClick={openProfileEditor}
                        disabled={profileLoading}
                        className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Edit Profile
                      </button>
                    )}
                  </div>
                </div>

                {profileSaveSuccess && (
                  <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                    {profileSaveSuccess}
                  </div>
                )}

                {profileLoading && (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">
                      Loading profile data...
                    </p>
                  </div>
                )}

                {!profileLoading && profileError && (
                  <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5">
                    <p className="text-sm font-medium text-red-700">
                      {profileError}
                    </p>
                  </div>
                )}

                {!profileLoading && !profileError && user.role === "TUTOR" && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 p-4 sm:col-span-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Bio
                      </p>

                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {tutorProfile?.bio || "No bio added yet."}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Subjects
                      </p>

                      <p className="mt-2 font-semibold text-slate-800">
                        {tutorProfile?.subjects || "Not added"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Experience
                      </p>

                      <p className="mt-2 font-semibold text-slate-800">
                        {tutorProfile?.experienceYears !== null &&
                        tutorProfile?.experienceYears !== undefined
                          ? `${tutorProfile.experienceYears} years`
                          : "Not added"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Phone
                      </p>

                      <p className="mt-2 font-semibold text-slate-800">
                        {user.phone || "Not added"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Qualification
                      </p>
                      <p className="mt-2 font-semibold text-slate-800">
                        {tutorProfile?.qualification || "Not added"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Teaching Language
                      </p>
                      <p className="mt-2 font-semibold text-slate-800">
                        {tutorProfile?.teachingLanguage || "Not added"}
                      </p>
                    </div>
                  </div>
                )}

                {!profileLoading &&
                  !profileError &&
                  user.role === "PARENT" && (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
                      <p className="font-semibold text-slate-800">
                        Parent profile is connected.
                      </p>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        Child linking and parent monitoring workflows will be
                        connected in the next platform phase.
                      </p>
                    </div>
                  )}
              </section>


            </div>
            )}

            {user.role === "TUTOR" && (
              <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                      ACHIEVEMENT SHOWCASE MANAGEMENT
                    </p>
                    <h2 className="mt-2 text-2xl font-black text-slate-900">
                      My Achievements
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Add qualifications, exam results and student success stories.
                      Public profiles show only verified achievements approved for publication.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadAchievements()}
                    disabled={achievementsLoading}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {achievementsLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>

                {achievementError && (
                  <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {achievementError}
                  </div>
                )}
                {achievementMessage && (
                  <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {achievementMessage}
                  </div>
                )}

                <form onSubmit={handleSaveAchievement} className="mt-6 space-y-4 rounded-2xl border border-slate-200 p-4">
                  <h3 className="font-bold text-slate-900">
                    {editingAchievementId ? "Edit achievement" : "Add an achievement"}
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold text-slate-700">
                      Achievement category
                      <select
                        value={achievementCategory}
                        onChange={(event) => {
                          const value = event.target.value as ManagedAchievement["category"];
                          setAchievementCategory(value);
                          if (value !== "STUDENT_SUCCESS") {
                            setAchievementStudentConsent(false);
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5"
                        required
                      >
                        <option value="QUALIFICATION_AWARD">Academic qualification / award</option>
                        <option value="COMPETITIVE_EXAM">Competitive exam achievement</option>
                        <option value="STUDENT_SUCCESS">Student success story</option>
                      </select>
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Title
                      <input
                        value={achievementTitle}
                        onChange={(event) => setAchievementTitle(event.target.value)}
                        maxLength={160}
                        required
                        placeholder="e.g. B.Sc. Mathematics"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Institution
                      <input
                        value={achievementInstitution}
                        onChange={(event) => setAchievementInstitution(event.target.value)}
                        maxLength={200}
                        placeholder="School, college or awarding body"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Exam name (if applicable)
                      <input
                        value={achievementExamName}
                        onChange={(event) => setAchievementExamName(event.target.value)}
                        maxLength={160}
                        placeholder="e.g. NEET, JEE"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Year
                      <input
                        type="number"
                        value={achievementYear}
                        onChange={(event) => setAchievementYear(event.target.value)}
                        min={1900}
                        max={new Date().getFullYear() + 1}
                        placeholder="e.g. 2026"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Result / rank
                      <input
                        value={achievementResult}
                        onChange={(event) => setAchievementResult(event.target.value)}
                        maxLength={200}
                        placeholder="Score, rank or award"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                      Description
                      <textarea
                        value={achievementDescription}
                        onChange={(event) => setAchievementDescription(event.target.value)}
                        maxLength={2000}
                        rows={3}
                        placeholder="Add relevant details"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"
                      />
                    </label>
                  </div>

                  {achievementCategory === "STUDENT_SUCCESS" && (
                    <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={achievementStudentConsent}
                        onChange={(event) => setAchievementStudentConsent(event.target.checked)}
                        className="mt-1"
                      />
                      <span>
                        I confirm that I have permission to publish this student success story.
                        Consent must be obtained before making identifiable student information public.
                      </span>
                    </label>
                  )}

                  <label className="flex items-start gap-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={achievementIsPublic}
                      onChange={(event) => setAchievementIsPublic(event.target.checked)}
                      className="mt-1"
                    />
                    <span>Request publication on my public tutor profile after verification.</span>
                  </label>

                  <p className="text-xs leading-5 text-slate-500">
                    New achievements remain pending review. Saving or editing cannot change verification status.
                    Upload supporting evidence from each submitted achievement card. Student consent is not independently verified by this app.
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={achievementSaving}
                      className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {achievementSaving ? "Saving..." : editingAchievementId ? "Save changes" : "Submit achievement"}
                    </button>
                    {editingAchievementId && (
                      <button
                        type="button"
                        onClick={resetAchievementForm}
                        disabled={achievementSaving}
                        className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>
                </form>

                <div className="mt-6 space-y-3">
                  <h3 className="font-bold text-slate-900">Submitted achievements</h3>

                  {certificateError && (
                    <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                      {certificateError}
                    </p>
                  )}
                  {certificateMessage && (
                    <p role="status" className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                      {certificateMessage}
                    </p>
                  )}
                  {achievementsLoading && (
                    <p className="text-sm text-slate-500">Loading achievements...</p>
                  )}

                  {!achievementsLoading && achievements.length === 0 && !achievementError && (
                    <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                      No achievements added yet.
                    </p>
                  )}

                  {achievements.map((item) => (
                    <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {item.category === "QUALIFICATION_AWARD"
                              ? "Qualification / Award"
                              : item.category === "COMPETITIVE_EXAM"
                                ? "Competitive Exam"
                                : "Student Success"}
                          </p>
                          <h4 className="mt-1 font-bold text-slate-900">{item.title}</h4>
                          <p className="mt-1 text-sm text-slate-600">
                            {[item.institution, item.examName, item.year, item.result]
                              .filter((value) => value !== null && value !== undefined && value !== "")
                              .join(" · ") || "No additional details"}
                          </p>
                          {item.description && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                              {item.description}
                            </p>
                          )}
                          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3">
                            <p className="text-sm font-semibold text-slate-800">Supporting certificate</p>
                            <p className="mt-1 text-xs text-slate-500">
                              Private storage · PDF, JPG, PNG or WebP · Maximum 10 MB
                            </p>
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              disabled={certificateBusyId !== null || item.archivedAt !== null}
                              onChange={(event) => {
                                const input = event.currentTarget;
                                const file = input.files?.[0];
                                input.value = "";
                                if (file) void handleCertificateUpload(item.id, file);
                              }}
                              className="mt-2 block w-full text-sm text-slate-700"
                            />
                            {certificateBusyId === item.id && (
                              <p className="mt-2 text-sm text-teal-700">Uploading certificate...</p>
                            )}
                            {item.evidenceRef && (
                              <button
                                type="button"
                                onClick={() => void handleCertificateAccess(item.id)}
                                disabled={item.archivedAt !== null}
                                className="mt-3 rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50"
                              >
                                Generate secure download link
                              </button>
                            )}
                            {item.archivedAt === null && certificateLinks[item.id] && (
                              <p className="mt-2 text-sm">
                                <a
                                  href={certificateLinks[item.id]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-teal-800 underline"
                                >
                                  Open certificate
                                </a>
                                <span className="text-slate-500"> · Link expires after 60 seconds</span>
                              </p>
                            )}
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                            <span className={`rounded-full px-3 py-1 ${
                              item.verificationStatus === "VERIFIED"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.verificationStatus === "UNVERIFIED"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}>
                              {item.verificationStatus === "VERIFIED"
                                ? "Verified"
                                : item.verificationStatus === "UNVERIFIED"
                                  ? "Unverified"
                                  : "Pending review"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                              {item.isPublic ? "Publication requested" : "Private"}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          {item.archivedAt ? (
                            <>
                              <span className="rounded-full bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700">
                                Archived
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleArchiveAchievement(item.id, true)}
                                disabled={achievementSaving}
                                className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                              >
                                Restore
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => beginEditAchievement(item)}
                                disabled={achievementSaving}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleArchiveAchievement(item.id)}
                                disabled={achievementSaving}
                                className="rounded-lg border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                              >
                                Archive
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}


          </div>
          )}
        </section>

      {active === "Students" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                STUDENT MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Your Students
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Students connected to your tutor account.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadStudents()}
              disabled={studentsLoading}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {studentsLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={studentSearch}
                onChange={(event) => {
                  setStudentSearch(event.target.value);
                  setStudentSearchError("");
                  setAddStudentError("");
                  setAddStudentSuccess("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void searchStudents();
                  }
                }}
                placeholder="Search student by name or user ID..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />

              <button
                type="button"
                onClick={() => void searchStudents()}
                disabled={studentSearchLoading || !studentSearch.trim()}
                className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {studentSearchLoading ? "Searching..." : "Search Student"}
              </button>
            </div>

            {studentSearchError && (
              <p className="mt-3 text-sm font-semibold text-red-600">
                {studentSearchError}
              </p>
            )}

            {addStudentError && (
              <p className="mt-3 text-sm font-semibold text-red-600">
                {addStudentError}
              </p>
            )}

            {addStudentSuccess && (
              <p className="mt-3 text-sm font-semibold text-emerald-600">
                {addStudentSuccess}
              </p>
            )}

            {studentSearchResults.length > 0 && (
              <div className="mt-4 space-y-3">
                {studentSearchResults.map((student) => (
                  <div
                    key={student.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {student.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        User ID: {student.id}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {student.profile?.className || "Class not set"}
                        {" • "}
                        {student.profile?.school || "School not set"}
                      </p>
                    </div>

                    {(() => {
                      const incomingRequest = connectionRequests.find(
                        (request) =>
                          request.status === "PENDING" &&
                          request.direction === "INCOMING" &&
                          request.otherUser?.id === student.id
                      );
                      const outgoingRequest = connectionRequests.find(
                        (request) =>
                          request.status === "PENDING" &&
                          request.direction === "OUTGOING" &&
                          request.otherUser?.id === student.id
                      );
                      const actionBusy = Boolean(
                        incomingRequest &&
                        connectionActionId === incomingRequest.id
                      ) || Boolean(
                        outgoingRequest &&
                        connectionActionId === outgoingRequest.id
                      );

                      if (student.alreadyConnected) {
                        return (
                          <span className="rounded-xl bg-emerald-50 px-4 py-2 text-center text-xs font-bold text-emerald-700">
                            Already Connected
                          </span>
                        );
                      }

                      if (incomingRequest) {
                        return (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-full text-xs font-bold text-blue-700">
                              Incoming connection request
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void updateConnectionRequest(incomingRequest.id, "ACCEPT")
                              }
                              disabled={actionBusy}
                              className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >
                              {actionBusy ? "Updating..." : "Accept"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateConnectionRequest(incomingRequest.id, "REJECT")
                              }
                              disabled={actionBusy}
                              className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        );
                      }

                      if (outgoingRequest || student.requestPending) {
                        return (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-700">
                              Request Pending
                            </span>
                            {outgoingRequest && (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateConnectionRequest(outgoingRequest.id, "CANCEL")
                                }
                                disabled={actionBusy}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
                              >
                                {actionBusy ? "Updating..." : "Cancel"}
                              </button>
                            )}
                          </div>
                        );
                      }

                      if (student.incomingRequestPending) {
                        return (
                          <span className="rounded-xl bg-blue-50 px-4 py-2 text-center text-xs font-bold text-blue-700">
                            Incoming request — refresh to respond
                          </span>
                        );
                      }

                      return (
                        <button
                          type="button"
                          onClick={() => void addStudent(student.id)}
                          disabled={addingStudentId === student.id}
                          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {addingStudentId === student.id
                            ? "Sending..."
                            : "Send Request"}
                        </button>
                      );
                    })()}              </div>
                ))}
              </div>
            )}

            {!studentSearchLoading &&
              studentSearch.trim() &&
              studentSearchResults.length === 0 &&
              !studentSearchError && (
                <p className="mt-4 text-sm text-slate-500">
                  No matching students found.
                </p>
              )}
          </div>

          {/* CONNECTED STUDENT FILTERS */}
          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900">Connected students</p>
                <p className="mt-1 text-xs text-slate-500">
                  Showing {filteredStudents.length} of {students.length} students
                </p>
                <p className="mt-1 text-xs font-semibold text-teal-700">
                  {selectedStudentIds.length} selected
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStudentIds((current) =>
                      Array.from(new Set([...current, ...filteredStudents.map((student) => student.id)]))
                    )
                  }
                  disabled={filteredStudents.length === 0 || filteredStudents.every((student) => selectedStudentIds.includes(student.id))}
                  className="rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs font-bold text-teal-800 disabled:opacity-40"
                >
                  Select visible
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  disabled={selectedStudentIds.length === 0}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                >
                  Clear selection
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                  {students.length} total
                </span>
                <button
                  type="button"
                  onClick={() => exportConnectedStudentsCsv()}
                  disabled={filteredStudents.length === 0}
                  className="rounded-full border border-teal-200 bg-white px-3 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => exportConnectedStudentsCsv(true)}
                  disabled={!filteredStudents.some((student) => selectedStudentIds.includes(student.id))}
                  className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Export selected
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <input
                type="search"
                value={connectedStudentSearch}
                onChange={(event) => setConnectedStudentSearch(event.target.value)}
                placeholder="Filter by name, email, phone..."
                aria-label="Filter connected students"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              />

              <select
                value={connectedStudentStatus}
                onChange={(event) => setConnectedStudentStatus(event.target.value)}
                aria-label="Filter students by status"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value="ALL">All statuses</option>
                {Array.from(new Set(students.map((student) => student.status.toUpperCase()))).sort().map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0) + status.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>

              <select
                value={connectedStudentClass}
                onChange={(event) => setConnectedStudentClass(event.target.value)}
                aria-label="Filter students by class"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value="ALL">All classes</option>
                {connectedStudentClassOptions.map((className) => (
                  <option key={className} value={className}>{className}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setConnectedStudentSearch("");
                  setConnectedStudentStatus("ALL");
                  setConnectedStudentClass("ALL");
                }}
                disabled={
                  !connectedStudentSearch &&
                  connectedStudentStatus === "ALL" &&
                  connectedStudentClass === "ALL"
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-40"
              >
                Clear filters
              </button>
            </div>
          </div>

          <div className="mt-6">
            {studentsLoading ? (
              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">
                  Loading students...
                </p>
              </div>
            ) : studentsError ? (
              <div className="rounded-xl border border-red-100 bg-red-50 p-5">
                <p className="text-sm font-semibold text-red-700">
                  {studentsError}
                </p>
              </div>
            ) : students.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-lg font-bold text-slate-800">
                  No students connected yet
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Add a student connection to start managing your students.
                </p>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="font-bold text-slate-800">No matching students</p>
                <p className="mt-2 text-sm text-slate-500">
                  Try changing your search or clearing the filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
                {filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
                  >
                    <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.includes(student.id)}
                        onChange={(event) => {
                          setSelectedStudentIds((current) =>
                            event.target.checked
                              ? Array.from(new Set([...current, student.id]))
                              : current.filter((id) => id !== student.id)
                          );
                        }}
                        aria-label={`Select ${student.name}`}
                        className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                      />
                      Select student
                    </label>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {student.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {student.email}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {student.status}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm">
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">Class:</span>{" "}
                        {student.profile?.className || "Not set"}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">School:</span>{" "}
                        {student.profile?.school || "Not set"}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">Phone:</span>{" "}
                        {student.phone || "Not set"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedStudentDetails(student)}
                      className="mt-5 w-full rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 transition hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {selectedStudentDetails && user.role === "TUTOR" && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedStudentDetails(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-details-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  CONNECTED STUDENT
                </p>
                <h2 id="student-details-title" className="mt-2 text-2xl font-black text-slate-900">
                  Student Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Student information linked to your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentDetails(null)}
                aria-label="Close student details"
                className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <h3 className="text-lg font-bold text-slate-900">
                {selectedStudentDetails.name}
              </h3>
              <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {selectedStudentDetails.status}
              </span>
            </div>

            <dl className="mt-5 space-y-4">
              {[
                { label: "Email", value: selectedStudentDetails.email },
                { label: "Phone", value: selectedStudentDetails.phone || "Not set" },
                { label: "Class", value: selectedStudentDetails.profile?.className || "Not set" },
                { label: "School", value: selectedStudentDetails.profile?.school || "Not set" },
                {
                  label: "Connected since",
                  value: selectedStudentDetails.joinedAt
                    ? new Date(selectedStudentDetails.joinedAt).toLocaleDateString()
                    : "Not available",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-1 border-b border-slate-100 pb-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <dt className="text-sm font-semibold text-slate-500">{item.label}</dt>
                  <dd className="break-words text-sm font-semibold text-slate-800 sm:max-w-[65%] sm:text-right">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              onClick={() => setSelectedStudentDetails(null)}
              className="mt-6 w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              Close details
            </button>
          </section>
        </div>
      )}

      {active === "Batches" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                BATCH MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Your Batches
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Create and manage your tuition batches.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void loadBatches()}
                disabled={batchesLoading}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {batchesLoading ? "Refreshing..." : "Refresh"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setBatchCreateOpen(true);
                  setBatchCreateError("");
                  setBatchCreateSuccess("");
                }}
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-800"
              >
                + Create Batch
              </button>
            </div>
          </div>

          {batchCreateOpen && (
            <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50/40 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Create New Batch
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Add the basic details for your new tuition batch.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBatchCreateOpen(false);
                    setBatchCreateError("");
                    setBatchCreateSuccess("");
                  }}
                  disabled={creatingBatch}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>

              {batchCreateError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {batchCreateError}
                </div>
              )}

              {batchCreateSuccess && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  {batchCreateSuccess}
                </div>
              )}

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Batch Name *
                  </label>
                  <input
                    type="text"
                    value={batchName}
                    onChange={(event) => setBatchName(event.target.value)}
                    maxLength={120}
                    placeholder="e.g. Class 12 Physics"
                    disabled={creatingBatch}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={batchSubject}
                    onChange={(event) => setBatchSubject(event.target.value)}
                    placeholder="e.g. Physics"
                    disabled={creatingBatch}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Class
                  </label>
                  <input
                    type="text"
                    value={batchClassName}
                    onChange={(event) => setBatchClassName(event.target.value)}
                    placeholder="e.g. Class 12"
                    disabled={creatingBatch}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Mode
                  </label>
                  <select
                    value={batchMode}
                    onChange={(event) => setBatchMode(event.target.value)}
                    disabled={creatingBatch}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  >
                    <option value="OFFLINE">Offline</option>
                    <option value="ONLINE">Online</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Schedule
                  </label>
                  <input
                    type="text"
                    value={batchSchedule}
                    onChange={(event) => setBatchSchedule(event.target.value)}
                    placeholder="e.g. Mon, Wed, Fri - 7:00 PM"
                    disabled={creatingBatch}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Description
                  </label>
                  <textarea
                    value={batchDescription}
                    onChange={(event) => setBatchDescription(event.target.value)}
                    rows={4}
                    placeholder="Add a short description about this batch..."
                    disabled={creatingBatch}
                    className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setBatchCreateOpen(false);
                    setBatchCreateError("");
                    setBatchCreateSuccess("");
                  }}
                  disabled={creatingBatch}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => void createBatch()}
                  disabled={creatingBatch}
                  className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingBatch ? "Creating..." : "Create Batch"}
                </button>
              </div>
            </div>
          )}

          {batchesError && (
            <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-700">
                {batchesError}
              </p>
            </div>
          )}

          {batchActionError && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {batchActionError}
            </div>
          )}

          {batches.length > 0 && (
            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Search batches</label>
                <input type="search" value={batchSearch}
                  onChange={(event) => setBatchSearch(event.target.value)}
                  placeholder="Name, subject, class, schedule..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Status</label>
                <select value={batchStatusFilter}
                  onChange={(event) => setBatchStatusFilter(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="ALL">All batches</option>
                  <option value="ACTIVE">Active batches</option>
                  <option value="ARCHIVED">Archived batches</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Subject</label>
                <select value={batchSubjectFilter}
                  onChange={(event) => setBatchSubjectFilter(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="ALL">All subjects</option>
                  {Array.from(new Set(batches.map(b => (b.subject || "").trim()).filter(Boolean).map(v => v.toLowerCase()))).sort().map(subject => (
                    <option key={subject} value={subject}>
                      {batches.find(b => (b.subject || "").trim().toLowerCase() === subject)?.subject?.trim() || subject}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-3">
                <p className="text-sm text-slate-600" aria-live="polite">
                  Showing {filteredBatches.length} of {batches.length} batches
                </p>
                <button type="button" onClick={() => {
                  setBatchSearch("");
                  setBatchStatusFilter("ALL");
                  setBatchSubjectFilter("ALL");
                }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold">
                  Clear filters
                </button>
              </div>
            </div>
          )}

          <div className="mt-6">
            {batchesLoading ? (
              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">
                  Loading batches...
                </p>
              </div>
            ) : batches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-lg font-bold text-slate-800">
                  No batches created yet
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Create your first batch to start organizing students.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
                {filteredBatches.length === 0 ? (
                  <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="font-bold text-slate-800">No matching batches</p>
                    <p className="mt-2 text-sm text-slate-500">Try another search or clear the filters.</p>
                  </div>
                ) : filteredBatches.map((batch) => (
                  <div
                    key={batch.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {batch.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {batch.subject || "Subject not set"}
                        </p>
                      </div>

                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {batch.status}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm">
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Class:
                        </span>{" "}
                        {batch.className || "Not set"}
                      </p>

                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Mode:
                        </span>{" "}
                        {batch.mode}
                      </p>

                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Schedule:
                        </span>{" "}
                        {batch.schedule || "Not set"}
                      </p>
                    </div>

                    {batch.description && (
                      <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-500">
                        {batch.description}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => openBatchDetails(batch)}
                        disabled={Boolean(archivingBatchId)}
                        className="rounded-xl bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        👥 Students
                      </button>

                      <button
                        type="button"
                        onClick={() => openBatchEditor(batch)}
                        disabled={Boolean(archivingBatchId)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ✏️ Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => void archiveBatch(batch)}
                        disabled={archivingBatchId === batch.id}
                        className={`rounded-xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          batch.status === "ARCHIVED"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                      >
                        {archivingBatchId === batch.id
                          ? "Updating..."
                          : batch.status === "ARCHIVED"
                            ? "♻️ Restore"
                            : "📦 Archive"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      </div>

      {active === "Profile" && user.role === "STUDENT" && (
        <section className="p-5 md:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
              ACCOUNT
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900">
              My Profile
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your personal and academic information.
            </p>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Personal information
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Information saved to your Progoti account.
                </p>
              </div>
              <button
                type="button"
                onClick={openProfileEditor}
                disabled={profileLoading}
                className="w-fit rounded-xl bg-[#315EBD] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#284F9F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Edit Profile
              </button>
            </div>

            {profileSaveSuccess && (
              <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {profileSaveSuccess}
              </div>
            )}

            {profileLoading ? (
              <div role="status" className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                Loading profile information...
              </div>
            ) : profileError ? (
              <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {profileError}
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Full name</p>
                  <p className="mt-2 font-semibold text-slate-800">{user.name || "Not added"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</p>
                  <p className="mt-2 break-all font-semibold text-slate-800">{user.email || "Not added"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Class</p>
                  <p className="mt-2 font-semibold text-slate-800">{studentProfile?.className || "Not added"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">School</p>
                  <p className="mt-2 font-semibold text-slate-800">{studentProfile?.school || "Not added"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Phone</p>
                  <p className="mt-2 font-semibold text-slate-800">{user.phone || "Not added"}</p>
                </div>
              </div>
            )}
          </section>
        </section>
      )}

      {active === "Classes" && user.role === "STUDENT" && (
        <section className="p-5 md:p-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                MY LEARNING
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                My Classes
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Your active classes, tutors and class schedules.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadStudentClasses()}
              disabled={studentClassesLoading}
              className="w-fit rounded-xl bg-[#315EBD] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#284F9F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {studentClassesLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {studentClassesError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <p className="font-bold">Unable to load classes</p>
              <p className="mt-1">{studentClassesError}</p>
            </div>
          )}

          {studentClassesLoading ? (
            <div
              role="status"
              className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
            >
              Loading your classes...
            </div>
          ) : studentClasses.length === 0 ? (
            !studentClassesError && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div className="text-4xl" aria-hidden="true">🎓</div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  No active classes yet
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  When your tutor adds you to an active batch, it will appear here.
                </p>
              </div>
            )
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {studentClasses.map((item) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="bg-[#315EBD] p-5 text-white">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                          {item.subject || "Tuition class"}
                        </p>
                        <h3 className="mt-2 text-xl font-black">
                          {item.name}
                        </h3>
                      </div>
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                        Active
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Tutor
                      </p>
                      <p className="mt-1 font-bold text-slate-800">
                        {item.tutor.name}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Class level</p>
                        <p className="mt-1 text-sm font-bold text-slate-800">
                          {item.className || "Not specified"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Mode</p>
                        <p className="mt-1 text-sm font-bold text-slate-800">
                          {item.mode}
                        </p>
                      </div>
                    </div>

                    {item.description && (
                      <p className="text-sm leading-6 text-slate-600">
                        {item.description}
                      </p>
                    )}

                    <div className="border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Class schedule
                      </p>

                      {item.schedules.length > 0 ? (
                        <ul className="mt-3 space-y-3">
                          {item.schedules.map((schedule) => (
                            <li
                              key={schedule.id}
                              className="rounded-xl bg-slate-50 p-3 text-sm"
                            >
                              <p className="font-bold text-slate-800">
                                {schedule.dayOfWeek}
                              </p>
                              <p className="mt-1 text-slate-600">
                                {schedule.startTime} – {schedule.endTime}
                              </p>
                              {schedule.location && (
                                <p className="mt-1 text-slate-500">
                                  {schedule.location}
                                </p>
                              )}
                              {schedule.mode === "ONLINE" && schedule.meetingUrl && (
                                <p className="mt-2 break-all text-xs text-blue-700">
                                  Meeting link: {schedule.meetingUrl}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">
                          {item.schedule || "Your tutor has not added a schedule yet."}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {active === "Study Materials" && user.role === "STUDENT" && (
        <section className="p-5 md:p-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                YOUR LEARNING
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Study Materials
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                PDFs shared by your tutors across all your active classes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadStudentStudyMaterials()}
              disabled={studentStudyMaterialsLoading}
              className="w-fit rounded-xl bg-[#315EBD] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#284F9F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {studentStudyMaterialsLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {studentStudyMaterialsError && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-bold">Unable to load study materials</p>
              <p className="mt-1">{studentStudyMaterialsError}</p>
              <button
                type="button"
                onClick={() => void loadStudentStudyMaterials()}
                className="mt-3 font-bold underline"
              >
                Try again
              </button>
            </div>
          )}

          {studentStudyMaterialsLoading ? (
            <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading study materials from your classes...
            </div>
          ) : studentStudyMaterials.length === 0 ? (
            !studentStudyMaterialsError && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div className="text-4xl" aria-hidden="true">📖</div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  No study materials yet
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  PDFs shared by your tutors will appear here when they are available.
                </p>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                {studentStudyMaterials.length} PDF{studentStudyMaterials.length === 1 ? "" : "s"} available
              </p>
              {studentStudyMaterials.map((material) => (
                <article
                  key={material.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl" aria-hidden="true">
                      PDF
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-slate-900">
                        {material.filename}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {material.assignmentTitle}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {material.className}
                        {" · "}
                        {(material.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <a
                      href={material.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-[#315EBD] px-4 py-2 text-sm font-bold text-[#315EBD] transition hover:bg-blue-50"
                    >
                      View PDF
                    </a>
                    <a
                      href={material.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-[#315EBD] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#284F9F]"
                    >
                      Download
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {active === "Assignments" && user.role === "STUDENT" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
              YOUR LEARNING
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900">
              Your Assignments
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              View published work, submit your answers, and review your results.
            </p>
          </div>

          <div className="mb-6 max-w-xl">
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Class
            </label>
            <select
              value={assignmentBatchId}
              onChange={(event) => {
                setAssignmentBatchId(event.target.value);
                setAssignmentRecords([]);
                setStudentAssignmentAnswers({});
                setAssignmentError("");
                setAssignmentSuccess("");
              }}
              disabled={studentClassesLoading}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
            >
              <option value="">
                {studentClassesLoading ? "Loading your classes..." : "Select class"}
              </option>
              {studentClasses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.subject ? ` — ${item.subject}` : ""}
                </option>
              ))}
            </select>
          </div>

          {studentClassesError && (
            <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {studentClassesError}
              <button
                type="button"
                onClick={() => void loadStudentClasses()}
                className="ml-2 font-bold underline"
              >
                Retry
              </button>
            </p>
          )}

          {assignmentError && (
            <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {assignmentError}
            </p>
          )}

          {assignmentSuccess && (
            <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              {assignmentSuccess}
            </p>
          )}

          {assignmentLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Loading assignments...
            </p>
          ) : !assignmentBatchId ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              {studentClasses.length === 0
                ? "You do not have an active class yet."
                : "Select a class to view its assignments."}
            </div>
          ) : assignmentRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              No published assignments are available for this class.
              <button
                type="button"
                onClick={() => void loadAssignments(assignmentBatchId)}
                className="ml-2 font-bold text-blue-700 underline"
              >
                Refresh
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {(() => {
                const submitted = assignmentRecords.filter(
                  (item) => item.submission?.submittedAt
                );
                const reviewed = assignmentRecords.filter(
                  (item) =>
                    item.submission?.reviewedAt &&
                    item.submission.marksAwarded !== null &&
                    item.submission.marksAwarded !== undefined
                );
                const totalAwarded = reviewed.reduce(
                  (sum, item) => sum + (item.submission?.marksAwarded ?? 0),
                  0
                );
                const totalPossible = reviewed.reduce(
                  (sum, item) => sum + item.maxMarks,
                  0
                );
                const averageScore =
                  totalPossible > 0
                    ? `${((totalAwarded / totalPossible) * 100).toFixed(1)}%`
                    : "—";

                return (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-xs font-medium text-slate-500">Total Assignments</p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        {assignmentRecords.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-blue-50 p-3">
                      <p className="text-xs font-medium text-blue-800">Submitted</p>
                      <p className="mt-1 text-2xl font-bold text-blue-900">
                        {submitted.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xs font-medium text-emerald-800">Reviewed</p>
                      <p className="mt-1 text-2xl font-bold text-emerald-900">
                        {reviewed.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-100 p-3">
                      <p className="text-xs font-medium text-slate-600">Average Score</p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        {averageScore}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Based on reviewed assignments
                      </p>
                    </div>
                  </div>
                );
              })()}
              {assignmentRecords.map((assignment) => {
                const submission = assignment.submission ?? null;
                const deadlinePassed = Boolean(
                  assignment.dueAt &&
                  new Date(assignment.dueAt).getTime() < currentTime
                );

                const examAttempt = studentExamAttempts[assignment.id] ?? null;
                const examActiveIndex = examAttempt
                  ? studentExamActiveQuestion[examAttempt.id] ?? 0
                  : 0;
                const examActiveQuestion = examAttempt?.questions[examActiveIndex] ?? null;
                const examAnswerDraft = examAttempt && examActiveQuestion
                  ? studentExamAnswers[examAttempt.id]?.[examActiveQuestion.id] ?? {
                      answerText: "",
                      selectedOptionIds: [],
                    }
                  : { answerText: "", selectedOptionIds: [] };
                const examRemaining = examAttempt
                  ? studentExamRemainingSeconds[examAttempt.id] ?? 0
                  : 0;
                const examTimeLabel = [
                  Math.floor(examRemaining / 3600),
                  Math.floor((examRemaining % 3600) / 60),
                  examRemaining % 60,
                ].map((part) => String(part).padStart(2, "0")).join(":");

                return (
                  <article
                    key={assignment.id}
                    className="rounded-2xl border border-slate-200 p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-bold text-slate-900">
                          {assignment.title}
                        </h3>
                        {assignment.description && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                            {assignment.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                        {assignment.maxMarks} marks
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-slate-500">
                      Deadline: {assignment.dueAt
                        ? new Date(assignment.dueAt).toLocaleString()
                        : "No deadline set"}
                    </p>

                    <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            Study Materials
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            Free PDF resources shared by your tutor.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={assignmentMaterialsLoadingId === assignment.id}
                          onClick={() => void loadAssignmentMaterials(assignment.id)}
                          className="rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                        >
                          {assignmentMaterialsLoadingId === assignment.id
                            ? "Loading..."
                            : "Load / Refresh"}
                        </button>
                      </div>
                      {assignmentMaterials[assignment.id]?.length ? (
                        <ul className="mt-3 space-y-3">
                          {assignmentMaterials[assignment.id].map((material) => (
                            <li
                              key={material.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <div className="min-w-0">
                                <p className="break-all text-sm font-semibold text-slate-800">
                                  {material.filename}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {(material.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <a
                                  href={material.viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg bg-[#315EBD] px-3 py-2 text-xs font-bold text-white hover:bg-[#284F9F]"
                                >
                                  View PDF
                                </a>
                                <a
                                  href={material.downloadUrl}
                                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Download
                                </a>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-slate-500">
                          {assignmentMaterials[assignment.id]
                            ? "No study materials uploaded yet."
                            : "Load materials to check whether your tutor has shared a PDF."}
                        </p>
                      )}
                      {assignmentMaterialError && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          {assignmentMaterialError}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-800">
                          Submission status
                        </p>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          !submission?.submittedAt
                            ? "bg-slate-200 text-slate-700"
                            : submission.reviewedAt
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                        }`}>
                          {!submission?.submittedAt
                            ? "Not Submitted"
                            : submission.reviewedAt
                              ? "Reviewed"
                              : "Pending Review"}
                        </span>
                      </div>
                      {submission?.submittedAt && (
                        <p className="mt-2 text-xs text-slate-500">
                          Submitted on {new Date(submission.submittedAt).toLocaleString()}
                        </p>
                      )}
                      {submission?.reviewedAt && (
                        <p className="mt-1 text-xs text-slate-500">
                          Reviewed on {new Date(submission.reviewedAt).toLocaleString()}
                        </p>
                      )}
                      {submission?.marksAwarded !== null &&
                        submission?.marksAwarded !== undefined && (
                          <p className="mt-2 font-bold text-emerald-700">
                            Result: {submission.marksAwarded} / {assignment.maxMarks}
                          </p>
                        )}
                      {submission?.feedback && (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                          Tutor feedback: {submission.feedback}
                        </p>
                      )}
                    </div>

                    {assignment.submissionMode === "PDF_UPLOAD" || assignment.durationMinutes !== null ? (
                      <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-indigo-950">
                              Online Examination
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                              {assignment.durationMinutes !== null
                                ? `Duration: ${assignment.durationMinutes} minutes`
                                : "Offline PDF assignment"} · Maximum {assignment.maxAttempts} attempt(s)
                            </p>
                          </div>
                          {examAttempt?.status === "IN_PROGRESS" && examAttempt.expiresAt && (
                            <div className={`rounded-xl px-4 py-2 text-lg font-black tabular-nums ${
                              examRemaining <= 60
                                ? "bg-red-100 text-red-700"
                                : "bg-indigo-100 text-indigo-800"
                            }`}>
                              {examTimeLabel}
                            </div>
                          )}
                        </div>

                        {studentExamError && (
                          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {studentExamError}
                          </p>
                        )}
                        {studentExamSuccess && (
                          <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                            {studentExamSuccess}
                          </p>
                        )}

                        {!examAttempt ? (
                          <div className="mt-4">
                            <p className="text-sm text-slate-600">
                              {assignment.submissionMode === "PDF_UPLOAD"
                                ? "Start your assignment, download the question paper, write answers offline and upload your answer sheets."
                                : "Start the examination when you are ready. Your answers will be saved automatically."}
                            </p>
                            {studentExamAttemptCounts[assignment.id] < assignment.maxAttempts && (
                            <button
                              type="button"
                              disabled={deadlinePassed || studentExamLoadingId === assignment.id}
                              onClick={() => void startOrResumeStudentExam(assignment.id)}
                              className="mt-3 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                            >
                              {studentExamLoadingId === assignment.id
                                ? "Starting..."
                                : assignment.submissionMode === "PDF_UPLOAD"
                                  ? "Start PDF Assignment"
                                  : "Start Examination"}
                            </button>
                            )}
                            {studentExamAttemptCounts[assignment.id] >= assignment.maxAttempts && (
                              <p className="mt-2 text-xs font-semibold text-amber-700">
                                Maximum examination attempts reached.
                              </p>
                            )}
                            {deadlinePassed && (
                              <p className="mt-2 text-xs font-semibold text-red-600">
                                The deadline has passed. Examination is closed.
                              </p>
                            )}
                          </div>
                        ) : examAttempt.status === "IN_PROGRESS" &&
                          examAttempt.submissionMode === "PDF_UPLOAD" ? (
                          <div className="mt-4 rounded-xl border border-indigo-100 bg-white p-4">
                            <h4 className="text-sm font-black text-slate-900">
                              Complete your PDF assignment
                            </h4>
                            {assignment.questionPaperAttachmentId && (
                              <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-slate-700">
                                    Question paper
                                  </p>
                                  <button
                                    type="button"
                                    disabled={studentQuestionPaperLoadingId === assignment.id}
                                    onClick={() => void loadStudentQuestionPaper(
                                      assignment.id,
                                      assignment.questionPaperAttachmentId!
                                    )}
                                    className="rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 disabled:opacity-50"
                                  >
                                    {studentQuestionPaperLoadingId === assignment.id
                                      ? "Loading..."
                                      : "Load question paper"}
                                  </button>
                                </div>
                                {studentQuestionPapers[assignment.id] && (
                                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
                                    <a
                                      href={studentQuestionPapers[assignment.id].viewUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-indigo-700 underline"
                                    >
                                      View PDF
                                    </a>
                                    <a
                                      href={studentQuestionPapers[assignment.id].downloadUrl}
                                      className="text-indigo-700 underline"
                                    >
                                      Download PDF
                                    </a>
                                    <span className="break-all font-normal text-slate-500">
                                      {studentQuestionPapers[assignment.id].filename}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                            <p className="mt-1 text-xs leading-5 text-slate-600">
                              Write your answers offline, then upload clear photos or a PDF.
                              Maximum 10 files; each file can be up to 10 MB.
                            </p>

                            <label className="mt-4 block">
                              <span className="mb-2 block text-xs font-bold text-slate-700">
                                Open Camera — take notebook photos
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                disabled={
                                  studentAnswerSheetUploadingId === examAttempt.id ||
                                  (Boolean(examAttempt.expiresAt) && examRemaining <= 0) ||
                                  (studentAnswerSheets[examAttempt.id]?.length ?? 0) >= 10
                                }
                                onChange={(event) => {
                                  const file = event.currentTarget.files?.[0];
                                  if (file) {
                                    void uploadStudentAnswerSheet(assignment.id, examAttempt, file);
                                  }
                                  event.currentTarget.value = "";
                                }}
                                className="block w-full rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                              />
                            </label>

                            <label className="mt-3 block">
                              <span className="mb-2 block text-xs font-bold text-slate-700">
                                Choose PDF or image from device
                              </span>
                              <input
                                type="file"
                                accept="application/pdf,image/jpeg,image/png,image/webp"
                                disabled={
                                  studentAnswerSheetUploadingId === examAttempt.id ||
                                  (Boolean(examAttempt.expiresAt) && examRemaining <= 0) ||
                                  (studentAnswerSheets[examAttempt.id]?.length ?? 0) >= 10
                                }
                                onChange={(event) => {
                                  const file = event.currentTarget.files?.[0];
                                  if (file) {
                                    void uploadStudentAnswerSheet(assignment.id, examAttempt, file);
                                  }
                                  event.currentTarget.value = "";
                                }}
                                className="block w-full rounded-lg border border-slate-200 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-indigo-700"
                              />
                            </label>

                            {studentAnswerSheetUploadingId === examAttempt.id && (
                              <p className="mt-2 text-xs font-semibold text-indigo-700">
                                Uploading answer sheet...
                              </p>
                            )}
                            {studentAnswerSheetError && (
                              <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                                {studentAnswerSheetError}
                              </p>
                            )}
                            {studentAnswerSheetSuccess && (
                              <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                                {studentAnswerSheetSuccess}
                              </p>
                            )}

                            <div className="mt-4">
                              <p className="text-xs font-bold text-slate-700">
                                Uploaded files ({studentAnswerSheets[examAttempt.id]?.length ?? 0}/10)
                              </p>
                              {(studentAnswerSheets[examAttempt.id] ?? []).length > 0 ? (
                                <ul className="mt-2 space-y-2">
                                  {(studentAnswerSheets[examAttempt.id] ?? []).map((sheet) => (
                                    <li
                                      key={sheet.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
                                    >
                                      <div className="min-w-0">
                                        <p className="break-all text-xs font-semibold text-slate-800">
                                          {sheet.filename}
                                        </p>
                                        <p className="mt-1 text-[11px] text-slate-500">
                                          {(sheet.sizeBytes / (1024 * 1024)).toFixed(2)} MB ·{" "}
                                          {new Date(sheet.createdAt).toLocaleString()}
                                        </p>
                                      </div>
                                      <a
                                        href={sheet.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs font-bold text-indigo-700 underline"
                                      >
                                        View file
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                                  Upload at least one answer sheet before submitting.
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={
                                studentExamSubmittingId === examAttempt.id ||
                                (Boolean(examAttempt.expiresAt) && examRemaining <= 0) ||
                                (studentAnswerSheets[examAttempt.id]?.length ?? 0) === 0 ||
                                studentAnswerSheetUploadingId === examAttempt.id
                              }
                              onClick={() => void submitStudentExam(assignment.id, examAttempt)}
                              className="mt-4 w-full rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              {studentExamSubmittingId === examAttempt.id ? "Submitting..." : "Submit Answer Sheets"}
                            </button>

                            {examRemaining <= 0 && studentExamError && (
                              <button
                                type="button"
                                disabled={studentExamSubmittingId === examAttempt.id}
                                onClick={() => {
                                  studentExamAutoSubmitRef.current.delete(examAttempt.id);
                                  void submitStudentExam(assignment.id, examAttempt, true);
                                }}
                                className="mt-3 w-full rounded-xl border border-amber-400 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                              >
                                {studentExamSubmittingId === examAttempt.id
                                  ? "Retrying Submission..."
                                  : "Retry Submission"}
                              </button>
                            )}
                          </div>
                        ) : examAttempt.status === "IN_PROGRESS" && examActiveQuestion ? (
                          <div className="mt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-slate-800">
                                Question {examActiveIndex + 1} of {examAttempt.questions.length}
                              </p>
                              <p className="text-xs font-semibold text-slate-500">
                                {examActiveQuestion.marks} marks
                                {examActiveQuestion.negativeMarks > 0
                                  ? ` · Negative ${examActiveQuestion.negativeMarks}`
                                  : ""}
                              </p>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {examAttempt.questions.map((question, index) => {
                                const answered = question.type === "MCQ_SINGLE" || question.type === "MCQ_MULTIPLE"
                                  ? (studentExamAnswers[examAttempt.id]?.[question.id]?.selectedOptionIds.length ?? 0) > 0
                                  : Boolean(studentExamAnswers[examAttempt.id]?.[question.id]?.answerText.trim());
                                return (
                                  <button
                                    key={question.id}
                                    type="button"
                                    onClick={() => setStudentExamActiveQuestion(prev => ({
                                      ...prev, [examAttempt.id]: index,
                                    }))}
                                    className={`h-9 w-9 rounded-lg text-xs font-bold ${
                                      index === examActiveIndex
                                        ? "bg-indigo-700 text-white"
                                        : answered
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                                    }`}
                                    aria-label={`Go to question ${index + 1}`}
                                  >
                                    {index + 1}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                              <p className="whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900">
                                {examActiveQuestion.prompt}
                              </p>

                              {examActiveQuestion.type === "MCQ_SINGLE" ||
                              examActiveQuestion.type === "MCQ_MULTIPLE" ? (
                                <div className="mt-4 space-y-2">
                                  {examActiveQuestion.options.map(option => {
                                    const selected = examAnswerDraft.selectedOptionIds.includes(option.id);
                                    return (
                                      <label
                                        key={option.id}
                                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${
                                          selected
                                            ? "border-indigo-400 bg-indigo-50"
                                            : "border-slate-200 hover:bg-slate-50"
                                        }`}
                                      >
                                        <input
                                          type={examActiveQuestion.type === "MCQ_SINGLE" ? "radio" : "checkbox"}
                                          name={`exam-${examActiveQuestion.id}`}
                                          checked={selected}
                                          onChange={() => {
                                            const next = examActiveQuestion.type === "MCQ_SINGLE"
                                              ? [option.id]
                                              : selected
                                                ? examAnswerDraft.selectedOptionIds.filter(id => id !== option.id)
                                                : [...examAnswerDraft.selectedOptionIds, option.id];
                                            updateStudentExamAnswer(
                                              assignment.id, examAttempt, examActiveQuestion,
                                              { ...examAnswerDraft, selectedOptionIds: next }
                                            );
                                          }}
                                          className="mt-0.5 accent-indigo-700"
                                        />
                                        <span className="text-slate-800">{option.text}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="mt-4">
                                  <label className="mb-2 block text-xs font-bold text-slate-600">
                                    Your answer
                                  </label>
                                  <textarea
                                    rows={examActiveQuestion.type === "LONG_ANSWER" ? 8 : 4}
                                    maxLength={20000}
                                    value={examAnswerDraft.answerText}
                                    onChange={event => updateStudentExamAnswer(
                                      assignment.id, examAttempt, examActiveQuestion,
                                      { ...examAnswerDraft, answerText: event.target.value }
                                    )}
                                    placeholder="Write your answer here..."
                                    className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-indigo-500"
                                  />
                                  {examActiveQuestion.type === "IMAGE_BASED" && (
                                    <p className="mt-2 text-xs text-amber-700">
                                      Image upload is not available yet. You can enter a text response for now.
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs text-slate-500">
                                {studentExamSavingIds.includes(`${examAttempt.id}:${examActiveQuestion.id}`)
                                  ? "Saving answer..."
                                  : "Autosave enabled"}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={examActiveIndex === 0}
                                  onClick={() => setStudentExamActiveQuestion(prev => ({
                                    ...prev, [examAttempt.id]: Math.max(0, examActiveIndex - 1),
                                  }))}
                                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                                >
                                  Previous
                                </button>
                                <button
                                  type="button"
                                  disabled={examActiveIndex >= examAttempt.questions.length - 1}
                                  onClick={() => setStudentExamActiveQuestion(prev => ({
                                    ...prev, [examAttempt.id]: Math.min(examAttempt.questions.length - 1, examActiveIndex + 1),
                                  }))}
                                  className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                                >
                                  Next
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={studentExamSubmittingId === examAttempt.id || examRemaining <= 0}
                              onClick={() => void submitStudentExam(assignment.id, examAttempt)}
                              className="mt-4 w-full rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              {studentExamSubmittingId === examAttempt.id ? "Submitting..." : "Submit Examination"}
                            </button>

                            {examRemaining <= 0 && studentExamError && (
                              <button
                                type="button"
                                disabled={studentExamSubmittingId === examAttempt.id}
                                onClick={() => {
                                  studentExamAutoSubmitRef.current.delete(examAttempt.id);
                                  void submitStudentExam(assignment.id, examAttempt, true);
                                }}
                                className="mt-3 w-full rounded-xl border border-amber-400 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                              >
                                {studentExamSubmittingId === examAttempt.id
                                  ? "Retrying Submission..."
                                  : "Retry Submission"}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="mt-4 rounded-xl bg-white p-4">
                            <p className="font-bold text-emerald-800">
                              {examAttempt.submissionMode === "PDF_UPLOAD"
                                ? `PDF assignment ${examAttempt.status.replaceAll("_", " ").toLowerCase()}.`
                                : `Examination ${examAttempt.status.replaceAll("_", " ").toLowerCase()}.`}
                            </p>
                            {examAttempt.submissionMode === "PDF_UPLOAD" &&
                              examAttempt.status !== "EVALUATED" &&
                              (examAttempt.hasUploadedAnswerSheet ? (
                                <p className="mt-2 text-sm text-amber-700">
                                  Awaiting tutor review. Your marks and feedback will appear here after evaluation.
                                </p>
                              ) : (
                                <p className="mt-2 text-sm text-red-700">
                                  Your attempt was submitted, but no answer sheet was uploaded. Please contact your tutor for guidance.
                                </p>
                              ))}
                            {examAttempt.submissionMode === "PDF_UPLOAD" && examAttempt.status === "EVALUATED" && (
                              <div className="mt-3 rounded-lg bg-emerald-50 p-3">
                                <p className="text-sm font-bold text-emerald-800">
                                  Score: {examAttempt.score ?? "—"} / {examAttempt.maxScore ?? assignment.maxMarks}
                                </p>
                                {examAttempt.feedback && (
                                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                                    Tutor feedback: {examAttempt.feedback}
                                  </p>
                                )}
                              </div>
                            )}
                            {examAttempt.submittedAt && (
                              <p className="mt-1 text-xs text-slate-500">
                                Submitted on {new Date(examAttempt.submittedAt).toLocaleString()}
                              </p>
                            )}
                            {examAttempt.submittedAt &&
                              ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED"].includes(examAttempt.status) && (
                              <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-bold text-indigo-900">Tutor&apos;s Model Answer</p>
                                    <p className="mt-1 text-xs text-slate-600">
                                      Available only after your attempt has been submitted.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={assignmentModelAnswerLoadingId === assignment.id}
                                    onClick={() => void loadAssignmentModelAnswer(assignment.id)}
                                    className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                                  >
                                    {assignmentModelAnswerLoadingId === assignment.id
                                      ? "Loading..."
                                      : "Load Model Answer"}
                                  </button>
                                </div>

                                {assignmentModelAnswerLoaded[assignment.id] &&
                                  assignmentModelAnswers[assignment.id] && (
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-white p-3">
                                    <div className="min-w-0">
                                      <p className="break-all text-sm font-semibold text-slate-800">
                                        {assignmentModelAnswers[assignment.id]!.filename}
                                      </p>
                                      <p className="mt-1 text-xs text-slate-500">
                                        {(assignmentModelAnswers[assignment.id]!.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      <a
                                        href={assignmentModelAnswers[assignment.id]!.viewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                                      >
                                        View
                                      </a>
                                      <a
                                        href={assignmentModelAnswers[assignment.id]!.downloadUrl}
                                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                      >
                                        Download
                                      </a>
                                    </div>
                                  </div>
                                )}

                                {assignmentModelAnswerLoaded[assignment.id] &&
                                  !assignmentModelAnswers[assignment.id] && (
                                  <p className="mt-3 text-sm text-slate-600">
                                    {assignmentModelAnswerUnavailable[assignment.id] ||
                                      "Your tutor has not uploaded the model answer sheet yet."}
                                  </p>
                                )}

                                {assignmentModelAnswerError && (
                                  <p className="mt-2 text-xs font-medium text-red-600">
                                    {assignmentModelAnswerError}
                                  </p>
                                )}
                              </div>
                            )}

                            {!deadlinePassed &&
                              (studentExamAttemptCounts[assignment.id] ?? examAttempt.attemptNumber) < assignment.maxAttempts && (
                                <button
                                  type="button"
                                  disabled={studentExamLoadingId === assignment.id}
                                  onClick={() => void startOrResumeStudentExam(assignment.id)}
                                  className="mt-4 w-full rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                                >
                                  {studentExamLoadingId === assignment.id
                                    ? "Starting..."
                                    : `Start Attempt ${(studentExamAttemptCounts[assignment.id] ?? examAttempt.attemptNumber) + 1}`}
                                </button>
                              )}
                            {(studentExamAttemptCounts[assignment.id] ?? examAttempt.attemptNumber) >= assignment.maxAttempts && (
                              <p className="mt-3 text-xs font-semibold text-slate-500">
                                Maximum examination attempts reached.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : deadlinePassed ? (
                      <p className="mt-4 text-sm font-semibold text-red-600">
                        The deadline has passed. Submission is closed.
                      </p>
                    ) : (
                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Your answer
                        </label>
                        <textarea
                          rows={5}
                          maxLength={20000}
                          value={
                            studentAssignmentAnswers[assignment.id] ??
                            submission?.answerText ??
                            ""
                          }
                          onChange={(event) =>
                            setStudentAssignmentAnswers((previous) => ({
                              ...previous,
                              [assignment.id]: event.target.value,
                            }))
                          }
                          placeholder="Write your answer here..."
                          disabled={studentAssignmentSavingId === assignment.id}
                          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#315EBD]"
                        />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-slate-500">
                            Maximum 20,000 characters
                          </span>
                          <button
                            type="button"
                            disabled={studentAssignmentSavingId === assignment.id}
                            onClick={() => void submitStudentAssignment(assignment.id)}
                            className="rounded-xl bg-[#315EBD] px-5 py-3 text-sm font-bold text-white hover:bg-[#284F9F] disabled:opacity-50"
                          >
                            {studentAssignmentSavingId === assignment.id
                              ? "Submitting..."
                              : submission?.submittedAt
                                ? "Update submission"
                                : "Submit assignment"}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {active === "Find Tutors" && user.role === "STUDENT" && (
        <section className="p-5 md:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              TUTOR DIRECTORY
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900">
              Find Your Tutor
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Search tutors by name, subject or bio.
            </p>
          </div>

          {connectionsError && (
            <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {connectionsError}
              <button type="button" onClick={() => void loadConnectionRequests()} className="ml-3 font-bold underline">
                Retry
              </button>
            </div>
          )}
          {connectionActionError && (
            <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {connectionActionError}
            </p>
          )}
          {connectionActionSuccess && (
            <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              {connectionActionSuccess}
            </p>
          )}

          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-black text-slate-900">Connection Requests</h3>
            {connectionsLoading ? (
              <p className="mt-3 text-sm text-slate-500">Loading requests...</p>
            ) : connectionRequests.filter((request) => request.status === "PENDING").length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No pending connection requests.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {connectionRequests
                  .filter((request) => request.status === "PENDING")
                  .map((request) => (
                    <article key={request.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-bold text-slate-900">{request.otherUser?.name || "User"}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {request.direction === "INCOMING" ? "Incoming request" : "Outgoing request"}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {request.direction === "INCOMING" ? (
                          <>
                            <button
                              type="button"
                              disabled={connectionActionId === request.id}
                              onClick={() => void updateConnectionRequest(request.id, "ACCEPT")}
                              className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={connectionActionId === request.id}
                              onClick={() => void updateConnectionRequest(request.id, "REJECT")}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={connectionActionId === request.id}
                            onClick={() => void updateConnectionRequest(request.id, "CANCEL")}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                          >
                            Cancel request
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </section>

          {selectedTutor ? (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <button
                type="button"
                onClick={() => setSelectedTutor(null)}
                className="mb-6 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                ← Back to Search
              </button>

              <div className="flex items-start gap-4">
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-teal-100 text-2xl font-black text-teal-800"
                >
                  {selectedTutor.name.trim().charAt(0).toUpperCase() || "T"}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                    TUTOR PROFILE
                  </p>
                  <h3 className="mt-1 break-words text-2xl font-black text-slate-900">
                    {selectedTutor.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {selectedTutor.experienceYears === null
                      ? "Teaching experience not listed"
                      : `${selectedTutor.experienceYears} years of teaching experience`}
                  </p>
                </div>
              </div>

              <div className="mt-7 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Subjects taught</p>
                  <p className="mt-2 whitespace-pre-wrap break-words font-semibold text-slate-900">
                    {selectedTutor.subjects || "Subjects not listed yet"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Teaching experience</p>
                  <p className="mt-2 font-semibold text-slate-900">
                    {selectedTutor.experienceYears === null ? "Not provided" : `${selectedTutor.experienceYears} years`}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Qualification</p>
                  <p className="mt-2 whitespace-pre-wrap break-words font-semibold text-slate-900">
                    {selectedTutor.qualification || "Not provided"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Teaching language</p>
                  <p className="mt-2 whitespace-pre-wrap break-words font-semibold text-slate-900">
                    {selectedTutor.teachingLanguage || "Not provided"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 md:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">About the tutor</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                    {selectedTutor.bio || "This tutor has not added a bio yet."}
                  </p>
                </div>
              </div>

              {(() => {
                const tutorRequests = connectionRequests.filter(
                  (request) => request.otherUser?.id === selectedTutor.id
                );
                const pendingIncoming = tutorRequests.find(
                  (request) => request.direction === "INCOMING" && request.status === "PENDING"
                );
                const pendingOutgoing = tutorRequests.find(
                  (request) => request.direction === "OUTGOING" && request.status === "PENDING"
                );
                const connected = tutorRequests.some(
                  (request) => request.status === "ACCEPTED"
                );

                return (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    {connected ? (
                      <p className="font-semibold text-emerald-700">Already connected</p>
                    ) : pendingIncoming ? (
                      <div>
                        <p className="font-semibold text-amber-700">This tutor has sent you a request.</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={connectionActionId === pendingIncoming.id}
                            onClick={() => void updateConnectionRequest(pendingIncoming.id, "ACCEPT")}
                            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                          >
                            {connectionActionId === pendingIncoming.id ? "Working..." : "Accept"}
                          </button>
                          <button
                            type="button"
                            disabled={connectionActionId === pendingIncoming.id}
                            onClick={() => void updateConnectionRequest(pendingIncoming.id, "REJECT")}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : pendingOutgoing ? (
                      <div>
                        <p className="font-semibold text-amber-700">Connection request pending</p>
                        <button
                          type="button"
                          disabled={connectionActionId === pendingOutgoing.id}
                          onClick={() => void updateConnectionRequest(pendingOutgoing.id, "CANCEL")}
                          className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
                        >
                          {connectionActionId === pendingOutgoing.id ? "Working..." : "Cancel Request"}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(connectionActionId) || connectionsLoading}
                        onClick={() => void sendConnectionRequest(selectedTutor.id)}
                        className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                      >
                        {connectionActionId === selectedTutor.id ? "Sending..." : "Send Connection Request"}
                      </button>
                    )}
                  </div>
                );
              })()}

              <section className="mt-8">
                <div className="mb-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                    VERIFIED RECORDS
                  </p>
                  <h4 className="mt-1 text-xl font-black text-slate-900">
                    Achievements & Success Stories
                  </h4>
                  <p className="mt-2 text-sm text-slate-600">
                    Only public achievements approved as verified are shown here.
                  </p>
                </div>

                {selectedTutor.achievements?.length ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedTutor.achievements.map((achievement) => (
                      <article
                        key={achievement.id}
                        className="rounded-2xl border border-teal-200 bg-gradient-to-br from-white to-teal-50 p-5 shadow-sm"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
                            {achievement.category === "QUALIFICATION_AWARD"
                              ? "Qualifications & Awards"
                              : achievement.category === "COMPETITIVE_EXAM"
                                ? "Competitive Exam"
                                : "Student Success"}
                          </span>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                            ✓ Verified
                          </span>
                        </div>
                        <h5 className="break-words text-lg font-bold text-slate-900">
                          {achievement.title}
                        </h5>
                        {(achievement.institution || achievement.examName) && (
                          <p className="mt-2 text-sm font-medium text-slate-700">
                            {[achievement.institution, achievement.examName].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {achievement.year !== null && (
                          <p className="mt-2 text-sm text-slate-600">Year: {achievement.year}</p>
                        )}
                        {achievement.result && (
                          <p className="mt-2 text-sm font-semibold text-teal-800">
                            Result: {achievement.result}
                          </p>
                        )}
                        {achievement.description && (
                          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                            {achievement.description}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
                    No verified achievements published yet.
                  </div>
                )}
              </section>

              <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                Fees, ratings and availability are not available on this profile yet.
              </p>
            </div>
          ) : (
          <>
          <form
            className="mb-6 flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              void loadTutors(tutorSearch);
            }}
          >
            <input
              type="search"
              value={tutorSearch}
              onChange={(event) => setTutorSearch(event.target.value)}
              maxLength={100}
              placeholder="Search Physics, Mathematics or tutor name..."
              aria-label="Search tutors"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={tutorsLoading}
              className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {tutorsLoading ? "Searching..." : "Search Tutors"}
            </button>
            <button
              type="button"
              disabled={tutorsLoading}
              onClick={() => {
                setTutorSearch("");
                void loadTutors("");
              }}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 disabled:opacity-50"
            >
              Reset
            </button>
          </form>
          {tutorsError && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-bold">Unable to load tutors</p>
              <p className="mt-1">{tutorsError}</p>
              <button type="button" onClick={() => void loadTutors()} className="mt-3 font-bold underline">
                Try again
              </button>
            </div>
          )}

          {tutorsLoading ? (
            <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Finding tutors...
            </div>
          ) : tutorsError ? null : publicTutors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <div className="text-4xl" aria-hidden="true">🔎</div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">
                {tutorsSearched ? "No tutors found" : "Search the tutor directory"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {tutorSearch.trim()
                  ? "Try another name or subject."
                  : "Tutors with profiles will appear here when available."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {publicTutors.map((tutor) => (
                <article key={tutor.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-100 text-lg font-black text-teal-800">
                      {tutor.name.trim().charAt(0).toUpperCase() || "T"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-black text-slate-900">{tutor.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {tutor.experienceYears === null
                          ? "Teaching experience not listed"
                          : `${tutor.experienceYears} years of experience`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Subjects</p>
                    <p className="mt-1 text-sm font-semibold text-teal-800">{tutor.subjects || "Subjects not listed"}</p>
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">About the tutor</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                      {tutor.bio || "This tutor has not added a bio yet."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTutor(tutor)}
                    className="mt-5 w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                  >
                    View Profile
                  </button>
                </article>
              ))}
            </div>
          )}
          </>
          )}
        </section>
      )}

      {active === "Messages" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 md:mx-8 md:p-7">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              PRIVATE COMMUNICATION
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900">
              Messages
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Communicate privately with students or tutors connected to your account.
            </p>
          </div>

          {user.role === "PARENT" ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <div className="text-3xl" aria-hidden="true">✉️</div>
              <h3 className="mt-3 font-bold text-slate-900">
                Parent messaging — Coming Soon
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Direct messaging is currently available to connected tutors and students.
              </p>
            </div>
          ) : (
            <>
              {messagesError && (
                <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {messagesError}
                </div>
              )}

              {messageSuccess && (
                <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  {messageSuccess}
                </div>
              )}

              <div className="grid min-h-[480px] overflow-hidden rounded-2xl border border-slate-200 md:grid-cols-[280px_minmax(0,1fr)]">
                <aside className="border-b border-slate-200 bg-slate-50 md:border-b-0 md:border-r">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
                    <h3 className="font-bold text-slate-900">Inbox</h3>
                    <button
                      type="button"
                      onClick={() => void loadMessageContacts()}
                      disabled={messagesLoading}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      {messagesLoading ? "Loading..." : "Refresh"}
                    </button>
                  </div>

                  {messagesLoading && messageContacts.length === 0 ? (
                    <p className="p-5 text-sm text-slate-500">Loading contacts...</p>
                  ) : messageContactsError ? (
                    <div className="p-5" role="alert">
                      <p className="text-sm font-semibold text-rose-700">
                        Unable to load contacts
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {messageContactsError}
                      </p>
                    </div>
                  ) : messageContacts.length === 0 ? (
                    <div className="p-5">
                      <p className="text-sm font-semibold text-slate-700">
                        No connected contacts yet
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        An active tutor-student connection is required before messaging.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[360px] overflow-y-auto md:max-h-[560px]">
                      {messageContacts.map((contact) => (
                        <button
                          key={contact.id}
                          type="button"
                          onClick={() => {
                            setSelectedMessageContact(contact);
                            setMessages([]);
                            setMessageDraft("");
                            void loadConversation(contact.id);
                          }}
                          aria-pressed={selectedMessageContact?.id === contact.id}
                          className={`w-full border-b border-slate-200 px-4 py-4 text-left transition hover:bg-teal-50 ${
                            selectedMessageContact?.id === contact.id
                              ? "bg-teal-50 ring-1 ring-inset ring-teal-200"
                              : "bg-white"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 font-black text-teal-800">
                              {contact.name.trim().charAt(0).toUpperCase() || "U"}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-slate-900">
                                {contact.name}
                              </span>
                              <span className="mt-1 block text-xs text-slate-500">
                                {contact.role === "TUTOR" ? "Tutor" : "Student"}
                              </span>
                            </span>
                          </span>
                          <span className="mt-3 block truncate text-xs text-slate-500">
                            {contact.lastMessage?.body || "Start a conversation"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </aside>

                <div className="flex min-h-[440px] min-w-0 flex-col bg-white">
                  {!selectedMessageContact ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                      <div className="text-4xl" aria-hidden="true">💬</div>
                      <h3 className="mt-3 font-bold text-slate-900">
                        Choose a conversation
                      </h3>
                      <p className="mt-2 max-w-sm text-sm text-slate-500">
                        Select a connected tutor or student from your inbox to view messages.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 font-black text-teal-800">
                          {selectedMessageContact.name.trim().charAt(0).toUpperCase() || "U"}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-slate-900">
                            {selectedMessageContact.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            Connected {selectedMessageContact.role === "TUTOR" ? "tutor" : "student"}
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
                        {conversationLoading ? (
                          <p className="py-8 text-center text-sm text-slate-500">
                            Loading conversation...
                          </p>
                        ) : messages.length === 0 ? (
                          <div className="py-10 text-center">
                            <p className="font-semibold text-slate-700">No messages yet</p>
                            <p className="mt-1 text-sm text-slate-500">
                              Send the first message to start the conversation.
                            </p>
                          </div>
                        ) : (
                          messages.map((message) => {
                            const isOwnMessage = message.senderId === user.id;

                            return (
                              <div
                                key={message.id}
                                className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                              >
                                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                                  isOwnMessage
                                    ? "rounded-br-md bg-teal-700 text-white"
                                    : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                                }`}>
                                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                    {message.body}
                                  </p>
                                  <p className={`mt-2 text-right text-[10px] ${
                                    isOwnMessage ? "text-teal-100" : "text-slate-400"
                                  }`}>
                                    {new Date(message.createdAt).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <form
                        className="border-t border-slate-200 p-4 sm:p-5"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void sendMessage();
                        }}
                      >
                        <label htmlFor="message-draft" className="mb-2 block text-sm font-bold text-slate-700">
                          Write a message
                        </label>
                        <textarea
                          id="message-draft"
                          value={messageDraft}
                          onChange={(event) => setMessageDraft(event.target.value)}
                          maxLength={2000}
                          rows={3}
                          placeholder={`Message ${selectedMessageContact.name}...`}
                          disabled={messageSending}
                          className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
                        />
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className={`text-xs ${messageDraft.length > 1900 ? "font-semibold text-amber-700" : "text-slate-400"}`}>
                            {messageDraft.length}/2000 characters
                          </p>
                          <button
                            type="submit"
                            disabled={messageSending || !messageDraft.trim() || messageDraft.length > 2000}
                            className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {messageSending ? "Sending..." : "Send message"}
                          </button>
                        </div>
                      </form>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {active === "Assignments" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                ASSIGNMENT MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Assignments & Submissions
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Create work for your batches and review student answers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAssignmentFormOpen((open) => !open);
                setAssignmentError("");
                setAssignmentSuccess("");
              }}
              className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              {assignmentFormOpen ? "Cancel" : "+ Create assignment"}
            </button>
          </div>

          <div className="mt-6 max-w-xl">
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Batch
            </label>
            <select
              value={assignmentBatchId}
              onChange={(event) => {
                assignmentSubmissionRequestId.current += 1;
                batchPerformanceRequestId.current += 1;
                setBatchPerformanceRows([]);
                setBatchPerformanceLoading(false);
                setBatchPerformanceLoaded(false);
                setBatchPerformanceReportBatchId(null);
                setBatchPerformanceError("");
                setAssignmentSubmissionsLoading(false);
                setInterventionStatuses({});
                setInterventionStorageLoadedKey(null);
                setAssignmentBatchId(event.target.value);
                setAssignmentRecords([]);
                setAssignmentSubmissions([]);
                setAssignmentSubmissionsError("");
                setSelectedAssignmentId("");
                setReviewMarks({});
                setReviewFeedback({});
                setReviewSavingId("");
                setAssignmentError("");
                setAssignmentSuccess("");
              }}
              disabled={batchesLoading}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
            >
              <option value="">
                {batchesLoading ? "Loading batches..." : "Select batch"}
              </option>
              {batches
                .filter((batch) => batch.status !== "ARCHIVED")
                .map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}{batch.subject ? ` — ${batch.subject}` : ""}
                  </option>
                ))}
            </select>
          </div>

          {assignmentBatchId && (
            <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Batch-wide Student Performance</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Overall reviewed assignment scores, ranked by percentage.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={assignmentLoading || batchPerformanceLoading || assignmentRecords.length === 0}
                  onClick={() => void loadBatchPerformanceReport(assignmentBatchId, assignmentRecords)}
                  className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                >
                  {batchPerformanceLoading
                    ? "Generating report..."
                    : batchPerformanceLoaded
                      ? "Refresh report"
                      : "Generate report"}
                </button>
                <button
                  type="button"
                  disabled={
                    !batchPerformanceLoaded ||
                    batchPerformanceLoading ||
                    batchPerformanceRows.length === 0 ||
                    batchPerformanceReportBatchId !== assignmentBatchId
                  }
                  onClick={() => {
                    const escapeCsv = (value: unknown) =>
                      `"${String(value ?? "").replace(/"/g, '""')}"`;

                    const studentHeaders = [
                      "Student Name", "Email", "Rank", "Rank Status",
                      "Percentage", "Trend", "Trend Change (pp)",
                      "Reviewed Assignments", "Pending Assignments",
                      "Marks Awarded", "Total Possible Marks",
                      "Intervention Status", "Score History",
                    ];

                    const studentRows = batchPerformanceRows.map((row) => [
                      row.name,
                      row.email,
                      row.rank ?? "N/A",
                      row.reviewedCount === 0
                        ? "NOT YET RANKED"
                        : row.isProvisional ? "PROVISIONAL" : "FINAL",
                      row.reviewedCount > 0 ? row.percentage.toFixed(2) : "N/A",
                      row.reviewedCount > 0 ? row.trend : "N/A",
                      row.reviewedCount > 0 ? row.trendChange.toFixed(2) : "N/A",
                      row.reviewedCount,
                      row.pendingCount,
                      row.reviewedCount > 0 ? row.totalAwarded : "N/A",
                      row.reviewedCount > 0 ? row.totalPossible : "N/A",
                      selectedBatch?.id === assignmentBatchId
                        ? (interventionStatuses[row.studentId] ?? "PLANNED")
                        : "NOT_TRACKED",
                      row.scoreHistory.map((item) =>
                        `${item.assignmentTitle}: ${item.percentage.toFixed(1)}%`
                      ).join(" | "),
                    ]);

                    const assignmentHeaders = [
                      "Assignment", "Reviewed Submissions",
                      "Marks Awarded", "Total Possible Marks", "Average Percentage",
                    ];

                    const assignmentRows = batchAssignmentInsights.map((item) => [
                      item.title,
                      item.reviewedCount,
                      item.totalAwarded,
                      item.totalPossible,
                      item.averagePercentage.toFixed(2),
                    ]);

                    const trackedStatuses = batchPerformanceRows.map((row) =>
                      selectedBatch?.id === assignmentBatchId
                        ? (interventionStatuses[row.studentId] ?? "PLANNED")
                        : "NOT_TRACKED"
                    );
                    const trackedCount = trackedStatuses.filter((status) => status !== "NOT_TRACKED").length;
                    const completedCount = trackedStatuses.filter((status) => status === "COMPLETED").length;

                    const interventionSummary = [
                      ["Total Tracked Students", trackedCount],
                      ["Planned", trackedStatuses.filter((status) => status === "PLANNED").length],
                      ["In Progress", trackedStatuses.filter((status) => status === "IN_PROGRESS").length],
                      ["Completed", completedCount],
                      ["Follow-up", trackedStatuses.filter((status) => status === "FOLLOW_UP").length],
                      ["Completion Rate (%)", trackedCount ? ((completedCount / trackedCount) * 100).toFixed(2) : "0.00"],
                    ];

                    const csv = [
                      studentHeaders.map(escapeCsv).join(","),
                      ...studentRows.map((row) => row.map(escapeCsv).join(",")),
                      "",
                      "Assignment-wise Performance",
                      assignmentHeaders.map(escapeCsv).join(","),
                      ...assignmentRows.map((row) => row.map(escapeCsv).join(",")),
                      "",
                      "Batch Intervention Summary",
                      "Metric,Value",
                      ...interventionSummary.map((row) => row.map(escapeCsv).join(",")),
                    ].join("\r\n");

                    const blob = new Blob(["\uFEFF", csv], {
                      type: "text/csv;charset=utf-8;",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `batch-performance-${assignmentBatchId}-${new Date().toISOString().slice(0, 10)}.csv`;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                  className="rounded-lg border border-indigo-300 bg-white px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  Export CSV
                </button>
              </div>

              {batchPerformanceError && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {batchPerformanceError}
                </p>
              )}

              {batchPerformanceLoading && (
                <p className="mt-3 text-sm text-slate-600">
                  Collecting assignment results for this batch...
                </p>
              )}

              {batchPerformanceLoaded && !batchPerformanceLoading && (
                batchPerformanceRows.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    No reviewed assignment results are available yet.
                  </p>
                ) : (
                  <>
                    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-lg border border-indigo-100 bg-white p-3">
                      <p className="text-xs font-medium text-slate-500">Batch Average</p>
                      <p className="mt-1 text-xl font-bold text-indigo-700">
                        {(() => {
                          const ranked = batchPerformanceRows.filter((row) => row.rank !== null);
                          return ranked.length
                            ? `${(ranked.reduce((sum, row) => sum + row.percentage, 0) / ranked.length).toFixed(1)}%`
                            : "N/A";
                        })()}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-100 bg-white p-3">
                      <p className="text-xs font-medium text-slate-500">Highest Scorer</p>
                      {(() => {
                        const ranked = batchPerformanceRows.filter((row) => row.rank !== null);
                        return ranked.length ? (
                          <>
                            <p className="mt-1 font-bold text-emerald-700">{ranked[0].name}</p>
                            <p className="text-sm text-slate-600">{ranked[0].percentage.toFixed(1)}%</p>
                          </>
                        ) : <p className="mt-1 text-sm text-slate-500">N/A</p>;
                      })()}
                    </div>
                    <div className="rounded-lg border border-rose-100 bg-white p-3">
                      <p className="text-xs font-medium text-slate-500">Lowest Scorer</p>
                      {(() => {
                        const ranked = batchPerformanceRows.filter((row) => row.rank !== null);
                        const lowest = ranked[ranked.length - 1];
                        return lowest ? (
                          <>
                            <p className="mt-1 font-bold text-rose-700">{lowest.name}</p>
                            <p className="text-sm text-slate-600">{lowest.percentage.toFixed(1)}%</p>
                          </>
                        ) : <p className="mt-1 text-sm text-slate-500">N/A</p>;
                      })()}
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-xs font-medium text-slate-500">Performance Gap</p>
                      <p className="mt-1 text-xl font-bold text-slate-800">
                        {(() => {
                          const ranked = batchPerformanceRows.filter((row) => row.rank !== null);
                          return ranked.length
                            ? `${(ranked[0].percentage - ranked[ranked.length - 1].percentage).toFixed(1)} pp`
                            : "N/A";
                        })()}
                      </p>
                    </div>
                  </div>
                  {(() => {
                    const interventionGroups = [
                      { key: "PLANNED", label: "Planned", style: "border-slate-200 text-slate-700" },
                      { key: "IN_PROGRESS", label: "In Progress", style: "border-indigo-200 text-indigo-700" },
                      { key: "COMPLETED", label: "Completed", style: "border-emerald-200 text-emerald-700" },
                      { key: "FOLLOW_UP", label: "Follow-up Required", style: "border-amber-200 text-amber-700" },
                    ] as const;

                    const total = batchPerformanceRows.length;
                    const completed = batchPerformanceRows.filter(
                      (row) => interventionStatuses[row.studentId] === "COMPLETED"
                    ).length;
                    const followUps = batchPerformanceRows.filter(
                      (row) => interventionStatuses[row.studentId] === "FOLLOW_UP"
                    ).length;
                    const completionRate = total > 0 ? (completed / total) * 100 : 0;

                    return (
                      <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4">
                        <h4 className="font-bold text-slate-900">Batch Intervention Summary</h4>
                        <p className="mt-1 text-xs text-slate-500">
                          Current intervention progress across students in this batch.
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {interventionGroups.map((group) => {
                            const count = batchPerformanceRows.filter(
                              (row) => (interventionStatuses[row.studentId] ?? "PLANNED") === group.key
                            ).length;

                            return (
                              <div key={group.key} className={`rounded-lg border bg-white p-3 ${group.style}`}>
                                <p className="text-xs font-medium">{group.label}</p>
                                <p className="mt-1 text-2xl font-bold">{count}</p>
                                <p className="text-[11px] opacity-75">of {batchPerformanceRows.length} students</p>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-lg bg-slate-50 p-2">
                            <p className="text-[11px] text-slate-500">Total interventions</p>
                            <p className="text-lg font-bold text-slate-800">{total}</p>
                          </div>
                          <div className="rounded-lg bg-emerald-50 p-2">
                            <p className="text-[11px] text-emerald-700">Completed</p>
                            <p className="text-lg font-bold text-emerald-800">{completed}</p>
                          </div>
                          <div className="rounded-lg bg-amber-50 p-2">
                            <p className="text-[11px] text-amber-700">Follow-ups required</p>
                            <p className="text-lg font-bold text-amber-800">{followUps}</p>
                          </div>
                          <div className="rounded-lg bg-indigo-50 p-2">
                            <p className="text-[11px] text-indigo-700">Completion rate</p>
                            <p className="text-lg font-bold text-indigo-800">{completionRate.toFixed(1)}%</p>
                          </div>
                        </div>
                        <p className="mt-2 text-[10px] text-slate-500">
                          Session-only metrics; statuses reset when the page is refreshed.
                        </p>
                      </div>
                    );
                  })()}
                  {(() => {
                    const scoreGroups = [
                      { label: "Excellent", min: 90, max: 100, color: "bg-emerald-500" },
                      { label: "Good", min: 75, max: 90, color: "bg-indigo-500" },
                      { label: "Average", min: 40, max: 75, color: "bg-amber-500" },
                      { label: "Needs Support", min: 0, max: 40, color: "bg-rose-500" },
                    ];
                    const reviewedPerformanceRows = batchPerformanceRows.filter(
                      (row) => row.reviewedCount > 0
                    );
                    const distribution = scoreGroups.map((group) => ({
                      ...group,
                      count: reviewedPerformanceRows.filter((row) =>
                        group.label === "Excellent"
                          ? row.percentage >= group.min
                          : row.percentage >= group.min && row.percentage < group.max
                      ).length,
                    }));

                    return (
                      <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4">
                        <h4 className="font-bold text-slate-900">Student Score Distribution</h4>
                        <p className="mt-1 text-xs text-slate-500">
                          Students grouped by their overall reviewed assignment average.
                        </p>
                        <div className="mt-4 space-y-3">
                          {distribution.map((group) => (
                            <div key={group.label}>
                              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                                <span className="font-medium text-slate-700">{group.label}</span>
                                <span className="text-slate-600">
                                  {group.count} / {reviewedPerformanceRows.length}
                                </span>
                              </div>
                              <div
                                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                                role="img"
                                aria-label={`${group.label}: ${group.count} students`}
                              >
                                <div
                                  className={`h-full rounded-full ${group.color}`}
                                  style={{
                                    width: `${reviewedPerformanceRows.length > 0 ? (group.count / reviewedPerformanceRows.length) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  {(() => {
                    const batchAverage =
                      batchPerformanceRows.reduce((sum, row) => sum + row.percentage, 0) /
                      batchPerformanceRows.length;
                    const level =
                      batchAverage >= 90
                        ? { label: "Excellent", style: "text-emerald-700 bg-emerald-50" }
                        : batchAverage >= 75
                          ? { label: "Good", style: "text-indigo-700 bg-indigo-50" }
                          : batchAverage >= 40
                            ? { label: "Needs Improvement", style: "text-amber-800 bg-amber-50" }
                            : { label: "Critical Support Needed", style: "text-rose-700 bg-rose-50" };
                    const weakestAssignment = batchAssignmentInsights[0];

                    return (
                      <div className="mb-4 rounded-lg border border-indigo-100 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="font-bold text-slate-900">Class Performance Level</h4>
                            <p className="mt-1 text-xs text-slate-500">
                              Based on the average of students&apos; overall reviewed scores.
                            </p>
                          </div>
                          <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${level.style}`}>
                            {level.label} · {batchAverage.toFixed(1)}%
                          </span>
                        </div>

                        <div className="mt-4 border-t border-slate-100 pt-4">
                          <h4 className="font-bold text-slate-900">Assignment-wise Tutor Insights</h4>
                          {batchAssignmentInsights.length === 0 ? (
                            <p className="mt-2 text-sm text-slate-500">
                              No reviewed assignment scores are available for comparison.
                            </p>
                          ) : (
                            <>
                              {weakestAssignment && (
                                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                                    Most Challenging Assignment
                                  </p>
                                  <p className="mt-1 font-bold text-amber-950">
                                    {weakestAssignment.title}
                                  </p>
                                  <p className="mt-1 text-sm text-amber-900">
                                    Average: {weakestAssignment.averagePercentage.toFixed(1)}%
                                    {" · "}Reviewed: {weakestAssignment.reviewedCount}
                                  </p>
                                  {weakestAssignment.averagePercentage < 75 && (
                                    <div className="mt-2 rounded-md bg-amber-100/70 p-2">
                                      <p className="text-xs font-semibold text-amber-950">
                                        Performance gap: {(75 - weakestAssignment.averagePercentage).toFixed(1)} percentage points below the 75% target.
                                      </p>
                                      <p className="mt-1 text-xs text-amber-900">
                                        Tutor action: Revisit this topic, provide targeted practice, and review the next assessment results.
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                              <div className="mt-3 space-y-2">
                                {batchAssignmentInsights.map((item) => (
                                  <div
                                    key={item.assignmentId}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 p-3"
                                  >
                                    <div>
                                      <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                                      <p className="text-xs text-slate-500">
                                        {item.reviewedCount} reviewed · {item.totalAwarded} / {item.totalPossible} marks
                                      </p>
                                    </div>
                                    <span className={`text-sm font-bold ${
                                      item.averagePercentage < 40
                                        ? "text-rose-700"
                                        : item.averagePercentage < 75
                                          ? "text-amber-700"
                                          : "text-emerald-700"
                                    }`}>
                                      {item.averagePercentage.toFixed(1)}%
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                  {(() => {
                    const atRiskStudents = batchPerformanceRows.filter(
                      (row) =>
                        (row.reviewedCount > 0 && row.percentage < 40) ||
                        (row.reviewedCount > 0 && row.trend === "DECLINING") ||
                        row.pendingCount >= 2
                    );

                    return (
                      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-amber-900">Needs Attention</h4>
                            <p className="mt-1 text-xs text-amber-800">
                              Students flagged for low scores, declining trends, or multiple pending reviews.
                            </p>
                          </div>
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-900">
                            {atRiskStudents.length} student{atRiskStudents.length === 1 ? "" : "s"}
                          </span>
                        </div>
                        {atRiskStudents.length === 0 ? (
                          <p className="mt-3 text-sm text-emerald-700">
                            No students currently meet the attention criteria.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-2">
                            {atRiskStudents.map((row) => {
                              const reasons = [
                                ...(row.reviewedCount > 0 && row.percentage < 40 ? ["Average below 40%"] : []),
                                ...(row.reviewedCount > 0 && row.trend === "DECLINING" ? ["Declining score trend"] : []),
                                ...(row.pendingCount >= 2 ? ["2+ pending reviews"] : []),
                              ];

                              return (
                                <div
                                  key={row.studentId}
                                  className="rounded-md border border-amber-100 bg-white p-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900">{row.name}</span>
                                    <span className="text-sm font-bold text-amber-800">
                                      {row.reviewedCount > 0 ? `${row.percentage.toFixed(1)}% average` : "Awaiting review"}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-xs text-slate-600">
                                    {reasons.join(" · ")}
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {row.percentage < 40 && (
                                      <span className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-900">
                                        Recommended: Remedial practice
                                      </span>
                                    )}
                                    {row.trend === "DECLINING" && (
                                      <span className="rounded-md bg-rose-100 px-2 py-1 text-[11px] font-medium text-rose-900">
                                        Recommended: Individual review
                                      </span>
                                    )}
                                    {row.pendingCount >= 2 && (
                                      <span className="rounded-md bg-indigo-100 px-2 py-1 text-[11px] font-medium text-indigo-900">
                                        Recommended: Review pending work
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <div className="mb-4 rounded-lg border border-sky-100 bg-white p-4">
                    <h4 className="font-bold text-slate-900">Top 5 Student Comparison</h4>
                    <p className="mt-1 text-xs text-slate-500">
                      Compare the highest-ranked students by reviewed assignment performance.
                    </p>
                    <div className="mt-3 space-y-3">
                      {batchPerformanceRows.filter((row) => row.rank !== null).slice(0, 5).map((row) => (
                        <div key={row.studentId} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3">
                          <span className="text-xs font-bold text-slate-500">
                            #{row.rank}{row.isProvisional ? " *" : ""}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-semibold text-slate-800">{row.name}</span>
                              <span className="text-xs font-bold text-slate-900">{row.percentage.toFixed(1)}%</span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-sky-600"
                                style={{ width: `${Math.min(100, Math.max(0, row.percentage))}%` }}
                              />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {row.reviewedCount} reviewed · {row.pendingCount} pending
                            </p>
                          </div>
                          <span className={`text-xs font-semibold ${
                            row.trend === "IMPROVING"
                              ? "text-emerald-700"
                              : row.trend === "DECLINING"
                                ? "text-rose-700"
                                : "text-slate-500"
                          }`}>
                            {row.trend === "IMPROVING" ? "↑" : row.trend === "DECLINING" ? "↓" : "→"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-indigo-100 text-xs text-slate-500">
                          <th className="px-3 py-3">Rank</th>
                          <th className="px-3 py-3">Student</th>
                          <th className="px-3 py-3">Reviewed</th>
                          <th className="px-3 py-3">Pending</th>
                          <th className="px-3 py-3">Total Marks</th>
                          <th className="px-3 py-3">Average</th>
                          <th className="px-3 py-3">Trend</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batchPerformanceRows.map((row) => (
                          <tr key={row.studentId} className="border-b border-slate-100 last:border-0">
                            <td className="px-3 py-3 font-bold text-indigo-700">
                              {row.rank === null ? "N/A" : `#${row.rank}`}
                              {row.rank !== null && row.isProvisional && (
                                <span className="mt-1 block text-[10px] font-medium text-amber-700">
                                  Provisional
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-slate-900">{row.name}</p>
                              {row.email && (
                                <p className="text-xs text-slate-500">{row.email}</p>
                              )}
                              {row.scoreHistory.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Score History
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {row.scoreHistory.map((history) => (
                                      <span
                                        key={history.assignmentId}
                                        title={`${history.assignmentTitle} · ${new Date(history.reviewedAt).toLocaleDateString()}`}
                                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                                      >
                                        {history.assignmentTitle}: {history.percentage.toFixed(1)}%
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <details className="mt-2">
                                <summary className="cursor-pointer text-xs font-semibold text-indigo-700 hover:text-indigo-900">
                                  View Student Report
                                </summary>
                                <div className="mt-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                                    <div>
                                      <p className="text-slate-500">Average</p>
                                      <p className="font-bold text-slate-900">{row.reviewedCount > 0 ? `${row.percentage.toFixed(1)}%` : "N/A"}</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500">Marks</p>
                                      <p className="font-bold text-slate-900">{row.reviewedCount > 0 ? `${row.totalAwarded} / ${row.totalPossible}` : "N/A"}</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500">Reviewed</p>
                                      <p className="font-bold text-slate-900">{row.reviewedCount}</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500">Pending</p>
                                      <p className="font-bold text-amber-700">{row.pendingCount}</p>
                                    </div>
                                  </div>
                                  <div className="mt-3 border-t border-indigo-100 pt-2">
                                    <p className="text-xs font-semibold text-slate-700">Performance Trend</p>
                                    <p className="mt-1 text-xs text-slate-600">
                                      {row.trend === "IMPROVING"
                                        ? "The student's scores are improving."
                                        : row.trend === "DECLINING"
                                          ? "The student's scores are declining. Individual support may help."
                                          : "The student's scores are currently stable."}
                                      {" "}Change: {row.trendChange > 0 ? "+" : ""}{row.trendChange.toFixed(1)} percentage points.
                                    </p>
                                  </div>
                                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                    <p className="text-xs font-semibold text-amber-900">Personalized Student Intervention Plan</p>
                                    <ul className="mt-2 space-y-1.5 text-xs text-amber-900">
                                      {row.reviewedCount > 0 && row.percentage < 40 && (
                                        <li>• Arrange a remedial session and provide focused practice on difficult topics.</li>
                                      )}
                                      {row.reviewedCount > 0 && row.trend === "DECLINING" && (
                                        <li>• Schedule an individual check-in to understand the recent decline and identify learning gaps.</li>
                                      )}
                                      {row.pendingCount > 0 && (
                                        <li>• Follow up on {row.pendingCount} pending assignment(s) for review and provide feedback after review.</li>
                                      )}
                                      {row.reviewedCount > 0 && row.percentage >= 75 && row.trend === "IMPROVING" && (
                                        <li>• Provide advanced practice or enrichment tasks to maintain progress.</li>
                                      )}
                                      {row.reviewedCount > 0 && row.percentage >= 40 && row.trend !== "DECLINING" && row.pendingCount === 0 && !(row.percentage >= 75 && row.trend === "IMPROVING") && (
                                        <li>• Continue the current learning plan and monitor the next assignment result.</li>
                                      )}
                                    </ul>
                                    <div className="mt-3 border-t border-amber-200 pt-3">
                                      <label htmlFor={`intervention-status-${row.studentId}`} className="block text-xs font-semibold text-amber-900">
                                        Intervention Progress
                                      </label>
                                      <select
                                        id={`intervention-status-${row.studentId}`}
                                        value={interventionStatuses[row.studentId] ?? "PLANNED"}
                                        onChange={(event) => setInterventionStatuses((current) => ({
                                          ...current,
                                          [row.studentId]: event.target.value as "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "FOLLOW_UP",
                                        }))}
                                        className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                                      >
                                        <option value="PLANNED">Planned</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="COMPLETED">Completed</option>
                                        <option value="FOLLOW_UP">Follow-up Required</option>
                                      </select>
                                      <p className="mt-1 text-[11px] text-amber-800">
                                        Current status: {(interventionStatuses[row.studentId] ?? "PLANNED").replaceAll("_", " ")}
                                      </p>
                                    </div>
                                  </div>
                                  {row.scoreHistory.length > 0 && (() => {
                                    const best = row.scoreHistory.reduce((a, b) =>
                                      b.percentage > a.percentage ? b : a
                                    );
                                    const lowest = row.scoreHistory.reduce((a, b) =>
                                      b.percentage < a.percentage ? b : a
                                    );
                                    const first = row.scoreHistory[0];
                                    const latest = row.scoreHistory[row.scoreHistory.length - 1];
                                    const nextTarget = Math.min(100, row.percentage + 5);

                                    return (
                                      <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 p-3">
                                        <p className="text-xs font-semibold text-sky-900">Performance Report Insights</p>
                                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                          <div className="rounded-md bg-white p-2">
                                            <p className="text-[11px] text-slate-500">Best-performing assignment</p>
                                            <p className="mt-1 text-xs font-semibold text-emerald-700">{best.assignmentTitle}</p>
                                            <p className="text-xs text-slate-700">{best.percentage.toFixed(1)}%</p>
                                          </div>
                                          <div className="rounded-md bg-white p-2">
                                            <p className="text-[11px] text-slate-500">Lowest-performing assignment</p>
                                            <p className="mt-1 text-xs font-semibold text-rose-700">{lowest.assignmentTitle}</p>
                                            <p className="text-xs text-slate-700">{lowest.percentage.toFixed(1)}%</p>
                                          </div>
                                        </div>
                                        <p className="mt-2 text-xs text-sky-900">
                                          First-to-latest change: {(latest.percentage - first.percentage) > 0 ? "+" : ""}{(latest.percentage - first.percentage).toFixed(1)} percentage points.
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-sky-900">
                                          Suggested next assignment target: {nextTarget.toFixed(1)}%
                                        </p>
                                        <p className="mt-1 text-[11px] text-sky-800">
                                          This target is a planning suggestion based on the current weighted average, not a predicted result.
                                        </p>
                                      </div>
                                    );
                                  })()}
                                  <div className="mt-3 border-t border-indigo-100 pt-3">
                                    <p className="text-xs font-semibold text-slate-700">Score Progress Timeline</p>
                                    <p className="mt-1 text-[11px] text-slate-500">
                                      Reviewed assignment scores in chronological order.
                                    </p>
                                    {row.scoreHistory.length === 0 ? (
                                      <p className="mt-2 text-xs text-slate-500">No score history available yet.</p>
                                    ) : (
                                      <div className="mt-3 space-y-3">
                                        {row.scoreHistory.map((history, historyIndex) => (
                                          <div key={`${history.assignmentId}-${historyIndex}`}>
                                            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                                              <span className="font-medium text-slate-700">
                                                {historyIndex + 1}. {history.assignmentTitle}
                                              </span>
                                              <span className="font-semibold text-slate-900">
                                                {history.percentage.toFixed(1)}%
                                              </span>
                                            </div>
                                            <div
                                              className="h-2 overflow-hidden rounded-full bg-slate-200"
                                              role="img"
                                              aria-label={`${history.assignmentTitle}: ${history.percentage.toFixed(1)} percent`}
                                            >
                                              <div
                                                className="h-full rounded-full bg-indigo-500"
                                                style={{ width: `${Math.min(100, Math.max(0, history.percentage))}%` }}
                                              />
                                            </div>
                                            <p className="mt-1 text-[10px] text-slate-500">
                                              Reviewed {new Date(history.reviewedAt).toLocaleDateString()}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="mt-3 border-t border-indigo-100 pt-2">
                                    <p className="text-xs font-semibold text-slate-700">Assignment-wise Results</p>
                                    {row.scoreHistory.length === 0 ? (
                                      <p className="mt-1 text-xs text-slate-500">No reviewed assignment history available.</p>
                                    ) : (
                                      <div className="mt-2 space-y-1.5">
                                        {row.scoreHistory.map((history) => (
                                          <div key={history.assignmentId} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <span className="text-slate-700">{history.assignmentTitle}</span>
                                            <span className="font-semibold text-slate-900">
                                              {history.percentage.toFixed(1)}% · {new Date(history.reviewedAt).toLocaleDateString()}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const escapeHtml = (value: unknown) =>
                                        String(value ?? "").replace(/[&<>"']/g, (char) => ({
                                          "&": "&amp;",
                                          "<": "&lt;",
                                          ">": "&gt;",
                                          '"': "&quot;",
                                          "'": "&#39;",
                                        })[char] ?? char);

                                      const printWindow = window.open("", "_blank", "width=900,height=700");
                                      if (!printWindow) return;

                                      const historyHtml = row.scoreHistory.length
                                        ? row.scoreHistory.map((history) => `
                                            <tr>
                                              <td>${escapeHtml(history.assignmentTitle)}</td>
                                              <td>${history.percentage.toFixed(1)}%</td>
                                              <td>${escapeHtml(new Date(history.reviewedAt).toLocaleDateString())}</td>
                                            </tr>
                                          `).join("")
                                        : '<tr><td colspan="3">No reviewed assignment history available.</td></tr>';

                                      printWindow.document.write(`
                                        <!doctype html>
                                        <html>
                                          <head>
                                            <meta charset="utf-8">
                                            <title>Student Performance Report</title>
                                            <style>
                                              body { font-family: Arial, sans-serif; color: #172033; padding: 32px; }
                                              h1 { margin-bottom: 4px; }
                                              .muted { color: #64748b; font-size: 13px; }
                                              .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 24px 0; }
                                              .stat { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
                                              .value { font-size: 20px; font-weight: bold; margin-top: 6px; }
                                              table { width: 100%; border-collapse: collapse; margin-top: 12px; }
                                              th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                                              th { background: #f1f5f9; }
                                              @media print { body { padding: 0; } }
                                            </style>
                                          </head>
                                          <body>
                                            <h1>Student Performance Report</h1>
                                            <p><strong>${escapeHtml(row.name)}</strong></p>
                                            <p class="muted">${escapeHtml(row.email)}</p>
                                            <p><strong>Batch:</strong> ${escapeHtml(selectedBatch?.id === assignmentBatchId ? selectedBatch.name : "Batch")}</p>
                                            <p><strong>Rank:</strong> ${row.rank === null ? "N/A — not yet ranked" : `#${row.rank}`} · <strong>Status:</strong> ${row.reviewedCount === 0 ? "Awaiting reviewed marks" : row.isProvisional ? "Provisional — pending reviews" : "Final"}</p>
                                            <p class="muted">Report generated: ${escapeHtml(new Date().toLocaleString())}</p>
                                            <div class="stats">
                                              <div class="stat">Average<div class="value">${row.reviewedCount > 0 ? `${row.percentage.toFixed(1)}%` : "N/A"}</div></div>
                                              <div class="stat">Total Marks<div class="value">${row.reviewedCount > 0 ? `${row.totalAwarded} / ${row.totalPossible}` : "N/A"}</div></div>
                                              <div class="stat">Reviewed<div class="value">${row.reviewedCount}</div></div>
                                              <div class="stat">Pending<div class="value">${row.pendingCount}</div></div>
                                            </div>
                                            <h2>Performance Trend</h2>
                                            <p>${escapeHtml(row.trend)} · ${row.trendChange > 0 ? "+" : ""}${row.trendChange.toFixed(1)} percentage points</p>
                                            <h2>Assignment-wise Results</h2>
                                            <table>
                                              <thead><tr><th>Assignment</th><th>Score</th><th>Reviewed Date</th></tr></thead>
                                              <tbody>${historyHtml}</tbody>
                                            </table>
                                          </body>
                                        </html>
                                      `);
                                      printWindow.document.close();
                                      printWindow.focus();
                                      printWindow.setTimeout(() => printWindow.print(), 300);
                                    }}
                                    className="mt-3 rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                                  >
                                    Print / Save as PDF
                                  </button>
                                </div>
                              </details>
                            </td>
                            <td className="px-3 py-3 text-slate-700">{row.reviewedCount}</td>
                            <td className="px-3 py-3 text-amber-700">{row.pendingCount}</td>
                            <td className="px-3 py-3 font-medium text-slate-700">
                              {row.reviewedCount > 0 ? `${row.totalAwarded} / ${row.totalPossible}` : "N/A"}
                            </td>
                            <td className="px-3 py-3">
                              <span className="font-bold text-slate-900">
                                {row.reviewedCount > 0 ? `${row.percentage.toFixed(1)}%` : "N/A"}
                              </span>
                              {row.reviewedCount > 0 && (
                                <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className="h-full rounded-full bg-indigo-600"
                                    style={{ width: `${Math.min(100, Math.max(0, row.percentage))}%` }}
                                  />
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <span className={`font-semibold ${
                                row.trend === "IMPROVING"
                                  ? "text-emerald-700"
                                  : row.trend === "DECLINING"
                                    ? "text-rose-700"
                                    : "text-slate-600"
                              }`}>
                                {row.trend === "IMPROVING"
                                  ? "Improving ↑"
                                  : row.trend === "DECLINING"
                                    ? "Declining ↓"
                                    : "Stable →"}
                              </span>
                              <p className="mt-1 text-xs text-slate-500">
                                {row.trendChange > 0 ? "+" : ""}
                                {row.trendChange.toFixed(1)} pp
                              </p>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-3 text-xs text-slate-500">
                      Ranking includes students with at least one reviewed submission.
                      Pending reviews are shown separately and excluded from the average.
                    </p>
                  </div>
                  </>
                )
              )}
            </div>
          )}

          {assignmentSuccess && (
            <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              {assignmentSuccess}
            </p>
          )}
          {batchesError && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {batchesError}
            </p>
          )}

          {assignmentFormOpen && (
            <form
              className="mt-6 rounded-2xl border border-slate-200 p-5"
              onSubmit={(event) => {
                event.preventDefault();
                void createAssignment();
              }}
            >
              <h3 className="mb-4 text-lg font-bold text-slate-900">
                Create an assignment
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Title *
                  </label>
                  <input
                    required
                    maxLength={160}
                    value={assignmentTitle}
                    onChange={(event) => setAssignmentTitle(event.target.value)}
                    placeholder="e.g. Chapter 4 practice questions"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Maximum marks
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000}
                    step={1}
                    value={assignmentMaxMarks}
                    onChange={(event) => setAssignmentMaxMarks(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Deadline (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={assignmentDueAt}
                    onChange={(event) => setAssignmentDueAt(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </div>
                <div className="md:col-span-2 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                  <h4 className="text-sm font-bold text-slate-900">
                    Online Exam Settings
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Optional. Leave duration empty for a regular assignment without a timed exam.
                  </p>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Exam duration (minutes)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        step={1}
                        value={assignmentExamDuration}
                        onChange={(event) => setAssignmentExamDuration(event.target.value)}
                        placeholder="e.g. 60"
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Maximum attempts
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step={1}
                        required
                        value={assignmentMaxAttempts}
                        onChange={(event) => setAssignmentMaxAttempts(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                      />
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={assignmentShuffleQuestions}
                        onChange={(event) => setAssignmentShuffleQuestions(event.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Shuffle question order
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={assignmentShuffleOptions}
                        onChange={(event) => setAssignmentShuffleOptions(event.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Shuffle answer options
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Instructions (optional)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={10000}
                    value={assignmentDescription}
                    onChange={(event) => setAssignmentDescription(event.target.value)}
                    placeholder="Explain the task and submission requirements..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={assignmentSaving || !assignmentBatchId}
                className="mt-5 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {assignmentSaving ? "Saving..." : "Save assignment"}
              </button>
              {!assignmentBatchId && (
                <p className="mt-2 text-sm text-amber-700">
                  Select a batch before creating an assignment.
                </p>
              )}
            </form>
          )}

          <div className="mt-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-slate-900">Assignment list</h3>
              <button
                type="button"
                disabled={!assignmentBatchId || assignmentLoading}
                onClick={() => void loadAssignments(assignmentBatchId)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>

            {assignmentError && (
              <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {assignmentError}
              </p>
            )}

            {assignmentLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Loading assignments...
              </p>
            ) : !assignmentBatchId ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                Select a batch to manage its assignments.
              </p>
            ) : assignmentRecords.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No assignments found for this batch.
              </p>
            ) : (
              <div className="space-y-4">
                {assignmentRecords.map((assignment) => (
                  <article
                    key={assignment.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h4 className="break-words font-bold text-slate-900">
                          {assignment.title}
                        </h4>
                        {assignment.description && (
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">
                            {assignment.description}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-slate-500">
                          {assignment.maxMarks} marks ·{" "}
                          {assignment.dueAt
                            ? `Due ${new Date(assignment.dueAt).toLocaleString()}`
                            : "No deadline"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          assignment.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {assignment.status}
                        </span>
                        {assignment.status === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (questionPanelAssignmentId === assignment.id) {
                                setQuestionPanelAssignmentId("");
                                resetQuestionEditor();
                                setQuestionError("");
                                setQuestionSuccess("");
                              } else {
                                startNewQuestion(assignment.id);
                                void loadAssignmentQuestions(assignment.id);
                              }
                            }}
                            className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                          >
                            {questionPanelAssignmentId === assignment.id
                              ? "Close Questions"
                              : "Manage Questions"}
                          </button>
                        )}
                        {assignment.status === "DRAFT" && (
                          <button
                            type="button"
                            disabled={publishingAssignmentId !== ""}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Publish "${assignment.title}"? Students in this batch will be able to access it.`
                                )
                              ) {
                                void publishAssignment(assignment.id);
                              }
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {publishingAssignmentId === assignment.id
                              ? "Publishing..."
                              : "Publish"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            void loadAssignmentSubmissions(assignment.id);
                            void loadExamAttemptReviews(assignment.id);
                          }}
                          className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800"
                        >
                          {selectedAssignmentId === assignment.id
                            ? "Refresh submissions"
                            : "Review submissions"}
                        </button>
                      </div>
                    </div>

                    <div id={`question-paper-${assignment.id}`} className="mt-4 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h5 className="text-sm font-bold text-slate-900">
                            Question Paper (PDF Extraction)
                          </h5>
                          <p className="mt-1 text-xs text-slate-600">
                            Upload a question paper PDF. Progoti will extract selectable text for teacher review. Maximum 10 MB and 50 pages.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={questionPapersLoadingId === assignment.id}
                          onClick={() => void loadAssignmentQuestionPapers(assignment.id)}
                          className="rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-50"
                        >
                          {questionPapersLoadingId === assignment.id ? "Loading..." : "Load / Refresh"}
                        </button>
                      </div>

                      <label className="mt-3 block">
                        <span className="mb-2 block text-xs font-bold text-slate-700">
                          Upload Question Paper PDF
                        </span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          disabled={questionPaperUploadId === assignment.id}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void uploadAssignmentQuestionPaper(assignment.id, file);
                            event.target.value = "";
                          }}
                          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-700 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-violet-800 disabled:opacity-50"
                        />
                      </label>

                      {questionPaperUploadId === assignment.id && (
                        <p className="mt-2 text-xs font-medium text-violet-700">
                          Uploading PDF and extracting text...
                        </p>
                      )}

                      {questionPapers[assignment.id]?.length ? (
                        <ul className="mt-3 space-y-3">
                          {questionPapers[assignment.id].map((paper) => (
                            <li key={paper.id} className="rounded-lg border border-violet-100 bg-white p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="break-all text-sm font-semibold text-slate-800">
                                    {paper.filename}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {(paper.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                                  </p>
                                </div>
                                <span className={`rounded-full px-2 py-1 text-xs font-bold ${
                                  paper.extraction?.status === "NEEDS_REVIEW"
                                    ? "bg-amber-100 text-amber-800"
                                    : paper.extraction?.status === "APPROVED"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : paper.extraction?.status === "FAILED"
                                        ? "bg-red-100 text-red-800"
                                        : "bg-slate-100 text-slate-700"
                                }`}>
                                  {paper.extraction?.status ?? "NO EXTRACTION"}
                                </span>
                              </div>

                              {paper.extraction?.status !== "APPROVED" && (
                                <button
                                  type="button"
                                  disabled={
                                    questionPaperDeletingId === paper.id ||
                                    Boolean(questionPaperDeletingId) ||
                                    questionPaperUploadId === assignment.id
                                  }
                                  onClick={() =>
                                    deleteAssignmentQuestionPaper(assignment.id, paper)
                                  }
                                  className="mt-3 rounded-lg border border-red-200 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {questionPaperDeletingId === paper.id
                                    ? "Deleting..."
                                    : "Delete PDF"}
                                </button>
                              )}

                              {paper.extraction?.errorMessage && (
                                <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                                  {paper.extraction.errorMessage}
                                </p>
                              )}

                              {paper.extraction?.extractedText && (
                                <details className="mt-3">
                                  <summary className="cursor-pointer text-xs font-bold text-violet-800">
                                    Preview extracted text
                                  </summary>
                                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                                    {paper.extraction.extractedText}
                                  </pre>
                                </details>
                              )}

                              {paper.extraction?.status === "NEEDS_REVIEW" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (questionPaperReviewId === paper.id) {
                                      closeQuestionPaperReview();
                                    } else {
                                      startQuestionPaperReview(assignment.id, paper);
                                    }
                                  }}
                                  className="mt-3 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-800"
                                >
                                  {questionPaperReviewId === paper.id
                                    ? "Close Review Editor"
                                    : "Review Extracted Questions"}
                                </button>
                              )}

                              {questionPaperReviewId === paper.id &&
                                questionPaperReviewAssignmentId === assignment.id && (
                                  <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
                                    <h6 className="text-sm font-bold text-slate-900">
                                      Teacher Review Editor
                                    </h6>
                                    <p className="mt-1 text-xs text-slate-600">
                                      Verify extracted questions and select correct answers yourself.
                                    </p>

                                    <div className="mt-4 rounded-lg border border-violet-200 bg-white p-3">
                                      <p className="text-sm font-bold text-slate-800">
                                        Bulk Marks
                                      </p>
                                      <div className="mt-2 flex flex-wrap items-end gap-2">
                                        <label className="min-w-0 flex-1 text-xs font-semibold text-slate-700">
                                          Default marks per question
                                          <input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={questionPaperDefaultMarks}
                                            disabled={questionPaperReviewSavingId === paper.id}
                                            onChange={(event) => setQuestionPaperDefaultMarks(event.target.value)}
                                            className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          disabled={questionPaperReviewSavingId === paper.id || questionPaperReviewDrafts.length === 0}
                                          onClick={applyQuestionPaperDefaultMarks}
                                          className="rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                                        >
                                          Apply to All
                                        </button>
                                      </div>
                                      <p className="mt-3 text-sm font-bold text-violet-800">
                                        Total Marks: {questionPaperReviewDrafts.reduce((total, draft) => {
                                          const marks = Number(draft.marks);
                                          return total + (Number.isFinite(marks) && marks > 0 ? marks : 0);
                                        }, 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                      </p>
                                      <p className="mt-1 text-xs text-slate-500">
                                        You can still edit marks individually for any question.
                                      </p>
                                    </div>

                                    <div className="mt-4 space-y-4">
                                      {questionPaperReviewDrafts.map((draft, questionIndex) => (
                                        <div key={questionIndex} className="rounded-lg border border-slate-200 bg-white p-3">
                                          <div className="flex items-center justify-between">
                                            <p className="text-sm font-bold text-slate-800">
                                              Question {questionIndex + 1}
                                            </p>
                                            <button
                                              type="button"
                                              disabled={questionPaperReviewSavingId === paper.id}
                                              onClick={() => removeQuestionPaperReviewDraft(questionIndex)}
                                              className="text-xs font-bold text-red-600"
                                            >
                                              Remove
                                            </button>
                                          </div>

                                          <label className="mt-3 block text-xs font-semibold text-slate-700">
                                            Question type
                                            <select
                                              value={draft.type}
                                              disabled={questionPaperReviewSavingId === paper.id}
                                              onChange={(event) => {
                                                const type = event.target.value as AssignmentQuestionType;
                                                updateQuestionPaperReviewDraft(questionIndex, {
                                                  type,
                                                  options: type === "MCQ_SINGLE" || type === "MCQ_MULTIPLE"
                                                    ? draft.options.length >= 2
                                                      ? draft.options
                                                      : [{ text: "", isCorrect: false }, { text: "", isCorrect: false }]
                                                    : [],
                                                });
                                              }}
                                              className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                                            >
                                              <option value="MCQ_SINGLE">Single correct MCQ</option>
                                              <option value="MCQ_MULTIPLE">Multiple correct MCQ</option>
                                              <option value="SHORT_ANSWER">Short answer</option>
                                              <option value="LONG_ANSWER">Long answer</option>
                                              <option value="NUMERICAL">Numerical</option>
                                              <option value="IMAGE_BASED">Image based</option>
                                            </select>
                                          </label>

                                          <label className="mt-3 block text-xs font-semibold text-slate-700">
                                            Question
                                            <textarea
                                              value={draft.prompt}
                                              disabled={questionPaperReviewSavingId === paper.id}
                                              onChange={(event) => updateQuestionPaperReviewDraft(questionIndex, { prompt: event.target.value })}
                                              rows={3}
                                              className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"
                                              placeholder="Enter or correct the question"
                                            />
                                          </label>

                                          <div className="mt-3 grid grid-cols-2 gap-3">
                                            <label className="text-xs font-semibold text-slate-700">
                                              Marks
                                              <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={draft.marks}
                                                disabled={questionPaperReviewSavingId === paper.id}
                                                onChange={(event) => updateQuestionPaperReviewDraft(questionIndex, { marks: event.target.value })}
                                                className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                                              />
                                            </label>
                                            <label className="text-xs font-semibold text-slate-700">
                                              Negative marks
                                              <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={draft.negativeMarks}
                                                disabled={questionPaperReviewSavingId === paper.id}
                                                onChange={(event) => updateQuestionPaperReviewDraft(questionIndex, { negativeMarks: event.target.value })}
                                                className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                                              />
                                            </label>
                                          </div>

                                          {(draft.type === "MCQ_SINGLE" || draft.type === "MCQ_MULTIPLE") && (
                                            <div className="mt-4">
                                              <p className="text-xs font-bold text-slate-700">
                                                Options — select correct answer
                                              </p>
                                              <div className="mt-2 space-y-2">
                                                {draft.options.map((option, optionIndex) => (
                                                  <div key={optionIndex} className="flex items-center gap-2">
                                                    <input
                                                      type={draft.type === "MCQ_SINGLE" ? "radio" : "checkbox"}
                                                      name={`question-paper-${paper.id}-${questionIndex}`}
                                                      checked={option.isCorrect}
                                                      disabled={questionPaperReviewSavingId === paper.id}
                                                      onChange={(event) => updateQuestionPaperReviewOption(questionIndex, optionIndex, { isCorrect: event.target.checked })}
                                                    />
                                                    <input
                                                      value={option.text}
                                                      disabled={questionPaperReviewSavingId === paper.id}
                                                      onChange={(event) => updateQuestionPaperReviewOption(questionIndex, optionIndex, { text: event.target.value })}
                                                      placeholder={`Option ${optionIndex + 1}`}
                                                      className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-sm"
                                                    />
                                                    <button
                                                      type="button"
                                                      disabled={questionPaperReviewSavingId === paper.id}
                                                      onClick={() => removeQuestionPaperReviewOption(questionIndex, optionIndex)}
                                                      className="text-xs font-bold text-red-600"
                                                    >
                                                      Remove
                                                    </button>
                                                  </div>
                                                ))}
                                              </div>
                                              <button
                                                type="button"
                                                disabled={questionPaperReviewSavingId === paper.id || draft.options.length >= 10}
                                                onClick={() => addQuestionPaperReviewOption(questionIndex)}
                                                className="mt-2 text-xs font-bold text-violet-700"
                                              >
                                                + Add option
                                              </button>
                                            </div>
                                          )}

                                          <label className="mt-3 block text-xs font-semibold text-slate-700">
                                            Explanation (optional)
                                            <textarea
                                              value={draft.explanation}
                                              disabled={questionPaperReviewSavingId === paper.id}
                                              onChange={(event) => updateQuestionPaperReviewDraft(questionIndex, { explanation: event.target.value })}
                                              rows={2}
                                              className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"
                                            />
                                          </label>

                                          <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                            <input
                                              type="checkbox"
                                              checked={draft.isRequired}
                                              disabled={questionPaperReviewSavingId === paper.id}
                                              onChange={(event) => updateQuestionPaperReviewDraft(questionIndex, { isRequired: event.target.checked })}
                                            />
                                            Required question
                                          </label>
                                        </div>
                                      ))}
                                    </div>

                                    <button
                                      type="button"
                                      disabled={questionPaperReviewSavingId === paper.id || questionPaperReviewDrafts.length >= 200}
                                      onClick={addQuestionPaperReviewDraft}
                                      className="mt-3 rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs font-bold text-violet-800"
                                    >
                                      + Add another question
                                    </button>

                                    {questionPaperReviewError && (
                                      <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                                        {questionPaperReviewError}
                                      </p>
                                    )}

                                    <div className="mt-4 flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        disabled={questionPaperReviewSavingId === paper.id}
                                        onClick={() => void submitQuestionPaperReview()}
                                        className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                                      >
                                        {questionPaperReviewSavingId === paper.id ? "Saving..." : "Approve & Save Questions"}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={questionPaperReviewSavingId === paper.id}
                                        onClick={closeQuestionPaperReview}
                                        className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700"
                                      >
                                        Cancel Review
                                      </button>
                                    </div>
                                  </div>
                                )}

                              {questionPaperReviewSuccess && (
                                <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs font-medium text-emerald-700">
                                  {questionPaperReviewSuccess}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-slate-500">
                          {questionPapers[assignment.id]
                            ? "No question papers uploaded yet."
                            : "Load question papers to view existing uploads."}
                        </p>
                      )}

                      {questionPaperError && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          {questionPaperError}
                        </p>
                      )}
                      {questionPaperWarning && (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          {questionPaperWarning}
                        </p>
                      )}
                      {questionPaperSuccess && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">
                          {questionPaperSuccess}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h5 className="text-sm font-bold text-slate-900">
                            Study Materials (Free)
                          </h5>
                          <p className="mt-1 text-xs text-slate-600">
                            Upload PDF learning resources. Maximum 10 MB per PDF.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={assignmentMaterialsLoadingId === assignment.id}
                          onClick={() => void loadAssignmentMaterials(assignment.id)}
                          className="rounded-lg border border-teal-300 bg-white px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50"
                        >
                          {assignmentMaterialsLoadingId === assignment.id
                            ? "Loading..."
                            : "Load / Refresh"}
                        </button>
                      </div>

                      <label className="mt-3 block">
                        <span className="mb-2 block text-xs font-bold text-slate-700">
                          Upload PDF
                        </span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          disabled={assignmentMaterialUploadId === assignment.id}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void uploadAssignmentMaterial(assignment.id, file);
                            event.target.value = "";
                          }}
                          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-700 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-teal-800 disabled:opacity-50"
                        />
                      </label>

                      {assignmentMaterialUploadId === assignment.id && (
                        <p className="mt-2 text-xs font-medium text-teal-700">
                          Uploading PDF...
                        </p>
                      )}

                      {assignmentMaterials[assignment.id]?.length ? (
                        <ul className="mt-3 space-y-2">
                          {assignmentMaterials[assignment.id].map((material) => (
                            <li
                              key={material.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <div className="min-w-0">
                                <p className="break-all text-sm font-semibold text-slate-800">
                                  {material.filename}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {(material.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <a
                                  href={material.viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800"
                                >
                                  View
                                </a>
                                <a
                                  href={material.downloadUrl}
                                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Download
                                </a>
                                <button
                                  type="button"
                                  onClick={() => void deleteAssignmentMaterial(assignment.id, material.id)}
                                  className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-slate-500">
                          {assignmentMaterials[assignment.id]
                            ? "No study materials uploaded yet."
                            : "Load materials to view existing PDFs."}
                        </p>
                      )}

                      {assignmentMaterialError && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          {assignmentMaterialError}
                        </p>
                      )}
                      {assignmentMaterialSuccess && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">
                          {assignmentMaterialSuccess}
                        </p>
                      )}
                    </div>


                    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h5 className="text-sm font-bold text-slate-900">
                            Model Answer (Optional)
                          </h5>
                          <p className="mt-1 text-xs text-slate-600">
                            Upload the solution PDF. Students can access it only after submitting their attempt. Maximum 10 MB.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={assignmentModelAnswerLoadingId === assignment.id}
                          onClick={() => void loadAssignmentModelAnswer(assignment.id)}
                          className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-50"
                        >
                          {assignmentModelAnswerLoadingId === assignment.id ? "Loading..." : "Load / Refresh"}
                        </button>
                      </div>

                      <label className="mt-3 block">
                        <span className="mb-2 block text-xs font-bold text-slate-700">
                          Upload / Replace Model Answer PDF
                        </span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          disabled={assignmentModelAnswerUploadId === assignment.id}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void uploadAssignmentModelAnswer(assignment.id, file);
                            event.target.value = "";
                          }}
                          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-700 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-indigo-800 disabled:opacity-50"
                        />
                      </label>

                      {assignmentModelAnswerUploadId === assignment.id && (
                        <p className="mt-2 text-xs font-medium text-indigo-700">Uploading model answer...</p>
                      )}

                      {assignmentModelAnswerLoaded[assignment.id] &&
                        assignmentModelAnswers[assignment.id] && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-white p-3">
                          <div className="min-w-0">
                            <p className="break-all text-sm font-semibold text-slate-800">
                              {assignmentModelAnswers[assignment.id]!.filename}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {(assignmentModelAnswers[assignment.id]!.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <a
                              href={assignmentModelAnswers[assignment.id]!.viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                            >
                              View
                            </a>
                            <a
                              href={assignmentModelAnswers[assignment.id]!.downloadUrl}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              Download
                            </a>
                            <button
                              type="button"
                              disabled={assignmentModelAnswerDeleteId === assignment.id}
                              onClick={() => void deleteAssignmentModelAnswer(
                                assignment.id,
                                assignmentModelAnswers[assignment.id]!.id
                              )}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              {assignmentModelAnswerDeleteId === assignment.id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </div>
                      )}

                      {assignmentModelAnswerLoaded[assignment.id] &&
                        !assignmentModelAnswers[assignment.id] && (
                        <p className="mt-3 text-xs text-slate-500">
                          No model answer uploaded yet.
                        </p>
                      )}

                      {assignmentModelAnswerError && (
                        <p className="mt-2 text-xs font-medium text-red-600">{assignmentModelAnswerError}</p>
                      )}
                      {assignmentModelAnswerSuccess && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">{assignmentModelAnswerSuccess}</p>
                      )}
                    </div>

                    {questionPanelAssignmentId === assignment.id &&
                      assignment.status === "DRAFT" && (
                        <section className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h5 className="font-bold text-slate-900">Question Builder</h5>
                              <p className="mt-1 text-xs text-slate-600">
                                Add and manage questions before publishing.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                startNewQuestion(assignment.id);
                                setQuestionError("");
                                setQuestionSuccess("");
                              }}
                              className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800"
                            >
                              + Add question
                            </button>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
                            {([
                              ["MANUAL", "Manual Builder"],
                              ["BANK", "Question Bank"],
                              ["PDF", "Upload PDF"],
                              ["PHOTO", "Upload Photo"],
                              ["AI", "AI Generator"],
                            ] as const).map(([method, label]) => (
                              <button
                                key={method}
                                type="button"
                                onClick={() => {
                                  setQuestionCreationMethod(method);
                                  if (method === "BANK") void loadQuestionBank();
                                  if (method === "PDF") {
                                    document.getElementById(`question-paper-${assignment.id}`)?.scrollIntoView({
                                      behavior: "smooth",
                                      block: "center",
                                    });
                                  }
                                }}
                                className={`rounded-lg border px-3 py-3 text-xs font-bold transition ${
                                  questionCreationMethod === method
                                    ? "border-indigo-600 bg-indigo-700 text-white"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                                }`}
                              >
                                {label}
                                {(method === "PHOTO" || method === "AI") && (
                                  <span className="mt-1 block text-[10px] font-medium opacity-75">
                                    Coming Soon
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2">
                            <div className="rounded-lg border bg-white p-3">
                              <p className="text-xs text-slate-500">Questions</p>
                              <p className="mt-1 text-xl font-bold">
                                {(questionRecords[assignment.id] ?? []).length}
                              </p>
                            </div>
                            <div className="rounded-lg border bg-white p-3">
                              <p className="text-xs text-slate-500">Total marks</p>
                              <p className="mt-1 text-xl font-bold">
                                {(questionRecords[assignment.id] ?? []).reduce(
                                  (sum, q) => sum + q.marks, 0
                                )}
                              </p>
                            </div>
                            <div className="rounded-lg border bg-white p-3">
                              <p className="text-xs text-slate-500">Required marks</p>
                              <p className="mt-1 text-xl font-bold">{assignment.maxMarks}</p>
                            </div>
                          </div>

                          {(questionRecords[assignment.id] ?? []).reduce(
                            (sum, q) => sum + q.marks, 0
                          ) !== assignment.maxMarks && (
                            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                              The sum of question marks must equal {assignment.maxMarks} before publishing.
                            </p>
                          )}

                          {questionLoadingId === assignment.id ? (
                            <p className="mt-4 text-sm text-slate-500">Loading questions...</p>
                          ) : (
                            <div className="mt-4 space-y-3">
                              {(questionRecords[assignment.id] ?? []).map((q, index) => (
                                <article key={q.id} className="rounded-lg border bg-white p-3">
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-indigo-700">
                                        Question {index + 1} · {q.type.replaceAll("_", " ")} · {q.marks} marks
                                      </p>
                                      <p className="mt-2 whitespace-pre-wrap break-words text-sm font-medium text-slate-900">
                                        {q.prompt}
                                      </p>
                                      {q.options.length > 0 && (
                                        <ul className="mt-2 space-y-1">
                                          {q.options.map((option) => (
                                            <li key={option.id} className={`text-xs ${option.isCorrect ? "font-bold text-emerald-700" : "text-slate-600"}`}>
                                              {option.isCorrect ? "✓ " : "• "}{option.text}
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => startEditQuestion(q)}
                                        className="rounded-lg border px-3 py-2 text-xs font-bold"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        disabled={questionSaving}
                                        onClick={() => void deleteAssignmentQuestion(assignment.id, q.id)}
                                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                </article>
                              ))}
                              {(questionRecords[assignment.id] ?? []).length === 0 && (
                                <p className="rounded-lg border border-dashed bg-white p-4 text-center text-sm text-slate-500">
                                  No questions yet. Create your first question below.
                                </p>
                              )}
                            </div>
                          )}

                          {questionCreationMethod === "BANK" && (
                            <div className="mt-5 rounded-xl border border-indigo-200 bg-white p-4">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <h6 className="font-bold text-slate-900">My Question Bank</h6>
                                  <p className="mt-1 text-xs text-slate-500">
                                    Reuse your saved questions. Added questions are independent copies.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void loadQuestionBank()}
                                  disabled={questionBankLoading}
                                  className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50"
                                >
                                  {questionBankLoading ? "Loading..." : "Refresh"}
                                </button>
                              </div>

                              <div className="mt-4 flex flex-wrap gap-2">
                                <input
                                  value={questionBankSearch}
                                  onChange={(e) => setQuestionBankSearch(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") void loadQuestionBank();
                                  }}
                                  placeholder="Search your saved questions..."
                                  className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() => void loadQuestionBank()}
                                  disabled={questionBankLoading}
                                  className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                                >
                                  Search
                                </button>
                              </div>

                              {questionBankLoading ? (
                                <p className="mt-4 text-sm text-slate-500">Loading your question bank...</p>
                              ) : questionBankItems.length === 0 ? (
                                <div className="mt-4 rounded-lg border border-dashed p-5 text-center">
                                  <p className="text-sm font-semibold text-slate-700">No saved questions found</p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    Create a question in Manual Builder and use “Save to Question Bank”.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setQuestionCreationMethod("MANUAL")}
                                    className="mt-3 rounded-lg border border-indigo-300 px-3 py-2 text-xs font-bold text-indigo-700"
                                  >
                                    Open Manual Builder
                                  </button>
                                </div>
                              ) : (
                                <div className="mt-4 space-y-3">
                                  {questionBankItems.map((item) => (
                                    <div key={item.id} className="rounded-lg border border-slate-200 p-3">
                                      <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                          <p className="whitespace-pre-wrap text-sm font-semibold text-slate-900">
                                            {item.prompt}
                                          </p>
                                          <p className="mt-2 text-xs text-slate-500">
                                            {String(item.type || "").replaceAll("_", " ")} · {item.marks} mark(s)
                                            {item.subject ? ` · ${item.subject}` : ""}
                                            {item.className ? ` · Class ${item.className}` : ""}
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          disabled={questionBankAddingId === item.id}
                                          onClick={() => void addBankQuestionToAssignment(assignment.id, item.id)}
                                          className="shrink-0 rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                                        >
                                          {questionBankAddingId === item.id ? "Adding..." : "Add to assignment"}
                                        </button>
                                      </div>
                                      {Array.isArray(item.options) && item.options.length > 0 && (
                                        <ul className="mt-3 space-y-1">
                                          {item.options.map((option, index) => (
                                            <li key={option.id || index} className="text-xs text-slate-600">
                                              {String.fromCharCode(65 + index)}. {option.text}
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                      {item.explanation && (
                                        <p className="mt-2 text-xs text-slate-500">
                                          Explanation: {item.explanation}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {questionCreationMethod === "MANUAL" && (
<div className="mt-5 rounded-xl border bg-white p-4">
                            <h6 className="font-bold text-slate-900">
                              {questionEditingId ? "Edit question" : "Create question"}
                            </h6>

                            <label className="mt-3 block">
                              <span className="mb-1 block text-xs font-bold">Question type</span>
                              <select
                                value={questionType}
                                disabled={Boolean(questionEditingId) || questionSaving}
                                onChange={(e) => setQuestionType(e.target.value as AssignmentQuestionType)}
                                className="w-full rounded-lg border px-3 py-2 text-sm"
                              >
                                <option value="MCQ_SINGLE">MCQ · Single correct</option>
                                <option value="MCQ_MULTIPLE">MCQ · Multiple correct</option>
                                <option value="SHORT_ANSWER">Short answer</option>
                                <option value="LONG_ANSWER">Long answer</option>
                                <option value="NUMERICAL">Numerical</option>
                                <option value="IMAGE_BASED">Image based</option>
                              </select>
                            </label>

                            <label className="mt-3 block">
                              <span className="mb-1 block text-xs font-bold">Question prompt</span>
                              <textarea
                                rows={3}
                                maxLength={10000}
                                value={questionPrompt}
                                onChange={(e) => setQuestionPrompt(e.target.value)}
                                placeholder="Write your question..."
                                className="w-full rounded-lg border px-3 py-2 text-sm"
                              />
                            </label>

                            {(questionType === "MCQ_SINGLE" || questionType === "MCQ_MULTIPLE") && (
                              <div className="mt-4">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold">Options and correct answers</span>
                                  <button
                                    type="button"
                                    disabled={questionOptions.length >= 10}
                                    onClick={() => setQuestionOptions((old) => [...old, { text: "", isCorrect: false }])}
                                    className="rounded-lg border px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                                  >
                                    + Add option
                                  </button>
                                </div>
                                <div className="mt-2 space-y-2">
                                  {questionOptions.map((option, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                      <input
                                        type={questionType === "MCQ_SINGLE" ? "radio" : "checkbox"}
                                        name={`correct-option-${assignment.id}`}
                                        checked={option.isCorrect}
                                        onChange={() => setQuestionOptions((old) =>
                                          old.map((item, i) => ({
                                            ...item,
                                            isCorrect: questionType === "MCQ_SINGLE"
                                              ? i === index
                                              : i === index ? !item.isCorrect : item.isCorrect,
                                          }))
                                        )}
                                        aria-label={`Correct option ${index + 1}`}
                                      />
                                      <input
                                        value={option.text}
                                        maxLength={2000}
                                        onChange={(e) => setQuestionOptions((old) =>
                                          old.map((item, i) => i === index ? { ...item, text: e.target.value } : item)
                                        )}
                                        placeholder={`Option ${index + 1}`}
                                        className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
                                      />
                                      <button
                                        type="button"
                                        disabled={questionOptions.length <= 2}
                                        onClick={() => setQuestionOptions((old) => old.filter((_, i) => i !== index))}
                                        className="rounded-lg border border-red-200 px-2 py-2 text-xs text-red-700 disabled:opacity-40"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <label className="block">
                                <span className="mb-1 block text-xs font-bold">Marks</span>
                                <input
                                  type="number"
                                  min="1"
                                  max="100000"
                                  step="1"
                                  value={questionMarks}
                                  onChange={(e) => setQuestionMarks(e.target.value)}
                                  className="w-full rounded-lg border px-3 py-2 text-sm"
                                />
                              </label>
                              <label className="block">
                                <span className="mb-1 block text-xs font-bold">Negative marks</span>
                                <input
                                  type="number"
                                  min="0"
                                  max={questionMarks || 0}
                                  step="1"
                                  value={questionNegativeMarks}
                                  onChange={(e) => setQuestionNegativeMarks(e.target.value)}
                                  className="w-full rounded-lg border px-3 py-2 text-sm"
                                />
                              </label>
                            </div>

                            <label className="mt-3 block">
                              <span className="mb-1 block text-xs font-bold">Explanation (optional)</span>
                              <textarea
                                rows={2}
                                maxLength={5000}
                                value={questionExplanation}
                                onChange={(e) => setQuestionExplanation(e.target.value)}
                                className="w-full rounded-lg border px-3 py-2 text-sm"
                              />
                            </label>

                            <label className="mt-3 flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={questionRequired}
                                onChange={(e) => setQuestionRequired(e.target.checked)}
                              />
                              Required question
                            </label>

                            {questionError && (
                              <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                                {questionError}
                              </p>
                            )}
                            {questionSuccess && (
                              <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                                {questionSuccess}
                              </p>
                            )}

                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={questionBankSaving || questionSaving || Boolean(questionEditingId)}
                                onClick={() => void saveCurrentQuestionToBank()}
                                className="rounded-lg border border-indigo-300 px-4 py-2 text-sm font-bold text-indigo-800 disabled:opacity-50"
                              >
                                {questionBankSaving ? "Saving to bank..." : "Save to Question Bank"}
                              </button>
                              <button
                                type="button"
                                disabled={questionSaving}
                                onClick={() => void saveAssignmentQuestion(assignment.id)}
                                className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                              >
                                {questionSaving ? "Saving..." : questionEditingId ? "Update question" : "Save question"}
                              </button>
                              <button
                                type="button"
                                disabled={questionSaving}
                                onClick={() => {
                                  resetQuestionEditor();
                                  setQuestionError("");
                                  setQuestionSuccess("");
                                }}
                                className="rounded-lg border px-4 py-2 text-sm font-bold disabled:opacity-50"
                              >
                                Clear form
                              </button>
                            </div>
                          </div>
                          )}
                        </section>
                      )}

                   {selectedAssignmentId === assignment.id && (
                      <>
                      <div className="mt-5 border-t border-slate-200 pt-4">
                        <h5 className="mb-3 font-bold text-slate-800">
                          Student submissions
                        </h5>
                        {!assignmentSubmissionsLoading &&
                          !assignmentSubmissionsError &&
                          assignmentSubmissions.length > 0 && (
                            <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                              <div className="rounded-xl bg-slate-50 p-3">
                                <p className="text-xs font-medium text-slate-500">Total Submissions</p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">
                                  {assignmentSubmissions.filter((item) => item.submittedAt).length}
                                </p>
                              </div>
                              <div className="rounded-xl bg-amber-50 p-3">
                                <p className="text-xs font-medium text-amber-800">Pending Review</p>
                                <p className="mt-1 text-2xl font-bold text-amber-900">
                                  {assignmentSubmissions.filter((item) => item.submittedAt && !item.reviewedAt).length}
                                </p>
                              </div>
                              <div className="rounded-xl bg-emerald-50 p-3">
                                <p className="text-xs font-medium text-emerald-800">Reviewed</p>
                                <p className="mt-1 text-2xl font-bold text-emerald-900">
                                  {assignmentSubmissions.filter((item) => item.reviewedAt).length}
                                </p>
                              </div>
                              <div className="rounded-xl bg-slate-50 p-3">
                                <p className="text-xs font-medium text-slate-500">Average Marks</p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">
                                  {(() => {
                                    const reviewed = assignmentSubmissions.filter(
                                      (item) => item.reviewedAt && item.marksAwarded !== null
                                    );
                                    if (reviewed.length === 0) return "—";
                                    const total = reviewed.reduce(
                                      (sum, item) => sum + (item.marksAwarded ?? 0),
                                      0
                                    );
                                    return `${(total / reviewed.length).toFixed(1)} / ${assignment.maxMarks}`;
                                  })()}
                                </p>
                              </div>
                            </div>
                          )}
                        {!assignmentSubmissionsLoading &&
                          !assignmentSubmissionsError &&
                          assignmentSubmissions.some(
                            (item) =>
                              item.reviewedAt &&
                              item.marksAwarded !== null &&
                              item.marksAwarded !== undefined
                          ) && (() => {
                            const reviewed = assignmentSubmissions.filter(
                              (item) =>
                                item.reviewedAt &&
                                item.marksAwarded !== null &&
                                item.marksAwarded !== undefined
                            );
                            const ranked = [...reviewed].sort(
                              (a, b) => (b.marksAwarded ?? 0) - (a.marksAwarded ?? 0)
                            );
                            const average = reviewed.reduce(
                              (sum, item) => sum + (item.marksAwarded ?? 0),
                              0
                            ) / reviewed.length;
                            const percentage = (marks: number) =>
                              assignment.maxMarks > 0
                                ? (marks / assignment.maxMarks) * 100
                                : 0;
                            const topPerformers = ranked.filter(
                              (item) => percentage(item.marksAwarded ?? 0) >= 90
                            );
                            const needsSupport = ranked.filter(
                              (item) => percentage(item.marksAwarded ?? 0) < 40
                            );
                            const scoreRanges = [
                              { label: "Excellent (90–100%)", count: ranked.filter((item) => percentage(item.marksAwarded ?? 0) >= 90).length, color: "bg-emerald-600" },
                              { label: "Good (75–89%)", count: ranked.filter((item) => percentage(item.marksAwarded ?? 0) >= 75 && percentage(item.marksAwarded ?? 0) < 90).length, color: "bg-teal-600" },
                              { label: "Average (40–74%)", count: ranked.filter((item) => percentage(item.marksAwarded ?? 0) >= 40 && percentage(item.marksAwarded ?? 0) < 75).length, color: "bg-amber-500" },
                              { label: "Needs Support (<40%)", count: needsSupport.length, color: "bg-rose-600" },
                            ];

                            return (
                              <div className="mb-5 rounded-xl border border-teal-100 bg-teal-50/40 p-4">
                                <h5 className="mb-3 font-bold text-slate-900">
                                  Assignment Performance Insights
                                </h5>
                                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                                  <div className="rounded-lg bg-white p-3">
                                    <p className="text-xs text-slate-500">Average Score</p>
                                    <p className="mt-1 text-xl font-bold text-slate-900">
                                      {average.toFixed(1)} / {assignment.maxMarks}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-white p-3">
                                    <p className="text-xs text-slate-500">Highest Score</p>
                                    <p className="mt-1 text-xl font-bold text-emerald-700">
                                      {ranked[0].marksAwarded} / {assignment.maxMarks}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-slate-500">
                                      {ranked[0].student?.name || "Student"}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-white p-3">
                                    <p className="text-xs text-slate-500">Lowest Score</p>
                                    <p className="mt-1 text-xl font-bold text-amber-700">
                                      {ranked[ranked.length - 1].marksAwarded} / {assignment.maxMarks}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-slate-500">
                                      {ranked[ranked.length - 1].student?.name || "Student"}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-white p-3">
                                    <p className="text-xs text-slate-500">Top Performers (90%+)</p>
                                    <p className="mt-1 text-xl font-bold text-emerald-700">
                                      {topPerformers.length}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-white p-3">
                                    <p className="text-xs text-slate-500">Needs Support (&lt;40%)</p>
                                    <p className="mt-1 text-xl font-bold text-amber-700">
                                      {needsSupport.length}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
                                  <h6 className="mb-3 text-sm font-bold text-slate-800">
                                    Score Distribution
                                  </h6>
                                  <div className="space-y-3">
                                    {scoreRanges.map((range) => (
                                      <div key={range.label}>
                                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                                          <span className="font-medium text-slate-600">{range.label}</span>
                                          <span className="font-bold text-slate-900">
                                            {range.count} ({((range.count / ranked.length) * 100).toFixed(1)}%)
                                          </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                          <div
                                            className={`h-full rounded-full ${range.color}`}
                                            style={{ width: `${(range.count / ranked.length) * 100}%` }}
                                          />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                {needsSupport.length > 0 && (
                                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                    <p className="text-xs font-bold text-amber-900">
                                      Students who may need extra support
                                    </p>
                                    <p className="mt-1 text-sm text-amber-800">
                                      {needsSupport.map(
                                        (item) => item.student?.name || "Student"
                                      ).join(", ")}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        {assignmentSubmissionsLoading ? (
                          <p className="text-sm text-slate-500">Loading submissions...</p>
                        ) : assignmentSubmissionsError ? (
                          <p role="alert" className="text-sm text-red-700">
                            {assignmentSubmissionsError}
                          </p>
                        ) : assignmentSubmissions.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No submissions have been received yet.
                          </p>
                        ) : (
                          <div className="space-y-4">{assignmentSubmissions.map((submission) => (
                              <div key={submission.id} className="rounded-xl bg-slate-50 p-4">
                                <p className="font-bold text-slate-900">
                                  {submission.student?.name || "Student"}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                    submission.reviewedAt
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}>
                                    {submission.reviewedAt ? "Reviewed" : "Pending Review"}
                                  </span>
                                  {submission.reviewedAt && (
                                    <span className="text-xs text-slate-500">
                                      Reviewed: {new Date(submission.reviewedAt).toLocaleString()}
                                    </span>
                                  )}
                                </div>
                                {submission.reviewedAt &&
                                  submission.marksAwarded !== null &&
                                  submission.marksAwarded !== undefined &&
                                  assignment.maxMarks > 0 && (
                                    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                                      <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-600">
                                          Student Performance
                                        </span>
                                        <span className="text-sm font-bold text-slate-900">
                                          {((submission.marksAwarded / assignment.maxMarks) * 100).toFixed(1)}%
                                          {" · "}
                                          {submission.marksAwarded}/{assignment.maxMarks} marks
                                        </span>
                                      </div>
                                      <div
                                        className="h-2 overflow-hidden rounded-full bg-slate-100"
                                        role="progressbar"
                                        aria-label={`${submission.student?.name || "Student"} performance`}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={Math.min(100, Math.max(0, (submission.marksAwarded / assignment.maxMarks) * 100))}
                                      >
                                        <div
                                          className="h-full rounded-full bg-teal-600"
                                          style={{
                                            width: `${Math.min(100, Math.max(0, (submission.marksAwarded / assignment.maxMarks) * 100))}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}
                                {submission.student?.email && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    {submission.student.email}
                                  </p>
                                )}
                                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                  {submission.answerText || "No answer text provided."}
                                </p>
                                <p className="mt-2 text-xs text-slate-500">
                                  Submitted: {submission.submittedAt
                                    ? new Date(submission.submittedAt).toLocaleString()
                                    : "Not submitted"}
                                </p>

                                {submission.submittedAt && (
                                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                                    <div>
                                      <label className="mb-2 block text-sm font-bold text-slate-700">
                                        Marks (max {assignment.maxMarks})
                                      </label>
                                      <input type="number"
                                        min={0}
                                        max={assignment.maxMarks}
                                        step={1}
                                        value={reviewMarks[submission.id] ?? ""}
                                        onChange={(event) =>
                                          setReviewMarks((previous) => ({
                                            ...previous,
                                            [submission.id]: event.target.value,
                                          }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                      />
                                    </div>
                                    <div>
                                      <label className="mb-2 block text-sm font-bold text-slate-700">
                                        Feedback
                                      </label>
                                      <textarea
                                        rows={2}
                                        maxLength={5000}
                                        value={reviewFeedback[submission.id] ?? ""}
                                        onChange={(event) =>
                                          setReviewFeedback((previous) => ({
                                            ...previous,
                                            [submission.id]: event.target.value,
                                          }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                      />
                                    </div>
                                    <div className="md:col-span-2">
                                      <button
                                        type="button"
                                        disabled={reviewSavingId === submission.id}
                                        onClick={() =>
                                          void reviewAssignmentSubmission(submission.id)
                                        }
                                        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                                      >
                                        {reviewSavingId === submission.id
                                          ? "Saving review..."
                                          : "Save marks & feedback"}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <section className="mt-6 border-t border-slate-200 pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h5 className="font-bold text-slate-800">Online Exam Evaluation</h5>
                            <p className="mt-1 text-xs text-slate-500">Review written, numerical and image-based answers.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void loadExamAttemptReviews(assignment.id)}
                            disabled={examAttemptReviewsLoading}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
                          >
                            {examAttemptReviewsLoading ? "Loading..." : "Refresh exam attempts"}
                          </button>
                        </div>

                        {examAttemptReviewsError && (
                          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {examAttemptReviewsError}
                          </p>
                        )}

                        {!examAttemptReviewsLoading && !examAttemptReviewsError && examAttemptReviews.length === 0 && (
                          <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                            No online exam attempts yet.
                          </p>
                        )}

                        <div className="mt-4 space-y-4">
                          {examAttemptReviews.map((attempt) => (
                            <article key={attempt.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h6 className="font-bold text-slate-900">{attempt.student?.name || "Unknown student"}</h6>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {attempt.student?.email || ""}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    Attempt #{attempt.attemptNumber} · {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : "Submission time unavailable"}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                                    {attempt.status === "AUTO_SUBMITTED" ? "AUTO SUBMITTED" : attempt.status}
                                  </span>
                                  {attempt.pendingManualReviews > 0 && (
                                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800">
                                      {attempt.pendingManualReviews} pending
                                    </span>
                                  )}
                                </div>
                              </div>

                              {attempt.status === "EVALUATED" && attempt.score !== null && attempt.maxScore !== null && (
                                <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                                  Final score: {attempt.score}/{attempt.maxScore}
                                </p>
                              )}

                              {attempt.sheets.length > 0 && (
                                <section className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
                                  <h6 className="text-sm font-bold text-blue-900">
                                    Uploaded Answer Sheets ({attempt.sheets.length})
                                  </h6>
                                  <div className="mt-3 space-y-3">
                                    {attempt.sheets.map((sheet) => (
                                      <div
                                        key={sheet.id}
                                        className="rounded-lg border border-slate-200 bg-white p-3"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div>
                                            <p className="break-all text-sm font-semibold text-slate-800">
                                              {sheet.filename}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                              {(sheet.sizeBytes / 1024 / 1024).toFixed(2)} MB
                                              {" · "}
                                              {new Date(sheet.createdAt).toLocaleString()}
                                            </p>
                                          </div>
                                          <a
                                            href={sheet.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800"
                                          >
                                            {sheet.mimeType === "application/pdf"
                                              ? "Open PDF"
                                              : "Open image"}
                                          </a>
                                        </div>

                                        {sheet.mimeType.startsWith("image/") && (
                                          <a
                                            href={sheet.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-3 block"
                                          >
                                            <Image
                                              src={sheet.url}
                                              alt={`Answer sheet: ${sheet.filename}`}
                                              width={1200}
                                              height={800}
                                              unoptimized
                                              className="max-h-[520px] w-full rounded-lg border border-slate-200 bg-slate-50 object-contain"
                                            />
                                          </a>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </section>
                              )}

                              {attempt.submissionMode === "PDF_UPLOAD" ? (
                                <section className="mt-4 rounded-lg border border-teal-200 bg-white p-4">
                                  <h6 className="text-sm font-bold text-slate-900">
                                    Evaluate Complete Answer Sheet
                                  </h6>
                                  {attempt.status === "EVALUATED" ? (
                                    <div className="mt-3 rounded-lg bg-emerald-50 p-3">
                                      <p className="text-sm font-bold text-emerald-800">
                                        Final score: {attempt.score}/{attempt.maxScore}
                                      </p>
                                      {attempt.feedback && (
                                        <p className="mt-2 whitespace-pre-wrap text-sm text-emerald-900">
                                          Feedback: {attempt.feedback}
                                        </p>
                                      )}
                                    </div>
                                  ) : attempt.sheets.length === 0 ? (
                                    <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                                      No answer sheet was uploaded. This attempt cannot be evaluated.
                                    </p>
                                  ) : (
                                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                                      <div>
                                        <label className="mb-1 block text-xs font-bold text-slate-600">
                                          Total marks (0–{attempt.maxScore ?? "?"})
                                        </label>
                                        <input
                                          type="number"
                                          min={0}
                                          max={attempt.maxScore ?? undefined}
                                          step={1}
                                          value={examReviewMarks[`pdf:${attempt.id}`] ?? ""}
                                          onChange={(event) => setExamReviewMarks((previous) => ({
                                            ...previous,
                                            [`pdf:${attempt.id}`]: event.target.value,
                                          }))}
                                          disabled={examReviewSavingId === `pdf:${attempt.id}`}
                                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                        />
                                      </div>
                                      <div>
                                        <label className="mb-1 block text-xs font-bold text-slate-600">
                                          Teacher feedback
                                        </label>
                                        <textarea
                                          rows={3}
                                          maxLength={5000}
                                          value={examReviewFeedback[`pdf:${attempt.id}`] ?? ""}
                                          onChange={(event) => setExamReviewFeedback((previous) => ({
                                            ...previous,
                                            [`pdf:${attempt.id}`]: event.target.value,
                                          }))}
                                          disabled={examReviewSavingId === `pdf:${attempt.id}`}
                                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                        />
                                      </div>
                                      <div className="md:col-span-2">
                                        <button
                                          type="button"
                                          onClick={() => void evaluatePdfAttempt(assignment.id, attempt)}
                                          disabled={examReviewSavingId === `pdf:${attempt.id}`}
                                          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                                        >
                                          {examReviewSavingId === `pdf:${attempt.id}` ? "Saving..." : "Save final marks & feedback"}
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </section>
                              ) : attempt.questions.length === 0 ? (
                                <p className="mt-3 text-sm text-slate-500">No manual-review answers in this attempt.</p>
                              ) : (
                                <div className="mt-4 space-y-3">
                                  {attempt.questions.map((question, index) => {
                                    const reviewKey = `${attempt.id}:${question.answerId}`;
                                    const canEvaluate = Boolean(
                                      question.answerId &&
                                      question.pendingReview &&
                                      attempt.status !== "EVALUATED"
                                    );

                                    return (
                                      <div key={question.answerId || question.attemptQuestionId} className="rounded-lg border border-slate-200 bg-white p-3">
                                        <div className="flex flex-wrap justify-between gap-2">
                                          <p className="text-xs font-bold uppercase text-slate-500">
                                            Question {index + 1} · {question.type.replaceAll("_", " ")}
                                          </p>
                                          <p className="text-xs font-bold text-slate-600">Max: {question.maxMarks}</p>
                                        </div>

                                        <p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-slate-800">
                                          {question.prompt}
                                        </p>

                                        <div className="mt-3 rounded-lg bg-slate-50 p-3">
                                          <p className="text-xs font-bold text-slate-500">Student answer</p>
                                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                                            {question.answerText || "No answer submitted."}
                                          </p>
                                        </div>

                                        {question.answerId && !canEvaluate && question.marksAwarded !== null && (
                                          <div className="mt-3 rounded-lg bg-emerald-50 p-3">
                                            <p className="text-sm font-bold text-emerald-800">
                                              Marks: {question.marksAwarded}/{question.maxMarks}
                                            </p>
                                            {question.feedback && (
                                              <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-900">
                                                Feedback: {question.feedback}
                                              </p>
                                            )}
                                          </div>
                                        )}

                                        {canEvaluate && (
                                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                                            <div>
                                              <label className="mb-1 block text-xs font-bold text-slate-600">
                                                Marks (0–{question.maxMarks})
                                              </label>
                                              <input
                                                type="number"
                                                min={0}
                                                max={question.maxMarks}
                                                step={1}
                                                value={examReviewMarks[reviewKey] ?? ""}
                                                onChange={(event) => setExamReviewMarks((previous) => ({
                                                  ...previous,
                                                  [reviewKey]: event.target.value,
                                                }))}
                                                disabled={examReviewSavingId === reviewKey}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                              />
                                            </div>
                                            <div>
                                              <label className="mb-1 block text-xs font-bold text-slate-600">Feedback</label>
                                              <textarea
                                                rows={2}
                                                maxLength={5000}
                                                value={examReviewFeedback[reviewKey] ?? ""}
                                                onChange={(event) => setExamReviewFeedback((previous) => ({
                                                  ...previous,
                                                  [reviewKey]: event.target.value,
                                                }))}
                                                disabled={examReviewSavingId === reviewKey}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                              />
                                            </div>
                                            <div className="md:col-span-2">
                                              <button
                                                type="button"
                                                onClick={() => void evaluateExamAnswer(assignment.id, attempt.id, question)}
                                                disabled={examReviewSavingId === reviewKey}
                                                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                                              >
                                                {examReviewSavingId === reviewKey ? "Saving..." : "Save review"}
                                              </button>
                                            </div>
                                          </div>
                                        )}

                                        {!question.answerId && (
                                          <p className="mt-3 text-xs text-slate-500">This question was left unanswered.</p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </article>
                          ))}
                        </div>
                      </section>
                    </>
                      )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {active === "Attendance" && user.role === "STUDENT" && (
        <section className="p-5 md:p-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                YOUR LEARNING
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                My Attendance
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Your attendance history across all your active classes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadStudentAttendance()}
              disabled={studentAttendanceLoading}
              className="w-fit rounded-xl bg-[#315EBD] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#284F9F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {studentAttendanceLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {studentAttendanceError && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-bold">Unable to load attendance</p>
              <p className="mt-1">{studentAttendanceError}</p>
              <button
                type="button"
                onClick={() => void loadStudentAttendance()}
                className="mt-3 font-bold underline"
              >
                Try again
              </button>
            </div>
          )}

          {studentAttendanceLoading ? (
            <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading your attendance...
            </div>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  {
                    label: "Present",
                    count: studentAttendance.filter((item) => item.status === "PRESENT").length,
                    style: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    label: "Absent",
                    count: studentAttendance.filter((item) => item.status === "ABSENT").length,
                    style: "bg-red-50 text-red-700",
                  },
                  {
                    label: "Late",
                    count: studentAttendance.filter((item) => item.status === "LATE").length,
                    style: "bg-amber-50 text-amber-700",
                  },
                  {
                    label: "Excused",
                    count: studentAttendance.filter((item) => item.status === "EXCUSED").length,
                    style: "bg-slate-100 text-slate-700",
                  },
                  {
                    label: "Attendance rate",
                    count: studentAttendance.length
                      ? `${Math.round(
                          ((studentAttendance.filter((item) => item.status === "PRESENT").length +
                            studentAttendance.filter((item) => item.status === "LATE").length) /
                            studentAttendance.length) * 100
                        )}%`
                      : "0%",
                    style: "bg-blue-50 text-blue-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      {item.label}
                    </p>
                    <p className={`mt-2 text-2xl font-black ${item.style.split(" ").slice(1).join(" ")}`}>
                      {item.count}
                    </p>
                  </div>
                ))}
              </div>

              {studentAttendance.length === 0 ? (
                !studentAttendanceError && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <div className="text-4xl" aria-hidden="true">📅</div>
                    <h3 className="mt-3 text-lg font-bold text-slate-900">
                      No attendance records yet
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                      Your tutors&apos; attendance entries will appear here once they are marked.
                    </p>
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">
                      Attendance History
                    </h3>
                    <span className="text-xs text-slate-500">
                      {studentAttendance.length} record{studentAttendance.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {studentAttendance.map((record) => {
                    const statusStyle =
                      record.status === "PRESENT"
                        ? "bg-emerald-50 text-emerald-700"
                        : record.status === "ABSENT"
                          ? "bg-red-50 text-red-700"
                          : record.status === "LATE"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-700";

                    return (
                      <article
                        key={record.id}
                        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <h4 className="font-bold text-slate-900">
                            {record.batchName}
                          </h4>
                          <p className="mt-1 text-sm text-slate-500">
                            {new Date(record.attendanceDate).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                          {record.note && (
                            <p className="mt-2 text-sm text-slate-600">
                              Note: {record.note}
                            </p>
                          )}
                        </div>
                        <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${statusStyle}`}>
                          {record.status}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {active === "Attendance" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                ATTENDANCE MANAGEMENT
              </p>

              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Track Student Attendance
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Select a batch and date to view attendance records.
              </p>
            </div>

            <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Batch
                </label>

                <select
                  value={attendanceBatchId}
                  onChange={(event) => {
                    attendanceRequestId.current += 1;
                    attendanceStudentsRequestId.current += 1;
                    attendanceHistoryRequestId.current += 1;
                    attendanceStudentsBatchIdRef.current = null;
                    setAttendanceHistoryRecords([]);
                    setAttendanceHistoryError("");
                    setAttendanceHistoryLoading(false);
                    setAttendanceLoading(false);
                    setAttendanceStudentsLoading(false);
                    setAttendanceStudents([]);
                    setAttendanceStudentsError("");
                    setAttendanceBatchId(event.target.value);
                    setAttendanceRecords([]);
                    setAttendanceSummary({
                      total: 0,
                      totalStudents: 0,
                      marked: 0,
                      unmarked: 0,
                      present: 0,
                      absent: 0,
                      late: 0,
                      excused: 0,
                      completionPercentage: 0,
                      attendancePercentage: 0,
                    });
                    setAttendanceError("");
                    setAttendanceSuccess("");
                  }}
                  disabled={batchesLoading || attendanceLoading}
                  className="w-full min-w-56 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                >
                  <option value="">
                    {batchesLoading ? "Loading batches..." : "Select batch"}
                  </option>

                  {batches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                      {batch.status === "ARCHIVED" ? " • Archived" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Date
                </label>

                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(event) => {
                    attendanceRequestId.current += 1;
                    setAttendanceLoading(false);
                    setAttendanceDate(event.target.value);
                    setAttendanceRecords([]);
                    setAttendanceSummary({
                      total: 0,
                      totalStudents: 0,
                      marked: 0,
                      unmarked: 0,
                      present: 0,
                      absent: 0,
                      late: 0,
                      excused: 0,
                      completionPercentage: 0,
                      attendancePercentage: 0,
                    });
                    setAttendanceError("");
                    setAttendanceSuccess("");
                  }}
                  disabled={attendanceLoading}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>

          {attendanceError && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {attendanceError}
            </div>
          )}

          {attendanceSuccess && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              {attendanceSuccess}
            </div>
          )}

          {!attendanceBatchId && (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <div className="text-4xl">📋</div>
              <h3 className="mt-4 text-lg font-black text-slate-900">
                Select a batch
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Choose a batch above to view its attendance records.
              </p>
            </div>
          )}

          {attendanceBatchId && (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Total Students
                  </p>
                  <p className="mt-2 text-3xl font-black text-slate-900">
                    {attendanceSummary.totalStudents}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Marked
                  </p>
                  <p className="mt-2 text-3xl font-black text-emerald-700">
                    {attendanceSummary.marked}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                    {attendanceDate ? "Unmarked" : "Unmarked (Daily)"}
                  </p>
                  <p className="mt-2 text-3xl font-black text-amber-700">
                    {attendanceDate ? attendanceSummary.unmarked : "N/A"}
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    {attendanceDate ? "Completion" : "Completion (Daily)"}
                  </p>
                  <p className="mt-2 text-3xl font-black text-blue-700">
                    {attendanceDate
                      ? `${attendanceSummary.completionPercentage}%`
                      : "N/A"}
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-200 bg-violet-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
                    Attendance Rate
                  </p>
                  <p className="mt-2 text-3xl font-black text-violet-700">
                    {attendanceSummary.attendancePercentage}%
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-black text-slate-900">
                    Attendance records
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {attendanceDate
                      ? `Showing records for ${attendanceDate}`
                      : "Showing all attendance records for this batch"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportAttendanceCsv}
                    disabled={attendanceLoading || attendanceRecords.length === 0}
                    className="rounded-xl border border-teal-200 bg-white px-5 py-3 text-sm font-bold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    ↓ Export CSV
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void loadAttendance(attendanceBatchId, attendanceDate)
                    }
                    disabled={attendanceLoading}
                    className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {attendanceLoading ? "Loading..." : "↻ Refresh"}
                  </button>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-black text-slate-900">
                        Mark Attendance
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Select a status for each student for {attendanceDate}.
                      </p>
                    </div>

                    {attendanceStudentsLoading && (
                      <span className="text-xs font-bold text-slate-500">
                        Loading students...
                      </span>
                    )}
                  </div>
                </div>

                {attendanceStudentsError && (
                  <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {attendanceStudentsError}
                  </div>
                )}

                {!attendanceStudentsLoading &&
                  !attendanceStudentsError &&
                  attendanceStudents.length === 0 && (
                    <div className="px-6 py-10 text-center">
                      <div className="text-3xl">👨‍🎓</div>
                      <p className="mt-3 font-bold text-slate-900">
                        No students in this batch
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Add students to the batch before marking attendance.
                      </p>
                    </div>
                  )}

                {attendanceStudents.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {attendanceStudents.map((student) => {
                      const existingAttendance = attendanceRecords.find(
                        (record) => record.studentId === student.id
                      );

                      return (
                        <AttendanceStudentRow
                          key={student.id}
                          student={student}
                          existingAttendance={existingAttendance}
                          readOnly={
                            batches.find((batch) => batch.id === attendanceBatchId)
                              ?.status !== "ACTIVE"
                          }
                          isMarking={markingAttendanceStudentId === student.id}
                          note={attendanceNotes[student.id] ?? ""}
                          onNoteChange={(studentId, value) =>
                            setAttendanceNotes((current) => ({
                              ...current,
                              [studentId]: value,
                            }))
                          }
                          onMark={(studentId, status, note) => {
                            void markAttendance(studentId, status, note);
                          }}
                          onUpdate={(attendanceId, studentId, status) => {
                            void updateAttendance(attendanceId, studentId, status);
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {attendanceLoading ? (
                <div
                  role="status"
                  className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm font-medium text-slate-500"
                >
                  Loading attendance records...
                </div>
              ) : attendanceRecords.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
                  <div className="text-4xl">📝</div>
                  <h3 className="mt-4 text-lg font-black text-slate-900">
                    No attendance records
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    No attendance has been recorded for this batch and date yet.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                            Student
                          </th>
                          <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                            Status
                          </th>
                          <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                            Note
                          </th>
                          <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                            Date
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100 bg-white">
                        {attendanceRecords.map((record) => (
                          <tr key={record.id} className="transition hover:bg-slate-50">
                            <td className="px-5 py-4">
                              <p className="font-bold text-slate-900">
                                {record.studentName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {record.studentEmail}
                              </p>
                              {record.membershipStatus !== "ACTIVE" && (
                                <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                  {record.membershipStatus === "REMOVED" ? "Removed from batch" : "Inactive in batch"}
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                                  record.status === "PRESENT"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : record.status === "ABSENT"
                                      ? "bg-red-50 text-red-700"
                                      : record.status === "LATE"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-blue-50 text-blue-700"
                                }`}
                              >
                                {record.status}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-600">
                              {record.note || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                              {record.attendanceDate.slice(0, 10)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                      ATTENDANCE ARCHIVE
                    </p>
                    <h3 className="mt-1 text-xl font-black text-slate-900">
                      Attendance History
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      View previous attendance dates and student-wise records.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadAttendanceHistory(attendanceBatchId)}
                    disabled={attendanceHistoryLoading || !attendanceBatchId}
                    className="rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-bold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {attendanceHistoryLoading ? "Loading..." : "↻ Refresh history"}
                  </button>
                </div>

                {attendanceHistoryError && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {attendanceHistoryError}
                  </div>
                )}

                {attendanceHistoryLoading && attendanceHistoryRecords.length === 0 && (
                  <p className="mt-5 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                    Loading attendance history...
                  </p>
                )}

                {!attendanceHistoryLoading &&
                  !attendanceHistoryError &&
                  attendanceHistoryDays.length === 0 && (
                    <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-5 py-8 text-center">
                      <p className="text-3xl">📅</p>
                      <p className="mt-2 font-bold text-slate-800">
                        No attendance history yet
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Previous attendance dates will appear here after records are saved.
                      </p>
                    </div>
                  )}

                {attendanceHistoryDays.length > 0 && (
                  <div className="mt-5 space-y-3">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-500">Attendance days</p>
                        <p className="mt-1 text-2xl font-black text-slate-900">
                          {attendanceHistoryDays.length}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-500">Total records</p>
                        <p className="mt-1 text-2xl font-black text-slate-900">
                          {attendanceHistoryRecords.length}
                        </p>
                      </div>
                      <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1">
                        <p className="text-xs font-semibold text-slate-500">Present + Late</p>
                        <p className="mt-1 text-2xl font-black text-emerald-700">
                          {attendanceHistoryRecords.filter(
                            (record) => record.status === "PRESENT" || record.status === "LATE"
                          ).length}
                        </p>
                      </div>
                    </div>

                    {attendanceHistoryDays.map((day) => (
                      <details
                        key={day.date}
                        className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <summary className="flex cursor-pointer list-none flex-col gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-teal-50 px-3 py-2 text-center">
                              <p className="text-xs font-black text-teal-800">
                                {day.date.slice(8, 10)}
                              </p>
                              <p className="text-[10px] font-bold uppercase text-teal-700">
                                {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", {
                                  month: "short",
                                })}
                              </p>
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", {
                                  weekday: "long",
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                })}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {day.records.length} attendance records
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                              P: {day.present}
                            </span>
                            <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">
                              A: {day.absent}
                            </span>
                            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                              L: {day.late}
                            </span>
                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-700">
                              E: {day.excused}
                            </span>
                            <span className="px-1 text-slate-400 transition group-open:rotate-180">
                              ▼
                            </span>
                          </div>
                        </summary>

                        <div className="overflow-x-auto border-t border-slate-200">
                          <table className="min-w-full divide-y divide-slate-100">
                            <thead className="bg-slate-50">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                                  Student
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                                  Status
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                                  Note
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                                  Action
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {day.records.map((record) => (
                                <tr key={record.id}>
                                  <td className="px-4 py-3">
                                    <p className="text-sm font-bold text-slate-800">
                                      {record.studentName}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      {record.studentEmail}
                                    </p>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                                      record.status === "PRESENT"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : record.status === "ABSENT"
                                          ? "bg-red-50 text-red-700"
                                          : record.status === "LATE"
                                            ? "bg-amber-50 text-amber-700"
                                            : "bg-blue-50 text-blue-700"
                                    }`}>
                                      {record.status}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-slate-600">
                                    {record.note || "—"}
                                  </td>
                                  <td className="px-4 py-3">
                                    {record.membershipStatus === "ACTIVE" &&
                                    batches.some(
                                      (batch) =>
                                        batch.id === attendanceBatchId &&
                                        batch.status === "ACTIVE"
                                    ) ? (
                                      <button
                                        type="button"
                                        onClick={() => void deleteAttendance(record.id)}
                                        disabled={Boolean(deletingAttendanceId)}
                                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        {deletingAttendanceId === record.id ? "Deleting..." : "Delete"}
                                      </button>
                                    ) : (
                                      <span className="text-xs font-semibold text-slate-400">
                                        Read-only
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </section>
      )}


      {active === "Fees" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                FEE MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Fees & Payments
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage student fee plans, discounts, due dates and payments.
              </p>
            </div>

            <div className="min-w-[240px]">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Batch
              </label>
              <select
                value={feeBatchId}
                onChange={(event) => {
                  const nextBatchId = event.target.value;
                  ++feePaymentsRequestRef.current;
                  setFeeBatchId(nextBatchId);
                  setFeePayments([]);
                  setFeePaymentsLoading(Boolean(nextBatchId));
                  setFeeStudentId("");
                  setFeesError("");
                  setFeesSuccess("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">Select batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {feesError && (
            <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {feesError}
            </div>
          )}

          {feesSuccess && (
            <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              {feesSuccess}
            </div>
          )}

          {feesLoading ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm font-semibold text-slate-500">
              Loading fee plans...
            </div>
          ) : !feeBatchId ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm font-semibold text-slate-500">
              Select a batch to view fee plans.
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Fee Plans
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {feePlans.length} plan{feePlans.length === 1 ? "" : "s"} found for this batch.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setFeeFormOpen(true)}
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  + Add Fee Plan
                </button>
              </div>

              {feePlans.length === 0 ? (
                <div className="mt-6 rounded-xl bg-slate-50 p-8 text-center text-sm font-semibold text-slate-500">
                  No fee plans found for this batch.
                </div>
              ) : (
                <div className="mt-6 overflow-x-auto">
                  <table className="min-w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-bold uppercase tracking-wide text-slate-400">
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Cycle</th>
                        <th className="px-4 py-3">Due Day</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feePlans.map((plan) => (
                        <tr key={plan.id} className="border-b border-slate-50">
                          <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                            {plan.student?.name || "Unknown student"}
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                            {plan.title}
                          </td>
                          <td className="px-4 py-4 text-sm font-bold text-slate-900">
                            ₹{plan.amount - plan.discount}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            {plan.billingCycle.replace("_", " ")}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            {plan.dueDay ?? "—"}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                plan.status === "ACTIVE"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : plan.status === "PAUSED"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {plan.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}



{feeFormOpen && user.role === "TUTOR" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  FEE PLAN MODAL
                </p>
                <h3 className="mt-2 text-xl font-black text-slate-900">
                  {editingFeePlanId ? "Edit Fee Plan" : "Add Fee Plan"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Configure the student&apos;s tuition fee structure.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFeeFormOpen(false);
                  setEditingFeePlanId(null);
                }}
                className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Student
                </label>
                <select
                  value={feeStudentId}
                  onChange={(event) => setFeeStudentId(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select student</option>
                  {feeStudentsLoading ? (
                    <option value="" disabled>Loading students...</option>
                  ) : feeStudents.length === 0 ? (
                    <option value="" disabled>No students in this batch</option>
                  ) : (
                    feeStudents.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Fee Plan Title
                </label>
                <input
                  value={feeTitle}
                  onChange={(event) => setFeeTitle(event.target.value)}
                  placeholder="e.g. Monthly Physics Tuition"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Amount
                </label>
                <input
                  type="number"
                  min="1"
                  value={feeAmount}
                  onChange={(event) => setFeeAmount(event.target.value)}
                  placeholder="2000"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Discount
                </label>
                <input
                  type="number"
                  min="0"
                  value={feeDiscount}
                  onChange={(event) => setFeeDiscount(event.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Billing Cycle
                </label>
                <select
                  value={feeBillingCycle}
                  onChange={(event) =>
                    setFeeBillingCycle(
                      event.target.value as FeePlanRecord["billingCycle"]
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                  <option value="HALF_YEARLY">Half Yearly</option>
                  <option value="YEARLY">Yearly</option>
                  <option value="ONE_TIME">One Time</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Due Day
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={feeDueDay}
                  onChange={(event) => setFeeDueDay(event.target.value)}
                  placeholder="10"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Start Date
                </label>
                <input
                  type="date"
                  value={feeStartDate}
                  onChange={(event) => setFeeStartDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Note
                </label>
                <textarea
                  value={feeNote}
                  onChange={(event) => setFeeNote(event.target.value)}
                  rows={3}
                  placeholder="Optional note..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setFeeFormOpen(false);
                  setEditingFeePlanId(null);
                }}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={feeSaving}
                onClick={async () => {
                  if (!feeBatchId || !feeStudentId || !feeTitle.trim()) {
                    setFeesError(
                      "Batch, student and fee plan title are required."
                    );
                    return;
                  }

                  const amount = Number(feeAmount);
                  const discount = Number(feeDiscount || 0);
                  const dueDay = feeDueDay
                    ? Number(feeDueDay)
                    : undefined;

                  if (!Number.isInteger(amount) || amount <= 0) {
                    setFeesError("Fee amount must be a positive integer.");
                    return;
                  }

                  if (
                    !Number.isInteger(discount) ||
                    discount < 0 ||
                    discount > amount
                  ) {
                    setFeesError(
                      "Discount must be valid and cannot exceed the fee."
                    );
                    return;
                  }

                  if (
                    dueDay !== undefined &&
                    (!Number.isInteger(dueDay) ||
                      dueDay < 1 ||
                      dueDay > 31)
                  ) {
                    setFeesError("Due day must be between 1 and 31.");
                    return;
                  }

                  setFeeSaving(true);
                  setFeesError("");
                  setFeesSuccess("");

                  try {
                    const response = await fetch("/api/fees/plans", {
                      method: "POST",
                      credentials: "include",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        studentId: feeStudentId,
                        batchId: feeBatchId,
                        title: feeTitle.trim(),
                        amount,
                        billingCycle: feeBillingCycle,
                        dueDay,
                        discount,
                        status: "ACTIVE",
                        startDate: feeStartDate,
                        note: feeNote.trim() || undefined,
                      }),
                    });

                    const data = await response.json();

                    if (!response.ok || !data.success) {
                      throw new Error(
                        data.error || "Unable to create fee plan."
                      );
                    }

                    setFeesSuccess("Fee plan created successfully.");
                    setFeeFormOpen(false);
                    setEditingFeePlanId(null);
                    setFeeTitle("");
                    setFeeStudentId("");
                    setFeeAmount("");
                    setFeeDiscount("0");
                    setFeeBillingCycle("MONTHLY");
                    setFeeDueDay("");
                    setFeeStartDate(
                      new Date().toISOString().slice(0, 10)
                    );
                    setFeeNote("");

                    await loadFeePlans(feeBatchId);
                  } catch (error) {
                    setFeesError(
                      error instanceof Error
                        ? error.message
                        : "Unable to create fee plan."
                    );
                  } finally {
                    setFeeSaving(false);
                  }
                }}
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {feeSaving ? "Saving..." : "Save Fee Plan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {active === "Fees" && user.role === "TUTOR" && feeBatchId && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-900">Record Payment</h3>
              <p className="mt-1 text-sm text-slate-500">Record a payment against an active fee plan.</p>
            </div>
            {feePlans.some((plan) => plan.status === "ACTIVE") && (
              <button
                type="button"
                onClick={() => setPaymentFormOpen((open) => !open)}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {paymentFormOpen ? "Close Form" : "+ Record Payment"}
              </button>
            )}
          </div>

          {!feePlans.some((plan) => plan.status === "ACTIVE") ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-6 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No active fee plans available.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create a fee plan first to record a payment.
              </p>
            </div>
          ) : paymentFormOpen ? (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Fee Plan</label>
                <select
                  value={paymentFeePlanId}
                  onChange={(event) => {
                    const plan = feePlans.find((item) => item.id === event.target.value);
                    setPaymentFeePlanId(event.target.value);
                    setPaymentStudentId(plan?.studentId ?? "");
                    setPaymentAmount(plan ? String(Math.max(0, plan.amount - plan.discount)) : "");
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold"
                >
                  <option value="">Select active fee plan</option>
                  {feePlans.filter((plan) => plan.status === "ACTIVE").map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {(plan.student?.name || "Student") + " — " + plan.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Amount (₹)</label>
                <input type="number" min="1" step="1" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold" placeholder="Enter amount" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Payment Date</label>
                <input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Payment Method</label>
                <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as FeePaymentRecord["paymentMethod"])} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold">
                  <option value="CASH">Cash</option><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CARD">Card</option><option value="CHEQUE">Cheque</option><option value="OTHER">Other</option>
                </select>
              </div>
              <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Payment status will remain <strong>PENDING</strong> until receipt is confirmed. A transaction reference alone does not confirm payment.
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Reference (optional)</label>
                <input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold" placeholder="Transaction / receipt reference" />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Note (optional)</label>
                <textarea value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold" placeholder="Optional payment note" />
              </div>
              <p className="md:col-span-2 text-xs text-slate-500">
                Student is linked automatically from the selected fee plan.
              </p>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="button"
                  disabled={paymentSaving}
                  onClick={async () => {
                    setFeesError("");
                    setFeesSuccess("");

                    const amount = Number(paymentAmount);
                    if (!paymentFeePlanId || !paymentStudentId || !paymentDate) {
                      setFeesError("Please select a fee plan and payment date.");
                      return;
                    }
                    if (!Number.isSafeInteger(amount) || amount <= 0) {
                      setFeesError("Payment amount must be a positive whole number.");
                      return;
                    }

                    setPaymentSaving(true);
                    try {
                      const response = await fetch("/api/fees/payments", {
                        method: "POST",
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          studentId: paymentStudentId,
                          feePlanId: paymentFeePlanId,
                          amount,
                          paymentDate: new Date(`${paymentDate}T12:00:00.000Z`).toISOString(),
                          paymentMethod,
                          reference: paymentReference.trim() || undefined,
                          note: paymentNote.trim() || undefined,
                        }),
                      });

                      const result = await response.json().catch(() => null);
                      if (!response.ok || !result?.success) {
                        throw new Error(result?.message || "Could not record the payment.");
                      }

                      setFeesSuccess(result.message || "Payment recorded successfully.");
                      setPaymentFormOpen(false);
                      setPaymentStudentId("");
                      setPaymentFeePlanId("");
                      setPaymentAmount("");
                      setPaymentDate(new Date().toISOString().slice(0, 10));
                      setPaymentMethod("CASH");
                      setPaymentReference("");
                      setPaymentNote("");
                      await loadFeePayments(feeBatchId);
                    } catch (error) {
                      setFeesError(error instanceof Error ? error.message : "Could not record the payment.");
                    } finally {
                      setPaymentSaving(false);
                    }
                  }}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {paymentSaving ? "Saving Payment..." : "Save Payment"}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {active === "Fees" && user.role === "TUTOR" && feeBatchId && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <h3 className="text-lg font-black text-slate-900">Fee Plan Reconciliation</h3>
          <p className="mt-1 text-sm text-slate-500">
            Payment status and balance for one billing cycle of each fee plan.
          </p>

          {feePlans.length === 0 ? (
            <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No fee plans available for this batch.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {feePlans.map((plan) => {
                const planPayments = feePayments.filter(
                  (payment) => payment.feePlanId === plan.id
                );
                const totals = planPayments.reduce(
                  (result, payment) => {
                    const amount = Number(payment.amount);
                    if (!Number.isFinite(amount) || amount < 0) return result;
                    if (payment.status === "PAID") result.paid += amount;
                    else if (payment.status === "PENDING") result.pending += amount;
                    else if (payment.status === "FAILED") result.failed += amount;
                    else if (payment.status === "REFUNDED") result.refunded += amount;
                    return result;
                  },
                  { paid: 0, pending: 0, failed: 0, refunded: 0 }
                );

                const payable = Math.max(0, Number(plan.amount) - Number(plan.discount));
                const balance = Math.max(0, payable - totals.paid);
                const latest = planPayments.reduce<string | null>((current, payment) => {
                  if (!current || new Date(payment.paymentDate).getTime() > new Date(current).getTime()) {
                    return payment.paymentDate;
                  }
                  return current;
                }, null);
                const money = (value: number) =>
                  `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

                const metrics = [
                  { label: "Cycle payable", value: payable, style: "bg-slate-50 text-slate-900" },
                  { label: "Collected (all records)", value: totals.paid, style: "bg-emerald-50 text-emerald-800" },
                  { label: "Pending", value: totals.pending, style: "bg-amber-50 text-amber-800" },
                  { label: "Failed", value: totals.failed, style: "bg-rose-50 text-rose-800" },
                  { label: "Refunded", value: totals.refunded, style: "bg-violet-50 text-violet-800" },
                  { label: "One-cycle reference balance", value: balance, style: "bg-slate-100 text-slate-900" },
                ];

                return (
                  <article key={plan.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900">{plan.title}</h4>
                        <p className="mt-1 text-xs text-slate-500">
                          {plan.student?.name || "Unknown student"} · {plan.billingCycle.replace(/_/g, " ")}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                        {plan.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {metrics.map((item) => (
                        <div key={item.label} className={`rounded-lg p-3 ${item.style}`}>
                          <p className="text-xs font-semibold">{item.label}</p>
                          <p className="mt-1 font-black">{money(item.value)}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                      <span>{planPayments.length} payment record{planPayments.length === 1 ? "" : "s"}</span>
                      <span>
                        Latest payment: {latest ? new Date(latest).toLocaleDateString("en-IN") : "None"}
                      </span>
                    </div>

                    {totals.paid > payable && (
                      <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                        Recorded paid exceeds one-cycle fee by: {money(totals.paid - payable)}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <p className="mt-4 text-xs text-slate-500">
            Reference balance compares one cycle payable with all confirmed payments recorded against this plan.
            It is not a current-cycle or lifetime overdue balance; billing-period invoices are not tracked yet.
          </p>
        </section>
      )}

      {active === "Fees" && user.role === "TUTOR" && feeBatchId && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-900">Payment History</h3>
              <p className="mt-1 text-sm text-slate-500">
                {feePaymentsLoading
                  ? "Loading payment records..."
                  : `${feePayments.length} payment${feePayments.length === 1 ? "" : "s"} recorded for this batch.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportFeePaymentsCsv}
                disabled={feePaymentsLoading || feePayments.length === 0}
                className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                ↓ Export CSV
              </button>
              <button
                type="button"
                onClick={() => void loadFeePayments(feeBatchId)}
                disabled={feePaymentsLoading}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {feePaymentsLoading ? "Loading..." : "Refresh Payments"}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Net Collected", amount: feePaymentTotals.paid - feePaymentTotals.refunded, style: "border-teal-200 bg-teal-50 text-teal-800", hint: "Paid minus refunded records" },
              { label: "Gross Paid", amount: feePaymentTotals.paid, style: "border-emerald-200 bg-emerald-50 text-emerald-800", hint: "All confirmed paid payments" },
              { label: "Pending", amount: feePaymentTotals.pending, style: "border-amber-200 bg-amber-50 text-amber-800", hint: "Not yet confirmed" },
              { label: "Failed", amount: feePaymentTotals.failed, style: "border-rose-200 bg-rose-50 text-rose-800", hint: "Failed payment records" },
              { label: "Refunded", amount: feePaymentTotals.refunded, style: "border-violet-200 bg-violet-50 text-violet-800", hint: "Refunded payment records" },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl border p-4 ${item.style}`}>
                <p className="text-xs font-bold uppercase tracking-wide">{item.label}</p>
                <p className="mt-2 text-2xl font-black">₹{item.amount.toLocaleString("en-IN")}</p>
                <p className="mt-1 text-xs">{item.hint}</p>
              </div>
            ))}
          </div>

          {feePaymentsLoading ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm font-semibold text-slate-500">
              Loading payment records...
            </div>
          ) : feePayments.length === 0 ? (
            <div className="mt-6 rounded-xl bg-slate-50 p-8 text-center text-sm font-semibold text-slate-500">
              No payments recorded for this batch yet.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-bold uppercase tracking-wide text-slate-400">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Fee Plan</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {feePayments.map((payment) => (
                    <tr key={payment.id} className="border-b border-slate-50">
                      <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                        {payment.student?.name || "Unknown student"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        <div className="font-semibold">
                          {payment.feePlan?.title || "Fee plan"}
                        </div>
                        {payment.feePlan?.status && (
                          <span
                            className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                              payment.feePlan.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700"
                                : payment.feePlan.status === "PAUSED"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {payment.feePlan.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-slate-900">
                        ₹{payment.amount}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {new Date(payment.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {payment.paymentMethod.replace(/_/g, " ")}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-slate-700">
                        {payment.status}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {payment.reference || "—"}
                      </td>
                      <td className="px-4 py-4">
                        {payment.status === "PENDING" && payment.paymentMethod === "CASH" ? (
                          <button
                            type="button"
                            onClick={() => confirmCashPayment(payment.id)}
                            disabled={paymentConfirmingId === payment.id}
                            className="whitespace-nowrap rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                            title="Confirm only after you have actually received the cash."
                          >
                            {paymentConfirmingId === payment.id
                              ? "Confirming..."
                              : "Confirm cash received"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {active === "Schedule" && user.role === "TUTOR" && (
        <section className="mx-5 mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 md:mx-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                CLASS SCHEDULE
              </p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">
                Weekly Schedule
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage recurring class timings for each batch.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-[240px]">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Batch
                </label>
                <select
                  value={scheduleBatchId}
                  onChange={(event) => {
                    scheduleRequestIdRef.current += 1;
                    setScheduleBatchId(event.target.value);
                    setScheduleRecords([]);
                    setScheduleLoading(false);
                    setScheduleSuccess("");
                    setScheduleError("");
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="">Select batch</option>
                  {batches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingScheduleId(null);
                  setScheduleDayOfWeek("MONDAY");
                  setScheduleStartTime("18:00");
                  setScheduleEndTime("19:00");
                  setScheduleMode("OFFLINE");
                  setScheduleLocation("");
                  setScheduleMeetingUrl("");
                  setScheduleStatus("ACTIVE");
                  setScheduleError("");
                  setScheduleSuccess("");
                  setScheduleFormOpen(true);
                }}
                disabled={!scheduleBatchId}
                className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-black text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Add Schedule
              </button>
            </div>
          </div>

          {scheduleLoading && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
              <div className="text-3xl">◷</div>
              <p className="mt-3 text-sm font-semibold text-slate-600">
                Loading schedule...
              </p>
            </div>
          )}

          {scheduleError && !scheduleFormOpen && (
            <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {scheduleError}
            </div>
          )}

          {scheduleSuccess && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              {scheduleSuccess}
            </div>
          )}

          {!scheduleLoading && !scheduleError && scheduleBatchId && scheduleRecords.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
              <div className="text-5xl">🗓️</div>
              <h3 className="mt-4 text-lg font-black text-slate-900">
                No schedules yet
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Add the recurring class timetable for this batch.
              </p>
            </div>
          )}

          {!scheduleBatchId && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
              <div className="text-5xl">📚</div>
              <h3 className="mt-4 text-lg font-black text-slate-900">
                Select a batch
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Choose a batch to view and manage its weekly schedule.
              </p>
            </div>
          )}


          {!scheduleLoading && scheduleBatchId && scheduleRecords.length > 0 && (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              {[
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
              ].map((day) => {
                const daySchedules = scheduleRecords
                  .filter((schedule) => schedule.dayOfWeek === day)
                  .sort((a, b) =>
                    a.startTime.localeCompare(b.startTime)
                  );

                return (
                  <div
                    key={day}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900">
                        {day.charAt(0) + day.slice(1).toLowerCase()}
                      </h3>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-500 ring-1 ring-slate-200">
                        {daySchedules.length}{" "}
                        {daySchedules.length === 1 ? "class" : "classes"}
                      </span>
                    </div>

                    {daySchedules.length === 0 ? (
                      <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-5 text-center text-xs font-semibold text-slate-400">
                        No class scheduled
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {daySchedules.map((schedule) => (
                          <div
                            key={schedule.id}
                            className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-base font-black text-slate-900">
                                  {schedule.startTime} – {schedule.endTime}
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">
                                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                                    {schedule.mode}
                                  </span>

                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                      schedule.status === "ACTIVE"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-red-50 text-red-700"
                                    }`}
                                  >
                                    {schedule.status}
                                  </span>
                                </div>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingScheduleId(schedule.id);
                                    setScheduleDayOfWeek(schedule.dayOfWeek);
                                    setScheduleStartTime(schedule.startTime);
                                    setScheduleEndTime(schedule.endTime);
                                    setScheduleMode(schedule.mode);
                                    setScheduleLocation(
                                      schedule.location ?? ""
                                    );
                                    setScheduleMeetingUrl(
                                      schedule.meetingUrl ?? ""
                                    );
                                    setScheduleStatus(schedule.status);
                                    setScheduleError("");
                                    setScheduleSuccess("");
                                    setScheduleFormOpen(true);
                                  }}
                                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void deleteSchedule(schedule.id)
                                  }
                                  disabled={
                                    scheduleDeletingId === schedule.id
                                  }
                                  className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {scheduleDeletingId === schedule.id
                                    ? "Deleting..."
                                    : "Delete"}
                                </button>
                              </div>
                            </div>

                            {schedule.location && (
                              <p className="mt-3 text-sm font-semibold text-slate-600">
                                📍 {schedule.location}
                              </p>
                            )}

                            {schedule.meetingUrl && (
                              <a
                                href={schedule.meetingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 block truncate text-sm font-bold text-teal-600 hover:text-teal-700"
                              >
                                🔗 Join meeting
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {scheduleFormOpen && user.role === "TUTOR" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  {editingScheduleId ? "EDIT SCHEDULE" : "NEW SCHEDULE"}
                </p>
                <h2 className="mt-2 text-2xl font-black text-slate-900">
                  {editingScheduleId
                    ? "Update Class Schedule"
                    : "Add Class Schedule"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Configure the recurring class timing for this batch.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScheduleFormOpen(false);
                  setEditingScheduleId(null);
                }}
                className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Day
                </label>
                <select
                  value={scheduleDayOfWeek}
                  onChange={(event) =>
                    setScheduleDayOfWeek(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                >
                  {[
                    "MONDAY",
                    "TUESDAY",
                    "WEDNESDAY",
                    "THURSDAY",
                    "FRIDAY",
                    "SATURDAY",
                    "SUNDAY",
                  ].map((day) => (
                    <option key={day} value={day}>
                      {day.charAt(0) + day.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Mode
                </label>
                <select
                  value={scheduleMode}
                  onChange={(event) =>
                    setScheduleMode(
                      event.target.value as ScheduleRecord["mode"]
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="OFFLINE">Offline</option>
                  <option value="ONLINE">Online</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Start Time
                </label>
                <input
                  type="time"
                  value={scheduleStartTime}
                  onChange={(event) =>
                    setScheduleStartTime(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  End Time
                </label>
                <input
                  type="time"
                  value={scheduleEndTime}
                  onChange={(event) =>
                    setScheduleEndTime(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Location
                </label>
                <input
                  type="text"
                  value={scheduleLocation}
                  onChange={(event) =>
                    setScheduleLocation(event.target.value)
                  }
                  placeholder="e.g. Room 204 / Tutor Home"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Meeting URL
                </label>
                <input
                  type="url"
                  value={scheduleMeetingUrl}
                  onChange={(event) =>
                    setScheduleMeetingUrl(event.target.value)
                  }
                  placeholder="https://meet.google.com/..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Status
                </label>
                <select
                  value={scheduleStatus}
                  onChange={(event) =>
                    setScheduleStatus(
                      event.target.value as ScheduleRecord["status"]
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>

            {scheduleError && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {scheduleError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setScheduleFormOpen(false);
                  setEditingScheduleId(null);
                }}
                disabled={scheduleSaving}
                className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void saveSchedule()}
                disabled={scheduleSaving || !scheduleBatchId}
                className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {scheduleSaving
                  ? "Saving..."
                  : editingScheduleId
                    ? "Update Schedule"
                    : "Create Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="border-b border-slate-200 px-6 py-5 md:px-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                    PROFILE SETTINGS
                  </p>

                  <h2 className="mt-2 text-2xl font-black">
                    Edit your profile
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Update your information and save it to PostgreSQL.
                  </p>
                </div>

                <button type="button"
                  onClick={closeProfileEditor}
                  disabled={savingProfile}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-5 p-6 md:p-8">
              {profileSaveError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {profileSaveError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Phone
                </label>

                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Enter phone number"
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 outline-none"
                />

                <p className="mt-1 text-xs text-slate-400">
                  Phone editing will be enabled in the account settings phase.
                </p>
              </div>

              {user.role === "TUTOR" && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Bio
                    </label>

                    <textarea
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      rows={5}
                      maxLength={1000}
                      placeholder="Tell students and parents about your teaching experience..."
                      className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />

                    <p className="mt-1 text-right text-xs text-slate-400">
                      {bio.length}/1000
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Subjects
                    </label>

                    <input
                      type="text"
                      value={subjects}
                      onChange={(event) => setSubjects(event.target.value)}
                      maxLength={300}
                      placeholder="Mathematics, Physics, Chemistry"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Experience
                    </label>

                    <input
                      type="number"
                      min="0"
                      max="80"
                      step="1"
                      value={experienceYears}
                      onChange={(event) =>
                        setExperienceYears(event.target.value)
                      }
                      placeholder="Years of teaching experience"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Qualification
                    </label>

                    <input
                      type="text"
                      value={qualification}
                      onChange={(event) => setQualification(event.target.value)}
                      maxLength={200}
                      placeholder="e.g. B.Sc, M.Sc, B.Ed"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      Enter accurate qualification details.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Teaching Language
                    </label>

                    <input
                      type="text"
                      value={teachingLanguage}
                      onChange={(event) => setTeachingLanguage(event.target.value)}
                      maxLength={120}
                      placeholder="e.g. Bengali, English, Hindi"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                </>
              )}

              {user.role === "STUDENT" && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Class
                    </label>

                    <input
                      type="text"
                      value={className}
                      onChange={(event) => setClassName(event.target.value)}
                      maxLength={100}
                      placeholder="Class 10, Class 12, B.Tech 1st Year..."
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      School / College
                    </label>

                    <input
                      type="text"
                      value={school}
                      onChange={(event) => setSchool(event.target.value)}
                      maxLength={200}
                      placeholder="Enter your school or college"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end md:px-8">
              <button
                type="button"
                onClick={closeProfileEditor}
                disabled={savingProfile}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 md:px-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
                  Batch Management
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">
                  {selectedBatch.name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage students enrolled in this batch.
                </p>
              </div>

              <button
                type="button"
                onClick={closeBatchDetails}
                disabled={batchStudentsLoading || Boolean(batchStudentActionId)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Close batch details"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 px-6 py-6 md:px-8">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Subject
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedBatch.subject || "Not set"}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Class
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedBatch.className || "Not set"}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Mode
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {selectedBatch.mode}
                  </p>
                </div>

                <div className="rounded-2xl bg-teal-50 p-4">
                  <p className="text-xs font-semibold text-teal-600">
                    Students
                  </p>
                  <p className="mt-1 text-xl font-black text-teal-800">
                    {batchStudents.length}
                  </p>
                </div>
              </div>

              <div className="mb-5 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <div className="mb-3">
                  <h4 className="text-sm font-black text-slate-900">
                    Add Student to This Batch
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Search registered students by name, email or phone and add them to this batch.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={batchStudentSearch}
                    onChange={(event) => {
                      setBatchStudentSearch(event.target.value);
                      setBatchStudentSearchError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        void searchBatchStudents();
                      }
                    }}
                    placeholder="Search by name, email or phone"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                  />

                  <button
                    type="button"
                    onClick={() => void searchBatchStudents()}
                    disabled={batchStudentSearchLoading}
                    className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {batchStudentSearchLoading ? "Searching..." : "Search"}
                  </button>
                </div>

                {batchStudentSearchError && (
                  <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {batchStudentSearchError}
                  </p>
                )}

                {batchStudentSearchResults.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {batchStudentSearchResults.map((student) => (
                      <div
                        key={student.id}
                        className="flex flex-col gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {student.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {student.email}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {student.profile?.className || "Class not set"}
                            {student.profile?.school
                              ? ` • ${student.profile.school}`
                              : ""}
                          </p>
                        </div>

                        {student.alreadyInBatch ? (
                          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                            Already Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void addStudentToBatch(student.id)}
                            disabled={Boolean(batchStudentActionId)}
                            className="w-fit rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {batchStudentActionId === student.id
                              ? "Adding..."
                              : "Add Student"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!batchStudentSearchLoading &&
                  batchStudentSearch.trim() &&
                  !batchStudentSearchError &&
                  batchStudentSearchResults.length === 0 && (
                    <p className="mt-4 rounded-xl bg-white px-3 py-3 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                      No matching students found.
                    </p>
                  )}
              </div>

              {batchStudentActionError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {batchStudentActionError}
                </div>
              )}

              {batchStudentsError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {batchStudentsError}
                </div>
              )}

              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      Students
                    </h3>
                    <p className="text-sm text-slate-500">
                      Students currently assigned to this batch.
                    </p>
                  </div>
                </div>

                {batchStudentsLoading ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-sm font-semibold text-slate-500">
                      Loading students...
                    </p>
                  </div>
                ) : batchStudents.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-lg font-bold text-slate-800">
                      No students in this batch
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Add connected students to start managing this batch.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {batchStudents.map((student) => (
                      <div
                        key={student.id}
                        className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900">
                            {student.name}
                          </p>
                          <p className="mt-1 truncate text-sm text-slate-500">
                            {student.email}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {student.profile?.className || "Class not set"}
                            {student.profile?.school
                              ? ` • ${student.profile.school}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`self-start rounded-full px-3 py-1 text-xs font-bold sm:self-auto ${
                              student.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {student.status}
                          </span>

                          {student.status === "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void removeStudentFromBatch(student.id)
                              }
                              disabled={Boolean(batchStudentActionId)}
                              className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {batchStudentActionId === student.id
                                ? "Removing..."
                                : "Remove"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void addStudentToBatch(student.id)
                              }
                              disabled={Boolean(batchStudentActionId)}
                              className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {batchStudentActionId === student.id
                                ? "Reactivating..."
                                : "Reactivate"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-5 md:px-8">
              <button
                type="button"
                onClick={closeBatchDetails}
                disabled={batchStudentsLoading || Boolean(batchStudentActionId)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {editingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 md:px-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600">
                  Batch Management
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900">
                  Edit Batch
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update the batch information and teaching mode.
                </p>
              </div>

              <button
                type="button"
                onClick={closeBatchEditor}
                disabled={updatingBatch}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Close edit batch"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 px-6 py-6 md:px-8">
              {batchEditError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {batchEditError}
                </div>
              )}

              {batchEditSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  {batchEditSuccess}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Batch Name
                </label>
                <input
                  type="text"
                  value={batchName}
                  onChange={(event) => setBatchName(event.target.value)}
                  maxLength={120}
                  placeholder="Physics Batch - Class 12"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={batchSubject}
                    onChange={(event) => setBatchSubject(event.target.value)}
                    maxLength={120}
                    placeholder="Physics"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Class
                  </label>
                  <input
                    type="text"
                    value={batchClassName}
                    onChange={(event) =>
                      setBatchClassName(event.target.value)
                    }
                    maxLength={100}
                    placeholder="Class 12"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Schedule
                </label>
                <input
                  type="text"
                  value={batchSchedule}
                  onChange={(event) => setBatchSchedule(event.target.value)}
                  maxLength={200}
                  placeholder="Mon, Wed, Fri - 7:00 PM"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Teaching Mode
                </label>
                <select
                  value={batchMode}
                  onChange={(event) => setBatchMode(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="OFFLINE">Offline</option>
                  <option value="ONLINE">Online</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Description
                </label>
                <textarea
                  value={batchDescription}
                  onChange={(event) =>
                    setBatchDescription(event.target.value)
                  }
                  maxLength={500}
                  rows={4}
                  placeholder="Describe this batch..."
                  className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end md:px-8">
              <button
                type="button"
                onClick={closeBatchEditor}
                disabled={updatingBatch}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void updateBatch()}
                disabled={updatingBatch}
                className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updatingBatch ? "Updating..." : "Save Batch Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
