// ── Learning Dashboard JS ─────────────────────────────────────────────
const API = 'http://127.0.0.1:8000';
let dashData = null;

// ── INIT ──────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
  setInterval(loadDashboard, 30000); // Auto-refresh every 30s
});

async function loadDashboard() {
  try {
    const [analyticsRes, pendingRes, alertsRes] = await Promise.all([
      fetch(`${API}/learning-analytics`),
      fetch(`${API}/pending-review`),
      fetch(`${API}/trend-alerts`),
    ]);

    dashData = await analyticsRes.json();
    const pending = await pendingRes.json();
    const alerts = await alertsRes.json();

    renderKPIs(dashData);
    renderCategoryChart(dashData.categories || {});
    renderConfidenceChart(dashData.confidence_distribution || {});
    renderFeedbackChart(dashData.feedback_breakdown || {});
    renderRetrainControl(dashData);
    renderReviewQueue(pending.tickets || []);
    renderAlerts(alerts.alerts || []);
    renderLearningLog(dashData.learning_logs || []);
    renderComplaints(dashData.top_complaints || []);
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

// ── KPI CARDS ─────────────────────────────────────────────────────────
function renderKPIs(d) {
  animateNumber('kpiTotalTickets', d.total_tickets || 0);
  animateNumber('kpiValidated', d.validated_tickets || 0);
  const avgConf = ((d.avg_category_confidence + d.avg_priority_confidence) / 2 * 100).toFixed(1);
  document.getElementById('kpiAvgConfidence').textContent = `${avgConf}%`;
  animateNumber('kpiRetrainCount', d.retrain_count || 0);
  document.getElementById('kpiModelVersion').textContent = `v${d.current_model_version || 1}`;
  const alertEl = document.getElementById('kpiActiveAlerts');
  alertEl.textContent = d.active_alerts || 0;
  if (d.active_alerts > 0) alertEl.parentElement.classList.add('kpi-has-alerts');
  else alertEl.parentElement.classList.remove('kpi-has-alerts');
}

function animateNumber(id, target) {
  const el = document.getElementById(id);
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 30));
  const interval = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(interval);
  }, 30);
}

// ── BAR CHART RENDERER ───────────────────────────────────────────────
function renderBarChart(containerId, data, colorFn) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const entries = Object.entries(data).filter(([k]) => k && k !== 'null');
  if (entries.length === 0) {
    container.innerHTML = '<p class="chart-empty">No data available yet.</p>';
    return;
  }

  const maxVal = Math.max(...entries.map(([, v]) => v), 1);

  container.innerHTML = entries.map(([label, val], i) => {
    const pct = (val / maxVal) * 100;
    const color = typeof colorFn === 'function' ? colorFn(label) : colorFn;
    return `
      <div class="bar-row" style="animation-delay:${i * 0.08}s">
        <span class="bar-label">${label}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:0%;background:${color};" data-width="${pct}%"></div>
        </div>
        <span class="bar-value">${val}</span>
      </div>`;
  }).join('');

  // Animate bars after render
  requestAnimationFrame(() => {
    container.querySelectorAll('.bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.width;
    });
  });
}

// ── CATEGORY CHART ───────────────────────────────────────────────────
const CATEGORY_COLORS = {
  Technical: '#74b9ff',
  Billing: '#a29bfe',
  Account: '#ffeaa7',
  Medical: '#55efc4',
  Sales: '#fd79a8',
  'Feature Request': '#00cec9',
};

function renderCategoryChart(cats) {
  renderBarChart('categoryChart', cats, label =>
    CATEGORY_COLORS[label] || `hsl(${(label.charCodeAt(0) * 37) % 360}, 70%, 65%)`
  );
}

// ── CONFIDENCE CHART ─────────────────────────────────────────────────
const CONF_COLORS = { High: '#2ed573', Medium: '#ffa502', Low: '#ff4757' };

function renderConfidenceChart(dist) {
  renderBarChart('confidenceChart', dist, label => CONF_COLORS[label] || '#a4b0be');
}

// ── FEEDBACK CHART ───────────────────────────────────────────────────
const FB_COLORS = {
  pending: '#a4b0be', approved: '#2ed573',
  corrected: '#74b9ff', reject: '#ff4757', rejected: '#ff4757',
};

function renderFeedbackChart(fb) {
  renderBarChart('feedbackChart', fb, label => FB_COLORS[label] || '#a4b0be');
}

