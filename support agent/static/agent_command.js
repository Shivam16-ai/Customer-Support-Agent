/* ═══════════════════════════════════════════════════════════
   AGENT COMMAND CENTER — JavaScript
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ── State ──
let cycleCount = 0;
let latestAgents = [];
let eventLog = [];
let refreshTimer = null;

// ── Agent definitions (idle state defaults) ──
const AGENT_DEFAULTS = [
  { dept: 'HR Agent',                 emoji: '👨‍💼', color: 'var(--accent-blue)' },
  { dept: 'Finance Agent',            emoji: '💰', color: 'var(--accent-gold)' },
  { dept: 'Developer Agent',          emoji: '🛠️', color: 'var(--accent-cyan)' },
  { dept: 'Marketing Agent',          emoji: '📈', color: 'var(--accent-purple)' },
  { dept: 'Operations Agent',         emoji: '⚙️', color: 'var(--accent-blue)' },
  { dept: 'Customer Support Agent',   emoji: '🎧', color: 'var(--accent-green)' },
  { dept: 'Security & Fraud Agent',   emoji: '🕵️', color: 'var(--accent-red)' },
  { dept: 'AI Learning Agent',        emoji: '🧠', color: 'var(--accent-purple)' },
];

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  renderIdleCards();
  drawBgCanvas();
  loadEventHistory();
  // Auto-refresh events every 10s
  refreshTimer = setInterval(loadEventHistory, 10000);
});

// ══════════════════════════════════════════════
// BACKGROUND CANVAS
// ══════════════════════════════════════════════
function drawBgCanvas() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth;
  let H = canvas.height = window.innerHeight;

  const NODES = 40;
  const nodes = Array.from({ length: NODES }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
    r: 1.5 + Math.random() * 2,
  }));

  window.addEventListener('resize', () => {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  });

  function frame() {
    ctx.clearRect(0, 0, W, H);
    nodes.forEach(n => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(99,102,241,0.6)';
      ctx.fill();
    });
    for (let i = 0; i < NODES; i++) {
      for (let j = i + 1; j < NODES; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(99,102,241,${0.3 * (1 - dist / 150)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ══════════════════════════════════════════════
// IDLE CARDS
// ══════════════════════════════════════════════
function renderIdleCards() {
  const grid = document.getElementById('agents-grid');
  grid.innerHTML = AGENT_DEFAULTS.map(a => `
    <div class="agent-card idle" id="card-${slugify(a.dept)}" style="--card-accent:${a.color}">
      <div class="agent-card-header">
        <div class="agent-icon-wrap">
          <div class="agent-emoji">${a.emoji}</div>
          <div>
            <div class="agent-name">${a.dept}</div>
            <div class="agent-dept">Awaiting CEO command…</div>
          </div>
        </div>
        <span class="priority-badge low">
          <span class="priority-dot"></span>Idle
        </span>
      </div>
      <div class="agent-response">Standing by. Run CEO Analysis to activate this agent.</div>
    </div>
  `).join('');
}

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

// ══════════════════════════════════════════════
// CEO CYCLE
// ══════════════════════════════════════════════
async function runCEOCycle() {
  const btn = document.getElementById('btn-run');
  const btnIcon = document.getElementById('btn-icon');
  const btnText = document.getElementById('btn-text');
  const avatar = document.getElementById('ceo-avatar');
  const statusText = document.getElementById('ceo-status-text');
  const cursor = document.getElementById('typing-cursor');

  // Disable button, show spinner
  btn.disabled = true;
  btnIcon.textContent = '⏳';
  btnIcon.classList.add('spin');
  btnText.textContent = 'Analyzing…';
  avatar.classList.add('active');
  statusText.textContent = 'Analyzing business operations…';
  cursor.style.display = 'inline-block';

  // Animate all cards as "In Progress"
  AGENT_DEFAULTS.forEach(a => {
    const card = document.getElementById('card-' + slugify(a.dept));
    if (card) {
      card.classList.remove('idle', 'priority-high', 'priority-medium', 'priority-low', 'animating');
      card.innerHTML = `
        <div class="agent-card-header">
          <div class="agent-icon-wrap">
            <div class="agent-emoji">${a.emoji}</div>
            <div>
              <div class="agent-name">${a.dept}</div>
              <div class="agent-dept">Processing CEO command…</div>
            </div>
          </div>
          <span class="priority-badge medium"><span class="priority-dot"></span>In Progress</span>
        </div>
        <div class="agent-response" style="font-style:italic;color:var(--text-muted)">⚙️ Executing responsibilities…</div>
      `;
    }
  });

  try {
    const res = await fetch('/ceo/run-cycle', { method: 'POST' });
    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    const data = await res.json();

    cycleCount++;
    latestAgents = data.agents || [];

    // Update CEO panel
    animateSummary(data.ceo_summary || '');
    animateHealthGauge(data.health_score || 75);
    document.getElementById('kpi-high').textContent = data.high_priority_count ?? '—';
    document.getElementById('kpi-med').textContent = data.medium_priority_count ?? '—';
    document.getElementById('kpi-low').textContent = data.low_priority_count ?? '—';
    document.getElementById('kpi-cycles').textContent = cycleCount;
    document.getElementById('kpi-time').textContent = new Date().toLocaleTimeString();
    document.getElementById('cycle-info').textContent =
      `Last cycle: ${new Date().toLocaleString()} — Health: ${data.health_score}/100 — Agents: ${latestAgents.length}`;

    // Render agent cards with staggered animation
    renderAgentCards(latestAgents);
    renderDirectives(latestAgents);
    addEventsToStream(latestAgents);

    statusText.textContent = `Cycle #${cycleCount} complete — Health: ${data.health_score}/100`;
    showToast('✅ CEO cycle complete! All agents reported.', 'success');

  } catch (err) {
    console.error(err);
    statusText.textContent = 'Analysis failed — check server connection';
    showToast('❌ CEO cycle failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btnIcon.textContent = '⚡';
    btnIcon.classList.remove('spin');
    btnText.textContent = 'Run CEO Analysis';
    avatar.classList.remove('active');
    cursor.style.display = 'none';
    document.getElementById('ceo-summary').querySelector('.typing-cursor')?.remove();
  }
}

// ══════════════════════════════════════════════
// RENDER AGENT CARDS
// ══════════════════════════════════════════════
function renderAgentCards(agents) {
  agents.forEach((agent, idx) => {
    setTimeout(() => {
      const id = 'card-' + slugify(agent.assigned_department);
      const card = document.getElementById(id);
      if (!card) return;

      const p = (agent.task_priority || 'Low').toLowerCase();
      card.className = `agent-card priority-${p} animating`;

      card.innerHTML = `
        <div class="agent-card-header">
          <div class="agent-icon-wrap">
            <div class="agent-emoji">${agent.agent_emoji || '🤖'}</div>
            <div>
              <div class="agent-name">${agent.assigned_department}</div>
              <div class="agent-dept">Status: ${agent.status}</div>
            </div>
          </div>
          <span class="priority-badge ${p}">
            <span class="priority-dot"></span>${agent.task_priority}
          </span>
        </div>
        <div class="agent-command">💬 "${agent.ceo_command}"</div>
        <div class="agent-response">${agent.agent_response}</div>
        <div class="agent-impact">
          <strong>Business Impact:</strong> ${agent.business_impact}
          <span class="agent-action">▶ ${agent.recommended_next_action}</span>
        </div>
      `;

      // Remove animating class after animation
      setTimeout(() => card.classList.remove('animating'), 700);
    }, idx * 120);
  });
}

// ══════════════════════════════════════════════
// DIRECTIVES PANEL
// ══════════════════════════════════════════════
function renderDirectives(agents) {
  const panel = document.getElementById('directive-list');
  const highMed = agents.filter(a => a.task_priority === 'High' || a.task_priority === 'Medium');
  const list = highMed.length > 0 ? highMed : agents.slice(0, 4);

  panel.innerHTML = list.map(a => {
    const p = (a.task_priority || 'Low').toLowerCase();
    return `
      <div class="directive-item">
        <span class="priority-badge ${p}">
          <span class="priority-dot"></span>${a.task_priority}
        </span>
        <div>
          <div class="dept">${a.agent_emoji} ${a.assigned_department}</div>
          <div class="action">${a.recommended_next_action}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ══════════════════════════════════════════════
// EVENT STREAM
// ══════════════════════════════════════════════
function addEventsToStream(agents) {
  const container = document.getElementById('event-list');

  // Remove "empty" message if present
  const empty = container.querySelector('.event-empty');
  if (empty) empty.remove();

  // Prepend new events (newest first)
  const newItems = agents.map(a => buildEventItem(a)).reverse();
  newItems.forEach(item => container.insertBefore(item, container.firstChild));

  // Keep max 40 items
  while (container.children.length > 40) {
    container.removeChild(container.lastChild);
  }
}

function buildEventItem(agent) {
  const el = document.createElement('div');
  el.className = 'event-item';
  const p = (agent.task_priority || 'Low').toLowerCase();
  const time = new Date(agent.timestamp || Date.now()).toLocaleTimeString();
  el.innerHTML = `
    <div class="event-priority ${p}"></div>
    <span class="event-emoji">${agent.agent_emoji || '🤖'}</span>
    <div class="event-content">
      <div class="event-agent">${agent.assigned_department}</div>
      <div class="event-msg">${agent.agent_response}</div>
    </div>
    <div class="event-time">${time}</div>
  `;
  return el;
}

async function loadEventHistory() {
  try {
    const res = await fetch('/ceo/events?limit=20');
    if (!res.ok) return;
    const data = await res.json();
    const events = data.events || [];
    if (!events.length) return;

    const container = document.getElementById('event-list');
    // Only populate if empty (don't overwrite live additions)
    if (container.querySelector('.event-empty') && events.length > 0) {
      container.innerHTML = '';
      events.forEach(ev => {
        const el = document.createElement('div');
        el.className = 'event-item';
        const p = (ev.task_priority || 'Low').toLowerCase();
        const time = new Date(ev.event_at || Date.now()).toLocaleTimeString();
        el.innerHTML = `
          <div class="event-priority ${p}"></div>
          <span class="event-emoji">${ev.agent_emoji || '🤖'}</span>
          <div class="event-content">
            <div class="event-agent">${ev.agent_name || ''}</div>
            <div class="event-msg">${ev.agent_response || ''}</div>
          </div>
          <div class="event-time">${time}</div>
        `;
        container.appendChild(el);
      });
    }
  } catch (e) { /* silent */ }
}

