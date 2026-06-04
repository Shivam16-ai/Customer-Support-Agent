// ── API ──────────────────────────────────────────────────────────────
const API_BASE_URL = 'http://127.0.0.1:8000';

// ── SESSION ID (for fraud behavioral tracking) ──────────────────────
if (!sessionStorage.getItem('fraud_session_id')) {
  sessionStorage.setItem('fraud_session_id', 'sess_' + Math.random().toString(36).substr(2, 12) + '_' + Date.now());
}
const SESSION_ID = sessionStorage.getItem('fraud_session_id');

let currentTicketId = null;  // Track latest classified ticket for feedback

// ── PARTICLES ────────────────────────────────────────────────────────
(function spawnParticles() {
  let container = document.getElementById('particles');
  if (container) {
    if (container.parentElement !== document.body) {
      document.body.appendChild(container);
    }
    container.innerHTML = '';
  } else {
    container = document.createElement('div');
    container.id = 'particles';
    container.classList.add('particles');
    document.body.appendChild(container);
  }
  for (let i = 0; i < 80; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    const height = Math.random() * 20 + 10;
    p.style.cssText = `
      width: 1.5px; height: ${height}px;
      left: ${Math.random() * 100}%;
      animation-duration: ${Math.random() * 1.5 + 0.8}s;
      animation-delay: ${Math.random() * 2}s;
      opacity: ${Math.random() * 0.4 + 0.2};
    `;
    container.appendChild(p);
  }
})();

// ── NAVBAR SCROLL ─────────────────────────────────────────────────────
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 40);
  highlightActiveLink();
});

// ── MOBILE HAMBURGER TOGGLE ──────────────────────────────────
const navToggle = document.getElementById('navToggle');
const navLinks  = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
    // Animate hamburger → X
    const bars = navToggle.querySelectorAll('span');
    if (isOpen) {
      bars[0].style.transform = 'translateY(7px) rotate(45deg)';
      bars[1].style.opacity   = '0';
      bars[2].style.transform = 'translateY(-7px) rotate(-45deg)';
    } else {
      bars[0].style.transform = '';
      bars[1].style.opacity   = '';
      bars[2].style.transform = '';
    }
  });

  // Close menu when a link is clicked
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.querySelectorAll('span').forEach(b => {
        b.style.transform = '';
        b.style.opacity   = '';
      });
    });
  });
}

// ── SCROLL SPY (active link) ──────────────────────────────────
const sectionIds = ['hero', 'how-it-works', 'classify-section', 'metrics-section', 'join-section'];
const linkMap    = {
  'hero':             null,
  'how-it-works':     '#how-it-works',
  'classify-section': '#classify-section',
  'metrics-section':  '#metrics-section',
  'join-section':     '#join-section',
};

function highlightActiveLink() {
  let current = '';
  sectionIds.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 100) current = id;
  });
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === linkMap[current]);
  });
}
highlightActiveLink();

// ── ANIMATED COUNTERS ─────────────────────────────────────────────────
function animateCounters() {
  document.querySelectorAll('.stat-num').forEach(el => {
    const target = +el.dataset.target;
    let current = 0;
    const step = target / 60;
    const interval = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current);
      if (current >= target) clearInterval(interval);
    }, 18);
  });
}
// Trigger when hero enters view
const heroObserver = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting) { animateCounters(); heroObserver.disconnect(); }
}, { threshold: 0.4 });
const heroEl = document.getElementById('hero');
if (heroEl) heroObserver.observe(heroEl);

// ── SCROLL REVEAL ─────────────────────────────────────────────────────
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.12 });
document.querySelectorAll('.step-card, .metric-card, .glass-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.55s ease, transform 0.55s ease';
  revealObserver.observe(el);
});
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.step-card, .metric-card, .glass-card').forEach(el => {
    // Already handled via observer
  });
});
// Add visible class via observer
const visibleStyle = document.createElement('style');
visibleStyle.textContent = `.visible { opacity: 1 !important; transform: translateY(0) !important; }`;
document.head.appendChild(visibleStyle);

// ── EXAMPLE CHIPS ─────────────────────────────────────────────────────
document.querySelectorAll('.example-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.getElementById('ticketText').value = chip.dataset.text;
    updateCharCount();
  });
});

