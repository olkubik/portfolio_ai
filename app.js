// Хэш-роутинг, тема, форма и мини-игра. Всё на чистом JS без внешних библиотек.
const routes = ['home', 'projects', 'blog', 'game', 'contacts'];
const pages = document.querySelectorAll('.page');
const navLinks = document.querySelectorAll('.nav a');
const backButton = document.getElementById('backButton');
const themeButton = document.getElementById('themeButton');
const form = document.getElementById('contactForm');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const messageInput = document.getElementById('message');
const toast = document.getElementById('toast');

function safeParse(json, fallback = {}) {
  try {
    return JSON.parse(json) || fallback;
  } catch {
    return fallback;
  }
}

function getCurrentRoute() {
  return location.hash.replace('#', '') || 'home';
}

function setRoute(route) {
  const currentPage = routes.includes(route) ? route : 'home';

  pages.forEach(section => {
    const isActive = section.dataset.page === currentPage;
    section.classList.toggle('active', isActive);
    section.setAttribute('aria-hidden', String(!isActive));
  });

  navLinks.forEach(link => {
    const isActive = link.dataset.route === currentPage;
    link.classList.toggle('active', isActive);
    link.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
}

function handleHash() {
  setRoute(getCurrentRoute());
}

window.addEventListener('hashchange', handleHash);

backButton.addEventListener('click', () => {
  if (history.length > 1) {
    history.back();
  } else {
    location.hash = '#home';
  }
});

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark', isDark);
  themeButton.textContent = isDark ? 'Светлая' : 'Тёмная';
  themeButton.setAttribute('aria-pressed', String(isDark));
  localStorage.setItem('portfolioTheme', isDark ? 'dark' : 'light');
}

applyTheme(localStorage.getItem('portfolioTheme') === 'dark' ? 'dark' : 'light');

themeButton.addEventListener('click', () => {
  applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark');
});

handleHash();

const savedForm = safeParse(localStorage.getItem('portfolioContactForm'), {});
nameInput.value = savedForm.name || '';
emailInput.value = savedForm.email || '';
messageInput.value = savedForm.message || '';

function saveFormDraft() {
  localStorage.setItem('portfolioContactForm', JSON.stringify({
    name: nameInput.value,
    email: emailInput.value,
    message: messageInput.value
  }));
}

[nameInput, emailInput, messageInput].forEach(input => {
  input.addEventListener('input', saveFormDraft);
});

function setError(id, message) {
  document.getElementById(id).textContent = message;
}

function validateContact() {
  let isValid = true;
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const message = messageInput.value.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  setError('nameError', '');
  setError('emailError', '');
  setError('messageError', '');

  if (name.length < 2) {
    setError('nameError', 'Введите имя минимум из 2 символов');
    isValid = false;
  }

  if (!emailOk) {
    setError('emailError', 'Введите корректный email');
    isValid = false;
  }

  if (message.length < 10) {
    setError('messageError', 'Сообщение должно быть не короче 10 символов');
    isValid = false;
  }

  return isValid;
}

form.addEventListener('submit', event => {
  event.preventDefault();

  if (!validateContact()) return;

  saveFormDraft();
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
});

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreText = document.getElementById('score');
const startButton = document.getElementById('startGame');
let player = { x: 175, y: 382, w: 70, h: 16 };
let items = [];
let score = 0;
let gameRunning = false;
let lastSpawn = 0;

function drawRoundedRect(x, y, width, height, radius) {
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
    return;
  }

  ctx.fillRect(x, y, width, height);
}

function drawGame(time = 0) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#1f2937');
  gradient.addColorStop(1, '#4b2f23');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.arc(52 + i * 58, 70 + Math.sin(time / 700 + i) * 22, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f4d7bd';
  drawRoundedRect(player.x, player.y, player.w, player.h, 9);

  if (gameRunning && time - lastSpawn > 680) {
    items.push({
      x: Math.random() * 390 + 15,
      y: -10,
      r: 10 + Math.random() * 8,
      speed: 1.8 + Math.random() * 2.2
    });
    lastSpawn = time;
  }

  items.forEach(item => {
    if (gameRunning) item.y += item.speed;

    const itemGradient = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, item.r);
    itemGradient.addColorStop(0, '#ffffff');
    itemGradient.addColorStop(1, '#df9b6d');
    ctx.fillStyle = itemGradient;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
    ctx.fill();
  });

  items = items.filter(item => {
    const caught = item.y + item.r > player.y && item.x > player.x && item.x < player.x + player.w;

    if (caught) {
      score += 1;
      scoreText.textContent = `Счёт: ${score}`;
      return false;
    }

    return item.y < canvas.height + 30;
  });

  requestAnimationFrame(drawGame);
}

function movePlayer(clientX) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  player.x = Math.max(0, Math.min(canvas.width - player.w, x - player.w / 2));
}

canvas.addEventListener('mousemove', event => movePlayer(event.clientX));
canvas.addEventListener('touchmove', event => {
  event.preventDefault();
  movePlayer(event.touches[0].clientX);
}, { passive: false });

document.addEventListener('keydown', event => {
  if (!document.getElementById('game').classList.contains('active')) return;

  if (event.key === 'ArrowLeft') {
    player.x = Math.max(0, player.x - 18);
  }

  if (event.key === 'ArrowRight') {
    player.x = Math.min(canvas.width - player.w, player.x + 18);
  }
});

startButton.addEventListener('click', () => {
  gameRunning = true;
  items = [];
  score = 0;
  scoreText.textContent = 'Счёт: 0';
});

drawGame();
