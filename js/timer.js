// ===== TAIZU STUDY TIMER =====
let timerInterval=null;
let timerState={mode:'focus',remaining:25*60,total:25*60,running:false};

function getTimerKey(){return 'taizu_timer_'+CURRENT_SESSION.username;}
function getTimerData(){return JSON.parse(localStorage.getItem(getTimerKey())||'{"sessions":[],"settings":{"focus":25,"short":5,"long":15}}');}
function saveTimerData(d){localStorage.setItem(getTimerKey(),JSON.stringify(d));}

function renderTeacherTimer(){document.getElementById('teacherTimerContent').innerHTML=buildTimerHTML();setTimeout(initTimerUI,0);}
function renderStudentTimer(){document.getElementById('studentTimerContent').innerHTML=buildTimerHTML();setTimeout(initTimerUI,0);}

function buildTimerHTML(){
  const d=getTimerData();
  return `
    <div class="grid-2" style="margin-bottom:18px;align-items:start;">
      <div class="card" style="text-align:center;">
        <div class="card-header" style="justify-content:center;"><div class="card-title">Study Timer</div></div>
        <div style="display:flex;justify-content:center;gap:8px;margin-bottom:20px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm timer-mode-btn active" data-mode="focus" onclick="setTimerMode('focus')">Focus</button>
          <button class="btn btn-secondary btn-sm timer-mode-btn" data-mode="short" onclick="setTimerMode('short')">Short Break</button>
          <button class="btn btn-secondary btn-sm timer-mode-btn" data-mode="long" onclick="setTimerMode('long')">Long Break</button>
        </div>
        <div style="position:relative;width:220px;height:220px;margin:0 auto 20px;">
          <svg width="220" height="220" viewBox="0 0 220 220" style="transform:rotate(-90deg);">
            <circle cx="110" cy="110" r="100" fill="none" stroke="var(--surface-2)" stroke-width="14"/>
            <circle id="timerRing" cx="110" cy="110" r="100" fill="none" stroke="var(--accent)" stroke-width="14"
              stroke-dasharray="${2*Math.PI*100}" stroke-dashoffset="0" stroke-linecap="round" style="transition:stroke-dashoffset 1s linear;"/>
          </svg>
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;">
            <div id="timerDisplay" style="font-size:2.6rem;font-weight:800;font-family:'Space Grotesk',sans-serif;">25:00</div>
            <div id="timerModeLabel" style="font-size:0.8rem;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.05em;">Focus Session</div>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn btn-primary" id="timerStartBtn" onclick="toggleTimer()">Start</button>
          <button class="btn btn-secondary" onclick="resetTimer()">Reset</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">Custom Durations (minutes)</div></div>
        <div class="form-group"><label>Focus</label><input type="number" id="focusDuration" min="1" max="120" value="${d.settings.focus}" onchange="updateTimerSettings()"/></div>
        <div class="form-group"><label>Short Break</label><input type="number" id="shortDuration" min="1" max="60" value="${d.settings.short}" onchange="updateTimerSettings()"/></div>
        <div class="form-group"><label>Long Break</label><input type="number" id="longDuration" min="1" max="60" value="${d.settings.long}" onchange="updateTimerSettings()"/></div>
        <div class="divider"></div>
        <div class="grid-2">
          <div class="stat-card"><div class="stat-value" id="todaySessionsCount">0</div><div class="stat-label">Today</div></div>
          <div class="stat-card"><div class="stat-value" id="totalFocusTime">0h 0m</div><div class="stat-label">Total Focus</div></div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="section-header">
        <div class="section-title">Session History</div>
        <button class="btn btn-danger btn-sm" onclick="clearTimerHistory()">Clear</button>
      </div>
      <div id="timerHistoryWrap"></div>
    </div>`;
}

function initTimerUI(){
  const d=getTimerData();
  timerState={mode:'focus',total:d.settings.focus*60,remaining:d.settings.focus*60,running:false};
  updateTimerDisplay(); renderTimerHistory(); renderTimerStats();
}

function setTimerMode(mode){
  pauseTimerInternal(); timerState.mode=mode;
  const d=getTimerData();
  const dur={focus:d.settings.focus,short:d.settings.short,long:d.settings.long};
  timerState.total=dur[mode]*60; timerState.remaining=timerState.total;
  document.querySelectorAll('.timer-mode-btn').forEach(b=>{
    const active=b.dataset.mode===mode;
    b.classList.toggle('active',active);
    b.style.background=active?'var(--accent)':''; b.style.color=active?'#fff':''; b.style.borderColor=active?'var(--accent)':'';
  });
  const labels={focus:'Focus Session',short:'Short Break',long:'Long Break'};
  const el=document.getElementById('timerModeLabel'); if(el) el.textContent=labels[mode];
  updateTimerDisplay();
}

