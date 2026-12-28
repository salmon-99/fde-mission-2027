// The course library renders the catalog and chapter resources.
window.coursesPage = function () {
  return '<div id="learning-library" aria-label="Video courses">Loading courses…</div>';
};
if (typeof window.render === "function") window.render();
