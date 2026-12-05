/* ===== ExpenseFlow - Personal Finance Tracker ===== */

const STORAGE_KEY = 'expenseflow_data';
const THEME_KEY = 'expenseflow_theme';

// Category icons & colors
const CATEGORIES = {
  Food: { icon: '🍔', color: '#f97316' },
  Transport: { icon: '🚗', color: '#3b82f6' },
  Shopping: { icon: '🛍️', color: '#ec4899' },
  Bills: { icon: '📄', color: '#8b5cf6' },
  Entertainment: { icon: '🎬', color: '#14b8a6' },
  Health: { icon: '💊', color: '#ef4444' },
  Education: { icon: '📚', color: '#eab308' },
  Other: { icon: '📦', color: '#64748b' }
};

// State
let transactions = [];
let editingId = null;
let spendingChart = null;
let categoryChart = null;

// DOM refs
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadData();
  setupEventListeners();
  setDefaultDate();
  render();
});

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      transactions = JSON.parse(raw);
    } catch {
      transactions = [];
    }
  }
  // Seed demo data if empty
  if (transactions.length === 0) {
    seedDemoData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function seedDemoData() {
  const today = new Date();
  const demo = [
    { id: uid(), amount: 45.50, description: 'Weekly groceries', category: 'Food', date: daysAgo(1) },
    { id: uid(), amount: 12.00, description: 'Uber to office', category: 'Transport', date: daysAgo(1) },
    { id: uid(), amount: 89.99, description: 'New headphones', category: 'Shopping', date: daysAgo(3) },
    { id: uid(), amount: 55.00, description: 'Electricity bill', category: 'Bills', date: daysAgo(4) },
    { id: uid(), amount: 18.50, description: 'Movie tickets', category: 'Entertainment', date: daysAgo(5) },
    { id: uid(), amount: 32.00, description: 'Pharmacy', category: 'Health', date: daysAgo(6) },
    { id: uid(), amount: 120.00, description: 'Online course', category: 'Education', date: daysAgo(8) },
    { id: uid(), amount: 28.75, description: 'Lunch with team', category: 'Food', date: daysAgo(9) },
    { id: uid(), amount: 15.00, description: 'Metro pass', category: 'Transport', date: daysAgo(10) },
    { id: uid(), amount: 65.00, description: 'Internet bill', category: 'Bills', date: daysAgo(12) },
    { id: uid(), amount: 42.30, description: 'Coffee & snacks', category: 'Food', date: daysAgo(14) },
    { id: uid(), amount: 200.00, description: 'Winter jacket', category: 'Shopping', date: daysAgo(18) },
  ];
  transactions = demo;
  saveData();
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function setDefaultDate() {
  $('#date').value = new Date().toISOString().slice(0, 10);
}

// ===== Theme =====
function loadTheme() {
  const theme = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeUI(theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
  updateThemeUI(next);
  // Re-render charts for theme colors
  updateCharts();
}

function updateThemeUI(theme) {
  const icon = $('.theme-icon');
  const label = $('.theme-label');
  if (theme === 'dark') {
    icon.textContent = '☀️';
    label.textContent = 'Light Mode';
  } else {
    icon.textContent = '🌙';
    label.textContent = 'Dark Mode';
  }
}

// ===== Navigation =====
function switchView(viewName) {
  $$('.view').forEach(v => v.classList.remove('active'));
  $$('.nav-item').forEach(n => n.classList.remove('active'));

  const view = $(`#${viewName}View`);
  if (view) view.classList.add('active');

  const nav = $(`.nav-item[data-view="${viewName}"]`);
  if (nav) nav.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    analytics: 'Analytics'
  };
  $('#pageTitle').textContent = titles[viewName] || 'Dashboard';

  // Close mobile sidebar
  $('#sidebar').classList.remove('open');

  if (viewName === 'analytics') {
    setTimeout(updateCategoryChart, 50);
  }
}

// ===== Event Listeners =====
function setupEventListeners() {
  // Nav
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  $$('[data-view]').forEach(btn => {
    if (!btn.classList.contains('nav-item')) {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    }
  });

  // Theme
  $('#themeToggle').addEventListener('click', toggleTheme);

  // Mobile menu
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.add('open'));
  $('#closeSidebar').addEventListener('click', () => $('#sidebar').classList.remove('open'));

  // Modal
  $('#addExpenseBtn').addEventListener('click', openAddModal);
  $('#emptyAddBtn')?.addEventListener('click', openAddModal);
  $('#closeModal').addEventListener('click', closeModal);
  $('#cancelBtn').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', (e) => {
    if (e.target === $('#modalOverlay')) closeModal();
  });

  // Form
  $('#expenseForm').addEventListener('submit', handleSubmit);

  // Filters
  $('#searchInput')?.addEventListener('input', renderTransactions);
  $('#categoryFilter')?.addEventListener('change', renderTransactions);
  $('#sortSelect')?.addEventListener('change', renderTransactions);
  $('#chartPeriod')?.addEventListener('change', updateSpendingChart);

  // Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