// ── CHARACTER COUNTER ─────────────────────────────────────────────────
const ticketText = document.getElementById('ticketText');
const charCount  = document.getElementById('charCount');

function updateCharCount() {
  if (!ticketText || !charCount) return;
  const n = ticketText.value.length;
  charCount.textContent = n;
  charCount.style.color = n > 950 ? '#ff6b6b' : n > 850 ? '#ffd93d' : '#8892b0';
}
if (ticketText) {
  ticketText.addEventListener('input', () => {
    updateCharCount();
    scheduleAnalyze();
  });
}

// ── LIVE EMOTION + WRITING TIPS ───────────────────────────────────────
let analyzeTimer = null;

function scheduleAnalyze() {
  clearTimeout(analyzeTimer);
  const text = ticketText.value.trim();
  if (text.length < 8) {
    document.getElementById('emotionStrip').style.display = 'none';
    document.getElementById('aiAssistantPanel').style.display = 'none';
    return;
  }
  analyzeTimer = setTimeout(() => runAnalyze(text, '', ''), 600);
}

async function runAnalyze(text, category, priority) {
  try {
    const res = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, category, priority })
    });
    if (!res.ok) return;
    const data = await res.json();
    renderEmotion(data.emotion);
    renderTips(data.writing_tips);
    if (data.agent_suggestions && data.agent_suggestions.length) {
      renderAgentSuggestions(data.agent_suggestions);
    }
    document.getElementById('aiAssistantPanel').style.display = 'grid';
  } catch { /* silent fail for live calls */ }
}

function renderEmotion(emotion) {
  // Strip (compact, inside input card)
  const strip = document.getElementById('emotionStrip');
  strip.style.display = 'flex';
  document.getElementById('emotionDot').style.background  = emotion.color;
  document.getElementById('emotionLabel').textContent      = emotion.label;
  document.getElementById('emotionEmoji').textContent      = emotion.emoji;

  // Big card in assistant panel
  const bigEmoji = document.getElementById('emotionBigEmoji');
  bigEmoji.textContent = emotion.emoji;
  bigEmoji.style.animation = 'none';
  requestAnimationFrame(() => { bigEmoji.style.animation = 'emotionBounce 0.5s ease'; });

  const nameEl = document.getElementById('emotionName');
  nameEl.textContent  = emotion.label;
  nameEl.style.color  = emotion.color;
  document.getElementById('emotionAdvice').textContent = emotion.agent_advice;
}

function renderTips(tips) {
  const list = document.getElementById('tipsList');
  list.innerHTML = tips.map((t, i) =>
    `<li style="animation-delay:${i * 0.08}s">${t}</li>`
  ).join('');
}

function renderAgentSuggestions(suggestions) {
  const block = document.getElementById('agentBlock');
  const list  = document.getElementById('agentList');
  list.innerHTML = suggestions.map((s, i) =>
    `<li style="animation-delay:${i * 0.08}s">${s}</li>`
  ).join('');
  block.style.display = 'block';
}

// ── FORM SUBMIT ───────────────────────────────────────────────────────
const ticketForm = document.getElementById('ticketForm');
if (ticketForm) {
  ticketForm.addEventListener('submit', async e => {
    e.preventDefault();
    const text = ticketText.value.trim();
    if (text.length < 5)    { showError('Please enter at least 5 characters.'); return; }
    if (text.length > 1000) { showError('Text must not exceed 1000 characters.'); return; }
    await classifyTicket(text);
  });
}

