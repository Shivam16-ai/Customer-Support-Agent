// ── API ──────────────────────────────────────────────────────
const API = 'http://127.0.0.1:8000';

// ── CURRENT FORM MODE ─────────────────────────────────────────
let currentMode = 'signin';

// ── PARTICLE CANVAS ──────────────────────────────────────────
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  const ctx    = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createParticle() {
    return {
      x:    Math.random() * W,
      y:    -20 - Math.random() * 50,
      l:    Math.random() * 20 + 10,
      speed: Math.random() * 5 + 3,
      opacity: Math.random() * 0.5 + 0.1,
      hue:  Math.random() > 0.5 ? '108,99,255' : '0,212,255',
    };
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    if (particles.length < 100) particles.push(createParticle());
    particles.forEach((p, i) => {
      p.y += p.speed;
      p.x -= 0.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 0.5, p.y + p.l);
      ctx.strokeStyle = `rgba(${p.hue},${p.opacity})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (p.y > H + 10) particles.splice(i, 1);
    });
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize);
  resize();
  animate();
})();

// ── ANIMATED COUNTERS ─────────────────────────────────────────
document.querySelectorAll('.ls-num').forEach(el => {
  const target = +el.dataset.target;
  let current = 0;
  const interval = setInterval(() => {
    current = Math.min(current + target / 50, target);
    el.textContent = Math.floor(current);
    if (current >= target) clearInterval(interval);
  }, 22);
});

// ── MASCOT REACTIONS ──────────────────────────────────────────
const mascot = document.getElementById('mascot');

function setMascotState(state) {
  if (!mascot) return;
  mascot.classList.remove('look-right', 'look-left', 'happy', 'error');
  if (state) mascot.classList.add(state);
}

// ── FORM MODE SWITCHING ───────────────────────────────────────
const formModeTabs = document.querySelectorAll('.form-mode-tab');
const formTitle = document.getElementById('formTitle');
const formSubtitle = document.getElementById('formSubtitle');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const footerText = document.getElementById('footerText');
const footerLink = document.getElementById('footerLink');
const signinOnlyElements = document.querySelectorAll('.signin-only');

function switchMode(mode) {
  currentMode = mode;
  
  // Update tab highlights
  formModeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
  
  // Show/hide forms
  loginForm.style.display = mode === 'signin' ? 'block' : 'none';
  registerForm.style.display = mode === 'register' ? 'block' : 'none';
  
  // Show/hide sign-in only elements
  signinOnlyElements.forEach(el => {
    el.style.display = mode === 'signin' ? 'block' : 'none';
  });
  
  // Update header text
  if (mode === 'signin') {
    formTitle.textContent = 'Sign in to your account';
    formSubtitle.textContent = 'Enter your credentials to access the dashboard';
    footerText.textContent = 'New to SupportAI?';
    footerLink.textContent = 'Create an account →';
  } else {
    formTitle.textContent = 'Create your account';
    formSubtitle.textContent = 'Join our support team today';
    footerText.textContent = 'Already have an account?';
    footerLink.textContent = 'Sign in →';
  }
  
  // Clear errors
  if (mode === 'signin') {
    clearSignInErrors();
  } else {
    clearRegisterErrors();
  }
}

formModeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    switchMode(tab.dataset.mode);
  });
});

footerLink.addEventListener('click', (e) => {
  e.preventDefault();
  switchMode(currentMode === 'signin' ? 'register' : 'signin');
});

// ── ROLE TABS ─────────────────────────────────────────────────
const demoCredentials = {
  admin: { email: 'admin@supportai.io', pass: 'admin123', label: 'Admin demo:' },
  agent: { email: 'agent@supportai.io', pass: 'agent123', label: 'Agent demo:' },
};
let selectedRole = 'admin';

document.querySelectorAll('.role-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    selectedRole = tab.dataset.role;
    const creds = demoCredentials[selectedRole];
    document.getElementById('demoRole').textContent  = creds.label;
    document.getElementById('demoEmail').textContent = creds.email;
    document.getElementById('demoPass').textContent  = creds.pass;
    setMascotState(selectedRole === 'admin' ? 'look-right' : 'look-left');
    setTimeout(() => setMascotState(null), 1200);
  });
});

// ── PASSWORD TOGGLE (SIGN IN) ──────────────────────────────────
const passInput  = document.getElementById('loginPassword');
const togglePass = document.getElementById('togglePass');
const eyeIcon    = document.getElementById('eyeIcon');

const eyeOpen   = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
const eyeClosed = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>`;

togglePass.addEventListener('click', () => {
  const isText = passInput.type === 'text';
  passInput.type = isText ? 'password' : 'text';
  eyeIcon.innerHTML = isText ? eyeOpen : eyeClosed;
});

// ── PASSWORD TOGGLE (REGISTER) ─────────────────────────────────
const regPassInput  = document.getElementById('registerPassword');
const toggleRegPass = document.getElementById('toggleRegPass');
const regEyeIcon    = document.getElementById('regEyeIcon');

toggleRegPass.addEventListener('click', () => {
  const isText = regPassInput.type === 'text';
  regPassInput.type = isText ? 'password' : 'text';
  regEyeIcon.innerHTML = isText ? eyeOpen : eyeClosed;
});

// ── FIELD VALIDATION FEEDBACK (SIGN IN) ────────────────────────
const emailInput = document.getElementById('loginEmail');

emailInput.addEventListener('input', () => {
  const wrap   = document.getElementById('emailWrap');
  const status = document.getElementById('emailStatus');
  const val    = emailInput.value.trim();
  if (!val) { wrap.className = 'field-wrap'; status.textContent = ''; return; }
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  wrap.className = `field-wrap ${valid ? 'valid' : 'invalid'}`;
  status.textContent = valid ? '✅' : '❌';
  setMascotState(valid ? 'look-right' : null);
});

passInput.addEventListener('focus', () => setMascotState('look-left'));
passInput.addEventListener('blur',  () => setMascotState(null));

// ── FIELD VALIDATION FEEDBACK (REGISTER) ────────────────────────
const nameInput = document.getElementById('registerName');
const regEmailInput = document.getElementById('registerEmail');

nameInput.addEventListener('input', () => {
  const wrap   = document.getElementById('nameWrap');
  const status = document.getElementById('nameStatus');
  const val    = nameInput.value.trim();
  if (!val) { wrap.className = 'field-wrap'; status.textContent = ''; return; }
  const valid = val.length >= 2;
  wrap.className = `field-wrap ${valid ? 'valid' : 'invalid'}`;
  status.textContent = valid ? '✅' : '❌';
});

regEmailInput.addEventListener('input', () => {
  const wrap   = document.getElementById('regEmailWrap');
  const status = document.getElementById('regEmailStatus');
  const val    = regEmailInput.value.trim();
  if (!val) { wrap.className = 'field-wrap'; status.textContent = ''; return; }
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  wrap.className = `field-wrap ${valid ? 'valid' : 'invalid'}`;
  status.textContent = valid ? '✅' : '❌';
});

regPassInput.addEventListener('focus', () => setMascotState('look-left'));
regPassInput.addEventListener('blur',  () => setMascotState(null));

// ── SIGN IN FORM SUBMIT ───────────────────────────────────────
loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const email    = emailInput.value.trim();
  const password = passInput.value;
  const errorEl  = document.getElementById('loginError');

  clearSignInErrors();

  // Client validation
  let hasError = false;
  if (!email) { showFieldError('emailError', 'Email is required.'); hasError = true; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('emailError', 'Enter a valid email.'); hasError = true; }
  if (!password) { showFieldError('passwordError', 'Password is required.'); hasError = true; }

  if (hasError) { setMascotState('error'); return; }

  setSignInLoading(true);

  try {
    const res  = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role: selectedRole }),
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.detail || 'Invalid email or password.');
    }

    // Store session
    localStorage.setItem('sa_token', data.token);
    localStorage.setItem('sa_user',  JSON.stringify({ name: data.name, role: data.role, email }));

    // Mascot celebrate
    setMascotState('happy');

    // Redirect after short delay
    setTimeout(() => { window.location.href = '/home'; }, 800);

  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
    setMascotState('error');
    setTimeout(() => setMascotState(null), 1500);
  } finally {
    setSignInLoading(false);
  }
});

