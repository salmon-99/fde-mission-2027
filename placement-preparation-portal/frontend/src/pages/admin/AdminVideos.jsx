import { useEffect, useState } from "react";
import api from "../../api/axiosClient";

const emptyForm = {
    title: "",
    description: "",
    videoUrl: "",
    category: "",
    durationMinutes: "",
    published: false,
};

export default function AdminVideos() {
    const [form, setForm] = useState(emptyForm);
    const [videos, setVideos] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    async function loadVideos() {
        try {
            const response = await api.get("/admin/videos");
            setVideos(response.data);
            setError("");
        } catch (err) {
            setError(
                err.response?.status === 403
                    ? "This page requires an admin account."
                    : "Could not load videos."
            );
        }
    }

    useEffect(() => {
        loadVideos();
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

        const payload = {
            ...form,
            durationMinutes: form.durationMinutes
                ? Number(form.durationMinutes)
                : null,
        };

        try {
            if (editingId) {
                await api.put(`/admin/videos/${editingId}`, payload);
                setMessage("Video updated.");
            } else {
                await api.post("/admin/videos", payload);
                setMessage("Video created.");
            }

            setForm(emptyForm);
            setEditingId(null);
            await loadVideos();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not save the video. Check the form and your admin access."
            );
        } finally {
            setLoading(false);
        }
    }

    function startEditing(video) {
        setEditingId(video.id);
        setForm({
            title: video.title || "",
            description: video.description || "",
            videoUrl: video.videoUrl || "",
            category: video.category || "",
            durationMinutes: video.durationMinutes ?? "",
            published: video.published,
        });
        setMessage("");
        setError("");
    }

    async function deleteVideo(videoId) {
        if (!window.confirm("Delete this video?")) return;

        try {
            await api.delete(`/admin/videos/${videoId}`);
            setMessage("Video deleted.");
            await loadVideos();
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete the video.");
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
            <h1>Manage Video Lessons</h1>

            <form onSubmit={handleSubmit}>
                <label htmlFor="title">Title</label>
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

                <label htmlFor="videoUrl">Video URL</label>
                <input
                    id="videoUrl"
                    name="videoUrl"
                    type="url"
                    value={form.videoUrl}
                    onChange={updateField}
                    maxLength={1000}
                    required
                />

                <label htmlFor="category">Category</label>
                <input
                    id="category"
                    name="category"
                    value={form.category}
                    onChange={updateField}
                    maxLength={100}
                />

                <label htmlFor="durationMinutes">Duration in minutes</label>
                <input
                    id="durationMinutes"
                    name="durationMinutes"
                    type="number"
                    min="1"
                    max="1440"
                    value={form.durationMinutes}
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
                    {loading ? "Saving…" : editingId ? "Save changes" : "Create video"}
                </button>

                {editingId && (
                    <button type="button" onClick={cancelEditing}>
                        Cancel edit
                    </button>
                )}
            </form>

            <h2>Existing videos</h2>

            {videos.map((video) => (
                <article key={video.id}>
                    <h3>{video.title}</h3>
                    <p>{video.category || "Uncategorized"} · {video.published ? "Published" : "Draft"}</p>
                    <button type="button" onClick={() => startEditing(video)}>
                        Edit
                    </button>
                    <button type="button" onClick={() => deleteVideo(video.id)}>
                        Delete
                    </button>
                </article>
            ))}
        </main>
    );
}