async function classifyTicket(text) {
  try {
    setLoading(true);
    hideError();
    hidePanels();

    const res = await fetch(`${API_BASE_URL}/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, session_id: SESSION_ID })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Classification failed');
    }
    const data = await res.json();
    currentTicketId = data.ticket_id;
    displayResult(data);
    renderLearningUI(data);
    // Render fraud analysis if present
    if (data.fraud_analysis) {
      renderFraudAnalysis(data.fraud_analysis);
    }
    // Fetch analysis with full context (emotion + agent suggestions)
    await runAnalyze(ticketText.value.trim(), data.category, data.priority);
    await fetchMetrics();
  } catch (err) {
    showError(`Error: ${err.message}`);
    showPlaceholder();
  } finally {
    setLoading(false);
  }
}

// ── DISPLAY RESULT ────────────────────────────────────────────────────
function displayResult(r) {
  document.getElementById('category').textContent = r.category;
  document.getElementById('team').textContent     = r.assigned_team;

  const priEl = document.getElementById('priority');
  priEl.textContent = r.priority;
  const priorityColors = { High: '#ff6b6b', Medium: '#ffd93d', Low: '#6bcb77' };
  priEl.style.color = priorityColors[r.priority] || '#fff';

  const catPct = Math.round(r.confidence.category * 100);
  const priPct = Math.round(r.confidence.priority * 100);

  setTimeout(() => {
    document.getElementById('catConfidence').style.width = `${catPct}%`;
    document.getElementById('priConfidence').style.width = `${priPct}%`;
  }, 100);
  document.getElementById('catConfidenceText').textContent = `${catPct}%`;
  document.getElementById('priConfidenceText').textContent = `${priPct}%`;
  document.getElementById('latency').textContent = r.latency_ms;

  const resultSection = document.getElementById('resultSection');
  document.getElementById('placeholderPanel').style.display = 'none';
  resultSection.style.display = 'block';
  resultSection.style.animation = 'fadeIn 0.5s ease';
}

// ── METRICS ───────────────────────────────────────────────────────────
async function fetchMetrics() {
  try {
    const res = await fetch(`${API_BASE_URL}/metrics`);
    if (!res.ok) throw new Error('Metrics error');
    const m = await res.json();
    document.getElementById('ticketsProcessed').textContent = m.tickets_processed ?? '—';
    document.getElementById('avgLatency').textContent = m.avg_latency_ms != null ? `${m.avg_latency_ms}` : '—';
  } catch {
    document.getElementById('ticketsProcessed').textContent = '—';
    document.getElementById('avgLatency').textContent = '—';
  }
}
const refreshMetricsBtn = document.getElementById('refreshMetrics');
if (refreshMetricsBtn) {
  refreshMetricsBtn.addEventListener('click', fetchMetrics);
  fetchMetrics();
}

// ── HELPERS ───────────────────────────────────────────────────────────
function setLoading(on) {
  const btn    = document.getElementById('submitBtn');
  const text   = btn.querySelector('.btn-text');
  const loading = btn.querySelector('.btn-loading');
  btn.disabled = on;
  text.style.display    = on ? 'none'  : 'flex';
  loading.style.display = on ? 'flex'  : 'none';
}

function showError(msg) {
  const el = document.getElementById('errorMessage');
  el.textContent = msg;
  el.style.display = 'block';
}
function hideError() {
  document.getElementById('errorMessage').style.display = 'none';
}
function hidePanels() {
  document.getElementById('resultSection').style.display = 'none';
  document.getElementById('fraudPanel').style.display = 'none';
  document.getElementById('agentFeedbackSection').style.display = 'none';
}
function showPlaceholder() {
  document.getElementById('placeholderPanel').style.display = 'flex';
}

// ── LEARNING UI RENDERING ───────────────────────────────────────────

const CONFIDENCE_COLORS = {
  High:   { color: '#2ed573', bg: 'rgba(46,213,115,0.15)', border: 'rgba(46,213,115,0.4)', glow: 'rgba(46,213,115,0.3)' },
  Medium: { color: '#ffa502', bg: 'rgba(255,165,2,0.15)',  border: 'rgba(255,165,2,0.4)',  glow: 'rgba(255,165,2,0.3)' },
  Low:    { color: '#ff4757', bg: 'rgba(255,71,87,0.15)',  border: 'rgba(255,71,87,0.4)',  glow: 'rgba(255,71,87,0.3)' },
};

function renderLearningUI(data) {
  // Confidence badge
  const badge = document.getElementById('confidenceBadge');
  if (data.confidence_level && badge) {
    const cc = CONFIDENCE_COLORS[data.confidence_level] || CONFIDENCE_COLORS.Medium;
    badge.textContent = data.confidence_level;
    badge.style.display = 'inline-flex';
    badge.style.background = cc.bg;
    badge.style.color = cc.color;
    badge.style.borderColor = cc.border;
    badge.style.boxShadow = `0 0 12px ${cc.glow}`;
  }

  // Manual review warning
  const reviewBanner = document.getElementById('manualReviewBanner');
  if (data.requires_manual_review) {
    reviewBanner.style.display = 'flex';
  } else {
    reviewBanner.style.display = 'none';
  }

  // Learning status + trend alert
  const learningRow = document.getElementById('learningRow');
  const learningChip = document.getElementById('learningChip');
  const trendChip = document.getElementById('trendChip');
  learningRow.style.display = 'flex';

  if (data.learning_status === 'New Pattern Detected') {
    learningChip.textContent = '✨ New Pattern Detected';
    learningChip.classList.add('learning-new-pattern');
  } else {
    learningChip.textContent = '🧠 Learned';
    learningChip.classList.remove('learning-new-pattern');
  }

  if (data.trend_alert) {
    trendChip.style.display = 'inline-flex';
    trendChip.textContent = `📈 ${data.trend_alert.description || 'Trend Alert'}`;
  } else {
    trendChip.style.display = 'none';
  }

  // Show agent feedback section
  const fbSection = document.getElementById('agentFeedbackSection');
  const fbButtons = document.getElementById('feedbackButtons');
  const fbSuccess = document.getElementById('feedbackSuccess');
  const corrForm = document.getElementById('correctionForm');
  if (currentTicketId) {
    fbSection.style.display = 'block';
    fbButtons.style.display = 'flex';
    fbSuccess.style.display = 'none';
    corrForm.style.display = 'none';
  }
}

// ── AGENT FEEDBACK ───────────────────────────────────────────────

async function sendFeedback(action, corrections = {}) {
  if (!currentTicketId) return;
  try {
    const body = { ticket_id: currentTicketId, action, ...corrections };
    const res = await fetch(`${API_BASE_URL}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Feedback failed');

    // Show success
    document.getElementById('feedbackButtons').style.display = 'none';
    document.getElementById('correctionForm').style.display = 'none';
    document.getElementById('feedbackSuccess').style.display = 'flex';
  } catch (err) {
    showError(`Feedback error: ${err.message}`);
  }
}

// Event listeners for feedback buttons
document.getElementById('fbApprove')?.addEventListener('click', () => sendFeedback('approve'));
document.getElementById('fbReject')?.addEventListener('click', () => sendFeedback('reject'));
document.getElementById('fbCorrect')?.addEventListener('click', () => {
  document.getElementById('correctionForm').style.display = 'block';
});
document.getElementById('submitCorrection')?.addEventListener('click', () => {
  const corrections = {};
  const cat = document.getElementById('correctCategory').value;
  const pri = document.getElementById('correctPriority').value;
  if (cat) corrections.corrected_category = cat;
  if (pri) corrections.corrected_priority = pri;
  sendFeedback('correct', corrections);
});

// ── FRAUD ANALYSIS RENDERING ──────────────────────────────────────────

const PATTERN_ICONS = {
  abusive_language:           '🤬',
  mild_toxicity:              '😠',
  threatening_language:       '⚠️',
  duplicate_ticket:           '🔁',
  excessive_submissions:      '🚫',
  high_submission_rate:       '📈',
  identical_repeat_submission:'♻️',
  extremely_short_message:    '📝',
  very_short_message:         '📋',
  fake_order_id:              '🆔',
  repeated_refund_requests:   '💸',
  bot_like_pattern:           '🤖',
  urgency_manipulation:       '⏰',
  scam_indicators:            '🎣',
  spam_content:               '📧',
};

const PATTERN_LABELS = {
  abusive_language:           'Abusive Language',
  mild_toxicity:              'Mild Toxicity',
  threatening_language:       'Threatening Language',
  duplicate_ticket:           'Duplicate Ticket',
  excessive_submissions:      'Excessive Submissions',
  high_submission_rate:       'High Submission Rate',
  identical_repeat_submission:'Identical Repeat',
  extremely_short_message:    'Extremely Short Message',
  very_short_message:         'Very Short Message',
  fake_order_id:              'Fake Order ID',
  repeated_refund_requests:   'Repeated Refund Requests',
  bot_like_pattern:           'Bot-Like Pattern',
  urgency_manipulation:       'Urgency Manipulation',
  scam_indicators:            'Scam Indicators',
  spam_content:               'Spam Content',
};

const STATUS_CONFIG = {
  Genuine:    { color: '#2ed573', bg: 'rgba(46,213,115,0.15)', border: 'rgba(46,213,115,0.4)', icon: '✅', glow: 'rgba(46,213,115,0.3)' },
  Suspicious: { color: '#ffa502', bg: 'rgba(255,165,2,0.15)',  border: 'rgba(255,165,2,0.4)',  icon: '⚠️', glow: 'rgba(255,165,2,0.3)' },
  Fraudulent: { color: '#ff4757', bg: 'rgba(255,71,87,0.15)',  border: 'rgba(255,71,87,0.4)',  icon: '🚨', glow: 'rgba(255,71,87,0.3)' },
  Spam:       { color: '#a4b0be', bg: 'rgba(164,176,190,0.15)',border: 'rgba(164,176,190,0.4)',icon: '📧', glow: 'rgba(164,176,190,0.3)' },
};

function renderFraudAnalysis(fraud) {
  const panel = document.getElementById('fraudPanel');
  panel.style.display = 'block';
  panel.style.animation = 'fadeUp 0.5s ease both';

  // Status badge
  const badge = document.getElementById('fraudStatusBadge');
  const config = STATUS_CONFIG[fraud.ticket_status] || STATUS_CONFIG.Genuine;
  badge.textContent = fraud.ticket_status;
  badge.style.background = config.bg;
  badge.style.color = config.color;
  badge.style.borderColor = config.border;
  badge.style.boxShadow = `0 0 12px ${config.glow}`;

  // Animate fraud score gauge
  animateGauge(fraud.fraud_score, config.color);

  // Toxicity bar
  const toxBar = document.getElementById('toxicityBar');
  const toxText = document.getElementById('toxicityLevelText');
  const toxPct = fraud.toxicity_level === 'High' ? 100 : fraud.toxicity_level === 'Medium' ? 55 : 15;
  const toxColor = fraud.toxicity_level === 'High' ? '#ff4757' : fraud.toxicity_level === 'Medium' ? '#ffa502' : '#2ed573';
  setTimeout(() => {
    toxBar.style.width = `${toxPct}%`;
    toxBar.style.background = `linear-gradient(90deg, ${toxColor}, ${toxColor}aa)`;
  }, 200);
  toxText.textContent = fraud.toxicity_level;
  toxText.style.color = toxColor;

  // Duplicate status
  const dupEl = document.getElementById('duplicateStatus');
  if (fraud.duplicate_ticket) {
    dupEl.textContent = '⚠️ Duplicate detected!';
    dupEl.style.color = '#ff6b6b';
  } else {
    dupEl.textContent = '✓ No duplicates found';
    dupEl.style.color = '#2ed573';
  }

  // Submission count
  const subCount = fraud.details?.behavioral?.submission_count_last_hour ?? 0;
  document.getElementById('submissionCount').textContent = `${subCount + 1} this hour`;

  // Detected patterns
  const patternsBlock = document.getElementById('fraudPatternsBlock');
  const patternsList = document.getElementById('fraudPatternsList');
  if (fraud.detected_patterns && fraud.detected_patterns.length > 0) {
    patternsBlock.style.display = 'block';
    patternsList.innerHTML = fraud.detected_patterns.map((p, i) =>
      `<span class="fraud-pattern-tag" style="animation-delay:${i * 0.08}s">
        <span class="pattern-icon">${PATTERN_ICONS[p] || '⚠️'}</span>
        ${PATTERN_LABELS[p] || p.replace(/_/g, ' ')}
      </span>`
    ).join('');
  } else {
    patternsBlock.style.display = 'none';
  }

  // Recommended action
  const actionIcon = document.getElementById('fraudActionIcon');
  const actionText = document.getElementById('fraudActionText');
  actionIcon.textContent = config.icon;
  actionText.textContent = fraud.recommended_action;

  const actionBlock = document.getElementById('fraudActionBlock');
  actionBlock.className = `fraud-action-block fraud-action-${fraud.ticket_status.toLowerCase()}`;
}

function animateGauge(score, color) {
  const gaugeFill = document.getElementById('gaugeFill');
  const scoreEl = document.getElementById('gaugeScore');
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;

  gaugeFill.style.stroke = color;
  gaugeFill.style.strokeDasharray = circumference;
  gaugeFill.style.strokeDashoffset = circumference;

  // Animate after a small delay
  setTimeout(() => {
    gaugeFill.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)';
    gaugeFill.style.strokeDashoffset = offset;
  }, 100);

  // Animate score number
  let current = 0;
  const step = score / 50;
  const interval = setInterval(() => {
    current = Math.min(current + step, score);
    scoreEl.textContent = Math.round(current);
    if (current >= score) clearInterval(interval);
  }, 25);
}

