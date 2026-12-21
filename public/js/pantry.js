let pantryChart = null;

function setStatus(msg) {
  const el = document.getElementById('pantryStatus');
  if (el) el.textContent = msg || '';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function loadPantry() {
  const tbody = document.getElementById('pantryTableBody');
  try {
    const res = await fetch('/api/pantry');
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);

    const items = Array.isArray(data) ? data : [];
    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">No saved pantry items yet.</td></tr>';
    } else {
      tbody.innerHTML = items
        .map(
          (item) => `
        <tr>
          <td>${escapeHtml(item.item_name)}</td>
          <td>${escapeHtml(item.category || 'Pantry Staple')}</td>
          <td>$${Number(item.estimated_cost || 0).toFixed(2)}</td>
          <td><button type="button" class="btn-danger" data-delete-id="${escapeHtml(item.id)}">Delete</button></td>
        </tr>`
        )
        .join('');
    }

    renderPantryChart(items);
  } catch (err) {
    console.error(err);
    setStatus(`Load error: ${err.message}`);
    tbody.innerHTML = '<tr><td colspan="4">Could not load saved items.</td></tr>';
  }
}

function renderPantryChart(items) {
  const canvas = document.getElementById('pantryChart');
  if (!canvas || !window.Chart) return;

  const totals = {};
  items.forEach((item) => {
    const cat = item.category || 'Pantry Staple';
    totals[cat] = (totals[cat] || 0) + Number(item.estimated_cost || 0);
  });

  if (pantryChart) pantryChart.destroy();

  const labels = Object.keys(totals);
  const values = Object.values(totals);

  pantryChart = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: labels.length ? labels : ['Empty'],
      datasets: [
        {
          data: values.length ? values : [1],
          backgroundColor: ['#16a34a', '#2563eb', '#f59e0b', '#8b5cf6'],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
    },
  });
}

async function addItem(e) {
  e.preventDefault();
  setStatus('');

  const itemNameEl = document.getElementById('itemName');
  const itemCategoryEl = document.getElementById('itemCategory');
  const itemCostEl = document.getElementById('itemCost');

  const payload = {
    item_name: itemNameEl.value.trim(),
    category: itemCategoryEl.value,
    estimated_cost: Number(itemCostEl.value) || 0,
  };

  if (!payload.item_name) {
    setStatus('Please enter an ingredient name.');
    return;
  }

  try {
    const res = await fetch('/api/pantry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Save failed (${res.status})`);

    document.getElementById('pantryForm').reset();
    itemCostEl.value = '0.00';

    if (window.Swal) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Added to pantry',
        showConfirmButton: false,
        timer: 1100,
      });
    }

    await loadPantry();
  } catch (err) {
    console.error(err);
    setStatus(`Save error: ${err.message}`);
  }
}

document.getElementById('pantryForm').addEventListener('submit', addItem);

document.getElementById('pantryTableBody').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-delete-id]');
  if (!btn) return;
  const id = btn.getAttribute('data-delete-id');
  try {
    const res = await fetch(`/api/pantry/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Delete failed (${res.status})`);
    await loadPantry();
  } catch (err) {
    console.error(err);
    setStatus(`Delete error: ${err.message}`);
  }
});

window.addEventListener('DOMContentLoaded', loadPantry);