// ── REGISTER FORM SUBMIT ──────────────────────────────────────
registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  const name     = nameInput.value.trim();
  const email    = regEmailInput.value.trim();
  const password = regPassInput.value;
  const role     = document.querySelector('input[name="registerRole"]:checked').value;
  const errorEl  = document.getElementById('registerError');

  clearRegisterErrors();

  // Client validation
  let hasError = false;
  if (!name) { showFieldError('nameError', 'Name is required.'); hasError = true; }
  else if (name.length < 2) { showFieldError('nameError', 'Name must be at least 2 characters.'); hasError = true; }
  
  if (!email) { showFieldError('regEmailError', 'Email is required.'); hasError = true; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('regEmailError', 'Enter a valid email.'); hasError = true; }
  
  if (!password) { showFieldError('regPasswordError', 'Password is required.'); hasError = true; }
  else if (password.length < 6) { showFieldError('regPasswordError', 'Password must be at least 6 characters.'); hasError = true; }

  if (hasError) { setMascotState('error'); return; }

  setRegisterLoading(true);

  try {
    const res = await fetch(`${API}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, role }),
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.detail || data.message || 'Registration failed.');
    }

    // Success message
    errorEl.style.display = 'block';
    errorEl.className = 'register-success';
    errorEl.textContent = '✅ Account created! Redirecting to login...';
    
    setMascotState('happy');

    // Switch to signin mode and pre-fill email
    setTimeout(() => {
      emailInput.value = email;
      passInput.value = '';
      switchMode('signin');
      errorEl.style.display = 'none';
      errorEl.className = 'register-error';
    }, 1500);

  } catch (err) {
    errorEl.textContent = '❌ ' + err.message;
    errorEl.style.display = 'block';
    setMascotState('error');
    setTimeout(() => setMascotState(null), 1500);
  } finally {
    setRegisterLoading(false);
  }
});

// ── HELPERS ───────────────────────────────────────────────────
function setSignInLoading(on) {
  const btn     = document.getElementById('loginBtn');
  const text    = btn.querySelector('.btn-text');
  const loading = btn.querySelector('.btn-loading');
  btn.disabled          = on;
  text.style.display    = on ? 'none'  : 'block';
  loading.style.display = on ? 'flex'  : 'none';
}

function setRegisterLoading(on) {
  const btn     = document.getElementById('registerBtn');
  const text    = btn.querySelector('.btn-text');
  const loading = btn.querySelector('.btn-loading');
  btn.disabled          = on;
  text.style.display    = on ? 'none'  : 'block';
  loading.style.display = on ? 'flex'  : 'none';
}

function showFieldError(id, msg) {
  document.getElementById(id).textContent = msg;
}

function clearSignInErrors() {
  document.getElementById('emailError').textContent    = '';
  document.getElementById('passwordError').textContent = '';
  document.getElementById('loginError').style.display  = 'none';
  document.getElementById('loginError').textContent    = '';
}

function clearRegisterErrors() {
  document.getElementById('nameError').textContent     = '';
  document.getElementById('regEmailError').textContent = '';
  document.getElementById('regPasswordError').textContent = '';
  document.getElementById('registerError').style.display  = 'none';
  document.getElementById('registerError').textContent    = '';
}