// ===== Modal =====
function openAddModal() {
  editingId = null;
  $('#modalTitle').textContent = 'Add Expense';
  $('#saveBtn').textContent = 'Save Expense';
  $('#expenseForm').reset();
  setDefaultDate();
  $('#modalOverlay').classList.remove('hidden');
  $('#amount').focus();
}

function openEditModal(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  editingId = id;
  $('#modalTitle').textContent = 'Edit Expense';
  $('#saveBtn').textContent = 'Update Expense';
  $('#amount').value = tx.amount;
  $('#description').value = tx.description;
  $('#category').value = tx.category;
  $('#date').value = tx.date;
  $('#modalOverlay').classList.remove('hidden');
  $('#amount').focus();
}

function closeModal() {
  $('#modalOverlay').classList.add('hidden');
  editingId = null;
}

function handleSubmit(e) {
  e.preventDefault();
  const amount = parseFloat($('#amount').value);
  const description = $('#description').value.trim();
  const category = $('#category').value;
  const date = $('#date').value;

  if (!amount || amount <= 0 || !description || !date) return;

  if (editingId) {
    const idx = transactions.findIndex(t => t.id === editingId);
    if (idx !== -1) {
      transactions[idx] = { ...transactions[idx], amount, description, category, date };
      showToast('Expense updated');
    }
  } else {
    transactions.push({ id: uid(), amount, description, category, date });
    showToast('Expense added');
  }

  saveData();
  closeModal();
  render();
}

function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  showToast('Expense deleted');
  render();
}

// ===== Render =====
function render() {
  updateStats();
  renderRecent();
  renderTransactions();
  populateCategoryFilter();
  updateCharts();
  updateCategoryList();
}

function updateStats() {
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  $('#totalBalance').textContent = formatMoney(total); // showing total spent as "balance" for simplicity
  // Actually label it as total spent conceptually, but keep UI

  const now = new Date();
  const thisMonth = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const monthTotal = thisMonth.reduce((s, t) => s + t.amount, 0);
  $('#monthSpent').textContent = formatMoney(monthTotal);

  $('#txCount').textContent = transactions.length;

  // Top category
  const catTotals = {};
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  let topCat = '—';
  let topAmt = 0;
  for (const [cat, amt] of Object.entries(catTotals)) {
    if (amt > topAmt) {
      topAmt = amt;
      topCat = cat;
    }
  }
  $('#topCategory').textContent = topCat !== '—' ? `${CATEGORIES[topCat]?.icon || ''} ${topCat}` : '—';
  $('#topCategoryAmount').textContent = topAmt ? formatMoney(topAmt) : '—';
}

function renderRecent() {
  const list = $('#recentTxList');
  const recent = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  if (recent.length === 0) {
    list.innerHTML = `<div class="empty-state"><p style="padding:1.5rem;color:var(--text-muted)">No transactions yet</p></div>`;
    return;
  }

  list.innerHTML = recent.map(tx => txHTML(tx)).join('');
  attachTxActions(list);
}

function renderTransactions() {
  const list = $('#allTxList');
  const empty = $('#emptyState');
  let filtered = [...transactions];

  // Search
  const q = ($('#searchInput')?.value || '').toLowerCase();
  if (q) {
    filtered = filtered.filter(t =>
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  }

  // Category filter
  const cat = $('#categoryFilter')?.value || 'all';
  if (cat !== 'all') {
    filtered = filtered.filter(t => t.category === cat);
  }

  // Sort
  const sort = $('#sortSelect')?.value || 'newest';
  filtered.sort((a, b) => {
    if (sort === 'newest') return new Date(b.date) - new Date(a.date);
    if (sort === 'oldest') return new Date(a.date) - new Date(b.date);
    if (sort === 'highest') return b.amount - a.amount;
    if (sort === 'lowest') return a.amount - b.amount;
    return 0;
  });

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }

  empty?.classList.add('hidden');
  list.innerHTML = filtered.map(tx => txHTML(tx, true)).join('');
  attachTxActions(list);
}

