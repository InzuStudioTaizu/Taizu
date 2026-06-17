// ===== TAIZU MANAGE STUDENTS MODULE =====

function generateUsername(name) {
  const base = name.trim().toLowerCase().replace(/[^a-z0-9]/g,'') || 'student';
  const users = getUsers();
  let c=base, i=1;
  while(users.find(u=>u.username.toLowerCase()===c.toLowerCase())) { c=base+i; i++; }
  return c;
}
function generatePassword() {
  const ch='ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let p=''; for(let i=0;i<8;i++) p+=ch[Math.floor(Math.random()*ch.length)]; return p;
}

function renderTeacherStudents() {
  const container = document.getElementById('teacherStudentsContent');
  if (!container) return;
  const students = getAllStudents();
  const roomCode = CURRENT_SESSION.roomCode;

  container.innerHTML = `
    <div class="grid-3" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value">${students.length}</div><div class="stat-label">Total Students</div></div>
      <div class="stat-card"><div class="stat-value" style="color:#3B82F6;">${students.filter(s=>(s.gender||'other')==='male').length}</div><div class="stat-label">Boys</div></div>
      <div class="stat-card"><div class="stat-value" style="color:#EC4899;">${students.filter(s=>(s.gender||'other')==='female').length}</div><div class="stat-label">Girls</div></div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Your Class Code</div></div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px;">Share this code with students so they can join your class when signing up.</p>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <span class="room-code-display" style="font-size:1.2rem;padding:10px 20px;letter-spacing:0.1em;">${escapeHtml(roomCode||'—')}</span>
        <button class="btn btn-secondary" onclick="copyRoomCode('${escapeHtml(roomCode||'')}')">Copy Code</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Add New Student</div></div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px;">Create a login for a student. Share the credentials so they can sign in.</p>
      <div class="grid-2">
        <div class="form-group"><label>Full Name</label><input type="text" id="newStudentName" placeholder="e.g. Aisha Khan" oninput="suggestStudentUsername()"/></div>
        <div class="form-group"><label>Username</label><input type="text" id="newStudentUsername" placeholder="auto-suggested"/><small>Auto-filled from name. Edit if needed.</small></div>
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label>Password</label>
          <div class="pw-wrap">
            <input type="text" id="newStudentPassword" placeholder="auto-generated"/>
            <button class="pw-toggle" onclick="regenerateStudentPassword()" title="New password">R</button>
          </div>
        </div>
        <div class="form-group">
          <label>Gender</label>
          <select id="newStudentGender">
            <option value="other">Prefer not to say</option>
            <option value="male">Boy / Male</option>
            <option value="female">Girl / Female</option>
          </select>
        </div>
        <div class="form-group"><label>Roll No. (optional)</label><input type="text" id="newStudentRoll" placeholder="e.g. CS-2024-01"/></div>
      </div>
      <button class="btn btn-primary" onclick="addStudentAccount()">Create Student Account</button>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Bulk Add Students</div></div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:10px;">Enter one name per line. Credentials are auto-generated.</p>
      <div class="form-group"><textarea id="bulkStudentNames" rows="4" placeholder="Aisha Khan&#10;Rahul Verma&#10;Priya Sharma"></textarea></div>
      <div class="form-group">
        <label>Default Gender for bulk</label>
        <select id="bulkGender">
          <option value="other">Prefer not to say</option>
          <option value="male">Boy / Male</option>
          <option value="female">Girl / Female</option>
        </select>
      </div>
      <button class="btn btn-secondary" onclick="bulkAddStudents()">Add All Students</button>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="section-title">Student Accounts</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="manageGenderFilter" onchange="renderStudentAccountsTable()" style="padding:8px 12px;border-radius:9px;border:1.5px solid var(--border);background:var(--surface);color:var(--text-primary);font-size:0.85rem;">
            <option value="all">All</option>
            <option value="male">Boys</option>
            <option value="female">Girls</option>
            <option value="other">Other</option>
          </select>
          <div class="search-wrap">
            <input type="text" class="search-input" id="manageStudentSearch" placeholder="Search..." oninput="renderStudentAccountsTable()"/>
          </div>
        </div>
      </div>
      <div id="studentAccountsTableWrap"></div>
    </div>`;
  prefillStudentDefaults();
  renderStudentAccountsTable();
}

function prefillStudentDefaults() {
  const p=document.getElementById('newStudentPassword'); if(p) p.value=generatePassword();
}
function regenerateStudentPassword() {
  const p=document.getElementById('newStudentPassword'); if(p) p.value=generatePassword();
}
function suggestStudentUsername() {
  const n=document.getElementById('newStudentName').value;
  const u=document.getElementById('newStudentUsername');
  if(u) u.value=n.trim()?generateUsername(n):'';
}
function copyRoomCode(code) {
  if(navigator.clipboard) navigator.clipboard.writeText(code).then(()=>showToast('Class code copied!','success'));
  else showToast('Code: '+code,'info');
}

