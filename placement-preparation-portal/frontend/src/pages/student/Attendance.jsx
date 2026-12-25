import { useEffect, useMemo, useState } from "react";
import {
    Activity,
    CalendarDays,
    Check,
    Download,
    X,
} from "lucide-react";

import studentService from "../../api/studentService";
import "./attendance.css";

const periodOptions = [
    { value: "ALL_TIME", label: "All records" },
    { value: "THIS_MONTH", label: "This month" },
    { value: "LAST_MONTH", label: "Last month" },
];

function formatDate(date) {
    if (!date) return "—";
    const parsedDate = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsedDate.getTime())) return String(date);

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function downloadCsv(records) {
    const rows = [
        ["Date", "Day", "Status", "Remarks"],
        ...records.map((record) => [
            record.attendanceDate ?? "",
            record.attendanceDate
                ? new Date(`${record.attendanceDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" })
                : "",
            record.status ?? "",
            record.note ?? "",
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
    const [period, setPeriod] = useState("ALL_TIME");
    const [records, setRecords] = useState([]);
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
                const result = response?.data?.data ?? response?.data ?? [];

                if (!Array.isArray(result)) {
                    throw new Error("The attendance API returned an unexpected response.");
                }

                if (active) setRecords(result);
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Could not load attendance.",
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        loadAttendance();

        return () => {
            active = false;
        };
    }, [period, retryCount]);

    const summary = useMemo(() => {
        const present = records.filter((record) =>
            ["PRESENT", "LATE"].includes(String(record.status).toUpperCase())
        ).length;
        const absent = records.filter(
            (record) => String(record.status).toUpperCase() === "ABSENT"
        ).length;
        const excused = records.filter(
            (record) => String(record.status).toUpperCase() === "EXCUSED"
        ).length;
        const countable = present + absent;
        const percentage = countable > 0
            ? Math.round((present / countable) * 100)
            : 0;

        return {
            present,
            absent,
            excused,
            total: records.length,
            percentage,
            countable,
        };
    }, [records]);

    function retryLoading() {
        setRetryCount((count) => count + 1);
    }

    const selectedPeriod =
        periodOptions.find((option) => option.value === period)?.label ??
        "Attendance";

    return (
        <main className="student-attendance-page">
            <div className="student-page-heading">
                <div>
                    <p className="student-eyebrow">YOUR CONSISTENCY</p>
                    <h1>Attendance</h1>
                    <p>Review your recorded attendance and track your consistency.</p>
                </div>

                <div className="attendance-heading-actions">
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
                    <button
                        className="student-outline-button"
                        onClick={() => downloadCsv(records)}
                        disabled={loading || records.length === 0}
                    >
                        <Download size={16} />
                        Export history
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="student-card dashboard-message">
                    Loading attendance…
                </div>
            ) : error ? (
                <div className="student-card dashboard-message" role="alert">
                    <h2>Attendance could not load</h2>
                    <p>{error}</p>
                    <button className="student-outline-button" onClick={retryLoading}>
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
                                <span>{selectedPeriod}</span>
                                <strong>{summary.total} records</strong>
                                <small>Recorded sessions</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
                            <span className="attendance-stat-icon green">
                                <Check size={18} />
                            </span>
                            <div>
                                <span>Present / Late</span>
                                <strong>{summary.present} Days</strong>
                                <small>Attended sessions</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
                            <span className="attendance-stat-icon rose">
                                <X size={18} />
                            </span>
                            <div>
                                <span>Absent</span>
                                <strong>{summary.absent} Days</strong>
                                <small>Absent records</small>
                            </div>
                        </article>

                        <article className="student-card attendance-stat">
                            <span className="attendance-stat-icon blue">
                                <Activity size={18} />
                            </span>
                            <div>
                                <span>Attendance rate</span>
                                <strong>{summary.percentage}%</strong>
                                <small>{summary.excused} excused records</small>
                            </div>
                        </article>
                    </div>

                    <section className="student-card attendance-history">
                        <div className="student-section-heading">
                            <div>
                                <h2>Attendance history</h2>
                                <p>{selectedPeriod}</p>
                            </div>
                            <button
                                className="student-text-button"
                                onClick={() => downloadCsv(records)}
                                disabled={records.length === 0}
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
                                        records.map((record) => {
                                            const status = String(record.status ?? "UNKNOWN").toUpperCase();
                                            const isAttended = ["PRESENT", "LATE"].includes(status);
                                            return (
                                                <tr key={record.id}>
                                                    <td>{formatDate(record.attendanceDate)}</td>
                                                    <td>
                                                        {record.attendanceDate
                                                            ? new Date(`${record.attendanceDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" })
                                                            : "—"}
                                                    </td>
                                                    <td>
                                                        <span className={`attendance-status ${isAttended ? "present" : "absent"}`}>
                                                            {status}
                                                        </span>
                                                    </td>
                                                    <td>{record.note || "—"}</td>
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
        </main>
    );
}