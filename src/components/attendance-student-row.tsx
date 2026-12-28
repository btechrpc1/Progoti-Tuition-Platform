"use client";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

type AttendanceStudent = {
  id: string;
  name: string;
  email: string;
};

type ExistingAttendance = {
  id: string;
  status: AttendanceStatus;
  note: string | null;
};

type AttendanceStudentRowProps = {
  student: AttendanceStudent;
  existingAttendance?: ExistingAttendance;
  readOnly?: boolean;
  isMarking: boolean;
  note: string;
  onNoteChange: (studentId: string, value: string) => void;
  onMark: (
    studentId: string,
    status: AttendanceStatus,
    note: string | null
  ) => void;
  onUpdate: (
    attendanceId: string,
    studentId: string,
    status: AttendanceStatus
  ) => void;
};

export default function AttendanceStudentRow({
  student,
  existingAttendance,
  readOnly = false,
  isMarking,
  note,
  onNoteChange,
  onMark,
  onUpdate,
}: AttendanceStudentRowProps) {
  const statuses: AttendanceStatus[] = [
    "PRESENT",
    "ABSENT",
    "LATE",
    "EXCUSED",
  ];

  return (
    <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="font-bold text-slate-900">{student.name}</p>
        <p className="mt-1 truncate text-xs text-slate-500">
          {student.email}
        </p>

        {!existingAttendance && (
          <input
            type="text"
            value={note}
            onChange={(event) => onNoteChange(student.id, event.target.value)}
            placeholder="Optional note (e.g. medical reason)"
            maxLength={250}
            disabled={readOnly || isMarking}
            className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100 sm:max-w-sm"
          />
        )}

        {existingAttendance && (
          <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
            Already marked: {existingAttendance.status}
          </span>
        )}

        {existingAttendance?.note && (
          <p className="mt-2 max-w-xl text-xs text-slate-500">
            Note: {existingAttendance.note}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {readOnly && (
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">
            Archived batch · Read-only
          </span>
        )}

        {existingAttendance && (
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
            {existingAttendance.status}
          </span>
        )}

        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              if (existingAttendance) {
                onUpdate(existingAttendance.id, student.id, status);
              } else {
                onMark(student.id, status, note.trim() || null);
              }
            }}
            disabled={isMarking || readOnly}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              status === "PRESENT"
                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : status === "ABSENT"
                  ? "bg-red-50 text-red-700 hover:bg-red-100"
                  : status === "LATE"
                    ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    : "bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            {isMarking ? "Saving..." : status}
          </button>
        ))}
      </div>
    </div>
  );
}