function addStudentAccount() {
  const name=document.getElementById('newStudentName').value.trim();
  let username=document.getElementById('newStudentUsername').value.trim();
  let password=document.getElementById('newStudentPassword').value.trim();
  const gender=document.getElementById('newStudentGender').value;
  const roll=document.getElementById('newStudentRoll').value.trim();
  if(!name) { showToast('Please enter the student name.','error'); return; }
  if(!username) username=generateUsername(name);
  if(username.length<3) { showToast('Username must be at least 3 characters.','error'); return; }
  if(!password) password=generatePassword();
  if(password.length<6) { showToast('Password must be at least 6 characters.','error'); return; }
  const users=getUsers();
  if(users.find(u=>u.username.toLowerCase()===username.toLowerCase())) { showToast('Username taken. Choose another.','error'); return; }
  const newStudent={
    id:'u_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),
    name, username, password:btoa(password), role:'student',
    roomCode: CURRENT_SESSION.roomCode, gender, rollNo:roll||null,
    createdAt:new Date().toISOString(), createdBy:CURRENT_SESSION.name
  };
  users.push(newStudent); saveUsers(users);
  showToast('Account created for '+name,'success');
  openModal(`<div class="modal-title">Student Account Created</div>
    <p style="color:var(--text-secondary);margin-bottom:16px;font-size:0.88rem;">Share these with <strong>${escapeHtml(name)}</strong>:</p>
    <div class="card" style="background:var(--surface-2);box-shadow:none;">
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
        <span style="color:var(--text-secondary);">Username</span><strong>${escapeHtml(username)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;">
        <span style="color:var(--text-secondary);">Password</span><strong>${escapeHtml(password)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid var(--border);">
        <span style="color:var(--text-secondary);">Class Code</span><strong>${escapeHtml(CURRENT_SESSION.roomCode||'—')}</strong>
      </div>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:16px;" onclick="copyCredentials('${escapeHtml(username)}','${escapeHtml(password)}')">Copy Credentials</button>
    <button class="btn btn-secondary" style="width:100%;margin-top:8px;" onclick="closeModal()">Done</button>`);
  document.getElementById('newStudentName').value='';
  document.getElementById('newStudentUsername').value='';
  document.getElementById('newStudentRoll').value='';
  prefillStudentDefaults();
  renderStudentAccountsTable();
  renderTeacherAttendance();
  renderTeacherCGPA();
}

function copyCredentials(username, password) {
  const text='Username: '+username+'\nPassword: '+password;
  if(navigator.clipboard) navigator.clipboard.writeText(text).then(()=>showToast('Copied!','success'));
  else showToast('Copy manually: '+username+' / '+password,'info');
}

function bulkAddStudents() {
  const raw=document.getElementById('bulkStudentNames').value;
  const gender=document.getElementById('bulkGender').value;
  const names=raw.split('\n').map(n=>n.trim()).filter(Boolean);
  if(!names.length) { showToast('Enter at least one name.','error'); return; }
  const users=getUsers(); const created=[];
  names.forEach(name=>{
    const username=generateUsername(name); const password=generatePassword();
    users.push({
      id:'u_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),
      name, username, password:btoa(password), role:'student',
      roomCode:CURRENT_SESSION.roomCode, gender, rollNo:null,
      createdAt:new Date().toISOString(), createdBy:CURRENT_SESSION.name
    });
    created.push({name,username,password});
  });
  saveUsers(users);
  document.getElementById('bulkStudentNames').value='';
  window._lastBulkCredentials=created;
  showToast('Created '+created.length+' student accounts','success');
  openModal(`<div class="modal-title">${created.length} Accounts Created</div>
    <div class="table-wrap" style="max-height:300px;overflow-y:auto;">
      <table><thead><tr><th>Name</th><th>Username</th><th>Password</th></tr></thead><tbody>
        ${created.map(c=>`<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.username)}</td><td>${escapeHtml(c.password)}</td></tr>`).join('')}
      </tbody></table>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:16px;" onclick="downloadBulkCredentials()">Download CSV</button>
    <button class="btn btn-secondary" style="width:100%;margin-top:8px;" onclick="closeModal()">Done</button>`);
  renderStudentAccountsTable(); renderTeacherAttendance(); renderTeacherCGPA();
}

