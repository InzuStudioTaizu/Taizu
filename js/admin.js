// ===== TAIZU ADMIN MODULE =====

function renderAdminDashboard() {
  document.getElementById('adminUserInfo').innerHTML =
    `<div class="user-name">Mohamed Yahya .H</div><span class="user-role">Owner Admin</span>`;
  renderAdminOverview();
}

function adminNav(page, btn) {
  document.querySelectorAll('#adminSidebar .nav-item').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#adminDashboard .page-content').forEach(p=>p.style.display='none');
  document.getElementById(page).style.display='block';
  const titles={'a-overview':'Overview','a-codes':'Teacher Codes','a-teachers':'Teachers','a-students':'All Students'};
  document.getElementById('adminPageTitle').textContent=titles[page]||'Admin';
  document.getElementById('adminSidebar').classList.remove('open');
  if(page==='a-overview') renderAdminOverview();
  if(page==='a-codes') renderAdminCodes();
  if(page==='a-teachers') renderAdminTeachers();
  if(page==='a-students') renderAdminStudents();
}

function renderAdminOverview() {
  const container=document.getElementById('adminOverviewContent');
  if(!container) return;
  const users=getUsers();
  const teachers=users.filter(u=>u.role==='teacher');
  const students=users.filter(u=>u.role==='student');
  const codes=getTeacherCodes();
  const attData=getAttendanceData(); const cgpaData=getCgpaData();

  container.innerHTML=`
    <div class="grid-4" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value">${teachers.length}</div><div class="stat-label">Teachers</div></div>
      <div class="stat-card"><div class="stat-value">${students.length}</div><div class="stat-label">Students</div></div>
      <div class="stat-card"><div class="stat-value">${attData.records.length}</div><div class="stat-label">Attendance Records</div></div>
      <div class="stat-card"><div class="stat-value">${cgpaData.records.length}</div><div class="stat-label">Grade Records</div></div>
    </div>

    <div class="grid-2" style="margin-bottom:18px;">
      <div class="card">
        <div class="card-title" style="margin-bottom:14px;">Recent Teachers</div>
        ${!teachers.length?'<div class="empty-state"><p>No teachers yet.</p></div>':
          teachers.slice(-5).reverse().map(t=>`
            <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
              <div><strong style="font-size:0.88rem;">${escapeHtml(t.name)}</strong><br/><span style="color:var(--text-muted);font-size:0.75rem;">@${escapeHtml(t.username)}</span></div>
              <span class="room-code-display" style="font-size:0.72rem;">${escapeHtml(t.roomCode||'—')}</span>
            </div>`).join('')}
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:14px;">Recent Students</div>
        ${!students.length?'<div class="empty-state"><p>No students yet.</p></div>':
          students.slice(-5).reverse().map(s=>`
            <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
              <div><strong style="font-size:0.88rem;">${escapeHtml(s.name)}</strong><br/><span style="color:var(--text-muted);font-size:0.75rem;">@${escapeHtml(s.username)}</span></div>
              <span class="room-code-display" style="font-size:0.72rem;">${escapeHtml(s.roomCode||'—')}</span>
            </div>`).join('')}
      </div>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="section-title">Classroom Rooms</div>
        <button class="btn btn-secondary btn-sm" onclick="exportGlobalReport()">Export Full Report</button>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>Room Code</th><th>Teacher</th><th>Students</th><th>Att. Records</th><th>CGPA Records</th></tr></thead>
        <tbody>
          ${!teachers.length?'<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">No classrooms yet.</td></tr>':
            teachers.map(t=>{
              const roomStudents=students.filter(s=>s.roomCode===t.roomCode);
              const roomAtt=attData.records.filter(r=>r.roomCode===t.roomCode);
              const roomCg=cgpaData.records.filter(r=>r.roomCode===t.roomCode);
              return `<tr>
                <td><span class="room-code-display">${escapeHtml(t.roomCode||'—')}</span></td>
                <td><strong>${escapeHtml(t.name)}</strong><br/><span style="font-size:0.75rem;color:var(--text-muted);">@${escapeHtml(t.username)}</span></td>
                <td>${roomStudents.length}</td>
                <td>${roomAtt.length}</td>
                <td>${roomCg.length}</td>
              </tr>`;
            }).join('')}
        </tbody>
      </table></div>
    </div>`;
}