// ── RETRAIN CONTROL ──────────────────────────────────────────────────
function renderRetrainControl(d) {
  const validated = d.validated_tickets || 0;
  const min = d.min_corrections_for_retrain || 20;
  const pct = Math.min((validated / min) * 100, 100);
  const btn = document.getElementById('retrainBtn');

  document.getElementById('retrainProgressText').textContent = `${validated} / ${min}`;
  document.getElementById('retrainProgressFill').style.width = `${pct}%`;

  if (validated >= min) {
    btn.disabled = false;
    btn.classList.add('retrain-ready');
  } else {
    btn.disabled = true;
    btn.classList.remove('retrain-ready');
  }
}

document.getElementById('retrainBtn')?.addEventListener('click', async () => {
  const btn = document.getElementById('retrainBtn');
  const textEl = btn.querySelector('.retrain-btn-text');
  const loadEl = btn.querySelector('.retrain-btn-loading');
  const resultEl = document.getElementById('retrainResult');

  btn.disabled = true;
  textEl.style.display = 'none';
  loadEl.style.display = 'inline';
  resultEl.style.display = 'none';

  try {
    const res = await fetch(`${API}/retrain`, { method: 'POST' });
    const data = await res.json();

    resultEl.style.display = 'block';
    if (data.success) {
      resultEl.className = 'retrain-result retrain-success';
      resultEl.innerHTML = `
        <strong>✅ Retrained to v${data.model_version}</strong><br>
        Accuracy: ${(data.accuracy_before * 100).toFixed(1)}% → ${(data.accuracy_after * 100).toFixed(1)}%<br>
        Cat: ${(data.category_accuracy * 100).toFixed(1)}% | Pri: ${(data.priority_accuracy * 100).toFixed(1)}%<br>
        Used ${data.tickets_used} training samples.`;
    } else {
      resultEl.className = 'retrain-result retrain-info';
      resultEl.innerHTML = `<strong>ℹ️ ${data.message}</strong>`;
    }
    await loadDashboard();
  } catch (err) {
    resultEl.style.display = 'block';
    resultEl.className = 'retrain-result retrain-error';
    resultEl.innerHTML = `<strong>❌ Error:</strong> ${err.message}`;
  } finally {
    textEl.style.display = 'inline';
    loadEl.style.display = 'none';
    btn.disabled = false;
  }
});

// ── PENDING REVIEW QUEUE ─────────────────────────────────────────────
function renderReviewQueue(tickets) {
  const container = document.getElementById('reviewQueue');
  const countEl = document.getElementById('queueCount');
  countEl.textContent = tickets.length;

  if (tickets.length === 0) {
    container.innerHTML = '<p class="queue-empty">✨ No tickets pending review — all caught up!</p>';
    return;
  }

  container.innerHTML = tickets.slice(0, 15).map((t, i) => `
    <div class="queue-item" style="animation-delay:${i * 0.05}s">
      <div class="queue-item-top">
        <span class="queue-id">#${t.id}</span>
        <span class="queue-conf queue-conf-${(t.confidence_level || 'Medium').toLowerCase()}">${t.confidence_level || '—'}</span>
        <span class="queue-cat">${t.category}</span>
        <span class="queue-pri queue-pri-${(t.priority || '').toLowerCase()}">${t.priority}</span>
      </div>
      <p class="queue-text">${escapeHtml(t.text?.substring(0, 120) || '')}…</p>
      <div class="queue-actions">
        <button class="q-btn q-approve" onclick="queueFeedback(${t.id}, 'approve', this)">✅ Approve</button>
        <button class="q-btn q-reject" onclick="queueFeedback(${t.id}, 'reject', this)">❌ Reject</button>
      </div>
    </div>
  `).join('');
}