function txHTML(tx, showActions = false) {
  const cat = CATEGORIES[tx.category] || CATEGORIES.Other;
  return `
    <div class="tx-item" data-id="${tx.id}">
      <div class="tx-icon" style="background:${cat.color}22">${cat.icon}</div>
      <div class="tx-info">
        <div class="tx-desc">${escapeHTML(tx.description)}</div>
        <div class="tx-meta">${tx.category} · ${formatDate(tx.date)}</div>
      </div>
      <div class="tx-amount">-${formatMoney(tx.amount)}</div>
      ${showActions ? `
        <div class="tx-actions">
          <button class="icon-btn edit-btn" title="Edit">✏️</button>
          <button class="icon-btn delete-btn" title="Delete">🗑️</button>
        </div>
      ` : ''}
    </div>
  `;
}

function attachTxActions(container) {
  container.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.closest('.tx-item').dataset.id;
      openEditModal(id);
    });
  });
  container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.closest('.tx-item').dataset.id;
      deleteTransaction(id);
    });
  });
}

function populateCategoryFilter() {
  const select = $('#categoryFilter');
  if (!select) return;
  const current = select.value;
  const cats = [...new Set(transactions.map(t => t.category))].sort();
  select.innerHTML = `<option value="all">All Categories</option>` +
    cats.map(c => `<option value="${c}">${CATEGORIES[c]?.icon || ''} ${c}</option>`).join('');
  select.value = current || 'all';
}

// ===== Charts =====
function updateCharts() {
  updateSpendingChart();
  updateCategoryChart();
}

function getChartColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: isDark ? '#94a3b8' : '#64748b',
    grid: isDark ? '#334155' : '#e2e8f0',
    primary: isDark ? '#818cf8' : '#6366f1'
  };
}

function updateSpendingChart() {
  const canvas = $('#spendingChart');
  if (!canvas) return;

  const days = parseInt($('#chartPeriod')?.value || 30);
  const colors = getChartColors();

  // Build daily totals for last N days
  const labels = [];
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    const total = transactions
      .filter(t => t.date === key)
      .reduce((s, t) => s + t.amount, 0);
    data.push(total);
  }

  if (spendingChart) spendingChart.destroy();

  spendingChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Spending',
        data,
        backgroundColor: colors.primary,
        borderRadius: 6,
        borderSkipped: false,
        maxBarThickness: 28
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => formatMoney(ctx.raw)
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: colors.text,
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 8
          }
        },
        y: {
          grid: { color: colors.grid },
          ticks: {
            color: colors.text,
            callback: (v) => '$' + v
          },
          beginAtZero: true
        }
      }
    }
  });
}

function updateCategoryChart() {
  const canvas = $('#categoryChart');
  if (!canvas) return;

  const catTotals = {};
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  const bgColors = labels.map(l => CATEGORIES[l]?.color || '#64748b');

  if (categoryChart) categoryChart.destroy();

  if (labels.length === 0) return;

  categoryChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: bgColors,
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: getChartColors().text,
            padding: 14,
            usePointStyle: true,
            pointStyle: 'circle'
          }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${formatMoney(ctx.raw)}`
          }
        }
      },
      cutout: '62%'
    }
  });
}

function updateCategoryList() {
  const list = $('#categoryList');
  if (!list) return;

  const catTotals = {};
  let grand = 0;
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
    grand += t.amount;
  });

  const sorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    list.innerHTML = `<p style="padding:1.5rem;color:var(--text-muted);text-align:center">No data yet</p>`;
    return;
  }

  list.innerHTML = sorted.map(([cat, amt]) => {
    const pct = grand ? Math.round((amt / grand) * 100) : 0;
    const color = CATEGORIES[cat]?.color || '#64748b';
    return `
      <div class="cat-item">
        <span style="font-size:1.2rem">${CATEGORIES[cat]?.icon || '📦'}</span>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;margin-bottom:0.3rem">
            <span style="font-weight:600;font-size:0.9rem">${cat}</span>
            <span class="cat-amount">${formatMoney(amt)}</span>
          </div>
          <div class="cat-bar-wrap">
            <div class="cat-bar" style="width:${pct}%;background:${color}"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ===== Utils =====
function formatMoney(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showToast(msg) {
  const toast = $('#toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('hidden'), 2500);
}
