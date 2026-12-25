import { useEffect, useState } from "react";
import api from "../../api/axiosClient";

const emptyForm = {
    title: "",
    description: "",
    category: "",
    instructorName: "",
    level: "BEGINNER",
    thumbnailUrl: "",
    published: false,
};

export default function AdminCourses() {
    const [form, setForm] = useState(emptyForm);
    const [courses, setCourses] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    async function loadCourses() {
        try {
            const response = await api.get("/admin/courses");
            setCourses(response.data);
            setError("");
        } catch (err) {
            setError(
                err.response?.status === 403
                    ? "This page requires an admin account."
                    : "Could not load courses."
            );
        }
    }

    useEffect(() => {
        loadCourses();
    }, []);

    function updateField(event) {
        const { name, value, type, checked } = event.target;

        setForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {
            if (editingId) {
                await api.put(`/admin/courses/${editingId}`, form);
                setMessage("Course updated.");
            } else {
                await api.post("/admin/courses", form);
                setMessage("Course created.");
            }

            setForm(emptyForm);
            setEditingId(null);
            await loadCourses();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not save the course. Check the form and your admin access."
            );
        } finally {
            setLoading(false);
        }
    }

    function startEditing(course) {
        setEditingId(course.id);
        setForm({
            title: course.title || "",
            description: course.description || "",
            category: course.category || "",
            instructorName: course.instructorName || "",
            level: course.level || "BEGINNER",
            thumbnailUrl: course.thumbnailUrl || "",
            published: course.published,
        });
        setMessage("");
        setError("");
    }

    async function deleteCourse(courseId) {
        if (!window.confirm("Delete this course?")) return;

        try {
            await api.delete(`/admin/courses/${courseId}`);
            setMessage("Course deleted.");
            await loadCourses();
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete the course.");
        }
    }

    function cancelEditing() {
        setEditingId(null);
        setForm(emptyForm);
        setError("");
        setMessage("");
    }

    return (
        <main>
            <h1>Manage Courses</h1>

            <form onSubmit={handleSubmit}>
                <label htmlFor="title">Course title</label>
                <input
                    id="title"
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    maxLength={150}
                    required
                />

                <label htmlFor="description">Description</label>
                <textarea
                    id="description"
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    maxLength={2000}
                />

                <label htmlFor="category">Category</label>
                <input
                    id="category"
                    name="category"
                    value={form.category}
                    onChange={updateField}
                    maxLength={100}
                    required
                />

                <label htmlFor="instructorName">Instructor</label>
                <input
                    id="instructorName"
                    name="instructorName"
                    value={form.instructorName}
                    onChange={updateField}
                    maxLength={120}
                />

                <label htmlFor="level">Level</label>
                <select
                    id="level"
                    name="level"
                    value={form.level}
                    onChange={updateField}
                >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                </select>

                <label htmlFor="thumbnailUrl">Thumbnail URL</label>
                <input
                    id="thumbnailUrl"
                    name="thumbnailUrl"
                    type="url"
                    value={form.thumbnailUrl}
                    onChange={updateField}
                />

                <label>
                    <input
                        name="published"
                        type="checkbox"
                        checked={form.published}
                        onChange={updateField}
                    />
                    Publish for students
                </label>

                {error && <p role="alert">{error}</p>}
                {message && <p>{message}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Saving…" : editingId ? "Save changes" : "Create course"}
                </button>

                {editingId && (
                    <button type="button" onClick={cancelEditing}>
                        Cancel edit
                    </button>
                )}
            </form>

            <h2>Existing courses</h2>

            {courses.map((course) => (
                <article key={course.id}>
                    <h3>{course.title}</h3>
                    <p>
                        {course.category} · {course.level} ·{" "}
                        {course.published ? "Published" : "Draft"}
                    </p>
                    <button type="button" onClick={() => startEditing(course)}>
                        Edit
                    </button>
                    <button type="button" onClick={() => deleteCourse(course.id)}>
                        Delete
                    </button>
                </article>
            ))}
        </main>
    );
}