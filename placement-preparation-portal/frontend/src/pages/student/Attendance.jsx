import { useEffect, useState } from "react";
import {
    Activity,
    CalendarDays,
    Check,
    Download,
    X,
} from "lucide-react";

import StudentLayout from "../../components/StudentLayout";
import studentService from "../../api/studentService";
import "./attendance.css";

const periodOptions = [
    { value: "THIS_MONTH", label: "This month" },
    { value: "LAST_MONTH", label: "Last month" },
    { value: "THIS_SEMESTER", label: "This semester" },
];

function AttendanceRing({ value = 0 }) {
    const percentage = Math.min(Math.max(Number(value) || 0, 0), 100);

    return (
        <div
            className="readiness-ring attendance-ring"
            style={{ "--readiness": `${percentage * 3.6}deg` }}
            aria-label={`Attendance: ${percentage}%`}
        >
            <div className="readiness-ring-center">
                <strong>{percentage}%</strong>
                <span>Attendance</span>
            </div>
        </div>
    );
}

function formatDate(date) {
    if (!date) return "—";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return String(date);

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function downloadCsv(records) {
    const safeRecords = Array.isArray(records) ? records : [];

    const rows = [
        ["Date", "Day", "Status", "Remarks"],
        ...safeRecords.map((record) => [
            record.date ?? "",
            record.day ?? "",
            record.status ?? "",
            record.remarks ?? "",
        ]),
    ];

    const csv = rows
        .map((row) =>
            row
                .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
                .join(","),
        )
        .join("\n");

    const file = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "student-attendance.csv";
    link.click();

    URL.revokeObjectURL(url);
}

export default function Attendance() {
    const [period, setPeriod] = useState("THIS_MONTH");
    const [attendance, setAttendance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadAttendance() {
            try {
                setLoading(true);
                setError("");

                const response = await studentService.getAttendance(period);

                // Works with either an Axios response or an unwrapped service result.
                const result =
                    response?.data?.data ??
                    response?.data ??
                    response ??
                    {};

                if (active) {
                    setAttendance(result);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Could not load attendance. Check the backend connection and endpoint.",
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadAttendance();

        return () => {
            active = false;
        };
    }, [period, retryCount]);

    const summary = attendance?.summary ?? attendance ?? {};

    const records = Array.isArray(attendance?.records)
        ? attendance.records
        : Array.isArray(attendance?.attendanceRecords)
            ? attendance.attendanceRecords
            : [];

    const totalDays = Number(
        summary.totalWorkingDays ?? summary.totalDays ?? 0,
    );
    const presentDays = Number(summary.presentDays ?? 0);
    const absentDays = Number(summary.absentDays ?? 0);
    const percentage = Number(
        summary.attendancePercentage ?? summary.percentage ?? 0,
    );
    const requiredPercentage = Number(
        summary.minimumRequiredPercentage ?? 75,
    );

    const periodLabel =
        summary.periodLabel ??
        periodOptions.find((option) => option.value === period)?.label ??
        "Attendance";

    function retryLoading() {
        setRetryCount((count) => count + 1);
    }

    return (
        <StudentLayout title="Attendance">
            <div className="student-page-heading">
                <div>
                    <p className="student-eyebrow">YOUR CONSISTENCY</p>
                    <h1>Attendance</h1>
                    <p>
                        Track your class attendance and maintain the required percentage.
                    </p>
                </div>

                <button
                    className="student-outline-button"
                    onClick={() => downloadCsv(records)}
                    disabled={loading}
                >
                    <Download size={16} />
                    Export history
                </button>
            </div>

            {loading ? (
                <div className="student-card dashboard-message">
                    Loading attendance…
                </div>
            ) : error ? (
                <div className="student-card dashboard-message" role="alert">
                    <h2>Attendance could not load</h2>
                    <p>{error}</p>
                    <button
                        className="student-outline-button"
                        onClick={retryLoading}
                    >
                        Try again
                    </button>
                </div>
            ) : (
                <>
                    <div className="attendance-stat-grid">
                        <article className="student-card attendance-stat">
              <span className="attendance-stat-icon violet">
                <CalendarDays size={18} />
              </span>
                            <div>
                                <span>{periodLabel}</span>
                                <strong>{summary.monthLabel ?? periodLabel}</strong>
                                <small>{totalDays} working days</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
              <span className="attendance-stat-icon green">
                <Check size={18} />
              </span>
                            <div>
                                <span>Present</span>
                                <strong>{presentDays} Days</strong>
                                <small>Attendance records</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
              <span className="attendance-stat-icon rose">
                <X size={18} />
              </span>
                            <div>
                                <span>Absent</span>
                                <strong>{absentDays} Days</strong>
                                <small>Attendance records</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
              <span className="attendance-stat-icon blue">
                <Activity size={18} />
              </span>
                            <div>
                                <span>Attendance</span>
                                <strong>{percentage}%</strong>
                                <small>Required: {requiredPercentage}%</small>
                            </div>
                        </article>
                    </div>

                    <div className="attendance-detail-grid">
                        <section className="student-card attendance-overview">
                            <div className="student-section-heading">
                                <div>
                                    <h2>Overall attendance</h2>
                                    <p>{periodLabel}</p>
                                </div>

                                <span
                                    className={
                                        percentage >= requiredPercentage
                                            ? "attendance-on-track"
                                            : "attendance-below-target"
                                    }
                                >
                  {percentage >= requiredPercentage
                      ? "On track"
                      : "Below requirement"}
                </span>
                            </div>

                            <AttendanceRing value={percentage} />

                            <div className="attendance-requirement">
                                <span>Minimum requirement</span>
                                <strong>{requiredPercentage}%</strong>
                            </div>
                        </section>

                        <section className="student-card attendance-summary-card">
                            <div className="student-section-heading">
                                <div>
                                    <h2>Attendance summary</h2>
                                    <p>{periodLabel}</p>
                                </div>

                                <select
                                    className="attendance-period-select"
                                    value={period}
                                    onChange={(event) => setPeriod(event.target.value)}
                                    aria-label="Select attendance period"
                                >
                                    {periodOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="attendance-summary-row">
                                <span>Total working days</span>
                                <strong>{totalDays}</strong>
                            </div>
                            <div className="attendance-summary-row">
                                <span>Present days</span>
                                <strong>{presentDays}</strong>
                            </div>
                            <div className="attendance-summary-row">
                                <span>Absent days</span>
                                <strong>{absentDays}</strong>
                            </div>
                            <div className="attendance-summary-row highlighted">
                                <span>Attendance percentage</span>
                                <strong>{percentage}%</strong>
                            </div>

                            <div className="attendance-success-message">
                                <Check size={15} />
                                {percentage >= requiredPercentage
                                    ? `You’re above the ${requiredPercentage}% attendance requirement.`
                                    : `You need to reach ${requiredPercentage}% attendance.`}
                            </div>
                        </section>
                    </div>

                    <section className="student-card attendance-history">
                        <div className="student-section-heading">
                            <div>
                                <h2>Recent attendance</h2>
                                <p>Your latest class records</p>
                            </div>

                            <button
                                className="student-text-button"
                                onClick={() => downloadCsv(records)}
                            >
                                Export history <Download size={14} />
                            </button>
                        </div>

                        <div className="student-table-wrapper">
                            <table className="student-table">
                                <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Day</th>
                                    <th>Status</th>
                                    <th>Remarks</th>
                                </tr>
                                </thead>

                                <tbody>
                                {records.length > 0 ? (
                                    records.map((record, index) => {
                                        const day =
                                            record.day ||
                                            (record.date
                                                ? new Date(record.date).toLocaleDateString(
                                                    "en-IN",
                                                    { weekday: "short" },
                                                )
                                                : "—");

                                        const isPresent =
                                            String(record.status).toLowerCase() === "present";

                                        return (
                                            <tr key={record.id ?? `${record.date}-${index}`}>
                                                <td>{formatDate(record.date)}</td>
                                                <td>{day}</td>
                                                <td>
                            <span
                                className={`attendance-status ${
                                    isPresent ? "present" : "absent"
                                }`}
                            >
                              {record.status || "Unknown"}
                            </span>
                                                </td>
                                                <td>{record.remarks || "—"}</td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="4">
                                            No attendance records for this period.
                                        </td>
                                    </tr>
                                )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </StudentLayout>
    );
}