// ===== TAIZU APP CONTROLLER =====
let CURRENT_SESSION = null;

// ----- SPLASH -----
function closeSplash() {
  const s=document.getElementById('splashOverlay');
  if(s){s.style.opacity='0';s.style.transition='opacity 0.3s';setTimeout(()=>s.classList.add('hidden'),300);}
}

// ----- TOAST -----
function showToast(msg, type='info') {
  const t=document.getElementById('toast');
  t.textContent=msg; t.className='toast show '+type;
  clearTimeout(window._toastTimer);
  window._toastTimer=setTimeout(()=>t.classList.remove('show'),2800);
}

// ----- MODAL -----
function openModal(html) {
  const ov=document.getElementById('modalOverlay'); const bx=document.getElementById('modalBox');
  bx.innerHTML='<button class="modal-close" onclick="closeModal()">&#x2715;</button>'+html;
  ov.classList.add('active'); bx.classList.add('active');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.getElementById('modalBox').classList.remove('active');
}

// ----- SIDEBAR -----
function toggleSidebar() {
  const sb=document.querySelector('.app-shell:not([style*="display: none"]) .sidebar');
  if(sb) sb.classList.toggle('open');
}

// ----- UTILS -----
function escapeHtml(str) {
  if(str==null) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
function downloadFile(filename, content, mime='text/plain') {
  const blob=new Blob([content],{type:mime}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
}
function getUsers() { return JSON.parse(localStorage.getItem('taizu_users')||'[]'); }
function saveUsers(u) { localStorage.setItem('taizu_users',JSON.stringify(u)); }
function getTeacherCodes() { return JSON.parse(localStorage.getItem('taizu_teacher_codes')||'[]'); }
function saveTeacherCodes(c) { localStorage.setItem('taizu_teacher_codes',JSON.stringify(c)); }

// Students scoped to current teacher's room
function getAllStudents() {
  const all=getUsers().filter(u=>u.role==='student');
  if(CURRENT_SESSION&&CURRENT_SESSION.role==='teacher') return all.filter(s=>s.roomCode===CURRENT_SESSION.roomCode);
  return all;
}

// ----- LAUNCH DASHBOARD -----
function launchDashboard(session) {
  CURRENT_SESSION=session;
  document.getElementById('landingPage').style.display='none';

  if(session.role==='admin') {
    document.getElementById('adminDashboard').style.display='flex';
    renderAdminDashboard();
  } else if(session.role==='teacher') {
    document.getElementById('teacherDashboard').style.display='flex';
    document.getElementById('teacherUserInfo').innerHTML=`
      <div class="user-name">${escapeHtml(session.name)}</div>
      <span class="user-role">Teacher</span>
      <div style="margin-top:4px;"><span class="room-code-display" style="font-size:0.68rem;">${escapeHtml(session.roomCode||'—')}</span></div>`;
    renderTeacherStudents();
    renderTeacherAttendance();
    renderTeacherCGPA();
    renderTeacherTimer();
    renderTeacherTodo();
  } else {
    document.getElementById('studentDashboard').style.display='flex';
    document.getElementById('studentUserInfo').innerHTML=`
      <div class="user-name">${escapeHtml(session.name)}</div>
      <span class="user-role">Student</span>
      <div style="margin-top:4px;"><span class="room-code-display" style="font-size:0.68rem;">${escapeHtml(session.roomCode||'—')}</span></div>`;
    renderStudentAttendance();
    renderStudentCGPA();
    renderStudentTimer();
    renderStudentTodo();
  }
  const theme=document.body.classList.contains('dark-mode')?'dark':'light';
  applyTheme(theme);
}

// ----- TEACHER NAV -----
function teacherNav(page, btn) {
  document.querySelectorAll('#teacherSidebar .nav-item').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#teacherDashboard .page-content').forEach(p=>p.style.display='none');
  document.getElementById(page).style.display='block';
  const titles={'t-students':'Manage Students','t-attendance':'Attendance','t-cgpa':'CGPA Records','t-timer':'Study Timer','t-todo':'To-Do List'};
  document.getElementById('teacherPageTitle').textContent=titles[page]||'';
  if(page==='t-students') renderTeacherStudents();
  if(page==='t-attendance') renderTeacherAttendance();
  if(page==='t-cgpa') renderTeacherCGPA();
  document.getElementById('teacherSidebar').classList.remove('open');
}

// ----- STUDENT NAV -----
function studentNav(page, btn) {
  document.querySelectorAll('#studentSidebar .nav-item').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#studentDashboard .page-content').forEach(p=>p.style.display='none');
  document.getElementById(page).style.display='block';
  const titles={'s-attendance':'My Attendance','s-cgpa':'My CGPA','s-timer':'Study Timer','s-todo':'To-Do List'};
  document.getElementById('studentPageTitle').textContent=titles[page]||'';
  if(page==='s-attendance') renderStudentAttendance();
  if(page==='s-cgpa') renderStudentCGPA();
  document.getElementById('studentSidebar').classList.remove('open');
}

// ----- ADMIN NAV (delegated to admin.js) -----

function logout() { localStorage.removeItem('taizu_session'); location.reload(); }

// ----- INIT -----
document.addEventListener('DOMContentLoaded',()=>{ checkExistingSession(); });
