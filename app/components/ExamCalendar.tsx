"use client";

import { useState } from "react";
import Link from "next/link";
import { Course, WeeklyPlanTask } from "../types";
import { getDaysUntil } from "../hooks/useCourses";

interface ExamCalendarProps {
    courses: Course[];
    planTasks?: WeeklyPlanTask[];
    isAdmin?: boolean;
}

// How many of a course's open deadline tasks to list in its exam card
const MAX_TODOS_SHOWN = 3;

// Same for every exam, so kept here rather than per course
const EXAM_DAY_CHECKLIST = [
    "Student card",
    "Black/blue pens + a spare",
    "Water & a snack",
    "No smartwatch",
    "Find your room the day before",
    "Be there 15 min early",
];

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

// "YYYY-MM-DD" → local midnight (new Date("YYYY-MM-DD") would be UTC midnight)
function parseLocalDate(dateStr: string): Date {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function toDateKey(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(d: Date, n: number): Date {
    const next = new Date(d);
    next.setDate(d.getDate() + n);
    return next;
}

function getMonday(d: Date): Date {
    const day = d.getDay();
    return addDays(d, day === 0 ? -6 : 1 - day);
}

// "Linear Algebra 2" → "LA2", "Theoritical computer science" → "TCS"
function shortName(name: string): string {
    return name
        .replace(/\(.*?\)/g, "")
        .split(/\s+/)
        .filter((w) => /^[\p{L}\d]/u.test(w))
        .map((w) => (/^\d+$/.test(w) ? w : w.charAt(0).toUpperCase()))
        .join("")
        .slice(0, 4);
}

function countdownLabel(days: number): string {
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    return `in ${days} days`;
}

// One item per line; leading "-", "•" or "*" bullets are dropped
function parseLines(text?: string): string[] {
    return (text || "")
        .split("\n")
        .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
        .filter(Boolean);
}

// "Cheat sheet: up to 6 A4 sheets" → "Cheat sheet:" in bold, so the key word stands out.
// The colon must be followed by a space, so times like "10:00" aren't split.
function LabeledLine({ text, labelClassName }: { text: string; labelClassName: string }) {
    const match = text.match(/^([^:]{1,40}):\s+(.+)$/);
    if (!match) return <>{text}</>;
    return (
        <>
            <span className={labelClassName}>{match[1]}:</span> {match[2]}
        </>
    );
}

// What's still to do, phrased like "13 chapters · 14 sheets left"
function getLeftLabel(course: Course): string {
    const unit = (course.unitName || (course.courseType === "current" ? "Lecture" : "Chapter")).toLowerCase();
    const chaptersLeft = Math.max(0, course.totalChapters - course.completedChapters);
    const parts = [`${chaptersLeft} ${unit}${chaptersLeft === 1 ? "" : "s"}`];
    let sheetsLeft = 0;

    if (course.hasExercises !== false) {
        const totalSheets = course.exerciseMode === "list"
            ? course.customExerciseNames?.length || 0
            : course.totalExercises ?? course.totalChapters;
        sheetsLeft = Math.max(0, totalSheets - (course.completedExercises || 0));
        parts.push(`${sheetsLeft} sheet${sheetsLeft === 1 ? "" : "s"}`);
    }

    return chaptersLeft + sheetsLeft === 0 ? "All done ✓" : `${parts.join(" · ")} left`;
}

export default function ExamCalendar({ courses, planTasks = [], isAdmin = false }: ExamCalendarProps) {
    const [openTips, setOpenTips] = useState<Record<string, boolean>>({});

    const exams = courses
        .filter((c) => c.itemType !== "project" && getDaysUntil(c.examDate) >= 0)
        .sort((a, b) => a.examDate.localeCompare(b.examDate));

    if (exams.length === 0) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toDateKey(today);

    // Whole weeks, from this week to the week of the last exam
    const firstDay = getMonday(today);
    const lastDay = addDays(getMonday(parseLocalDate(exams[exams.length - 1].examDate)), 6);
    const days: Date[] = [];
    for (let d = firstDay; d <= lastDay; d = addDays(d, 1)) days.push(d);

    const examsByDay = new Map<string, Course[]>();
    for (const exam of exams) {
        examsByDay.set(exam.examDate, [...(examsByDay.get(exam.examDate) || []), exam]);
    }

    const nextExam = exams[0];

    return (
        <div className="mb-12">
            <div className="mb-6">
                <h2 className="text-2xl font-black text-white tracking-tight">Exams</h2>
                <p className="text-zinc-600 text-sm mt-0.5">
                    Next: {nextExam.name} · {countdownLabel(getDaysUntil(nextExam.examDate))}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,340px)_1fr] gap-4 items-start">
                {/* Countdown calendar */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl ring-1 ring-white/5">
                    <div className="grid grid-cols-7 gap-1">
                        {WEEKDAYS.map((w, i) => (
                            <div key={i} className="text-center text-[9px] font-black text-zinc-600 pb-1">{w}</div>
                        ))}
                        {days.map((d) => {
                            const key = toDateKey(d);
                            const dayExams = examsByDay.get(key);
                            const isToday = key === todayKey;
                            const isPast = d < today;
                            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                            const showMonth = d.getDate() === 1 || d.getTime() === firstDay.getTime();

                            return (
                                <div
                                    key={key}
                                    title={dayExams?.map((c) => c.name).join(", ")}
                                    className={`h-11 rounded-lg flex flex-col items-center justify-center leading-none border transition-all ${dayExams
                                        ? `bg-gradient-to-br ${dayExams[0].color} border-white/20 text-white shadow-lg`
                                        : isToday
                                            ? "bg-blue-500/10 border-blue-500/60 text-white"
                                            : `bg-white/[0.02] border-white/5 ${isWeekend ? "text-zinc-600" : "text-zinc-400"}`
                                        } ${isPast ? "opacity-30" : ""}`}
                                >
                                    {showMonth && (
                                        <span className="text-[7px] font-black uppercase tracking-wider opacity-70 mb-0.5">
                                            {d.toLocaleDateString("en-US", { month: "short" })}
                                        </span>
                                    )}
                                    <span className={`text-xs ${dayExams || isToday ? "font-black" : "font-bold"}`}>{d.getDate()}</span>
                                    {dayExams && (
                                        <span className="text-[7px] font-black mt-0.5 tracking-wider">
                                            {dayExams.map((c) => shortName(c.name)).join("·")}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[10px] text-zinc-500">
                        <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-sm border border-blue-500/60 bg-blue-500/10" />
                            Today
                        </span>
                        {exams.map((c) => (
                            <span key={c.id} className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-sm bg-gradient-to-br ${c.color}`} />
                                {shortName(c.name)}
                            </span>
                        ))}
                    </div>
                </div>

                {/* One card per exam */}
                <div className="space-y-3">
                    {exams.map((c) => {
                        const date = parseLocalDate(c.examDate);
                        const daysLeft = getDaysUntil(c.examDate);
                        const rules = parseLines(c.examRules);
                        const tips = parseLines(c.examTips);
                        // Open deadline tasks from the plan for this course, soonest first
                        const todos = planTasks
                            .filter((t) => t.taskType === "deadline" && !t.done && t.courseIds?.includes(c.id))
                            .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
                        // The next exam's tips start open; the rest stay folded until tapped
                        const tipsOpen = openTips[c.id] ?? c.id === nextExam.id;
                        const time = c.examStartTime
                            ? `${c.examStartTime}${c.examEndTime ? ` – ${c.examEndTime}` : ""}`
                            : "Time TBC";

                        return (
                            <div
                                key={c.id}
                                className={`p-4 rounded-2xl border backdrop-blur-xl bg-white/[0.03] animate-fade-in ${c.lastAttempt
                                    ? "border-red-500/30 ring-1 ring-red-500/20"
                                    : "border-white/10 ring-1 ring-white/5"
                                    }`}
                            >
                                <div className="flex gap-4">
                                    <div className={`w-14 shrink-0 rounded-xl bg-gradient-to-br ${c.color} flex flex-col items-center justify-center py-2 text-white shadow-lg`}>
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-80">
                                            {date.toLocaleDateString("en-US", { weekday: "short" })}
                                        </span>
                                        <span className="text-2xl font-black leading-none my-0.5">{date.getDate()}</span>
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-80">
                                            {date.toLocaleDateString("en-US", { month: "short" })}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="text-base font-black text-white leading-tight break-words">{c.name}</h3>
                                            <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${daysLeft <= 7
                                                ? "bg-red-500/10 text-red-400 border-red-500/20"
                                                : "bg-white/5 text-zinc-300 border-white/10"
                                                }`}>
                                                {countdownLabel(daysLeft)}
                                            </span>
                                        </div>
                                        <div className="mt-2 space-y-1">
                                            <p className="flex items-center gap-2 text-xs text-zinc-300">
                                                <svg className="w-3.5 h-3.5 shrink-0 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                {time}
                                            </p>
                                            <p className={`flex items-center gap-2 text-xs ${c.examRoom ? "text-zinc-300" : "text-amber-400/80"}`}>
                                                <svg className="w-3.5 h-3.5 shrink-0 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                                {c.examRoom || (isAdmin ? "Room TBC — add it with ✎ Edit" : "Room TBC")}
                                            </p>
                                            <p className="text-[11px] text-zinc-500 pt-0.5">{getLeftLabel(c)}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* To-dos for this exam, managed on the plan page */}
                                {todos.length > 0 && (
                                    <Link href="/plan" className="mt-3 block pt-3 border-t border-white/5 group/todo">
                                        <p className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-cyan-400">
                                            <span>To do · {todos.length}</span>
                                            <span className="normal-case tracking-normal font-bold text-zinc-500 group-hover/todo:text-cyan-300 transition-colors">
                                                Open plan →
                                            </span>
                                        </p>
                                        <ul className="mt-2 space-y-1.5">
                                            {todos.slice(0, MAX_TODOS_SHOWN).map((t) => {
                                                const dueIn = t.deadline ? getDaysUntil(t.deadline) : null;
                                                return (
                                                    <li key={t.id} className="flex items-start gap-2 text-xs text-zinc-300 leading-snug">
                                                        <span className="mt-0.5 w-3 h-3 shrink-0 rounded border border-zinc-600" />
                                                        <span className="min-w-0 flex-1 break-words">{t.text}</span>
                                                        {t.deadline && (
                                                            <span className={`shrink-0 text-[10px] font-bold ${dueIn !== null && dueIn <= 3 ? "text-red-400" : "text-cyan-400"}`}>
                                                                {parseLocalDate(t.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                                            </span>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                            {todos.length > MAX_TODOS_SHOWN && (
                                                <li className="pl-5 text-[10px] text-zinc-500">+{todos.length - MAX_TODOS_SHOWN} more</li>
                                            )}
                                        </ul>
                                    </Link>
                                )}

                                {/* Official rules: always visible, they decide the grade */}
                                {rules.length > 0 && (
                                    <div className="mt-3 p-3 rounded-xl bg-amber-500/[0.06] border border-amber-500/25">
                                        <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-400">
                                            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                            </svg>
                                            Modalities
                                        </p>
                                        <ul className="mt-2 space-y-1.5">
                                            {rules.map((rule, i) => (
                                                <li key={i} className="flex gap-2 text-xs text-zinc-300 leading-relaxed">
                                                    <span className="mt-[7px] w-1 h-1 shrink-0 rounded-full bg-amber-400" />
                                                    <span className="min-w-0 break-words">
                                                        <LabeledLine text={rule} labelClassName="font-bold text-amber-200" />
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {tips.length > 0 && (
                                    <>
                                        <button
                                            onClick={() => setOpenTips((prev) => ({ ...prev, [c.id]: !tipsOpen }))}
                                            className="mt-3 w-full flex items-center gap-2 pt-3 border-t border-white/5 group"
                                        >
                                            <svg
                                                className={`w-3 h-3 text-zinc-600 group-hover:text-zinc-400 transition-transform duration-300 ${tipsOpen ? "rotate-90" : ""}`}
                                                fill="none" viewBox="0 0 24 24" stroke="currentColor"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                                            </svg>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 group-hover:text-zinc-300 transition-colors">
                                                Tips & tricks · {tips.length}
                                            </span>
                                        </button>
                                        {tipsOpen && (
                                            <ul className="mt-2 space-y-1.5 animate-fade-in">
                                                {tips.map((tip, i) => (
                                                    <li key={i} className="flex gap-2 text-[11px] text-zinc-300 leading-relaxed">
                                                        <span className="mt-1.5 w-1 h-1 shrink-0 rounded-full bg-blue-400/70" />
                                                        <span className="min-w-0 break-words">
                                                            <LabeledLine text={tip} labelClassName="font-semibold text-white" />
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Exam-day checklist */}
            <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mr-1">Exam day</span>
                {EXAM_DAY_CHECKLIST.map((item) => (
                    <span key={item} className="px-2 py-1 rounded-lg bg-white/[0.03] border border-white/10 text-[11px] text-zinc-400">
                        {item}
                    </span>
                ))}
            </div>
        </div>
    );
}
