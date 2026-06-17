// ===== TAIZU AUTH SYSTEM =====

// ---- FIXED ADMIN CREDENTIALS (only the app owner should know these) ----
const ADMIN_USERNAME = 'inzuadmin';
const ADMIN_PASSWORD = 'Inzu@2024Owner'; // change this before deploying publicly

let currentRole = null; // 'teacher' | 'student' | 'admin'

function selectRole(role) {
  currentRole = role;
  document.getElementById('roleSelectCard').style.display = 'none';
  document.getElementById('authCard').style.display = 'block';

  const badge = document.getElementById('authRoleBadge');
  const teacherCodeGroup = document.getElementById('teacherCodeGroup');
  const roomCodeGroup = document.getElementById('roomCodeGroup');
  const genderGroup = document.getElementById('genderGroup');
  const signupTab = document.getElementById('signupTab');

  if (role === 'admin') {
    badge.textContent = '🔐 Admin';
    badge.style.display = 'inline-flex';
    document.getElementById('authTitle').textContent = 'Admin Sign In';
    document.getElementById('authSubtitle').textContent = 'Restricted access — owner only.';
    signupTab.style.display = 'none';
    switchTab('signin');
  } else {
    signupTab.style.display = 'block';
    badge.textContent = role === 'teacher' ? '👨‍🏫 Teacher' : '🎓 Student';
    badge.style.display = 'inline-flex';
    document.getElementById('authTitle').textContent = role === 'teacher' ? 'Teacher Sign In' : 'Student Sign In';
    document.getElementById('authSubtitle').textContent = `Welcome back! Enter your credentials.`;

    if (teacherCodeGroup) teacherCodeGroup.style.display = role === 'teacher' ? 'block' : 'none';
    if (roomCodeGroup) roomCodeGroup.style.display = role === 'student' ? 'block' : 'none';
    if (genderGroup) genderGroup.style.display = role === 'student' ? 'block' : 'none';
  }
}

function goBack() {
  document.getElementById('authCard').style.display = 'none';
  document.getElementById('roleSelectCard').style.display = 'block';
  document.getElementById('signupTab').style.display = 'block';
  currentRole = null;
  clearErrors();
}

function switchTab(tab) {
  const signinTab = document.getElementById('signinTab');
  const signupTab = document.getElementById('signupTab');
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const teacherCodeGroup = document.getElementById('teacherCodeGroup');
  const roomCodeGroup = document.getElementById('roomCodeGroup');
  const genderGroup = document.getElementById('genderGroup');

  if (tab === 'signin') {
    signinTab.classList.add('active');
    signupTab.classList.remove('active');
    signinForm.style.display = 'block';
    signupForm.style.display = 'none';
  } else {
    signupTab.classList.add('active');
    signinTab.classList.remove('active');
    signinForm.style.display = 'none';
    signupForm.style.display = 'block';
    if (teacherCodeGroup) teacherCodeGroup.style.display = currentRole === 'teacher' ? 'block' : 'none';
    if (roomCodeGroup) roomCodeGroup.style.display = currentRole === 'student' ? 'block' : 'none';
    if (genderGroup) genderGroup.style.display = currentRole === 'student' ? 'block' : 'none';
  }
  clearErrors();
}

function clearErrors() {
  const e1 = document.getElementById('loginError');
  const e2 = document.getElementById('signupError');
  if (e1) e1.textContent = '';
  if (e2) e2.textContent = '';
}

// ===== USER STORAGE =====
function getUsers() {
  return JSON.parse(localStorage.getItem('taizu_users') || '[]');
}
function saveUsers(users) {
  localStorage.setItem('taizu_users', JSON.stringify(users));
}

// ===== TEACHER CODE STORAGE (admin-issued) =====
function getTeacherCodes() {
  return JSON.parse(localStorage.getItem('taizu_teacher_codes') || '[]');
}
function saveTeacherCodes(codes) {
  localStorage.setItem('taizu_teacher_codes', JSON.stringify(codes));
}