// ══════════════════════════════════════════════
// ANIMATIONS
// ══════════════════════════════════════════════
function animateHealthGauge(score) {
  const fill = document.getElementById('gauge-fill');
  const val = document.getElementById('health-score-val');

  // Circumference of r=32 circle = 2πr ≈ 201
  const circumference = 201;
  const offset = circumference - (score / 100) * circumference;

  let color;
  if (score >= 75) color = 'var(--accent-green)';
  else if (score >= 50) color = 'var(--priority-medium)';
  else color = 'var(--priority-high)';

  fill.style.stroke = color;
  fill.style.strokeDashoffset = offset;

  // Animate number
  let current = parseInt(val.textContent) || 0;
  const step = (score - current) / 30;
  let frame = 0;
  const animate = () => {
    frame++;
    current += step;
    if ((step > 0 && current >= score) || (step < 0 && current <= score) || frame >= 30) {
      val.textContent = score;
      return;
    }
    val.textContent = Math.round(current);
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
}

function animateSummary(text) {
  const box = document.getElementById('ceo-summary');
  box.innerHTML = '<span class="typing-cursor" id="typing-cursor"></span>';
  let i = 0;
  const speed = Math.max(10, Math.min(30, 2000 / text.length));
  const timer = setInterval(() => {
    if (i >= text.length) { clearInterval(timer); return; }
    const cursor = box.querySelector('.typing-cursor');
    if (cursor) {
      cursor.insertAdjacentText('beforebegin', text[i]);
    }
    i++;
  }, speed);
}

// ══════════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════════
function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease-out forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
