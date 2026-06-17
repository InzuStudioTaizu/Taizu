// ===== TAIZU CGPA MODULE =====
const GRADE_POINTS = { 'O':10,'A+':9,'A':8,'B+':7,'B':6,'C':5,'P':4,'F':0 };

function getCgpaData() {
  return JSON.parse(localStorage.getItem('taizu_cgpa')||'{"records":[]}');
}
function saveCgpaData(data) {
  localStorage.setItem('taizu_cgpa', JSON.stringify(data));
}
function calculateCGPA(records) {
  if (!records.length) return '0.00';
  let tc=0, tp=0;
  records.forEach(r => { tc+=Number(r.credits); tp+=Number(r.credits)*GRADE_POINTS[r.grade]; });
  return tc ? (tp/tc).toFixed(2) : '0.00';
}

// ===== TEACHER =====
function renderTeacherCGPA() {
  const container = document.getElementById('teacherCGPAContent');
  if (!container) return;
  const students = getAllStudents();
  container.innerHTML = `
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Add Grade Record</div></div>
      <div class="grid-2">
        <div class="form-group"><label>Student</label>
          <select id="cgpaStudent">
            <option value="">-- Choose student --</option>
            ${students.map(s=>`<option value="${s.username}">${escapeHtml(s.name)} (@${escapeHtml(s.username)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Semester</label><input type="text" id="cgpaSemester" placeholder="e.g. Semester 1"/></div>
      </div>
      <div class="grid-3">
        <div class="form-group"><label>Subject</label><input type="text" id="cgpaSubject" placeholder="e.g. Data Structures"/></div>
        <div class="form-group"><label>Credits</label><input type="number" id="cgpaCredits" placeholder="e.g. 4" min="0.5" step="0.5"/></div>
        <div class="form-group"><label>Grade</label>
          <select id="cgpaGrade">
            ${Object.keys(GRADE_POINTS).map(g=>`<option value="${g}">${g} (${GRADE_POINTS[g]} pts)</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Marks % (optional)</label><input type="number" id="cgpaMarks" placeholder="e.g. 87.5" min="0" max="100" step="0.1"/></div>
      <button class="btn btn-primary" onclick="addCgpaRecord()">Add Record</button>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="section-header">
        <div class="section-title">Students CGPA Summary</div>
        <div class="search-wrap">
          <input type="text" class="search-input" id="cgpaStudentSearch" placeholder="Search student..." oninput="renderTeacherCgpaList()"/>
        </div>
      </div>
      <div id="teacherCgpaListWrap"></div>
    </div>

    <div class="card">
      <div class="section-header">
        <div class="section-title">All Grade Records</div>
        <button class="btn btn-secondary btn-sm" onclick="exportAllCgpaCSV()">Export CSV</button>
      </div>
      <div id="teacherCgpaRecordsWrap"></div>
    </div>`;
  renderTeacherCgpaList();
  renderTeacherCgpaRecords();
}

function renderTeacherCgpaList() {
  const wrap = document.getElementById('teacherCgpaListWrap');
  if (!wrap) return;
  const search = (document.getElementById('cgpaStudentSearch')?.value||'').toLowerCase();
  const students = getAllStudents().filter(s =>
    s.name.toLowerCase().includes(search)||s.username.toLowerCase().includes(search));
  const data = getCgpaData();
  if (!students.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🎓</div><p>No students found.</p></div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Student</th><th>Gender</th><th>Subjects</th><th>CGPA</th><th>Actions</th></tr></thead>
      <tbody>
        ${students.map(s => {
          const recs = data.records.filter(r=>r.studentUsername===s.username);
          const cgpa = calculateCGPA(recs);
          const bc = Number(cgpa)>=8?'badge-green':Number(cgpa)>=6?'badge-yellow':recs.length?'badge-red':'badge-blue';
          return `<tr>
            <td><strong>${escapeHtml(s.name)}</strong></td>
            <td>${typeof genderPill==='function'?genderPill(s.gender):'—'}</td>
            <td>${recs.length}</td>
            <td><span class="badge ${bc}">${recs.length?cgpa:'—'}</span></td>
            <td style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" onclick="downloadStudentCgpa('${s.username}')">CSV</button>
              <button class="btn btn-secondary btn-sm" onclick="downloadYearlyReviewStudent('${s.username}')">Yearly</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div>`;
}

function renderTeacherCgpaRecords() {
  const wrap = document.getElementById('teacherCgpaRecordsWrap');
  if (!wrap) return;
  const data = getCgpaData();
  const students = getAllStudents();
  const records = [...data.records].filter(r=>students.find(s=>s.username===r.studentUsername)).reverse();
  if (!records.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🎓</div><p>No grade records added yet.</p></div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Student</th><th>Semester</th><th>Subject</th><th>Credits</th><th>Marks %</th><th>Grade</th><th>Grade Pts</th><th></th></tr></thead>
      <tbody>
        ${records.map(r=>`<tr>
          <td>${escapeHtml(r.studentName)}</td>
          <td>${escapeHtml(r.semester)}</td>
          <td>${escapeHtml(r.subject)}</td>
          <td>${r.credits}</td>
          <td>${r.marks!=null?r.marks+'%':'—'}</td>
          <td><span class="badge badge-purple">${r.grade} (${GRADE_POINTS[r.grade]})</span></td>
          <td>${r.gradePoint}</td>
          <td><button class="btn btn-danger btn-sm" onclick="deleteCgpaRecord('${r.id}')">Del</button></td>
        </tr>`).join('')}
      </tbody>
    </table></div>`;
}

function addCgpaRecord() {
  const studentUsername = document.getElementById('cgpaStudent').value;
  const semester = document.getElementById('cgpaSemester').value.trim();
  const subject  = document.getElementById('cgpaSubject').value.trim();
  const credits  = document.getElementById('cgpaCredits').value;
  const grade    = document.getElementById('cgpaGrade').value;
  const marksRaw = document.getElementById('cgpaMarks').value;
  const marks    = marksRaw !== '' ? Number(marksRaw) : null;
  if (!studentUsername||!semester||!subject||!credits) { showToast('Please fill all required fields.','error'); return; }
  if (marks !== null && (marks < 0 || marks > 100)) { showToast('Marks must be between 0 and 100.','error'); return; }
  const student = getAllStudents().find(s=>s.username===studentUsername);
  const data = getCgpaData();
  data.records.push({
    id: 'cgpa_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),
    studentUsername, studentName: student.name, semester, subject,
    credits: Number(credits), grade, gradePoint: GRADE_POINTS[grade], marks,
    addedBy: CURRENT_SESSION.name, addedAt: new Date().toISOString(),
    roomCode: CURRENT_SESSION.roomCode
  });
  saveCgpaData(data);
  showToast('Grade record added','success');
  document.getElementById('cgpaSubject').value='';
  document.getElementById('cgpaCredits').value='';
  document.getElementById('cgpaMarks').value='';
  renderTeacherCGPA();
}

function deleteCgpaRecord(id) {
  openModal(`<div class="modal-title">Delete Grade Record?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">This cannot be undone.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmDeleteCgpa('${id}')">Delete</button>
    </div>`);
}
function confirmDeleteCgpa(id) {
  const data = getCgpaData();
  data.records = data.records.filter(r=>r.id!==id);
  saveCgpaData(data);
  closeModal();
  showToast('Record deleted','info');
  renderTeacherCGPA();
}

function downloadStudentCgpa(username) {
  const data = getCgpaData();
  const records = data.records.filter(r=>r.studentUsername===username);
  const student = getUsers().find(u=>u.username===username);
  if (!records.length) { showToast('No CGPA records for this student yet.','error'); return; }
  const cgpa = calculateCGPA(records);
  let csv = `CGPA Record - ${student.name} (@${student.username})\n`;
  csv += `Generated on,${new Date().toLocaleString()}\nOverall CGPA,${cgpa}\n\n`;
  csv += `Semester,Subject,Credits,Marks %,Grade,Grade Point\n`;
  records.forEach(r=>{ csv+=`"${r.semester}","${r.subject}",${r.credits},${r.marks!=null?r.marks:'—'},${r.grade},${r.gradePoint}\n`; });
  downloadFile(`cgpa_${student.username}_${new Date().toISOString().split('T')[0]}.csv`,csv,'text/csv');
  showToast('Downloaded CGPA record for '+student.name,'success');
}

function exportAllCgpaCSV() {
  const students = getAllStudents();
  const data = getCgpaData();
  const records = data.records.filter(r=>students.find(s=>s.username===r.studentUsername));
  if (!records.length) { showToast('No records to export.','error'); return; }
  let csv = `Student,Username,Semester,Subject,Credits,Marks %,Grade,Grade Point\n`;
  records.forEach(r=>{ csv+=`"${r.studentName}",${r.studentUsername},"${r.semester}","${r.subject}",${r.credits},${r.marks!=null?r.marks:'—'},${r.grade},${r.gradePoint}\n`; });
  downloadFile(`all_cgpa_${new Date().toISOString().split('T')[0]}.csv`,csv,'text/csv');
  showToast('Exported all CGPA records','success');
}

// ===== STUDENT VIEW =====
function renderStudentCGPA() {
  const container = document.getElementById('studentCGPAContent');
  if (!container) return;
  const data = getCgpaData();
  const records = data.records.filter(r=>r.studentUsername===CURRENT_SESSION.username);
  const cgpa = calculateCGPA(records);
  const bySem = {};
  records.forEach(r=>{ if(!bySem[r.semester]) bySem[r.semester]=[]; bySem[r.semester].push(r); });
  const gc = Number(cgpa)>=8?'#22C55E':Number(cgpa)>=6?'#F59E0B':Number(cgpa)>0?'#EF4444':'#94A3B8';

  // Marks stats
  const withMarks = records.filter(r=>r.marks!=null);
  const avgMarks  = withMarks.length ? (withMarks.reduce((s,r)=>s+r.marks,0)/withMarks.length).toFixed(1) : null;

  container.innerHTML = `
    <div class="grid-3" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value" style="color:${gc};">${records.length?cgpa:'—'}</div><div class="stat-label">Overall CGPA</div></div>
      <div class="stat-card"><div class="stat-value">${records.length}</div><div class="stat-label">Subjects Recorded</div></div>
      <div class="stat-card"><div class="stat-value" style="color:var(--accent);">${avgMarks!=null?avgMarks+'%':'—'}</div><div class="stat-label">Avg Marks %</div></div>
    </div>

    ${records.length ? `
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <div class="card-title">CGPA Progress</div>
        <span class="badge ${Number(cgpa)>=8?'badge-green':Number(cgpa)>=6?'badge-yellow':Number(cgpa)>0?'badge-red':'badge-blue'}">${cgpa} / 10</span>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar-fill" style="width:${Math.min(Number(cgpa)*10,100)}%;background:${gc};"></div>
      </div>
    </div>` : ''}

    <div class="card" style="margin-bottom:18px;">
      <div class="section-header">
        <div class="section-title">Official Grade Records <span style="font-weight:400;color:var(--text-muted);font-size:0.8rem;">(read-only)</span></div>
        <button class="btn btn-secondary btn-sm" onclick="downloadStudentCgpa('${CURRENT_SESSION.username}')">Download CSV</button>
      </div>
      ${!records.length ? `<div class="empty-state"><div class="empty-icon">🎓</div><p>No grade records yet. Your teacher hasn't added any.</p></div>` :
        Object.entries(bySem).map(([sem,recs])=>`
          <h3 style="margin:14px 0 8px;font-size:0.92rem;">${escapeHtml(sem)} — CGPA: ${calculateCGPA(recs)}</h3>
          <div class="table-wrap" style="margin-bottom:12px;">
            <table>
              <thead><tr><th>Subject</th><th>Credits</th><th>Marks %</th><th>Grade</th><th>Grade Pts</th></tr></thead>
              <tbody>
                ${recs.map(r=>`<tr>
                  <td>${escapeHtml(r.subject)}</td>
                  <td>${r.credits}</td>
                  <td>${r.marks!=null?`<span class="badge ${r.marks>=75?'badge-green':r.marks>=50?'badge-yellow':'badge-red'}">${r.marks}%</span>`:'—'}</td>
                  <td><span class="badge badge-purple">${r.grade}</span></td>
                  <td>${r.gradePoint}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>`).join('')}
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">CGPA Calculator <span style="font-weight:400;color:var(--text-muted);font-size:0.78rem;">(self-test)</span></div></div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px;">Estimate your CGPA. This is not saved.</p>
      <div id="calcRows"></div>
      <button class="btn btn-secondary btn-sm" onclick="addCalcRow()" style="margin-top:8px;">+ Add Subject</button>
      <div class="divider"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <strong>Estimated CGPA:</strong>
        <span id="calcResult" style="font-size:1.4rem;font-weight:800;font-family:'Space Grotesk',sans-serif;color:var(--accent);">0.00</span>
      </div>
    </div>`;
  initCalcRows();
}

let calcRowCount = 0;
function initCalcRows() {
  calcRowCount=0;
  const w=document.getElementById('calcRows');
  if(w) w.innerHTML='';
  addCalcRow(); addCalcRow();
}
function addCalcRow() {
  calcRowCount++;
  const id=calcRowCount;
  const w=document.getElementById('calcRows');
  if(!w) return;
  const row=document.createElement('div');
  row.className='grid-3'; row.id='calcRow_'+id; row.style.marginBottom='8px'; row.style.alignItems='end';
  row.innerHTML=`
    <div class="form-group" style="margin-bottom:0;"><label>Subject ${id}</label><input type="text" placeholder="Subject"/></div>
    <div class="form-group" style="margin-bottom:0;"><label>Credits</label><input type="number" min="0.5" step="0.5" placeholder="e.g. 4" id="calcCred_${id}" oninput="updateCalcResult()"/></div>
    <div class="form-group" style="margin-bottom:0;display:flex;gap:6px;">
      <div style="flex:1;"><label>Grade</label>
        <select id="calcGrade_${id}" onchange="updateCalcResult()">
          ${Object.keys(GRADE_POINTS).map(g=>`<option value="${g}">${g}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-danger btn-icon" style="margin-top:22px;" onclick="removeCalcRow(${id})">X</button>
    </div>`;
  w.appendChild(row);
  updateCalcResult();
}
function removeCalcRow(id) {
  const r=document.getElementById('calcRow_'+id); if(r) r.remove(); updateCalcResult();
}
function updateCalcResult() {
  let tc=0,tp=0;
  for(let i=1;i<=calcRowCount;i++){
    const ce=document.getElementById('calcCred_'+i);
    const ge=document.getElementById('calcGrade_'+i);
    if(!ce||!ge) continue;
    const c=Number(ce.value); if(!c) continue;
    tc+=c; tp+=c*GRADE_POINTS[ge.value];
  }
  const r=document.getElementById('calcResult');
  if(r) r.textContent=tc?(tp/tc).toFixed(2):'0.00';
}
