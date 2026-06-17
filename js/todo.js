// ===== TAIZU TO-DO LIST =====
function getTodoKey(){return 'taizu_todo_'+CURRENT_SESSION.username;}
function getTodoData(){return JSON.parse(localStorage.getItem(getTodoKey())||'{"tasks":[]}');}
function saveTodoData(d){localStorage.setItem(getTodoKey(),JSON.stringify(d));}

let todoFilter='all';

function renderTeacherTodo(){document.getElementById('teacherTodoContent').innerHTML=buildTodoHTML();renderTodoList();}
function renderStudentTodo(){document.getElementById('studentTodoContent').innerHTML=buildTodoHTML();renderTodoList();}

function buildTodoHTML(){
  const d=getTodoData(); const total=d.tasks.length; const done=d.tasks.filter(t=>t.done).length;
  const pct=total?Math.round((done/total)*100):0;
  return `
    <div class="grid-3" style="margin-bottom:18px;">
      <div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">Total Tasks</div></div>
      <div class="stat-card"><div class="stat-value" style="color:#22C55E;">${done}</div><div class="stat-label">Completed</div></div>
      <div class="stat-card"><div class="stat-value" style="color:var(--accent);">${pct}%</div><div class="stat-label">Progress</div></div>
    </div>
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><div class="card-title">Add New Task</div></div>
      <div class="grid-3">
        <div class="form-group"><label>Task</label><input type="text" id="todoText" placeholder="What needs to be done?" onkeydown="if(event.key==='Enter')addTodo()"/></div>
        <div class="form-group"><label>Priority</label>
          <select id="todoPriority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option></select>
        </div>
        <div class="form-group"><label>Due Date (optional)</label><input type="date" id="todoDue"/></div>
      </div>
      <button class="btn btn-primary" onclick="addTodo()">Add Task</button>
    </div>
    <div class="card">
      <div class="section-header">
        <div class="section-title">My Tasks</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm todo-filter-btn active" data-filter="all" onclick="setTodoFilter('all')">All</button>
          <button class="btn btn-secondary btn-sm todo-filter-btn" data-filter="active" onclick="setTodoFilter('active')">Active</button>
          <button class="btn btn-secondary btn-sm todo-filter-btn" data-filter="done" onclick="setTodoFilter('done')">Done</button>
          <button class="btn btn-danger btn-sm" onclick="clearCompletedTodos()">Clear Done</button>
        </div>
      </div>
      <div id="todoListWrap"></div>
    </div>`;
}

function setTodoFilter(f){
  todoFilter=f;
  document.querySelectorAll('.todo-filter-btn').forEach(b=>{
    const active=b.dataset.filter===f; b.classList.toggle('active',active);
    b.style.background=active?'var(--accent)':''; b.style.color=active?'#fff':''; b.style.borderColor=active?'var(--accent)':'';
  });
  renderTodoList();
}

function addTodo(){
  const text=document.getElementById('todoText').value.trim();
  const priority=document.getElementById('todoPriority').value;
  const dueDate=document.getElementById('todoDue').value;
  if(!text){showToast('Please enter a task.','error');return;}
  const d=getTodoData();
  d.tasks.unshift({id:'todo_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),text,done:false,priority,dueDate:dueDate||null,createdAt:new Date().toISOString()});
  saveTodoData(d); document.getElementById('todoText').value=''; document.getElementById('todoDue').value='';
  showToast('Task added','success'); refreshTodoUI();
}

function toggleTodo(id){const d=getTodoData();const t=d.tasks.find(t=>t.id===id);if(t)t.done=!t.done;saveTodoData(d);refreshTodoUI();}
function deleteTodo(id){const d=getTodoData();d.tasks=d.tasks.filter(t=>t.id!==id);saveTodoData(d);showToast('Task deleted','info');refreshTodoUI();}

function clearCompletedTodos(){
  const d=getTodoData();
  if(!d.tasks.some(t=>t.done)){showToast('No completed tasks.','info');return;}
  d.tasks=d.tasks.filter(t=>!t.done);saveTodoData(d);showToast('Completed tasks cleared','success');refreshTodoUI();
}

function refreshTodoUI(){
  const key=CURRENT_SESSION.role==='teacher'?'teacherTodoContent':'studentTodoContent';
  document.getElementById(key).innerHTML=buildTodoHTML();
  document.querySelectorAll('.todo-filter-btn').forEach(b=>{
    if(b.dataset.filter===todoFilter){b.classList.add('active');b.style.background='var(--accent)';b.style.color='#fff';b.style.borderColor='var(--accent)';}
  });
  renderTodoList();
}

function renderTodoList(){
  const wrap=document.getElementById('todoListWrap'); if(!wrap) return;
  const d=getTodoData(); let tasks=[...d.tasks];
  if(todoFilter==='active') tasks=tasks.filter(t=>!t.done);
  if(todoFilter==='done') tasks=tasks.filter(t=>t.done);
  const po={high:0,medium:1,low:2};
  tasks.sort((a,b)=>{if(a.done!==b.done)return a.done?1:-1;return po[a.priority]-po[b.priority];});
  if(!tasks.length){wrap.innerHTML='<div class="empty-state"><div class="empty-icon">📝</div><p>No tasks. Add one above!</p></div>';return;}
  const pb={high:'<span class="badge badge-red">High</span>',medium:'<span class="badge badge-yellow">Medium</span>',low:'<span class="badge badge-green">Low</span>'};
  wrap.innerHTML=tasks.map(t=>{
    const overdue=t.dueDate&&!t.done&&new Date(t.dueDate)<new Date(new Date().toDateString());
    return `<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
      <input type="checkbox" ${t.done?'checked':''} onchange="toggleTodo('${t.id}')" style="width:20px;height:20px;cursor:pointer;accent-color:var(--accent);flex-shrink:0;"/>
      <div style="flex:1;min-width:0;">
        <div style="font-weight:500;${t.done?'text-decoration:line-through;color:var(--text-muted);':''}font-size:0.92rem;word-break:break-word;">${escapeHtml(t.text)}</div>
        <div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;align-items:center;">
          ${pb[t.priority]}
          ${t.dueDate?`<span class="chip" style="${overdue?'color:var(--danger);border-color:var(--danger);':''}">${t.dueDate}${overdue?' (overdue)':''}</span>`:''}
        </div>
      </div>
      <button class="btn btn-danger btn-icon" onclick="deleteTodo('${t.id}')" style="font-size:0.75rem;">Del</button>
    </div>`;
  }).join('');
}
