// ===== TAIZU THEME SYSTEM =====

function applyTheme(theme) {
  const body = document.body;
  if (theme === 'dark') {
    body.classList.remove('light-mode');
    body.classList.add('dark-mode');
  } else {
    body.classList.remove('dark-mode');
    body.classList.add('light-mode');
  }
  // Update all theme toggle icons
  const icon = theme === 'dark' ? '☀️' : '🌙';
  const main = document.querySelector('.theme-toggle .theme-icon');
  if (main) main.textContent = icon;
  document.querySelectorAll('.theme-toggle-mini').forEach(b => b.textContent = icon);
  localStorage.setItem('taizu_theme', theme);
}

function toggleTheme() {
  const current = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function initTheme() {
  const saved = localStorage.getItem('taizu_theme');
  if (saved) {
    applyTheme(saved);
  } else {
    // Respect system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  const mainToggle = document.getElementById('themeToggle');
  if (mainToggle) mainToggle.addEventListener('click', toggleTheme);
});
