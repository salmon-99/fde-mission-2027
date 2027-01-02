import { useEffect, useState } from "react";
import api from "../../api/axiosClient";

export default function Videos() {
    const [videos, setVideos] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadVideos(filters = {}) {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/student/videos", { params: filters });
            setVideos(response.data);
        } catch (err) {
            setError(
                err.response?.status === 403
                    ? "Your account does not have access to videos."
                    : "Could not load videos. Check that the backend is running."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadVideos();
    }, []);

    function handleSearch(event) {
        event.preventDefault();
        loadVideos({ search: search.trim(), category: category.trim() });
    }

    return (
        <main>
            <h1>Video Lessons</h1>

            <form onSubmit={handleSearch}>
                <label htmlFor="video-search">Search</label>
                <input
                    id="video-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search video titles"
                />

                <label htmlFor="video-category">Category</label>
                <input
                    id="video-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    placeholder="For example: Java"
                />

                <button type="submit">Search videos</button>
                <button
                    type="button"
                    onClick={() => {
                        setSearch("");
                        setCategory("");
                        loadVideos();
                    }}
                >
                    Clear
                </button>
            </form>

            {loading && <p>Loading videos…</p>}
            {error && <p role="alert">{error}</p>}

            {!loading && !error && videos.length === 0 && (
                <p>No published videos found.</p>
            )}

            {!loading && !error && videos.length > 0 && (
                <section>
                    {videos.map((video) => (
                        <article key={video.id}>
                            <h2>{video.title}</h2>
                            {video.category && <p>Category: {video.category}</p>}
                            {video.description && <p>{video.description}</p>}
                            {video.durationMinutes && (
                                <p>Duration: {video.durationMinutes} minutes</p>
                            )}
                            <a href={video.videoUrl} target="_blank" rel="noreferrer">
                                Watch video
                            </a>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}