// ── APPLICATION MODAL ─────────────────────────────────────────────────
const applyModal    = document.getElementById('applyModal');
const openApplyBtn  = document.getElementById('openApplyModal');
const closeApplyBtn = document.getElementById('closeApplyModal');
const closeSuccBtn  = document.getElementById('closeSuccessBtn');
const applyForm     = document.getElementById('applyForm');
const coverTextarea = document.getElementById('applyCover');

function openModal() {
  applyModal.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Reset to form view in case success was shown before
  document.getElementById('modalSuccess').style.display = 'none';
  applyForm.style.display = 'flex';
}

function closeModal() {
  applyModal.classList.remove('open');
  document.body.style.overflow = '';
}

if (openApplyBtn) openApplyBtn.addEventListener('click', openModal);
if (closeApplyBtn) closeApplyBtn.addEventListener('click', closeModal);
if (closeSuccBtn) closeSuccBtn.addEventListener('click', closeModal);

// Close on backdrop click
if (applyModal) {
  applyModal.addEventListener('click', (e) => {
    if (e.target === applyModal) closeModal();
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && applyModal.classList.contains('open')) closeModal();
  });
}

// Cover letter character counter
if (coverTextarea) {
  coverTextarea.addEventListener('input', () => {
    const n = coverTextarea.value.length;
    document.getElementById('coverCount').textContent = n;
  });
}

