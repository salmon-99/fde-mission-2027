(() => {
  "use strict";
  const packs = {
    LeetCode: {
      link: "https://leetcode.com/studyplan/leetcode-75/",
      label: "Open LeetCode 75",
      problems: [
        ["Merge Strings Alternately","Arrays & Strings","Easy","https://leetcode.com/problems/merge-strings-alternately/"],
        ["Move Zeroes","Two Pointers","Easy","https://leetcode.com/problems/move-zeroes/"],
        ["Maximum Average Subarray I","Sliding Window","Easy","https://leetcode.com/problems/maximum-average-subarray-i/"],
        ["Find Pivot Index","Prefix Sum","Easy","https://leetcode.com/problems/find-pivot-index/"],
        ["Product of Array Except Self","Arrays & Strings","Medium","https://leetcode.com/problems/product-of-array-except-self/"],
        ["Decode String","Stack","Medium","https://leetcode.com/problems/decode-string/"],
        ["Reverse Linked List","Linked List","Easy","https://leetcode.com/problems/reverse-linked-list/"],
        ["Longest Common Subsequence","Dynamic Programming","Medium","https://leetcode.com/problems/longest-common-subsequence/"]
      ]
    },
    GeeksforGeeks: {
      link: "https://www.geeksforgeeks.org/explore",
      label: "Open GFG Practice",
      problems: [
        ["Two Sum – Pair with Given Sum","Arrays & Strings","https://www.geeksforgeeks.org/problems/key-pair5616/1"],
        ["Kadane’s Algorithm","Dynamic Programming","https://www.geeksforgeeks.org/problems/kadanes-algorithm-1587115620/1"],
        ["Reverse a Linked List","Linked List","https://www.geeksforgeeks.org/problems/reverse-a-linked-list/1"],
        ["BFS of Graph","Graphs","https://www.geeksforgeeks.org/problems/bfs-traversal-of-graph/1"],
        ["Parenthesis Checker","Stack","https://www.geeksforgeeks.org/problems/parenthesis-checker2744/1"],
        ["0/1 Knapsack","Dynamic Programming","https://www.geeksforgeeks.org/problems/0-1-knapsack-problem0945/1"]
      ].map(([name, topic, url]) => [name, topic, "", url])
    }
  };
  const fields = [
    ["name","Full name","",100], ["headline","Target role","e.g. Java Full Stack Developer",120],
    ["email","Email","",150], ["phone","Phone","",55], ["location","City","",100],
    ["links","Portfolio / LinkedIn","Paste URLs, one per line",350],
    ["summary","Professional summary","Two to three lines tailored to the role",1200],
    ["skills","Technical skills","e.g. Java, Spring Boot, React, MySQL",850],
    ["projects","Projects","Project name, stack, and what you built",2500],
    ["experience","Experience / internships","Role, organization, dates, and impact",2500],
    ["education","Education","Degree, university, and graduation year",1400],
    ["certifications","Certifications","Name, issuer, and year",1000]
  ];
  const multi = new Set(["links","summary","skills","projects","experience","education","certifications"]);
  const resumeKey = "fde27.resume.v1";
  const practiceKey = "fde27.practice.v1";
  const buffer = Object.create(null);
  function read(key) {
    if (buffer[key]) return buffer[key];
    try {
      const data = JSON.parse(localStorage.getItem(key) || "{}");
      return buffer[key] = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch { return buffer[key] = {}; }
  }
  function save(key, data) {
    buffer[key] = data;
    try { localStorage.setItem(key, JSON.stringify(data)); return true; }
    catch { return false; }
  }
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function link(url, label) {
    const a = el("a", label, "fde-career-link");
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function header(root, label, title, description) {
    const hero = el("div", "", "hero fde-career-hero");
    hero.append(el("div", label), el("h1", title), el("p", description));
    root.append(hero);
  }
  function practiceState(field, legacyKey) {
    const value = state[field];
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
    const legacy = { ...read(legacyKey) };
    state[field] = legacy;
    if (Object.keys(legacy).length) persistPractice();
    return legacy;
  }
  function persistPractice() {
    try { window.save(); return true; }
    catch { return false; }
  }
  function practice(root, platform) {
    const pack = packs[platform];
    const data = practiceState("codingPractice", practiceKey);
    const statusFor = key => data[key] === true ? "Solved" : data[key] === "Attempted" ? "Attempted" : "To Do";
    const bookmarks = practiceState("codingBookmarks", "fde27.practice-bookmarks.v1");
    const topics = [...new Set(pack.problems.map(problem => problem[1]))];
    header(root, "CODING PRACTICE", platform, "Open each problem on the platform and mark it solved here. Practice status is tracked in FDE Mission.");
    const card = el("section", "", "card fde-career-card");
    const controls = el("div", "", "fde-career-controls");
    const progress = el("p", "", "fde-career-progress");
    progress.setAttribute("aria-live", "polite");
    const filterLabel = el("label", "Topic ");
    const filter = el("select");
    for (const topic of ["All topics", ...topics]) {
      const option = el("option", topic); option.value = topic; filter.append(option);
    }
    filterLabel.append(filter);
    const unsolvedLabel = el("label", "", "fde-career-check");
    const unsolved = el("input"); unsolved.type = "checkbox";
    unsolvedLabel.append(unsolved, document.createTextNode(" Unsolved only"));
    const bookmarkFilter = el("input");
    bookmarkFilter.type = "checkbox";
    const bookmarkFilterLabel = el("label", "", "fde-career-check");
    bookmarkFilterLabel.append(bookmarkFilter, document.createTextNode(" Bookmarked only"));
    const difficultyLabel = el("label", "Difficulty ");
    const difficultyFilter = el("select");
    for (const level of ["All", ...new Set(pack.problems.map(problem => problem[2]).filter(Boolean))]) {
      difficultyFilter.append(el("option", level));
    }
    difficultyLabel.append(difficultyFilter);
    controls.append(filterLabel, unsolvedLabel, bookmarkFilterLabel, link(pack.link, pack.label));
    if (difficultyFilter.options.length > 1) controls.prepend(difficultyLabel);
    const notice = el("p");
    notice.setAttribute("role", "status");
    const list = el("ul", "", "fde-career-list");
    function draw() {
      progress.textContent = pack.problems.filter((_, i) => data[platform + ":" + i] === true).length + " / " + pack.problems.length + " solved";
      let shown = 0;
      pack.problems.forEach(([name, topic, difficulty, url], i) => {
        const key = platform + ":" + i;
        const item = list.children[i];
        item.hidden = (filter.value !== "All topics" && filter.value !== topic) || (unsolved.checked && statusFor(key) === "Solved") ||
          (bookmarkFilter.checked && !bookmarks[key]) ||
          (difficultyFilter.value !== "All" && difficultyFilter.value !== difficulty);
        if (!item.hidden) shown++;
      });
      empty.hidden = !!shown;
    }
    const empty = el("p", "No problems match this filter.");
    pack.problems.forEach(([name, topic, difficulty, url], i) => {
      const key = platform + ":" + i;
      const row = el("li", "", "fde-career-problem");
      const info = el("div");
      info.append(link(url, name), el("div", [topic, difficulty].filter(Boolean).join(" · "), "muted"));
      const status = el("select");
      status.setAttribute("aria-label", name + " practice status");
      for (const value of ["To Do", "Attempted", "Solved"]) status.append(el("option", value));
      status.value = statusFor(key);
      const bookmark = el("button", bookmarks[key] ? "Bookmarked" : "Bookmark");
      bookmark.type = "button";
      bookmark.setAttribute("aria-pressed", String(Boolean(bookmarks[key])));
      function update(fallbackFocus) {
        notice.textContent = persistPractice() ? "" : "Browser storage is unavailable. Your update may not persist.";
        draw();
        if (row.hidden) fallbackFocus.focus();
      }
      status.addEventListener("change", () => {
        if (status.value === "To Do") delete data[key];
        else data[key] = status.value === "Solved" ? true : "Attempted";
        if (status.value !== "To Do") {
          const now = new Date();
          const day = [now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
          const activity = state.codingActivity ||= {};
          const problems = activity[day] ||= [];
          if (!problems.includes(key)) problems.push(key);
        }
        update(unsolved);
      });
      bookmark.addEventListener("click", () => {
        if (bookmarks[key]) delete bookmarks[key];
        else bookmarks[key] = true;
        bookmark.textContent = bookmarks[key] ? "Bookmarked" : "Bookmark";
        bookmark.setAttribute("aria-pressed", String(Boolean(bookmarks[key])));
        update(bookmarkFilter);
      });
      const actions = el("div", "", "fde-career-controls");
      actions.append(status, bookmark);
      row.append(info, actions);
      list.append(row);
    });
    filter.addEventListener("change", draw); unsolved.addEventListener("change", draw);
    bookmarkFilter.addEventListener("change", draw);
    difficultyFilter.addEventListener("change", draw);
    draw();
    card.append(progress, controls, list, empty, notice);
    root.append(card);
  }
  let resumeVersion = "General";
  function resume(root) {
    header(root, "CAREER TOOLKIT", "Resume Builder", "Build a single-column resume with live preview. Your draft stays in this browser; don’t enter personal details on a shared device.");
    const versionKey = resumeVersion === "General" ? resumeKey : resumeKey + "." + resumeVersion;
    const draft = read(versionKey);
    if(!draft.headline&&window.FDECareerRoles?.roles.some(r=>r.name===resumeVersion))draft.headline=resumeVersion;
    const picker = el("select");
    for (const version of [...new Set(["General","Java","MERN","AI",...(window.FDECareerRoles?.roles||[]).map(r=>r.name)])]) picker.append(el("option",version));
    picker.value = resumeVersion;
    picker.addEventListener("change", () => {
      resumeVersion = picker.value;
      root.replaceChildren();
      resume(root);
    });
    const versionLabel = el("label","Resume version ");
    versionLabel.append(picker);
    root.append(versionLabel);
    const grid = el("div", "", "fde-resume-grid");
    const form = el("form", "", "card fde-career-card fde-resume-editor");
    form.addEventListener("submit", event => event.preventDefault());
    const print = el("button", "Print / Save as PDF"); print.type = "button";
    const clear = el("button", "Clear draft", "danger"); clear.type = "button";
    const bar = el("div", "", "fde-career-controls"); bar.append(print, clear);
    const status = el("p", "", "muted");
    status.setAttribute("role", "status");
    const card = el("section", "", "card fde-career-card");
    card.append(el("h2", "Live preview"));
    const preview = el("article", "", "fde-resume-paper");
    const templateLabel=el("label","Resume template ");
    const template=el("select");
    for(const style of ["Classic","Executive","Modern"])template.append(el("option",style));
    if(["Classic","Executive","Modern"].includes(draft.template))template.value=draft.template;
    preview.dataset.template=template.value;
    template.onchange=()=>{
      preview.dataset.template=template.value;
      draft.template=template.value;
      if(!save(versionKey,draft))status.textContent="Unable to save template.";
    };
    templateLabel.append(template);
    bar.prepend(templateLabel);
    preview.setAttribute("aria-label", "Resume preview");
    const inputs = new Map();
    function value(key) { return typeof draft[key] === "string" ? draft[key].trim() : ""; }
    function draw() {
      preview.replaceChildren(el("h2", value("name") || "Your name"));
      if (value("headline")) preview.append(el("p", value("headline"), "fde-resume-headline"));
      const contact = ["email","phone","location"].map(value).filter(Boolean).join(" · ");
      if (contact) preview.append(el("p", contact, "fde-resume-meta"));
      if (value("links")) preview.append(el("p", value("links"), "fde-resume-meta"));
      for (const [key, title] of fields.slice(6)) {
        if (!value(key)) continue;
        const section = el("section"); section.append(el("h3", title), el("p", value(key))); preview.append(section);
      }
      print.disabled = !value("name");
    }
    for (const [key, title, hint, limit] of fields) {
      const label = el("label", title);
      const input = el(multi.has(key) ? "textarea" : "input");
      if (input.tagName === "TEXTAREA") input.rows = key === "projects" || key === "experience" ? 4 : 2;
      else input.type = key === "email" ? "email" : key === "phone" ? "tel" : "text";
      input.name = key; input.maxLength = limit; input.placeholder = hint; input.value = value(key);
      input.addEventListener("input", () => {
        draft[key] = input.value;
        status.textContent = save(versionKey, draft) ? "Saved on this browser." : "Browser storage is unavailable. Print a copy before leaving.";
        draw();
      });
      inputs.set(key, input);
      label.append(input); form.append(label);
    }
    clear.addEventListener("click", () => {
      if (!window.confirm("Clear this resume draft from this browser?")) return;
      for (const [key, input] of inputs) { delete draft[key]; input.value = ""; }
      status.textContent = save(versionKey, draft) ? "Draft cleared." : "Draft cleared for this session.";
      draw();
    });
    print.addEventListener("click", () => {
      if (!value("name")) return;
      const copy = preview.cloneNode(true);
      copy.id = "fde-resume-print";
      document.getElementById(copy.id)?.remove();
      document.body.append(copy);
      window.addEventListener("afterprint", () => copy.remove(), {once:true});
      window.print();
    });
    const rolePanel=el("section","","card");
    rolePanel.append(el("h3","Target role guidance"));
    const roleSelect=el("select"),roleLabel=el("label","Choose a role ");
    roleSelect.append(el("option","Choose a role"));roleSelect.options[0].value="";
    const groups=new Map();
    for(const item of window.FDECareerRoles?.roles||[]){
      if(!groups.has(item.group)){const g=el("optgroup");g.label=item.group;groups.set(item.group,g);roleSelect.append(g)}
      const option=el("option",item.name);option.value=item.name;groups.get(item.group).append(option);
    }
    roleSelect.value=value("headline");
    roleLabel.append(roleSelect);
    const roleSkills=el("p"),applyRole=el("button","Use as target role");applyRole.type="button";
    const showRole=()=>{const item=window.FDECareerRoles?.roles.find(r=>r.name===roleSelect.value);
      roleSkills.textContent=item?"Suggested skills to review: "+item.skills.join(", "):"Select a role to see suggested skills.";
      applyRole.disabled=!item};
    roleSelect.onchange=showRole;showRole();
    applyRole.onclick=()=>{const input=inputs.get("headline");input.value=roleSelect.value;input.dispatchEvent(new Event("input"))};
    rolePanel.append(roleLabel,roleSkills,applyRole);form.prepend(rolePanel);
    const ai = el("section", "", "card");
    ai.append(el("h3","AI Resume Builder"));
    const section = el("select");
    section.setAttribute("aria-label","Section to draft");
    section.append(el("option","Summary"),el("option","Projects"));
    const generate = el("button","Draft with Ollama");
    const apply = el("button","Use draft");
    generate.type = apply.type = "button";
    const output = el("textarea");
    output.setAttribute("aria-label","Generated draft");
    output.rows = 6;
    const message = el("p");
    output.hidden = apply.hidden = true;
    section.onchange = () => { output.hidden = apply.hidden = true; };
    generate.onclick = async () => {
      if (!value("skills") && !value("projects") && !value("experience")) {
        message.textContent = "Enter your skills, project details or experience first.";
        return;
      }
      generate.disabled = section.disabled = true;
      output.hidden = apply.hidden = true;
      try {
        const facts = ["headline","skills","projects","experience","education"].map(key=>key+" — "+value(key)).join("\n");
        const key = section.selectedIndex ? "projects" : "summary";
        output.maxLength = inputs.get(key).maxLength;
        const prompt = "Draft only the resume "+key+" section in plain text using these facts. Never invent results, numbers, dates or skills. Use up to "+output.maxLength+" characters.\n"+facts;
        output.value = (await window.placementTools.generate(prompt,message)).slice(0,output.maxLength);
        output.hidden = apply.hidden = false;
        message.textContent = "Review and edit before replacing the selected section.";
      } catch(error) { message.textContent = error.message; }
      finally { generate.disabled = section.disabled = false; }
    };
    apply.onclick = () => {
      const input = inputs.get(section.selectedIndex ? "projects" : "summary");
      input.value = output.value;
      input.dispatchEvent(new Event("input"));
      output.hidden = apply.hidden = true;
    };
    ai.append(section,generate,message,output,apply);
    form.prepend(ai);
    form.append(bar, status); card.append(preview); grid.append(form, card); root.append(grid); draw();
  }
  function dailyPractice(root) {
    header(root, "PRACTICE PLANNER", "Daily Practice", "Review a mistake and work through coding suggestions at your own pace.");
    const now = new Date();
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
    const progress = practiceState("codingPractice", practiceKey);
    const bookmarks = practiceState("codingBookmarks", "fde27.practice-bookmarks.v1");
    const problems = Object.entries(packs).flatMap(([platform, pack]) =>
      pack.problems.map(([title, topic, , url], index) => ({key: platform + ":" + index, title, topic, url})));
    if (state.dailyPractice?.date !== date) {
      const remaining = problems.filter(problem => progress[problem.key] !== true);
      const missed = Object.values(state.readinessMistakes || {})[0];
      const bookmarked = remaining.find(problem => bookmarks[problem.key]);
      const topicScores = {};
      for (const problem of problems) {
        const score = topicScores[problem.topic] ||= {solved:0, total:0};
        score.total++;
        if (progress[problem.key] === true) score.solved++;
      }
      const ratio = problem => topicScores[problem.topic].solved / topicScores[problem.topic].total;
      const weak = remaining.filter(problem => problem.key !== bookmarked?.key).sort((a,b) => ratio(a)-ratio(b))[0];
      state.dailyPractice = {date, entries:[
        missed && {title:missed.question, answer:missed.correct, label:"Review a missed question"},
        bookmarked && {...bookmarked, label:"Bookmarked problem"},
        weak && {...weak, label:"Practice a topic with low completion"}
      ].filter(Boolean)};
      persistPractice();
    }
    const card = el("section", "", "card fde-career-card");
    const summary = el("p");
    const entries = state.dailyPractice.entries;
    const refresh = () => { summary.textContent = entries.filter(entry => entry.done).length + " / " + entries.length + " complete"; };
    card.append(summary);
    if (!entries.length) card.append(el("p", "You’re caught up. Try another mock quiz for new review questions."));
    for (const entry of entries) {
      const row = el("div", "", "fde-career-problem");
      const info = el("div");
      info.append(el("small", entry.label), entry.url && problems.some(problem => problem.url === entry.url) ? link(entry.url, entry.title) : el("p", entry.title));
      if (entry.answer) {
        const details = el("details");
        details.append(el("summary", "Reveal answer"), el("p", entry.answer));
        info.append(details);
      }
      const box = el("input"); box.type = "checkbox"; box.checked = !!entry.done;
      const label = el("label", "", "fde-career-check");
      label.append(box, document.createTextNode(" Complete"));
      box.addEventListener("change", () => { entry.done = box.checked; persistPractice(); refresh(); });
      row.append(info,label); card.append(row);
    }
    refresh(); root.append(card);
  }
  const companyPacks = {
    "TCS": ["Practice ratios, percentages and time and work", "Solve a string manipulation problem", "Explain a project and your contribution"],
    "Infosys": ["Practice logical puzzles and data interpretation", "Solve an array or hashing problem", "Review OOP and SQL joins"],
    "Amazon": ["Practice arrays, trees and graph traversal", "Solve a sliding window problem under a timer", "Prepare a STAR story about ownership"],
    "Microsoft": ["Practice linked lists and trees", "Explain the time and space cost of a solution", "Prepare a project walkthrough and tradeoffs"]
  };
  function companyPrep(root) {
    header(root, "INTERVIEW PREPARATION", "Company Prep", "Use these suggested practice checklists to prepare for your target companies.");
    const completed = state.companyPrep ||= {};
    const grid = el("div", "", "grid");
    for (const [name, tasks] of Object.entries(companyPacks)) {
      const card = el("section", "", "card fde-career-card");
      const progress = el("p");
      const refresh = () => { progress.textContent = tasks.filter((_,index) => completed[name + ":" + index]).length + " / " + tasks.length + " complete"; };
      const readiness = el("progress");
      readiness.max = tasks.length;
      const next = el("p");
      function updateReadiness() {
        readiness.value = tasks.filter((_,index)=>completed[name+":"+index]).length;
        const nextTask = tasks.find((_,index)=>!completed[name+":"+index]);
        next.textContent = nextTask ? "Next: "+nextTask : "Prep checklist complete.";
      }
      readiness.setAttribute("aria-label",name+" checklist readiness");
      const experiences = el("button","Candidate experiences");
      experiences.addEventListener("click",()=>window.FDEExperiences?.openCompany(name));
      card.append(el("h2",name),progress,readiness,next,experiences);
      tasks.forEach((task,index) => {
        const key = name + ":" + index;
        const label = el("label", "", "fde-career-check");
        const box = el("input"); box.type = "checkbox"; box.checked = !!completed[key];
        label.append(box, document.createTextNode(" " + task));
        box.addEventListener("change", () => { completed[key] = box.checked; persistPractice(); refresh(); updateReadiness(); });
        card.append(label);
      });
      refresh(); updateReadiness(); grid.append(card);
    }
    root.append(grid);
  }
  const mockProblems = Object.values(packs).flatMap(pack => pack.problems);
  let mockClock;
  function timedMock(root) {
    header(root, "CODING PRACTICE", "Timed Coding Mock", "Solve three problems on the practice platforms and record your results here.");
    const mock = state.codingMock ||= {active:null, history:[]};
    const card = el("section", "", "card fde-career-card");
    root.append(card);
    function draw() {
      clearInterval(mockClock);
      card.replaceChildren();
      const round = mock.active;
      if (!round) {
        const form = el("form", "", "fde-career-controls");
        const label = el("label", "Time limit ");
        const duration = el("select");
        for (const minutes of [15, 30, 45]) {
          const option = el("option", minutes + " minutes");
          option.value = minutes;
          duration.append(option);
        }
        duration.value = "30";
        label.append(duration);
        const start = el("button", "Start mock");
        start.type = "submit";
        form.append(label, start);
        form.addEventListener("submit", event => {
          event.preventDefault();
          const offset = (mock.history.length * 3) % mockProblems.length;
          mock.active = {
            problems: Array.from({length:3}, (_, i) => (offset + i) % mockProblems.length),
            solved: {},
            startedAt: Date.now(),
            duration: Number(duration.value) * 60
          };
          persistPractice();
          draw();
        });
        card.append(form, el("h2", "Recent attempts"));
        if (!mock.history.length) card.append(el("p", "Complete a mock to see your results."));
        for (const result of [...mock.history].reverse()) {
          const minutes = Math.floor(result.elapsed / 60);
          const seconds = result.elapsed % 60;
          card.append(el("p", new Date(result.finishedAt).toLocaleDateString() + " · " +
            result.solved + "/3 solved · " + minutes + "m " + seconds + "s" +
            (result.expired ? " · Time expired" : "")));
        }
        return;
      }
      const remaining = () => Math.max(0, Math.ceil((round.startedAt + round.duration * 1000 - Date.now()) / 1000));
      function finish(expired) {
        if (mock.active !== round || state.codingMock !== mock) return;
        mock.history.push({
          solved: round.problems.filter(id => round.solved[id]).length,
          elapsed: round.duration - remaining(),
          finishedAt: Date.now(),
          expired
        });
        mock.history = mock.history.slice(-20);
        mock.active = null;
        persistPractice();
        draw();
      }
      if (!remaining()) { finish(true); return; }
      const clock = el("p", "", "metric");
      card.append(clock);
      for (const id of round.problems) {
        const [title, topic, difficulty, url] = mockProblems[id];
        const row = el("div", "", "fde-career-problem");
        const info = el("div");
        info.append(link(url, title), el("p", [topic, difficulty].filter(Boolean).join(" · "), "muted"));
        const label = el("label", "", "fde-career-check");
        const box = el("input");
        box.type = "checkbox";
        box.checked = Boolean(round.solved[id]);
        label.append(box, document.createTextNode(" Solved"));
        box.addEventListener("change", () => {
          if (!remaining()) { finish(true); return; }
          round.solved[id] = box.checked;
          persistPractice();
        });
        row.append(info, label);
        card.append(row);
      }
      const finishButton = el("button", "Finish mock");
      finishButton.addEventListener("click", () => finish(!remaining()));
      card.append(finishButton);
      function updateClock() {
        if (!root.isConnected) { clearInterval(mockClock); return; }
        const seconds = remaining();
        if (!seconds) { finish(true); return; }
        clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " remaining";
      }
      mockClock = setInterval(updateClock, 250);
      updateClock();
    }
    draw();
  }
  function projectDemo(root) {
    header(root, "PORTFOLIO", "Project Demo Checklist", "Prepare evidence and a short walkthrough for each of your portfolio projects.");
    const checks = state.projectDemoChecks ||= {};
    const grid = el("div", "", "grid");
    const tasks = [
      "Write a README with setup instructions and the problem the project solves",
      "Deploy a working demo or record a walkthrough",
      "Add screenshots of the main user flows",
      "Rehearse a two-minute demo with a concrete result",
      "Prepare an answer about a technical decision and its tradeoffs"
    ];
    for (const project of resumeProjects) {
      const projectChecks = checks[project.name] ||= {};
      const card = el("section", "", "card fde-career-card");
      const progress = el("p");
      function refresh() {
        progress.textContent = tasks.filter((_, index) => projectChecks[index]).length + " / " + tasks.length + " ready";
      }
      card.append(el("h2", project.name), progress);
      tasks.forEach((task, index) => {
        const label = el("label", "", "fde-career-check");
        const box = el("input");
        box.type = "checkbox";
        box.checked = Boolean(projectChecks[index]);
        label.append(box, document.createTextNode(" " + task));
        box.addEventListener("change", () => {
          projectChecks[index] = box.checked;
          persistPractice();
          refresh();
        });
        card.append(label);
      });
      refresh();
      grid.append(card);
    }
    root.append(grid);
  }
  function weeklyProgress(root) {
    header(root, "PROGRESS REPORT", "Weekly Progress", "Coding mocks from the last seven calendar days, plus your current practice and portfolio progress.");
    const from = new Date();
    from.setHours(0,0,0,0);
    from.setDate(from.getDate()-6);
    const mocks = (state.codingMock?.history || []).filter(attempt => attempt.finishedAt >= from.getTime());
    const practice = practiceState("codingPractice",practiceKey);
    const portfolio = Object.values(state.projectDemoChecks || {}).reduce((total,project) =>
      total + Object.values(project).filter(Boolean).length,0);
    const card = el("section","","card fde-career-card");
    card.append(
      el("h2","Placement preparation report"),
      el("p",from.toLocaleDateString()+" – "+new Date().toLocaleDateString()),
      el("p","Coding mocks this week: "+mocks.length),
      el("p","Problems marked solved in this week’s mocks: "+mocks.reduce((sum,attempt)=>sum+attempt.solved,0)),
      el("p","Coding library problems solved to date: "+Object.values(practice).filter(value=>value===true).length),
      el("p","Questions waiting in the Mistake Notebook: "+Object.keys(state.readinessMistakes || {}).length),
      el("p","Company prep tasks completed to date: "+Object.values(state.companyPrep || {}).filter(Boolean).length),
      el("p","Portfolio demo tasks completed to date: "+portfolio)
    );
    if (mocks.length) {
      const list = el("ul");
      for (const result of mocks) list.append(el("li",new Date(result.finishedAt).toLocaleDateString()+" · "+result.solved+"/3 solved"));
      card.append(list);
    }
    const print = el("button","Print / Save as PDF");
    print.addEventListener("click", () => {
      const copy = card.cloneNode(true);
      copy.id = "fde-resume-print";
      document.getElementById(copy.id)?.remove();
      document.body.append(copy);
      window.addEventListener("afterprint",()=>copy.remove(),{once:true});
      window.print();
    });
    root.append(card,print);
  }

  let stopInterviewRecording = null;
  let interviewRecording = null;
  function interviewRecorder(root) {
    header(root,"INTERVIEW PRACTICE","Interview Answer Recorder","Record up to two minutes, listen to your answer, and review it. Download the recording to keep it after reloading.");
    const card = el("section","","card fde-career-card");
    const promptLabel = el("label","Practice prompt ");
    const prompt = el("select");
    for (const question of ["Tell me about yourself.","Describe a project you’re proud of.","Tell me about a difficult technical problem you solved."]) {
      prompt.append(el("option",question));
    }
    promptLabel.append(prompt);
    const start = el("button","Start recording");
    const stop = el("button","Stop"); stop.disabled = true;
    const status = el("p"); status.setAttribute("role","status");
    const player = el("audio"); player.controls = true; player.hidden = true;
    const download = el("a","Download recording","fde-career-link"); download.hidden = true;
    function showRecording() {
      if (!interviewRecording) return;
      player.src = interviewRecording.url; player.hidden = false;
      download.href = interviewRecording.url; download.download = interviewRecording.filename; download.hidden = false;
    }
    showRecording();
    start.addEventListener("click", async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        status.textContent = "Microphone recording is unavailable in this browser.";
        return;
      }
      start.disabled = true;
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        if (!root.isConnected) { stream.getTracks().forEach(track=>track.stop()); return; }
        const recorder = new MediaRecorder(stream);
        const chunks = [];
        let timer;
        const finish = () => {
          clearTimeout(timer);
          if (recorder.state !== "inactive") recorder.stop();
          stream.getTracks().forEach(track=>track.stop());
        };
        recorder.ondataavailable = event => { if(event.data.size) chunks.push(event.data); };
        recorder.onstop = () => {
          clearTimeout(timer);
          stream.getTracks().forEach(track=>track.stop());
          if (stopInterviewRecording === finish) stopInterviewRecording = null;
          if (chunks.length) {
            if (interviewRecording) URL.revokeObjectURL(interviewRecording.url);
            const blob = new Blob(chunks,{type:recorder.mimeType || chunks[0].type});
            const extension = /mp4|aac/.test(blob.type) ? "m4a" : /ogg/.test(blob.type) ? "ogg" : "webm";
            interviewRecording = {url:URL.createObjectURL(blob),filename:"interview-answer."+extension};
            showRecording();
          }
          start.disabled = false; stop.disabled = true; prompt.disabled = false;
          status.textContent = chunks.length ? "Recording ready to replay." : "No audio was captured.";
        };
        recorder.start();
        stopInterviewRecording = finish;
        stop.onclick = finish;
        timer = setTimeout(finish,120000);
        status.textContent = "Recording…";
        prompt.disabled = true; stop.disabled = false;
        player.pause();
      } catch {
        stream?.getTracks().forEach(track=>track.stop());
        status.textContent = "Microphone access failed. Check your browser permissions.";
        start.disabled = false;
      }
    });
    card.append(promptLabel,start,stop,status,player,download,el("h2","Self-review"));
    const review = state.interviewReview ||= {};
    for (const criterion of ["I answered the question clearly","My answer had a clear beginning, middle, and end","I included a concrete example"]) {
      const label = el("label","","fde-career-check");
      const box = el("input"); box.type = "checkbox"; box.checked = Boolean(review[criterion]);
      box.addEventListener("change",()=>{review[criterion]=box.checked; persistPractice();});
      label.append(box,document.createTextNode(" "+criterion));
      card.append(label);
    }
    root.append(card);
  }

  function personalRevision(root) {
    header(root,"STUDY PLAN","Personal Revision","Schedule bookmarked problems and missed quiz questions for another attempt.");
    const bookmarks = practiceState("codingBookmarks","fde27.practice-bookmarks.v1");
    const queue = state.personalRevision ||= {};
    const date = new Date();
    const today = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value=>String(value).padStart(2,"0")).join("-");
    const sources = new Map();
    for (const [platform,pack] of Object.entries(packs)) {
      pack.problems.forEach(([title,,,url],index)=>{
        if(bookmarks[platform+":"+index]) sources.set(platform+":"+index,{title,url});
      });
    }
    for (const [key,mistake] of Object.entries(state.readinessMistakes || {})) {
      sources.set("mistake:"+key,{title:mistake.question,answer:mistake.correct});
    }
    const card = el("section","","card fde-career-card");
    root.append(card);
    function draw() {
      card.replaceChildren(el("h2","Revision queue"));
      const entries = Object.entries(queue).sort((a,b)=>a[1].date.localeCompare(b[1].date));
      if (!entries.length && !sources.size) card.append(el("p","Bookmark a coding problem or miss a mock quiz question to add it here."));
      for (const [key,item] of entries) {
        const row = el("div","","fde-career-problem");
        const info = el("div");
        info.append(el("strong",item.title),el("p",item.date+(item.date<=today?" · Due":"")));
        const source = sources.get(key);
        if (source?.url) info.append(link(source.url,"Open practice problem"));
        if (source?.answer) {
          const answer = el("details");
          answer.append(el("summary","Show correct answer"),el("p",source.answer));
          info.append(answer);
        }
        const done = el("button","Remove from queue");
        done.addEventListener("click",()=>{delete queue[key];persistPractice();draw();});
        row.append(info,done);
        card.append(row);
      }
      for (const [key,item] of sources) {
        const form = el("form","","fde-career-controls");
        const label = el("label",item.title+" ");
        const input = el("input");input.type="date";input.required=true;input.min=today;input.value=queue[key]?.date>=today?queue[key].date:today;
        label.append(input);
        const button = el("button",queue[key]?"Reschedule":"Schedule");
        button.type="submit";
        form.append(label,button);
        form.addEventListener("submit",event=>{
          event.preventDefault();
          queue[key]={title:item.title,date:input.value};
          persistPractice();draw();
        });
        card.append(form);
      }
    }
    draw();
  }

  function jobChecklist(root, analyze = false) {
    header(root, "RESUME BUILDER", analyze ? "ATS Resume Analyzer" : "Resume-to-job checklist", "Compare a job description with a saved draft. Check each keyword against your projects and experience.");
    const card = el("section", "", "card fde-career-card");
    const version = el("select");
    for (const name of ["General","Java","MERN","AI"]) version.append(el("option",name));
    version.value = resumeVersion;
    const description = el("textarea");
    description.rows = 6;
    const additional = el("input");
    const result = el("section");
    for (const [title,field] of [["Resume version",version],["Job description",description],["Additional required skills, comma separated",additional]]) {
      const label = el("label", title+" ");
      label.append(field);
      card.append(label,el("br"));
      field.addEventListener("input",()=>result.replaceChildren());
    }
    const compare = el("button","Compare skills");
    compare.onclick = () => {
      const draft = read(version.value==="General" ? resumeKey : resumeKey+"."+version.value);
      const skills = ["Java","Spring Boot","JavaScript","TypeScript","React","Node.js","Express","MongoDB","SQL","MySQL","PostgreSQL","Python","C++","C#","AWS","Docker","Kubernetes","Git","REST","HTML","CSS","TensorFlow","PyTorch","NLP","Machine Learning","DSA","Linux","Azure","Excel"];
      function contains(text,skill) {
        const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, match=>"\\"+match);
        return new RegExp("(^|[^a-z0-9])"+escaped+"(?=$|[^a-z0-9])","i").test(text);
      }
      const required = new Set(skills.filter(skill=>contains(description.value,skill)));
      for (const skill of additional.value.split(",")) if(skill.trim()) required.add(skill.trim());
      result.replaceChildren();
      if (!Object.values(draft).some(Boolean)) {result.append(el("p","Save a draft for this version in Resume Builder first."));return;}
      if (!required.size) result.append(el("p","No recognized skills. Enter the required skills above."));
      if (analyze) {
        const terms = [...required];
        const matched = terms.filter(skill => contains(Object.values(draft).join(" "),skill));
        if (terms.length) result.append(el("h2", Math.round(100*matched.length/terms.length)+"% keyword coverage"),
          el("p",matched.length+" of "+terms.length+" selected terms found. This is a keyword comparison, not an employer score."));
        for (const [key,title] of fields) {
          if (["email","phone","education","skills","projects"].includes(key) && !draft[key]?.trim()) result.append(el("p","Add "+title+" to the draft."));
        }
        if (!/\d/.test([draft.projects,draft.experience].join(" "))) result.append(el("p","Add a measurable project outcome where you have evidence."));
        const missing=terms.filter(term=>!matched.includes(term));
        if(missing.length) result.append(el("p","Review missing terms: "+missing.join(", ")));
      }
      for (const skill of required) {
        const evidence = contains([draft.projects,draft.experience].join(" "),skill);
        const mentioned = contains(Object.values(draft).join(" "),skill);
        const label = el("label","","fde-career-check");
        const check = el("input"); check.type="checkbox";
        label.append(check,document.createTextNode(skill+" — "+(evidence?"Mentioned in projects or experience. Check the example.":mentioned?"Mentioned elsewhere. Add a project example.":"Missing from this draft.")));
        result.append(label,el("br"));
      }
    };
    card.append(compare,result);
    root.append(card);
  }

  window.FDECareer = {
    mountResume(root) { root.replaceChildren(); resume(root); },
    mount(page) {
      clearInterval(mockClock);
      if (stopInterviewRecording) stopInterviewRecording();
      const root = document.getElementById("fde-career-root");
      if (!root) return;
      root.replaceChildren();
      if (Object.prototype.hasOwnProperty.call(packs, page)) practice(root, page);
      else if (page === "Resume Builder") resume(root);
      else if (page === "Job Checklist") jobChecklist(root);
      else if (page === "ATS Resume Analyzer") jobChecklist(root,true);
      else if (page === "Daily Practice") dailyPractice(root);
      else if (page === "Company Prep") companyPrep(root);
      else if (page === "Timed Coding Mock") timedMock(root);
      else if (page === "Project Demo Checklist") projectDemo(root);
      else if (page === "Weekly Progress") weeklyProgress(root);
      else if (page === "Interview Recorder") interviewRecorder(root);
      else if (page === "Personal Revision") personalRevision(root);
    }
  };
})();
