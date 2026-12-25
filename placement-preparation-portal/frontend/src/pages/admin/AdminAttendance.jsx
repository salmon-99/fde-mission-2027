import { useState } from "react";
import api from "../../api/axiosClient";

export default function AdminAttendance() {
    const [form, setForm] = useState({
        studentEmail: "",
        attendanceDate: "",
        status: "PRESENT",
        note: "",
    });
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function updateField(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setMessage("");
        setError("");
        setLoading(true);

        try {
            await api.post("/admin/attendance", form);
            setMessage("Attendance recorded successfully.");
            setForm({ ...form, studentEmail: "", note: "" });
        } catch (err) {
            setError(
                err.response?.status === 403
                    ? "This action requires an admin account."
                    : err.response?.data?.message || "Could not record attendance."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main>
            <h1>Record Student Attendance</h1>

            <form onSubmit={handleSubmit}>
                <label htmlFor="studentEmail">Student email</label>
                <input
                    id="studentEmail"
                    name="studentEmail"
                    type="email"
                    value={form.studentEmail}
                    onChange={updateField}
                    required
                />

                <label htmlFor="attendanceDate">Date</label>
                <input
                    id="attendanceDate"
                    name="attendanceDate"
                    type="date"
                    value={form.attendanceDate}
                    onChange={updateField}
                    required
                />

                <label htmlFor="status">Status</label>
                <select
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={updateField}
                >
                    <option value="PRESENT">Present</option>
                    <option value="ABSENT">Absent</option>
                    <option value="LATE">Late</option>
                    <option value="EXCUSED">Excused</option>
                </select>

                <label htmlFor="note">Note (optional)</label>
                <textarea
                    id="note"
                    name="note"
                    value={form.note}
                    onChange={updateField}
                    maxLength={500}
                />

                {message && <p>{message}</p>}
                {error && <p role="alert">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Saving…" : "Record attendance"}
                </button>
            </form>
        </main>
    );
}