function updateTimerSettings(){
  const d=getTimerData();
  d.settings.focus=Math.max(1,Number(document.getElementById('focusDuration').value)||25);
  d.settings.short=Math.max(1,Number(document.getElementById('shortDuration').value)||5);
  d.settings.long=Math.max(1,Number(document.getElementById('longDuration').value)||15);
  saveTimerData(d);
  if(!timerState.running){
    const dur={focus:d.settings.focus,short:d.settings.short,long:d.settings.long};
    timerState.total=dur[timerState.mode]*60; timerState.remaining=timerState.total; updateTimerDisplay();
  }
  showToast('Timer settings saved','success');
}

function toggleTimer(){timerState.running?pauseTimerInternal():startTimerInternal();}
function startTimerInternal(){
  timerState.running=true;
  const btn=document.getElementById('timerStartBtn'); if(btn) btn.textContent='Pause';
  timerInterval=setInterval(()=>{
    timerState.remaining--; updateTimerDisplay();
    if(timerState.remaining<=0){timerState.remaining=0;updateTimerDisplay();completeTimerSession();}
  },1000);
}
function pauseTimerInternal(){
  timerState.running=false; clearInterval(timerInterval);
  const btn=document.getElementById('timerStartBtn'); if(btn) btn.textContent='Start';
}
function resetTimer(){pauseTimerInternal();timerState.remaining=timerState.total;updateTimerDisplay();}

function completeTimerSession(){
  pauseTimerInternal();
  const d=getTimerData();
  d.sessions.push({id:'ses_'+Date.now(),mode:timerState.mode,durationMinutes:Math.round(timerState.total/60),completedAt:new Date().toISOString()});
  saveTimerData(d);
  showToast(timerState.mode==='focus'?'Focus session complete! Great work.':'Break complete! Back to work.','success');
  try{
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const osc=ctx.createOscillator(); const g=ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.frequency.value=880; g.gain.setValueAtTime(0.15,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.6);
    osc.start(); osc.stop(ctx.currentTime+0.6);
  }catch(e){}
  resetTimer(); renderTimerHistory(); renderTimerStats();
}

function updateTimerDisplay(){
  const min=Math.floor(timerState.remaining/60).toString().padStart(2,'0');
  const sec=(timerState.remaining%60).toString().padStart(2,'0');
  const el=document.getElementById('timerDisplay'); if(el) el.textContent=min+':'+sec;
  const ring=document.getElementById('timerRing');
  if(ring){
    const circ=2*Math.PI*100;
    const prog=timerState.total?(timerState.remaining/timerState.total):0;
    ring.setAttribute('stroke-dashoffset',circ*(1-prog));
  }
}

function renderTimerHistory(){
  const wrap=document.getElementById('timerHistoryWrap'); if(!wrap) return;
  const d=getTimerData(); const sessions=[...d.sessions].reverse().slice(0,20);
  if(!sessions.length){wrap.innerHTML='<div class="empty-state"><div class="empty-icon">⏱️</div><p>No sessions completed yet.</p></div>';return;}
  const ml={focus:'Focus',short:'Short Break',long:'Long Break'};
  wrap.innerHTML=`<div class="table-wrap"><table>
    <thead><tr><th>Type</th><th>Duration</th><th>Completed At</th></tr></thead>
    <tbody>${sessions.map(s=>`<tr><td>${ml[s.mode]}</td><td>${s.durationMinutes} min</td><td>${new Date(s.completedAt).toLocaleString()}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function renderTimerStats(){
  const d=getTimerData(); const today=new Date().toDateString();
  const ts=d.sessions.filter(s=>new Date(s.completedAt).toDateString()===today);
  const fs=d.sessions.filter(s=>s.mode==='focus');
  const tm=fs.reduce((s,x)=>s+x.durationMinutes,0);
  const ce=document.getElementById('todaySessionsCount'); if(ce) ce.textContent=ts.length;
  const te=document.getElementById('totalFocusTime'); if(te) te.textContent=Math.floor(tm/60)+'h '+(tm%60)+'m';
}

function clearTimerHistory(){
  openModal(`<div class="modal-title">Clear History?</div>
    <p style="color:var(--text-secondary);margin-bottom:18px;">Remove all timer session records. Cannot be undone.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmClearTimerHistory()">Clear</button>
    </div>`);
}
function confirmClearTimerHistory(){
  const d=getTimerData(); d.sessions=[]; saveTimerData(d);
  closeModal(); showToast('History cleared','info'); renderTimerHistory(); renderTimerStats();
}
