// ===== TAIZU ATTENDANCE MODULE =====

function getAttendanceData() {
  return JSON.parse(localStorage.getItem('taizu_attendance') || '{"records":[]}');
}
function saveAttendanceData(data) {
  localStorage.setItem('taizu_attendance', JSON.stringify(data));
}

// Attendance %: excused absences excluded from denominator
function calcAttendancePercent(records) {
  const counted = records.filter(r => r.status !== 'excused');
  if (!counted.length) return 0;
  const present = counted.filter(r => r.status === 'present' || r.status === 'late').length;
  return Math.round((present / counted.length) * 100);
}

function statusBadge(status) {
  const map = {
    present: '<span class="badge badge-green">Present</span>',
    absent:  '<span class="badge badge-red">Absent</span>',
    late:    '<span class="badge badge-yellow">Late</span>',
    excused: '<span class="badge badge-blue">Excused</span>'
  };
  return map[status] || status;
}

function genderPill(g) {
  if (g === 'male')   return '<span class="gender-pill male">Boy</span>';
  if (g === 'female') return '<span class="gender-pill female">Girl</span>';
  return '<span class="gender-pill other">—</span>';
}

let attGenderFilter = 'all';

// ================= TEACHER =================

function renderTeacherAttendance() {
  const container = document.getElementById('teacherAttendanceContent');
  if (!container) return;
  const students = getAllStudents();
  const data = getAttendanceData();
  const roomRecs = data.records.filter(r => students.find(s => s.username === r.studentUsername));
  const subjects = [...new Set(roomRecs.map(r => r.subject))];

  container.innerHTML = `
    <div class="grid-4" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value">${students.length}</div><div class="stat-label">Students</div></div>
      <div class="stat-card"><div class="stat-value">${roomRecs.length}</div><div class="stat-label">Total Records</div></div>
      <div class="stat-card"><div class="stat-value">${subjects.length}</div><div class="stat-label">Subjects</div></div>
      <div class="stat-card"><div class="stat-value">${calcAttendancePercent(roomRecs)}%</div><div class="stat-label">Class Avg</div></div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Mark Attendance</div></div>
      <div class="grid-2">
        <div>
          <div class="form-group"><label>Subject</label><input type="text" id="attSubject" placeholder="e.g. Mathematics"/></div>
          <div class="form-group"><label>Date</label><input type="date" id="attDate" value="${new Date().toISOString().split('T')[0]}"/></div>
        </div>
        <div>
          <div class="form-group">
            <label>Student</label>
            <select id="attStudent">
              <option value="">-- Choose student --</option>
              ${students.map(s => `<option value="${s.username}">${escapeHtml(s.name)} (@${escapeHtml(s.username)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Status</label>
            <select id="attStatus">
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="excused">Excused</option>
            </select>
          </div>
        </div>
      </div>
      <div class="form-group"><label>Note (optional)</label><input type="text" id="attNote" placeholder="Optional remark..."/></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="addAttendanceRecord()">+ Add Record</button>
        <button class="btn btn-secondary" onclick="openBulkAttendanceModal()">Bulk Mark (Whole Class)</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="section-header">
        <div class="section-title">Students Summary</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="attGenderFilter" onchange="setAttGenderFilter(this.value)" style="padding:8px 12px;border-radius:9px;border:1.5px solid var(--border);background:var(--surface);color:var(--text-primary);font-size:0.85rem;">
            <option value="all">All Students</option>
            <option value="male">Boys</option>
            <option value="female">Girls</option>
            <option value="other">Other</option>
          </select>
          <div class="search-wrap">
            <input type="text" class="search-input" id="attStudentSearch" placeholder="Search student..." oninput="renderTeacherStudentList()"/>
          </div>
        </div>
      </div>
      <div id="teacherStudentListWrap"></div>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="section-title">All Records</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="exportAllAttendanceCSV()">Export CSV</button>
          <button class="btn btn-secondary btn-sm" onclick="downloadYearlyReviewAll()">Yearly Review (All)</button>
        </div>
      </div>
      <div id="teacherRecordsTableWrap"></div>
    </div>
  `;
  renderTeacherStudentList();
  renderTeacherRecordsTable();
}

function setAttGenderFilter(val) {
  attGenderFilter = val;
  renderTeacherStudentList();
}

function renderTeacherStudentList() {
  const wrap = document.getElementById('teacherStudentListWrap');
  if (!wrap) return;
  const search = (document.getElementById('attStudentSearch')?.value || '').toLowerCase();
  let students = getAllStudents().filter(s =>
    s.name.toLowerCase().includes(search) ||
    s.username.toLowerCase().includes(search) ||
    (s.rollNo && s.rollNo.toLowerCase().includes(search))
  );
  if (attGenderFilter !== 'all') students = students.filter(s => (s.gender || 'other') === attGenderFilter);

  const data = getAttendanceData();
  if (!students.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🎓</div><p>No students found.</p></div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Student</th><th>Gender</th><th>Roll No.</th><th>Classes</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th><th>Attendance %</th><th>Actions</th></tr></thead>
      <tbody>
        ${students.map(s => {
          const recs = data.records.filter(r => r.studentUsername === s.username);
          const present = recs.filter(r => r.status === 'present').length;
          const absent  = recs.filter(r => r.status === 'absent').length;
          const late    = recs.filter(r => r.status === 'late').length;
          const excused = recs.filter(r => r.status === 'excused').length;
          const pct = calcAttendancePercent(recs);
          const bc = pct >= 75 ? 'badge-green' : pct >= 50 ? 'badge-yellow' : 'badge-red';
          return `<tr>
            <td><strong>${escapeHtml(s.name)}</strong></td>
            <td>${genderPill(s.gender)}</td>
            <td>${escapeHtml(s.rollNo || '—')}</td>
            <td>${recs.length}</td>
            <td style="color:#22C55E;font-weight:600;">${present}</td>
            <td style="color:#EF4444;font-weight:600;">${absent}</td>
            <td style="color:#F59E0B;font-weight:600;">${late}</td>
            <td style="color:#3B82F6;font-weight:600;">${excused}</td>
            <td><span class="badge ${bc}">${recs.length ? pct+'%' : '—'}</span></td>
            <td style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" onclick="downloadStudentRecord('${s.username}')">CSV</button>
              <button class="btn btn-secondary btn-sm" onclick="downloadYearlyReviewStudent('${s.username}')">Yearly</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div>`;
}

function renderTeacherRecordsTable() {
  const wrap = document.getElementById('teacherRecordsTableWrap');
  if (!wrap) return;
  const students = getAllStudents();
  const data = getAttendanceData();
  const records = data.records
    .filter(r => students.find(s => s.username === r.studentUsername))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!records.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">📊</div><p>No records yet.</p></div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Student</th><th>Subject</th><th>Status</th><th>Note</th><th></th></tr></thead>
      <tbody>
        ${records.map(r => `<tr>
          <td>${r.date}</td>
          <td>${escapeHtml(r.studentName)}</td>
          <td>${escapeHtml(r.subject)}</td>
          <td>${statusBadge(r.status)}</td>
          <td>${escapeHtml(r.note || '—')}</td>
          <td><button class="btn btn-danger btn-sm" onclick="deleteAttendanceRecord('${r.id}')">Del</button></td>
        </tr>`).join('')}
      </tbody>
    </table></div>`;
}

function addAttendanceRecord() {
  const subject = document.getElementById('attSubject').value.trim();
  const date    = document.getElementById('attDate').value;
  const studentUsername = document.getElementById('attStudent').value;
  const status  = document.getElementById('attStatus').value;
  const note    = document.getElementById('attNote').value.trim();
  if (!subject || !date || !studentUsername) { showToast('Please fill in subject, date and student.', 'error'); return; }
  const student = getAllStudents().find(s => s.username === studentUsername);
  const data = getAttendanceData();
  data.records.push({
    id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
    studentUsername, studentName: student.name, subject, date, status, note,
    markedBy: CURRENT_SESSION.name, markedAt: new Date().toISOString(),
    roomCode: CURRENT_SESSION.roomCode
  });
  saveAttendanceData(data);
  showToast('Attendance record added', 'success');
  document.getElementById('attNote').value = '';
  renderTeacherAttendance();
}

function deleteAttendanceRecord(id) {
  openModal(`<div class="modal-title">Delete Record?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">This cannot be undone.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmDeleteAttendance('${id}')">Delete</button>
    </div>`);
}
function confirmDeleteAttendance(id) {
  const data = getAttendanceData();
  data.records = data.records.filter(r => r.id !== id);
  saveAttendanceData(data);
  closeModal();
  showToast('Record deleted', 'info');
  renderTeacherAttendance();
}

function openBulkAttendanceModal() {
  const students = getAllStudents();
  if (!students.length) { showToast('No students in your class yet.', 'error'); return; }
  openModal(`<div class="modal-title">Bulk Mark Attendance</div>
    <div class="form-group"><label>Subject</label><input type="text" id="bulkSubject" placeholder="e.g. Mathematics"/></div>
    <div class="form-group"><label>Date</label><input type="date" id="bulkDate" value="${new Date().toISOString().split('T')[0]}"/></div>
    <div class="divider"></div>
    <div style="max-height:280px;overflow-y:auto;">
      ${students.map(s => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
          <span style="font-weight:600;font-size:0.88rem;">${escapeHtml(s.name)} ${genderPill(s.gender)}</span>
          <select id="bulk_${s.username}" style="width:130px;padding:6px 10px;border-radius:8px;border:1.5px solid var(--border);background:var(--bg);color:var(--text-primary);">
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        </div>`).join('')}
    </div>
    <button class="btn btn-primary" style="margin-top:16px;width:100%;" onclick="submitBulkAttendance()">Save All</button>`);
}

function submitBulkAttendance() {
  const subject = document.getElementById('bulkSubject').value.trim();
  const date    = document.getElementById('bulkDate').value;
  if (!subject || !date) { showToast('Enter subject and date.', 'error'); return; }
  const students = getAllStudents();
  const data = getAttendanceData();
  students.forEach(s => {
    const status = document.getElementById('bulk_' + s.username)?.value || 'present';
    data.records.push({
      id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
      studentUsername: s.username, studentName: s.name, subject, date, status, note: '',
      markedBy: CURRENT_SESSION.name, markedAt: new Date().toISOString(),
      roomCode: CURRENT_SESSION.roomCode
    });
  });
  saveAttendanceData(data);
  closeModal();
  showToast('Attendance marked for ' + students.length + ' students', 'success');
  renderTeacherAttendance();
}

function downloadStudentRecord(username) {
  const data = getAttendanceData();
  const records = data.records.filter(r => r.studentUsername === username).sort((a,b) => new Date(a.date)-new Date(b.date));
  const student = getUsers().find(u => u.username === username);
  if (!records.length) { showToast('No attendance records yet.', 'error'); return; }
  const pct = calcAttendancePercent(records);
  let csv = `Attendance Record - ${student.name} (@${student.username})\n`;
  csv += `Generated on,${new Date().toLocaleString()}\n`;
  csv += `Attendance %,${pct}%\n\n`;
  csv += `Date,Subject,Status,Note,Marked By\n`;
  records.forEach(r => { csv += `${r.date},"${r.subject}",${r.status},"${r.note||''}","${r.markedBy}"\n`; });
  downloadFile(`attendance_${student.username}_${new Date().toISOString().split('T')[0]}.csv`, csv, 'text/csv');
  showToast('Downloaded attendance for ' + student.name, 'success');
}

function exportAllAttendanceCSV() {
  const students = getAllStudents();
  const data = getAttendanceData();
  const records = data.records.filter(r => students.find(s => s.username === r.studentUsername));
  if (!records.length) { showToast('No records to export.', 'error'); return; }
  let csv = `Date,Student,Username,Subject,Status,Note,Marked By\n`;
  records.forEach(r => { csv += `${r.date},"${r.studentName}",${r.studentUsername},"${r.subject}",${r.status},"${r.note||''}","${r.markedBy}"\n`; });
  downloadFile(`all_attendance_${new Date().toISOString().split('T')[0]}.csv`, csv, 'text/csv');
  showToast('Exported all records', 'success');
}

function downloadYearlyReviewStudent(username) {
  const student = getUsers().find(u => u.username === username);
  if (!student) return;
  const csv = buildYearlyReviewCSV(student);
  downloadFile(`yearly_review_${student.username}_${new Date().getFullYear()}.csv`, csv, 'text/csv');
  showToast('Yearly review downloaded for ' + student.name, 'success');
}

function downloadYearlyReviewAll() {
  const students = getAllStudents();
  if (!students.length) { showToast('No students to review.', 'error'); return; }
  const attData  = getAttendanceData();
  const cgpaData = getCgpaData();
  let csv = `Yearly Review - All Students (Teacher: ${CURRENT_SESSION.name})\n`;
  csv += `Generated on,${new Date().toLocaleString()}\n\n`;
  csv += `Name,Username,Roll No.,Gender,Total Classes,Present,Absent,Late,Excused,Attendance %,CGPA\n`;
  students.forEach(s => {
    const recs  = attData.records.filter(r => r.studentUsername === s.username);
    const cgRecs = cgpaData.records.filter(r => r.studentUsername === s.username);
    const present = recs.filter(r => r.status==='present').length;
    const absent  = recs.filter(r => r.status==='absent').length;
    const late    = recs.filter(r => r.status==='late').length;
    const excused = recs.filter(r => r.status==='excused').length;
    const pct  = recs.length ? calcAttendancePercent(recs)+'%' : '—';
    const cgpa = cgRecs.length ? calculateCGPA(cgRecs) : '—';
    csv += `"${s.name}",${s.username},"${s.rollNo||'—'}",${s.gender||'—'},${recs.length},${present},${absent},${late},${excused},${pct},${cgpa}\n`;
  });
  downloadFile(`yearly_review_all_${new Date().getFullYear()}.csv`, csv, 'text/csv');
  showToast('Yearly review (all students) downloaded', 'success');
}

function buildYearlyReviewCSV(student) {
  const attData  = getAttendanceData();
  const cgpaData = getCgpaData();
  const attRecs  = attData.records.filter(r => r.studentUsername === student.username);
  const cgRecs   = cgpaData.records.filter(r => r.studentUsername === student.username);

  const byMonth = {};
  attRecs.forEach(r => {
    const m = (r.date || '').slice(0,7);
    if (!byMonth[m]) byMonth[m] = [];
    byMonth[m].push(r);
  });

  const overallPct = calcAttendancePercent(attRecs);
  const cgpa = cgRecs.length ? calculateCGPA(cgRecs) : '—';

  let csv = `Yearly Review - ${student.name} (@${student.username})\n`;
  csv += `Generated on,${new Date().toLocaleString()}\n`;
  csv += `Roll No.,${student.rollNo||'—'}\nGender,${student.gender||'—'}\n`;
  csv += `Overall Attendance %,${attRecs.length ? overallPct+'%' : '—'}\n`;
  csv += `Overall CGPA,${cgpa}\n\n`;
  csv += `--- Monthly Attendance ---\n`;
  csv += `Month,Classes,Present,Absent,Late,Excused,Attendance %\n`;
  Object.keys(byMonth).sort().forEach(m => {
    const recs = byMonth[m];
    csv += `${m},${recs.length},${recs.filter(r=>r.status==='present').length},${recs.filter(r=>r.status==='absent').length},${recs.filter(r=>r.status==='late').length},${recs.filter(r=>r.status==='excused').length},${calcAttendancePercent(recs)}%\n`;
  });
  csv += `\n--- CGPA Records ---\nSemester,Subject,Credits,Grade,Grade Points\n`;
  cgRecs.forEach(r => { csv += `"${r.semester}","${r.subject}",${r.credits},${r.grade},${r.gradePoint}\n`; });
  return csv;
}

// ================= STUDENT VIEW =================

function renderStudentAttendance() {
  const container = document.getElementById('studentAttendanceContent');
  if (!container) return;
  const data = getAttendanceData();
  const records = data.records.filter(r => r.studentUsername === CURRENT_SESSION.username)
    .sort((a,b) => new Date(b.date)-new Date(a.date));

  const present = records.filter(r => r.status==='present').length;
  const late    = records.filter(r => r.status==='late').length;
  const absent  = records.filter(r => r.status==='absent').length;
  const excused = records.filter(r => r.status==='excused').length;
  const pct = calcAttendancePercent(records);
  const bc  = pct>=75 ? '#22C55E' : pct>=50 ? '#F59E0B' : '#EF4444';

  const bySubject = {};
  records.forEach(r => { if (!bySubject[r.subject]) bySubject[r.subject]=[]; bySubject[r.subject].push(r); });

  container.innerHTML = `
    <div class="grid-4" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value">${records.length}</div><div class="stat-label">Total Classes</div></div>
      <div class="stat-card"><div class="stat-value" style="color:#22C55E;">${present+late}</div><div class="stat-label">Present</div></div>
      <div class="stat-card"><div class="stat-value" style="color:#EF4444;">${absent}</div><div class="stat-label">Absent</div></div>
      <div class="stat-card"><div class="stat-value" style="color:${bc};">${records.length ? pct+'%' : '—'}</div><div class="stat-label">Attendance Rate</div></div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <div class="card-title">Overall Progress</div>
        <span class="badge ${pct>=75?'badge-green':pct>=50?'badge-yellow':'badge-red'}">${records.length ? pct+'%' : 'No data'}</span>
      </div>
      <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%;background:${bc};"></div></div>
      <p style="margin-top:10px;font-size:0.82rem;color:var(--text-secondary);">
        ${!records.length ? 'No attendance recorded yet.' :
          pct>=75 ? 'Great! You meet the minimum attendance requirement (75%).' :
          pct>=50 ? 'Below 75%. Attend more classes to stay on track.' :
                    'Critically low. Please contact your teacher immediately.'}
      </p>
      ${excused ? `<p style="margin-top:6px;font-size:0.78rem;color:var(--text-muted);">${excused} excused absence(s) not counted in your percentage.</p>` : ''}
    </div>

    ${Object.keys(bySubject).length ? `
    <div class="card" style="margin-bottom:18px;">
      <div class="section-header"><div class="section-title">Subject-wise Breakdown</div></div>
      <div class="grid-2">
        ${Object.entries(bySubject).map(([subj, recs]) => {
          const sp = calcAttendancePercent(recs);
          const c  = sp>=75?'#22C55E':sp>=50?'#F59E0B':'#EF4444';
          return `<div class="card" style="box-shadow:none;border:1px solid var(--border);">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <strong style="font-size:0.9rem;">${escapeHtml(subj)}</strong>
              <span style="font-weight:700;color:${c};">${sp}%</span>
            </div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${sp}%;background:${c};"></div></div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">${recs.length} classes</div>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}

    <div class="card">
      <div class="section-header">
        <div class="section-title">Attendance History <span style="font-weight:400;color:var(--text-muted);font-size:0.8rem;">(read-only)</span></div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="downloadStudentRecord('${CURRENT_SESSION.username}')">Download CSV</button>
          <button class="btn btn-secondary btn-sm" onclick="downloadYearlyReviewStudent('${CURRENT_SESSION.username}')">Yearly Review</button>
        </div>
      </div>
      ${!records.length ? `<div class="empty-state"><div class="empty-icon">📊</div><p>No records yet. Your teacher hasn't uploaded your attendance.</p></div>` : `
      <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Subject</th><th>Status</th><th>Note</th><th>Marked By</th></tr></thead>
        <tbody>
          ${records.map(r => `<tr>
            <td>${r.date}</td>
            <td>${escapeHtml(r.subject)}</td>
            <td>${statusBadge(r.status)}</td>
            <td>${escapeHtml(r.note||'—')}</td>
            <td>${escapeHtml(r.markedBy)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>`}
    </div>`;
}
