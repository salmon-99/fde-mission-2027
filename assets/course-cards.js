// Course-card view matching the semester course grid reference.
window.coursesPage = function () {
  return `<div id="learning-library" aria-label="Video courses">Loading courses…</div>
    ${window.fdeMenu?.compact?'<details class="study-module"><summary>Additional PDF guides and saved notes</summary>':'<h2>Original notes and PDF guides</h2>'}
    <div class="course-toolbar">
      <input id="course-search" type="search" placeholder="Search courses..." oninput="filterCourseCards(this.value)" aria-label="Search courses">
      <span class="course-count">${courseData.length} courses</span>
    </div>
    <section class="course-card-grid" aria-label="Courses">
      ${courseData.map((c,i)=>`<article class="course-tile" data-course="${esc(([c.name,c.note,c.task].filter(Boolean).join(" ")).toLowerCase())}">
        <div class="course-cover" role="img" aria-label="${esc(c.name)} course cover" style="--cover-x:${(i%5)*25}%;--cover-y:${i%10<5?0:69.5}%">
          <span class="course-badge">FDE · COURSE ${String(i+1).padStart(2,"0")}</span>
        </div>
        <div class="course-tile-body">
          <h2>${esc(c.name)}</h2>
          <details class="course-more">
            <summary>Course notes and practice</summary>
            <p>${esc(c.note)}</p>
            <p><b>Practice:</b> ${esc(c.task)}</p>
            <textarea aria-label="Notes for ${esc(c.name)}" placeholder="Your own notes" oninput="state.courseNotes=state.courseNotes||{};state.courseNotes[${i}]=this.value;save()">${esc((state.courseNotes||{})[i]||"")}</textarea>
          </details>
          <div class="course-links">
            <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Open course ↗</a>
            <button type="button" onclick="coursePDF(${i})">Download PDF</button>
          </div>
          <div class="course-progress">${check("course-"+i,"Completed")}</div>
        </div>
      </article>`).join("")}
    </section>${window.fdeMenu?.compact?"</details>":""}`;
};
window.filterCourseCards = function (query) {
  const term = String(query || "").toLowerCase().trim();
  document.querySelectorAll(".course-tile").forEach(card => {
    card.hidden = !card.dataset.course.includes(term);
  });
};
if (typeof window.render === "function") window.render();
