/**
 * NetWatch Frontend
 * Mateus Nascimento de Mello - 25101250
 */

const API = window.location.hostname === 'localhost'
  ? 'http://localhost:4000'
  : `http://${window.location.hostname}:4000`;

const serviceNames = {
  web: 'Web Server',
  database: 'Banco de Dados',
  dns: 'DNS',
  smtp: 'SMTP'
};

const mainMetrics = {
  web: { key: 'latency', label: 'Latência (ms)', suffix: ' ms' },
  database: { key: 'qps', label: 'QPS', suffix: '' },
  dns: { key: 'responseTime', label: 'Tempo resposta', suffix: ' ms' },
  smtp: { key: 'queueLength', label: 'Fila', suffix: ' msgs' }
};

let chartInstance = null;
let currentService = null;

async function fetchJSON(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function renderCards(data) {
  const container = document.getElementById('service-cards');
  container.innerHTML = '';

  for (const [svc, info] of Object.entries(data.services)) {
    const meta = mainMetrics[svc];
    const value = info.metrics[meta.key];
    const display = typeof value === 'number' ? value.toFixed(value < 10 ? 1 : 0) : value;

    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => showDetail(svc);
    card.innerHTML = `
      <div class="card-header">
        <span class="card-title">${serviceNames[svc] || svc}</span>
        <span class="badge ${info.level}">${info.level}</span>
      </div>
      <div class="card-metric">${info.up ? display + meta.suffix : 'DOWN'}</div>
      <div class="card-label">${info.up ? meta.label : 'Serviço indisponível'}</div>
    `;
    container.appendChild(card);
  }
}

function renderAlerts(alerts) {
  const box = document.getElementById('alerts-list');
  if (!alerts.length) {
    box.innerHTML = '<p class="empty">Nenhum alerta ainda.</p>';
    return;
  }

  box.innerHTML = alerts.slice(0, 15).map(a => `
    <div class="alert-item">
      <span class="alert-level ${a.level}">${a.level}</span>
      <div>
        <strong>${serviceNames[a.service] || a.service}</strong> — ${a.message}
        <div style="font-size:0.75rem;color:var(--muted)">${formatTime(a.timestamp)}</div>
      </div>
    </div>
  `).join('');
}

async function showDetail(service) {
  currentService = service;
  document.getElementById('overview').classList.add('hidden');
  document.getElementById('alerts-section').classList.add('hidden');
  document.getElementById('detail').classList.remove('hidden');
  document.getElementById('detail-title').textContent = serviceNames[service] || service;

  try {
    const data = await fetchJSON(`/api/metrics/${service}`);
    const points = data.points || [];

    // Tabela de métricas atuais
    const last = points[points.length - 1] || {};
    const tbody = document.querySelector('#metrics-table tbody');
    tbody.innerHTML = '';

    const ignore = ['ts', 'up'];
    for (const [k, v] of Object.entries(last)) {
      if (ignore.includes(k)) continue;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${k}</td><td>${typeof v === 'number' ? v.toFixed(2) : v}</td>`;
      tbody.appendChild(tr);
    }

    // Gráfico
    const labels = points.map(p => formatTime(p.ts));
    const meta = mainMetrics[service];
    const values = points.map(p => p[meta.key] ?? null);

    const ctx = document.getElementById('detail-chart').getContext('2d');
    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: meta.label,
          data: values,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#94a3b8', maxTicksLimit: 8 }, grid: { color: '#334155' } },
          y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } }
        }
      }
    });

    // altura do canvas
    document.getElementById('detail-chart').parentElement.style.height = '280px';

  } catch (err) {
    console.error(err);
  }
}

function hideDetail() {
  document.getElementById('detail').classList.add('hidden');
  document.getElementById('overview').classList.remove('hidden');
  document.getElementById('alerts-section').classList.remove('hidden');
  currentService = null;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}

async function refresh() {
  try {
    const [status, alertsData] = await Promise.all([
      fetchJSON('/api/status'),
      fetchJSON('/api/alerts?limit=20')
    ]);

    renderCards(status);
    renderAlerts(alertsData.alerts || []);

    document.getElementById('last-update').textContent =
      'Atualizado às ' + formatTime(status.timestamp);

    // se estiver no detalhe, atualiza também
    if (currentService) showDetail(currentService);
  } catch (err) {
    console.error('Falha ao atualizar:', err);
    document.getElementById('last-update').textContent = 'Erro de conexão com a API';
  }
}

document.getElementById('btn-refresh').onclick = refresh;
document.getElementById('btn-back').onclick = hideDetail;

// primeira carga + polling
refresh();
setInterval(refresh, 15000);
