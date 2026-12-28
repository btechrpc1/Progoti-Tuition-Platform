"use client";

import { useState } from "react";

type Attendance = "উপস্থিত" | "অনুপস্থিত" | "দেরি";

const students = [
  { id: 1, name: "Rahim Das", guardian: "Sanjay Das", fee: "Paid" },
  { id: 2, name: "Moumita Roy", guardian: "Ananya Roy", fee: "Paid" },
  { id: 3, name: "Sohan Ali", guardian: "Rafiqul Ali", fee: "Due" },
  { id: 4, name: "Priya Saha", guardian: "Mita Saha", fee: "Paid" },
  { id: 5, name: "Arka Paul", guardian: "Rina Paul", fee: "Due" },
];

export default function Home() {
  const [attendance, setAttendance] = useState<Record<number, Attendance>>({
    1: "উপস্থিত",
    2: "উপস্থিত",
    3: "অনুপস্থিত",
    4: "দেরি",
    5: "উপস্থিত",
  });

  const absentStudents = students.filter(
    (student) => attendance[student.id] === "অনুপস্থিত"
  );

  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900 md:p-10">
      <section className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              বুধবার, ১৭ সেপ্টেম্বর
            </p>
            <h1 className="mt-1 text-3xl font-bold">সুপ্রভাত, Raju Sir</h1>
            <p className="mt-2 text-slate-600">
              আজকের class, attendance ও fee এক জায়গা থেকে পরিচালনা করুন।
            </p>
          </div>

          <button className="rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white">
            + নতুন batch
          </button>
        </header>

        <section className="mb-8 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">আজকের class</p>
            <p className="mt-2 text-3xl font-bold">3</p>
            <p className="mt-2 text-sm text-teal-700">
              সকাল, সন্ধ্যা ও online batch
            </p>
          </article>

          <article className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">এই মাসের collection</p>
            <p className="mt-2 text-3xl font-bold">₹18,400</p>
            <p className="mt-2 text-sm text-slate-500">
              20 জন student paid করেছে
            </p>
          </article>

          <article className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">বাকি fee</p>
            <p className="mt-2 text-3xl font-bold text-orange-600">₹4,600</p>
            <p className="mt-2 text-sm text-slate-500">
              5 জন guardian-এর reminder দরকার
            </p>
          </article>
        </section>

        <section className="mb-8">
          <h2 className="mb-4 text-xl font-bold">আজকের routine</h2>

          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border-2 border-teal-600 bg-white p-5">
              <p className="font-semibold text-teal-700">7:00 AM</p>
              <h3 className="mt-2 text-lg font-bold">Class 11 Physics</h3>
              <p className="mt-2 text-sm text-slate-600">Morning Batch • Offline</p>
              <p className="mt-1 text-sm text-slate-600">
                📍 Malda Town Hall, Room 204
              </p>
            </article>

            <article className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="font-semibold text-teal-700">6:00 PM</p>
              <h3 className="mt-2 text-lg font-bold">Class 11 Physics</h3>
              <p className="mt-2 text-sm text-slate-600">Evening Batch • Offline</p>
              <p className="mt-1 text-sm text-slate-600">
                📍 Malda Town Hall, Room 204
              </p>
            </article>

            <article className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="font-semibold text-teal-700">7:30 PM</p>
              <h3 className="mt-2 text-lg font-bold">Class 12 Physics</h3>
              <p className="mt-2 text-sm text-slate-600">Evening Batch • Online</p>
              <p className="mt-1 text-sm text-slate-600">💻 App live class</p>
            </article>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold">Class 11 Morning Attendance</h2>
              <p className="mt-1 text-sm text-slate-500">
                আজকের উপস্থিতি mark করুন।
              </p>
            </div>

            <button className="rounded-xl bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700">
              {absentStudents.length} জন guardian-কে alert পাঠান
            </button>
          </div>

          <div className="space-y-3">
            {students.map((student) => (
              <article
                key={student.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <h3 className="font-bold">{student.name}</h3>
                  <p className="text-sm text-slate-500">
                    Guardian: {student.guardian}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={attendance[student.id]}
                    onChange={(event) =>
                      setAttendance({
                        ...attendance,
                        [student.id]: event.target.value as Attendance,
                      })
                    }
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option>উপস্থিত</option>
                    <option>অনুপস্থিত</option>
                    <option>দেরি</option>
                  </select>

                  <span
                    className={`rounded-full px-3 py-2 text-sm font-semibold ${
                      student.fee === "Paid"
                        ? "bg-green-100 text-green-700"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {student.fee}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}