// ===== LOGIN =====
function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');

  if (!username || !password) {
    errEl.textContent = 'Please fill in all fields.';
    return;
  }

  // ADMIN LOGIN
  if (currentRole === 'admin') {
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      const session = { username: ADMIN_USERNAME, name: 'Owner Admin', role: 'admin', id: 'admin_root' };
      localStorage.setItem('taizu_session', JSON.stringify(session));
      showToast('Welcome back, Admin 🔐', 'success');
      setTimeout(() => launchDashboard(session), 500);
    } else {
      errEl.textContent = 'Invalid admin credentials.';
    }
    return;
  }

  // TEACHER / STUDENT LOGIN
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === btoa(password) && u.role === currentRole);

  if (!user) {
    errEl.textContent = 'Invalid username or password. Check your role.';
    return;
  }

  const session = { username: user.username, name: user.name, role: user.role, id: user.id, roomCode: user.roomCode || null, gender: user.gender || null };
  localStorage.setItem('taizu_session', JSON.stringify(session));

  showToast(`Welcome back, ${user.name}! 👋`, 'success');
  setTimeout(() => launchDashboard(session), 600);
}

// ===== SIGNUP =====
function handleSignup() {
  const name = document.getElementById('signupName').value.trim();
  const username = document.getElementById('signupUsername').value.trim();
  const password = document.getElementById('signupPassword').value;
  const confirm = document.getElementById('signupConfirm').value;
  const errEl = document.getElementById('signupError');

  if (!name || !username || !password || !confirm) {
    errEl.textContent = 'Please fill in all fields.';
    return;
  }
  if (username.length < 3) {
    errEl.textContent = 'Username must be at least 3 characters.';
    return;
  }
  if (password.length < 6) {
    errEl.textContent = 'Password must be at least 6 characters.';
    return;
  }
  if (password !== confirm) {
    errEl.textContent = 'Passwords do not match.';
    return;
  }

  const users = getUsers();
  if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
    errEl.textContent = 'Username already taken. Choose another.';
    return;
  }

  let roomCode = null;
  let gender = null;

  if (currentRole === 'teacher') {
    // Validate admin-issued teacher code
    const code = document.getElementById('teacherCode').value.trim().toUpperCase();
    if (!code) {
      errEl.textContent = 'Please enter your teacher access code.';
      return;
    }
    const codes = getTeacherCodes();
    const codeEntry = codes.find(c => c.code.toUpperCase() === code);
    if (!codeEntry) {
      errEl.textContent = 'Invalid teacher access code. Contact the admin.';
      return;
    }
    if (codeEntry.status === 'used') {
      errEl.textContent = 'This code has already been used. Contact the admin for a new one.';
      return;
    }
    // Mark code as used and assign this code as the teacher's roomCode
    codeEntry.status = 'used';
    codeEntry.teacherUsername = username;
    codeEntry.teacherName = name;
    codeEntry.usedAt = new Date().toISOString();
    saveTeacherCodes(codes);
    roomCode = codeEntry.code.toUpperCase();
  }

  if (currentRole === 'student') {
    // Validate teacher's room code
    const code = document.getElementById('roomCode').value.trim().toUpperCase();
    if (!code) {
      errEl.textContent = 'Please enter your teacher\'s class code.';
      return;
    }
    const codes = getTeacherCodes();
    const roomEntry = codes.find(c => c.code.toUpperCase() === code && c.status === 'used');
    if (!roomEntry) {
      errEl.textContent = 'Invalid class code. Ask your teacher for the correct code.';
      return;
    }
    roomCode = code;
    gender = document.getElementById('signupGender').value;
  }

  const newUser = {
    id: 'u_' + Date.now(),
    name,
    username,
    password: btoa(password),
    role: currentRole,
    roomCode,
    gender,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  const session = { username: newUser.username, name: newUser.name, role: newUser.role, id: newUser.id, roomCode: newUser.roomCode, gender: newUser.gender };
  localStorage.setItem('taizu_session', JSON.stringify(session));

  showToast(`Account created! Welcome, ${name}! 🎉`, 'success');
  setTimeout(() => launchDashboard(session), 600);
}

function logout() {
  localStorage.removeItem('taizu_session');
  location.reload();
}

function togglePw(id, btn) {
  const input = document.getElementById(id);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}

function checkExistingSession() {
  const session = JSON.parse(localStorage.getItem('taizu_session') || 'null');
  if (session) {
    launchDashboard(session);
    return true;
  }
  return false;
}