// Form submission
if (applyForm) {
  applyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('applyFormError');
    errorEl.style.display = 'none';

    // Collect values
    const name         = document.getElementById('applyName').value.trim();
    const email        = document.getElementById('applyEmail').value.trim();
    const phone        = document.getElementById('applyPhone').value.trim();
    const role         = document.getElementById('applyRole').value;
    const experience   = document.getElementById('applyExp').value;
    const portfolio    = document.getElementById('applyPortfolio').value.trim();
    const cover_letter = coverTextarea.value.trim();
    const availRadio   = document.querySelector('input[name="availability"]:checked');

    // Validation
    if (!name)          return showFormError('Please enter your full name.');
    if (!email || !email.includes('@')) return showFormError('Please enter a valid email address.');
    if (!role)          return showFormError('Please select a role.');
    if (!experience)    return showFormError('Please select your experience level.');
    if (cover_letter.length < 20) return showFormError('Cover letter must be at least 20 characters.');
    if (!availRadio)    return showFormError('Please select your availability.');

    const availability = availRadio.value;

    // Submit
    const btn = document.getElementById('applySubmitBtn');
    setApplyLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, role, experience, portfolio, cover_letter, availability })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Submission failed');

      // Show success
      applyForm.style.display = 'none';
      document.getElementById('modalSuccess').style.display = 'block';
      applyForm.reset();
      document.getElementById('coverCount').textContent = '0';

    } catch (err) {
      showFormError(`Error: ${err.message}`);
    } finally {
      setApplyLoading(false);
    }
  });
}

function showFormError(msg) {
  const el = document.getElementById('applyFormError');
  el.textContent = msg;
  el.style.display = 'block';
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setApplyLoading(on) {
  const btn     = document.getElementById('applySubmitBtn');
  const text    = btn.querySelector('.btn-text');
  const loading = btn.querySelector('.btn-loading');
  btn.disabled          = on;
  text.style.display    = on ? 'none' : 'flex';
  loading.style.display = on ? 'flex' : 'none';
}