function downloadBulkCredentials() {
  const created=window._lastBulkCredentials||[];
  if(!created.length) { showToast('Nothing to download.','error'); return; }
  let csv='Name,Username,Password,Class Code\n';
  created.forEach(c=>{ csv+=`"${c.name}",${c.username},${c.password},${CURRENT_SESSION.roomCode||''}\n`; });
  downloadFile('student_credentials_'+new Date().toISOString().split('T')[0]+'.csv',csv,'text/csv');
  showToast('Credentials downloaded','success');
}

function renderStudentAccountsTable() {
  const wrap=document.getElementById('studentAccountsTableWrap');
  if(!wrap) return;
  const search=(document.getElementById('manageStudentSearch')?.value||'').toLowerCase();
  const gf=(document.getElementById('manageGenderFilter')?.value||'all');
  let students=getAllStudents().filter(s=>
    s.name.toLowerCase().includes(search)||s.username.toLowerCase().includes(search)||(s.rollNo&&s.rollNo.toLowerCase().includes(search)));
  if(gf!=='all') students=students.filter(s=>(s.gender||'other')===gf);
  if(!students.length) {
    wrap.innerHTML=`<div class="empty-state"><div class="empty-icon">👥</div><p>No student accounts yet. Create one above.</p></div>`;
    return;
  }
  const attData=getAttendanceData(); const cgpaData=getCgpaData();
  wrap.innerHTML=`<div class="table-wrap"><table>
    <thead><tr><th>Name</th><th>Gender</th><th>Username</th><th>Roll No.</th><th>Attendance %</th><th>CGPA</th><th>Actions</th></tr></thead>
    <tbody>
      ${students.map(s=>{
        const ar=attData.records.filter(r=>r.studentUsername===s.username);
        const cr=cgpaData.records.filter(r=>r.studentUsername===s.username);
        const pct=ar.length?calcAttendancePercent(ar)+'%':'—';
        const cgpa=cr.length?calculateCGPA(cr):'—';
        return `<tr>
          <td><strong>${escapeHtml(s.name)}</strong></td>
          <td>${typeof genderPill==='function'?genderPill(s.gender):'—'}</td>
          <td>@${escapeHtml(s.username)}</td>
          <td>${escapeHtml(s.rollNo||'—')}</td>
          <td>${pct}</td>
          <td>${cgpa}</td>
          <td style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="resetStudentPassword('${s.id}')">Reset PW</button>
            <button class="btn btn-danger btn-sm" onclick="deleteStudentAccount('${s.id}')">Remove</button>
          </td>
        </tr>`;
      }).join('')}
    </tbody>
  </table></div>`;
}

function resetStudentPassword(id) {
  const users=getUsers(); const student=users.find(u=>u.id===id); if(!student) return;
  const newPw=generatePassword(); student.password=btoa(newPw); saveUsers(users);
  openModal(`<div class="modal-title">Password Reset</div>
    <p style="color:var(--text-secondary);margin-bottom:16px;font-size:0.88rem;">New password for <strong>${escapeHtml(student.name)}</strong>:</p>
    <div class="card" style="background:var(--surface-2);box-shadow:none;text-align:center;padding:16px;">
      <strong style="font-family:'Space Grotesk',sans-serif;font-size:1.3rem;letter-spacing:0.05em;">${escapeHtml(newPw)}</strong>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:16px;" onclick="copyCredentials('${escapeHtml(student.username)}','${escapeHtml(newPw)}')">Copy</button>
    <button class="btn btn-secondary" style="width:100%;margin-top:8px;" onclick="closeModal()">Done</button>`);
  showToast('Password reset','success');
}

function deleteStudentAccount(id) {
  const student=getUsers().find(u=>u.id===id); if(!student) return;
  openModal(`<div class="modal-title">Remove Student?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">Permanently delete <strong>${escapeHtml(student.name)}</strong> and all their records. Cannot be undone.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmDeleteStudent('${id}')">Remove</button>
    </div>`);
}
function confirmDeleteStudent(id) {
  let users=getUsers(); const student=users.find(u=>u.id===id); if(!student) return;
  users=users.filter(u=>u.id!==id); saveUsers(users);
  const ad=getAttendanceData(); ad.records=ad.records.filter(r=>r.studentUsername!==student.username); saveAttendanceData(ad);
  const cd=getCgpaData(); cd.records=cd.records.filter(r=>r.studentUsername!==student.username); saveCgpaData(cd);
  localStorage.removeItem('taizu_todo_'+student.username);
  localStorage.removeItem('taizu_timer_'+student.username);
  closeModal(); showToast('Removed '+student.name,'info');
  renderStudentAccountsTable(); renderTeacherAttendance(); renderTeacherCGPA();
}
