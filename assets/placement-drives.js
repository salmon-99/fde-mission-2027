import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.FDE_SUPABASE || {};
const client = config.url && config.publishableKey
  ? createClient(config.url, config.publishableKey) : null;
const stages = ["Not saved", "Saved", "Applied", "Assessment", "Interview", "Offer", "Closed"];
const companyPacks = ["TCS", "Infosys", "Amazon", "Microsoft"];
let drives = [];
let loading = true;
let message = "";
let request = 0;
let accountId = null;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function today() {
  const date = new Date();
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, "0")).join("-");
}

function openPage(name) {
  const index = pages.indexOf(name);
  if (index !== -1) go(index);
}

function driveCard(drive, admin = false) {
  const row = element("article");
  row.className = "card";
  const expired = drive.deadline < today();
  row.append(
    element("h3", drive.company + " · " + drive.role),
    element("p", drive.eligibility),
    element("p", "Deadline " + drive.deadline + (expired ? " · Passed" : ""))
  );
  let url;
  try { url = new URL(drive.application_url); } catch {}
  if (url?.protocol === "https:") {
    const link = element("a", "Application details");
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    row.append(link);
  }
  if (admin) {
    const button = element("button", drive.published ? "Unpublish" : "Publish");
    button.addEventListener("click", async () => {
      button.disabled = true;
      const {error} = await client.from("placement_drives")
        .update({published:!drive.published}).eq("id",drive.id);
      if (error) { message = error.message; mount(); }
      else await load();
    });
    row.append(button);
  } else {
    const label = element("label", "Application stage ");
    const select = element("select");
    stages.forEach(stage => select.append(element("option", stage)));
    select.value = state.driveApplications?.[drive.id] || stages[0];
    select.addEventListener("change", () => {
      const applications = state.driveApplications ||= {};
      if (select.value === stages[0]) delete applications[drive.id];
      else applications[drive.id] = select.value;
      save();
    });
    label.append(select);
    row.append(label);
    if (companyPacks.some(name => name.toLowerCase() === drive.company.toLowerCase())) {
      const prep = element("button", "Open Company Prep");
      prep.addEventListener("click", () => openPage("Company Prep"));
      row.append(prep);
    }
  }
  return row;
}

function adminForm() {
  const form = element("form");
  form.className = "toolbar";
  const fields = [
    ["company","Company","text",100],
    ["role","Role","text",120],
    ["eligibility","Eligibility","text",500],
    ["deadline","Application deadline","date"],
    ["application_url","Application URL","url",1500]
  ];
  for (const [name, title, type, limit] of fields) {
    const label = element("label", title);
    const input = element("input");
    input.name = name;
    input.type = type;
    input.required = true;
    if (limit) input.maxLength = limit;
    if (type === "date") input.min = today();
    label.append(input);
    form.append(label);
  }
  const submit = element("button", "Publish drive");
  submit.type = "submit";
  const status = element("p");
  status.setAttribute("role", "status");
  form.append(submit, status);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
    if (!Object.values(values).every(Boolean) || !/^https:\/\//i.test(values.application_url)) {
      status.textContent = "Complete every field and enter an HTTPS application link.";
      return;
    }
    submit.disabled = true;
    const {error} = await client.from("placement_drives").insert(values);
    if (error) { status.textContent = error.message; submit.disabled = false; }
    else await load();
  });
  return form;
}

function mount() {
  const admin = document.getElementById("drive-admin");
  const list = document.getElementById("drive-student");
  const deadlines = document.getElementById("drive-deadlines");
  if (admin) {
    admin.replaceChildren(element("h2", "Manage placement drives"));
    if (!loading && !message && accountId) admin.append(adminForm());
    admin.append(...drives.map(drive => driveCard(drive, true)));
  }
  if (list) {
    list.replaceChildren(element("h2", "Placement drives"));
    list.append(...drives.map(drive => driveCard(drive)));
  }
  if (deadlines) {
    deadlines.replaceChildren(element("h2", "Upcoming deadlines"));
    const upcoming = drives.filter(drive => drive.deadline >= today()).slice(0, 3);
    if (upcoming.length) {
      const items = element("ul");
      upcoming.forEach(drive => items.append(element("li", drive.deadline + " · " + drive.company + " · " + drive.role)));
      deadlines.append(items);
    }
    const view = element("button", "View placement drives");
    view.addEventListener("click", () => openPage("Placement Drives"));
    deadlines.append(view);
    if (!upcoming.length && !loading && !message) deadlines.append(element("p", "No upcoming deadlines."));
  }
  const status = loading ? "Loading placement drives…" : message;
  if (status) for (const root of [admin,list,deadlines]) root?.append(element("p",status));
  else if (list && !drives.length) list.append(element("p", "No drives have been published yet."));
}

async function load() {
  const current = ++request;
  if (!client || !accountId) {
    drives = [];
    loading = false;
    message = client ? "Sign in to see placement drives." : "Connect Supabase to use placement drives.";
    mount();
    return;
  }
  const admin = Boolean(document.getElementById("drive-admin"));
  let query = client.from("placement_drives").select("id,company,role,eligibility,deadline,application_url,published");
  if (!admin) query = query.eq("published",true);
  const {data,error} = await query.order("deadline").order("company");
  if (current !== request) return;
  loading = false;
  drives = data || [];
  message = error ? (error.code === "PGRST205" ? "Placement drives are awaiting database setup." : error.message) : "";
  mount();
}

window.FDEDrives = {mount};
mount();
if (client) {
  client.auth.onAuthStateChange((_event, session) => {
    const next = session?.user?.id || null;
    if (next !== accountId) drives = [];
    accountId = next;
    setTimeout(load, 0);
  });
  window.addEventListener("focus", load);
} else load();