function renderAdminCodes() {
  const container=document.getElementById('adminCodesContent');
  if(!container) return;
  const codes=getTeacherCodes();
  container.innerHTML=`
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Generate Teacher Access Code</div></div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px;">
        Generate a unique code for a new teacher. They'll need this to create their account. Each code can only be used once.
      </p>
      <div class="form-group"><label>Teacher Name (for reference)</label><input type="text" id="newCodeTeacherName" placeholder="e.g. Mr. Rajan Kumar"/></div>
      <button class="btn btn-primary" onclick="generateTeacherCode()">Generate Code</button>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="section-title">All Teacher Codes</div>
        <button class="btn btn-secondary btn-sm" onclick="exportCodesCSV()">Export CSV</button>
      </div>
      ${!codes.length?'<div class="empty-state"><div class="empty-icon">🔑</div><p>No codes generated yet. Generate one above.</p></div>':
      `<div class="table-wrap"><table>
        <thead><tr><th>Code</th><th>For (Name)</th><th>Status</th><th>Used By</th><th>Generated</th><th></th></tr></thead>
        <tbody>
          ${[...codes].reverse().map(c=>`<tr>
            <td><span class="room-code-display" style="font-size:0.85rem;">${escapeHtml(c.code)}</span></td>
            <td>${escapeHtml(c.forName||'—')}</td>
            <td><span class="badge ${c.status==='used'?'badge-green':'badge-yellow'}">${c.status==='used'?'Used':'Available'}</span></td>
            <td>${c.teacherName?escapeHtml(c.teacherName)+'<br/><span style="font-size:0.72rem;color:var(--text-muted);">@'+escapeHtml(c.teacherUsername||'')+'</span>':'—'}</td>
            <td style="font-size:0.8rem;">${new Date(c.createdAt).toLocaleDateString()}</td>
            <td>
              <button class="btn btn-secondary btn-sm" onclick="copySingleCode('${escapeHtml(c.code)}')">Copy</button>
              ${c.status!=='used'?`<button class="btn btn-danger btn-sm" onclick="deleteTeacherCode('${c.code}')">Del</button>`:''}
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>`}
    </div>`;
}

function generateTeacherCode() {
  const forName=document.getElementById('newCodeTeacherName').value.trim();
  const codes=getTeacherCodes();
  // Generate unique 8-char alphanumeric code
  let code='';
  const ch='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  do { code=''; for(let i=0;i<8;i++) code+=ch[Math.floor(Math.random()*ch.length)]; }
  while(codes.find(c=>c.code===code));

  codes.push({ code, forName:forName||'—', status:'unused', teacherUsername:null, teacherName:null, createdAt:new Date().toISOString(), usedAt:null });
  saveTeacherCodes(codes);
  showToast('Code generated: '+code,'success');
  openModal(`<div class="modal-title">Teacher Code Generated</div>
    <p style="color:var(--text-secondary);margin-bottom:16px;">Share this code with ${escapeHtml(forName||'the teacher')}. It can only be used once.</p>
    <div class="card" style="background:var(--surface-2);box-shadow:none;text-align:center;padding:20px;">
      <div style="font-family:'Space Grotesk',sans-serif;font-size:2rem;font-weight:800;letter-spacing:0.15em;color:var(--accent);">${escapeHtml(code)}</div>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:16px;" onclick="copySingleCode('${escapeHtml(code)}')">Copy Code</button>
    <button class="btn btn-secondary" style="width:100%;margin-top:8px;" onclick="closeModal()">Done</button>`);
  document.getElementById('newCodeTeacherName').value='';
  renderAdminCodes();
}

function copySingleCode(code) {
  if(navigator.clipboard) navigator.clipboard.writeText(code).then(()=>showToast('Code copied!','success'));
  else showToast('Code: '+code,'info');
}

function deleteTeacherCode(code) {
  openModal(`<div class="modal-title">Delete Code?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">Delete code <strong>${escapeHtml(code)}</strong>? This cannot be undone.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmDeleteCode('${escapeHtml(code)}')">Delete</button>
    </div>`);
}
function confirmDeleteCode(code) {
  const codes=getTeacherCodes().filter(c=>c.code!==code);
  saveTeacherCodes(codes); closeModal(); showToast('Code deleted','info'); renderAdminCodes();
}

function exportCodesCSV() {
  const codes=getTeacherCodes();
  if(!codes.length) { showToast('No codes to export.','error'); return; }
  let csv='Code,For (Name),Status,Used By Teacher,Username,Generated,Used At\n';
  codes.forEach(c=>{ csv+=`${c.code},"${c.forName||'—'}",${c.status},"${c.teacherName||'—'}","${c.teacherUsername||'—'}","${new Date(c.createdAt).toLocaleString()}","${c.usedAt?new Date(c.usedAt).toLocaleString():'—'}"\n`; });
  downloadFile('teacher_codes_'+new Date().toISOString().split('T')[0]+'.csv',csv,'text/csv');
  showToast('Codes exported','success');
}

function renderAdminTeachers() {
  const container=document.getElementById('adminTeachersContent');
  if(!container) return;
  const teachers=getUsers().filter(u=>u.role==='teacher');
  const students=getUsers().filter(u=>u.role==='student');
  const attData=getAttendanceData(); const cgpaData=getCgpaData();

  container.innerHTML=`
    <div class="section-header" style="margin-bottom:16px;">
      <div class="section-title">All Teachers (${teachers.length})</div>
      <button class="btn btn-secondary btn-sm" onclick="exportTeachersCSV()">Export CSV</button>
    </div>
    ${!teachers.length?'<div class="empty-state"><div class="empty-icon">👨‍🏫</div><p>No teachers have signed up yet.</p></div>':
    `<div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Username</th><th>Room Code</th><th>Students</th><th>Att. Records</th><th>CGPA Records</th><th>Joined</th><th></th></tr></thead>
      <tbody>
        ${teachers.map(t=>{
          const rs=students.filter(s=>s.roomCode===t.roomCode).length;
          const ra=attData.records.filter(r=>r.roomCode===t.roomCode).length;
          const rc=cgpaData.records.filter(r=>r.roomCode===t.roomCode).length;
          return `<tr>
            <td><strong>${escapeHtml(t.name)}</strong></td>
            <td>@${escapeHtml(t.username)}</td>
            <td><span class="room-code-display" style="font-size:0.72rem;">${escapeHtml(t.roomCode||'—')}</span></td>
            <td>${rs}</td><td>${ra}</td><td>${rc}</td>
            <td style="font-size:0.8rem;">${new Date(t.createdAt).toLocaleDateString()}</td>
            <td><button class="btn btn-danger btn-sm" onclick="adminDeleteTeacher('${t.id}')">Remove</button></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div>`}`;
}

function adminDeleteTeacher(id) {
  const teacher=getUsers().find(u=>u.id===id); if(!teacher) return;
  openModal(`<div class="modal-title">Remove Teacher?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">Remove <strong>${escapeHtml(teacher.name)}</strong> and their entire classroom (all students, records) from the system?</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmAdminDeleteTeacher('${id}')">Remove All</button>
    </div>`);
}
function confirmAdminDeleteTeacher(id) {
  let users=getUsers(); const teacher=users.find(u=>u.id===id); if(!teacher) return;
  const rc=teacher.roomCode;
  users=users.filter(u=>u.id!==id&&u.roomCode!==rc); saveUsers(users);
  const ad=getAttendanceData(); ad.records=ad.records.filter(r=>r.roomCode!==rc); saveAttendanceData(ad);
  const cd=getCgpaData(); cd.records=cd.records.filter(r=>r.roomCode!==rc); saveCgpaData(cd);
  const codes=getTeacherCodes().filter(c=>c.code!==rc); saveTeacherCodes(codes);
  closeModal(); showToast('Teacher and classroom removed','info'); renderAdminTeachers(); renderAdminOverview();
}

function exportTeachersCSV() {
  const teachers=getUsers().filter(u=>u.role==='teacher');
  if(!teachers.length) { showToast('No teachers to export.','error'); return; }
  const students=getUsers().filter(u=>u.role==='student');
  let csv='Name,Username,Room Code,Students,Joined\n';
  teachers.forEach(t=>{
    const rs=students.filter(s=>s.roomCode===t.roomCode).length;
    csv+=`"${t.name}",${t.username},${t.roomCode||'—'},${rs},"${new Date(t.createdAt).toLocaleString()}"\n`;
  });
  downloadFile('teachers_'+new Date().toISOString().split('T')[0]+'.csv',csv,'text/csv');
  showToast('Exported','success');
}

function renderAdminStudents() {
  const container=document.getElementById('adminStudentsContent');
  if(!container) return;
  const students=getUsers().filter(u=>u.role==='student');
  const teachers=getUsers().filter(u=>u.role==='teacher');
  const attData=getAttendanceData(); const cgpaData=getCgpaData();

  container.innerHTML=`
    <div class="section-header" style="margin-bottom:16px;">
      <div class="section-title">All Students (${students.length})</div>
      <button class="btn btn-secondary btn-sm" onclick="exportAllStudentsCSV()">Export CSV</button>
    </div>
    ${!students.length?'<div class="empty-state"><div class="empty-icon">🎓</div><p>No students have signed up yet.</p></div>':
    `<div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Gender</th><th>Username</th><th>Teacher / Room</th><th>Attendance %</th><th>CGPA</th><th>Joined</th></tr></thead>
      <tbody>
        ${students.map(s=>{
          const teacher=teachers.find(t=>t.roomCode===s.roomCode);
          const ar=attData.records.filter(r=>r.studentUsername===s.username);
          const cr=cgpaData.records.filter(r=>r.studentUsername===s.username);
          const pct=ar.length?calcAttendancePercent(ar)+'%':'—';
          const cgpa=cr.length?calculateCGPA(cr):'—';
          return `<tr>
            <td><strong>${escapeHtml(s.name)}</strong></td>
            <td>${typeof genderPill==='function'?genderPill(s.gender):'—'}</td>
            <td>@${escapeHtml(s.username)}</td>
            <td>${teacher?escapeHtml(teacher.name)+' <span class="room-code-display" style="font-size:0.68rem;">'+escapeHtml(s.roomCode||'')+'</span>':'—'}</td>
            <td>${pct}</td>
            <td>${cgpa}</td>
            <td style="font-size:0.8rem;">${new Date(s.createdAt).toLocaleDateString()}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div>`}`;
}

function exportAllStudentsCSV() {
  const students=getUsers().filter(u=>u.role==='student');
  if(!students.length) { showToast('No students.','error'); return; }
  const teachers=getUsers().filter(u=>u.role==='teacher');
  const attData=getAttendanceData(); const cgpaData=getCgpaData();
  let csv='Name,Username,Gender,Roll No.,Room Code,Teacher,Attendance %,CGPA,Joined\n';
  students.forEach(s=>{
    const teacher=teachers.find(t=>t.roomCode===s.roomCode);
    const ar=attData.records.filter(r=>r.studentUsername===s.username);
    const cr=cgpaData.records.filter(r=>r.studentUsername===s.username);
    const pct=ar.length?calcAttendancePercent(ar)+'%':'—';
    const cgpa=cr.length?calculateCGPA(cr):'—';
    csv+=`"${s.name}",${s.username},${s.gender||'—'},"${s.rollNo||'—'}",${s.roomCode||'—'},"${teacher?teacher.name:'—'}",${pct},${cgpa},"${new Date(s.createdAt).toLocaleString()}"\n`;
  });
  downloadFile('all_students_'+new Date().toISOString().split('T')[0]+'.csv',csv,'text/csv');
  showToast('Exported','success');
}

function exportGlobalReport() {
  const teachers=getUsers().filter(u=>u.role==='teacher');
  const students=getUsers().filter(u=>u.role==='student');
  const attData=getAttendanceData(); const cgpaData=getCgpaData();
  let csv='=== TAIZU GLOBAL REPORT ===\n';
  csv+=`Generated,${new Date().toLocaleString()}\nTotal Teachers,${teachers.length}\nTotal Students,${students.length}\n\n`;
  teachers.forEach(t=>{
    const rs=students.filter(s=>s.roomCode===t.roomCode);
    csv+=`\n--- Room: ${t.roomCode} | Teacher: ${t.name} ---\n`;
    csv+=`Name,Username,Gender,Attendance %,CGPA\n`;
    rs.forEach(s=>{
      const ar=attData.records.filter(r=>r.studentUsername===s.username);
      const cr=cgpaData.records.filter(r=>r.studentUsername===s.username);
      csv+=`"${s.name}",${s.username},${s.gender||'—'},${ar.length?calcAttendancePercent(ar)+'%':'—'},${cr.length?calculateCGPA(cr):'—'}\n`;
    });
  });
  downloadFile('taizu_global_report_'+new Date().toISOString().split('T')[0]+'.csv',csv,'text/csv');
  showToast('Global report exported','success');
}
