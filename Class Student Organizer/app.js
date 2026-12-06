const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const config = window.SUPABASE_CONFIG || {};
let supabaseClient = null;
let schedules = [];
let activeDay = "All";

const $ = (id) => document.getElementById(id);
const listEl = $("schedule-list");
const banner = $("connection-banner");

function showBanner(message, type="info") {
  banner.textContent = message;
  banner.className = `banner ${type}`;
  banner.classList.remove("hidden");
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function formatTime(value) {
  if (!value) return "";
  const [h,m] = value.slice(0,5).split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${(h%12)||12}:${String(m).padStart(2,"0")} ${suffix}`;
}
function toMinutes(value) {
  const [h,m] = value.slice(0,5).split(":").map(Number); return h*60+m;
}
function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function sortSchedules(rows) {
  return [...rows].sort((a,b) => DAYS.indexOf(a.day)-DAYS.indexOf(b.day) || a.start_time.localeCompare(b.start_time));
}
function render() {
  const query = $("search-input").value.trim().toLowerCase();
  const day = $("day-filter").value;
  const filtered = sortSchedules(schedules).filter(item =>
    (activeDay === "All" || item.day === activeDay) &&
    (day === "All" || item.day === day) &&
    [item.subject,item.room,item.instructor,item.day].some(v => String(v).toLowerCase().includes(query))
  );
  $("total-classes").textContent = schedules.length;
  $("class-days").textContent = new Set(schedules.map(s=>s.day)).size;
  $("room-count").textContent = new Set(schedules.map(s=>s.room.trim().toLowerCase())).size;
  $("all-count").textContent = schedules.length;
  document.querySelectorAll(".day-tab").forEach(tab => tab.classList.toggle("selected",tab.dataset.day===activeDay));
  listEl.innerHTML = "";
  $("empty-state").classList.toggle("hidden", filtered.length !== 0);
  listEl.classList.toggle("hidden", filtered.length === 0);
  filtered.forEach(item => {
    const row = document.createElement("article");
    row.className = "schedule-row";
    row.innerHTML = `
      <div class="time-block"><b>${formatTime(item.start_time)}</b><small>to ${formatTime(item.end_time)}</small></div>
      <div class="class-info"><span class="day-pill">${escapeHTML(item.day)}</span><h3>${escapeHTML(item.subject)}</h3>
      <div class="class-meta"><span>⌂ ${escapeHTML(item.room)}</span><span>♙ ${escapeHTML(item.instructor)}</span></div></div>
      <div class="row-actions"><button class="icon-btn edit-btn" aria-label="Edit class" title="Edit">✎</button><button class="icon-btn delete-btn" aria-label="Delete class" title="Delete">⌫</button></div>`;
    row.querySelector(".edit-btn").addEventListener("click",()=>openModal(item));
    row.querySelector(".delete-btn").addEventListener("click",()=>deleteClass(item));
    listEl.appendChild(row);
  });
}
async function loadSchedules() {
  if (!supabaseClient) return;
  showBanner("Loading class schedules from Supabase…","info");
  const {data,error} = await supabaseClient.from("class_schedules").select("*").order("day").order("start_time");
  if(error) {
    showBanner(`Could not load schedules: ${error.message}. Check your Supabase URL, anon key, table, and RLS policies.`,"error");
    listEl.innerHTML = ""; $("empty-state").classList.remove("hidden"); return;
  }
  schedules = data || []; render();
  showBanner("Connected — your schedule is being saved in the Supabase cloud database.","success");
}
function openModal(item=null) {
  $("class-form").reset(); $("form-message").textContent = "";
  $("class-id").value = item?.id || "";
  $("modal-title").textContent = item ? "Edit class" : "Add a class";
  $("save-btn").textContent = item ? "Update class" : "Save class";
  if(item) {
    $("subject").value=item.subject; $("day").value=item.day; $("room").value=item.room;
    $("start-time").value=item.start_time.slice(0,5); $("end-time").value=item.end_time.slice(0,5);
    $("instructor").value=item.instructor;
  }
  $("class-modal").classList.remove("hidden"); $("subject").focus();
}
function closeModal() { $("class-modal").classList.add("hidden"); }
function hasConflict(candidate) {
  return schedules.some(existing => existing.day === candidate.day && String(existing.id) !== String(candidate.id || "") &&
    toMinutes(candidate.start_time) < toMinutes(existing.end_time) &&
    toMinutes(candidate.end_time) > toMinutes(existing.start_time));
}
async function saveClass(event) {
  event.preventDefault();
  if(!supabaseClient) { $("form-message").textContent="Connect your Supabase project first."; return; }
  const id=$("class-id").value;
  const record={
    subject:$("subject").value.trim(), day:$("day").value, room:$("room").value.trim(),
    start_time:$("start-time").value, end_time:$("end-time").value,
    instructor:$("instructor").value.trim()
  };
  if(toMinutes(record.end_time) <= toMinutes(record.start_time)) {
    $("form-message").textContent="End time must be later than start time."; return;
  }
  if(hasConflict({...record,id})) {
    $("form-message").textContent="Time conflict: another class is already scheduled on this day."; return;
  }
  const button=$("save-btn"); button.disabled=true; button.textContent="Saving…";
  const result = id
    ? await supabaseClient.from("class_schedules").update(record).eq("id",id).select()
    : await supabaseClient.from("class_schedules").insert(record).select();
  button.disabled=false; button.textContent=id?"Update class":"Save class";
  if(result.error) { $("form-message").textContent=result.error.message; return; }
  closeModal(); toast(id?"Class updated in cloud.":"Class saved to cloud."); await loadSchedules();
}
async function deleteClass(item) {
  if(!confirm(`Delete "${item.subject}" from your schedule?`)) return;
  const {error}=await supabaseClient.from("class_schedules").delete().eq("id",item.id);
  if(error) { toast(`Delete failed: ${error.message}`); return; }
  toast("Class deleted from cloud."); await loadSchedules();
}
function init() {
  $("today-label").textContent=new Intl.DateTimeFormat("en-PH",{weekday:"short",month:"short",day:"numeric"}).format(new Date());
  $("add-class-top").addEventListener("click",()=>openModal());
  $("empty-add").addEventListener("click",()=>openModal());
  $("close-modal").addEventListener("click",closeModal);
  $("cancel-modal").addEventListener("click",closeModal);
  $("class-modal").addEventListener("click",e=>{if(e.target===$("class-modal"))closeModal();});
  $("class-form").addEventListener("submit",saveClass);
  $("search-input").addEventListener("input",render);
  $("day-filter").addEventListener("change",render);
  $("day-tabs").addEventListener("click",e=>{
    const tab=e.target.closest("[data-day]"); if(!tab)return;
    activeDay=tab.dataset.day; $("day-filter").value="All"; render();
  });
  const validConfig=config.url && config.anonKey &&
    !config.url.includes("PASTE_") && !config.anonKey.includes("PASTE_");
  if(!window.supabase || !validConfig) {
    showBanner("Setup needed: add your Supabase Project URL and anon/public key in config.js, then refresh.","error");
    listEl.innerHTML='<div class="loading-state">Your classes will appear here after cloud connection.</div>';
    $("total-classes").textContent="0"; $("class-days").textContent="0"; $("room-count").textContent="0";
    return;
  }
  supabaseClient=window.supabase.createClient(config.url,config.anonKey);
  loadSchedules();
}
document.addEventListener("DOMContentLoaded",init);