async function queueFeedback(ticketId, action, btnEl) {
  try {
    btnEl.disabled = true;
    btnEl.textContent = '⏳';
    await fetch(`${API}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket_id: ticketId, action })
    });
    const item = btnEl.closest('.queue-item');
    item.style.opacity = '0';
    item.style.transform = 'translateX(30px)';
    setTimeout(() => {
      item.remove();
      const remaining = document.querySelectorAll('.queue-item').length;
      document.getElementById('queueCount').textContent = remaining;
      if (remaining === 0) {
        document.getElementById('reviewQueue').innerHTML = '<p class="queue-empty">✨ All caught up!</p>';
      }
    }, 300);
  } catch (err) {
    btnEl.textContent = '⚠️';
    console.error('Queue feedback error:', err);
  }
}

// ── TREND ALERTS ─────────────────────────────────────────────────────
function renderAlerts(alerts) {
  const container = document.getElementById('alertsList');
  const countEl = document.getElementById('alertCount');
  countEl.textContent = alerts.length;

  if (alerts.length === 0) {
    container.innerHTML = '<p class="alerts-empty">✅ No active trend alerts — system is stable.</p>';
    return;
  }

  container.innerHTML = alerts.map((a, i) => `
    <div class="alert-item alert-${a.severity || 'medium'}" style="animation-delay:${i * 0.06}s">
      <div class="alert-top">
        <span class="alert-severity-badge">${a.severity === 'high' ? '🔴' : '🟡'} ${a.severity?.toUpperCase() || 'MEDIUM'}</span>
        <span class="alert-time">${formatDate(a.detected_at)}</span>
      </div>
      <p class="alert-desc">${escapeHtml(a.description)}</p>
      <button class="q-btn q-approve" onclick="ackAlert(${a.id}, this)">✓ Acknowledge</button>
    </div>
  `).join('');
}

async function ackAlert(alertId, btnEl) {
  try {
    btnEl.disabled = true;
    await fetch(`${API}/trend-alerts/${alertId}/acknowledge`, { method: 'POST' });
    const item = btnEl.closest('.alert-item');
    item.style.opacity = '0';
    setTimeout(() => {
      item.remove();
      const remaining = document.querySelectorAll('.alert-item').length;
      document.getElementById('alertCount').textContent = remaining;
      document.getElementById('kpiActiveAlerts').textContent = remaining;
      if (remaining === 0) {
        document.getElementById('alertsList').innerHTML = '<p class="alerts-empty">✅ All alerts acknowledged.</p>';
      }
    }, 300);
  } catch (err) {
    console.error('Acknowledge error:', err);
  }
}

// ── LEARNING LOG ─────────────────────────────────────────────────────
function renderLearningLog(logs) {
  const container = document.getElementById('learningLog');
  if (!logs.length) {
    container.innerHTML = '<p class="log-empty">No retraining events yet. Collect validated feedback to enable retraining.</p>';
    return;
  }

  container.innerHTML = `
    <div class="log-table-wrap">
      <table class="log-table">
        <thead>
          <tr>
            <th>Version</th>
            <th>Date</th>
            <th>Samples</th>
            <th>Before</th>
            <th>After</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Trigger</th>
          </tr>
        </thead>
        <tbody>
          ${logs.map(l => `
            <tr>
              <td><span class="log-version">v${l.model_version}</span></td>
              <td>${formatDate(l.retrained_at)}</td>
              <td>${l.tickets_used}</td>
              <td>${(l.accuracy_before * 100).toFixed(1)}%</td>
              <td class="${l.accuracy_after > l.accuracy_before ? 'log-improved' : 'log-declined'}">
                ${(l.accuracy_after * 100).toFixed(1)}%
                ${l.accuracy_after > l.accuracy_before ? '↑' : l.accuracy_after < l.accuracy_before ? '↓' : '→'}
              </td>
              <td>${(l.category_accuracy * 100).toFixed(1)}%</td>
              <td>${(l.priority_accuracy * 100).toFixed(1)}%</td>
              <td>${l.triggered_by}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`;
}

// ── TOP COMPLAINTS ───────────────────────────────────────────────────
function renderComplaints(complaints) {
  const container = document.getElementById('complaintsList');
  if (!complaints.length) {
    container.innerHTML = '<p class="complaints-empty">No recurring complaint data available yet.</p>';
    return;
  }

  container.innerHTML = complaints.map((c, i) => `
    <div class="complaint-row" style="animation-delay:${i * 0.05}s">
      <span class="complaint-rank">#${i + 1}</span>
      <div class="complaint-info">
        <p class="complaint-text">${escapeHtml(c.text)}</p>
        <span class="complaint-cat">${c.category}</span>
      </div>
      <span class="complaint-count">${c.count}×</span>
    </div>
  `).join('');
}

// ── HELPERS ──────────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return dateStr; }
}

// ── NAV TOGGLE (reuse from main) ─────────────────────────────────────
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

// ── PARTICLES (lightweight copy) ─────────────────────────────────────
(function spawnParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    p.style.left  = `${Math.random() * 100}%`;
    p.style.top   = `${Math.random() * 100}%`;
    p.style.width = p.style.height = `${2 + Math.random() * 3}px`;
    p.style.animationDuration = `${8 + Math.random() * 12}s`;
    p.style.animationDelay   = `${Math.random() * 5}s`;
    container.appendChild(p);
  }
})();
