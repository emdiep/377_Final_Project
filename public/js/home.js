let costChart = null;
let macroChart = null;
let latestRecipes = [];

async function searchRecipes(e) {
  if (e) e.preventDefault();
  const ingredients = document.getElementById('ingredientsInput').value.trim();
  const under15 = document.getElementById('filter15Min').checked;
  const under3 = document.getElementById('filterUnder3').checked;
  const grid = document.getElementById('recipeGrid');

  grid.innerHTML = '<p>Loading...</p>';

  const params = new URLSearchParams({ ingredients });
  if (under15) params.append('maxReadyTime', '15');

  const res = await fetch(`/api/recipes?${params.toString()}`);
  let recipes = await res.json();

  if (!Array.isArray(recipes)) {
    grid.innerHTML = `<p>${recipes.message || 'Could not load recipes.'}</p>`;
    return;
  }

  if (under3) {
    recipes = recipes.filter((r) => (r.pricePerServing || 0) / 100 <= 3);
  }

  latestRecipes = recipes;

  grid.innerHTML = recipes
    .map((r, idx) => {
      const cost = ((r.pricePerServing || 0) / 100).toFixed(2);
      return `
        <article class="card recipe-card">
          <img src="${r.image}" alt="${r.title}" />
          <h3>${r.title}</h3>
          <div class="badge-row">
            <span class="badge">$${cost} / serving</span>
            <span class="badge">${r.readyInMinutes || 15} min</span>
          </div>
          <button data-idx="${idx}" class="chart-btn">View Charts</button>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.chart-btn').forEach((btn) => {
    btn.addEventListener('click', () => showBreakdown(latestRecipes[Number(btn.dataset.idx)]));
  });
}

async function showBreakdown(recipe) {
  const res = await fetch(`/api/recipes/${recipe.id}/breakdown`);
  const data = await res.json();

  document.getElementById('breakdownCard').style.display = 'block';
  document.getElementById('breakdownTitle').textContent = `Breakdown: ${recipe.title}`;

  const labels = (data.ingredients || []).map((i) => i.name);
  const prices = (data.ingredients || []).map((i) => ((i.price || 0) / 100).toFixed(2));

  if (costChart) costChart.destroy();
  costChart = new Chart(document.getElementById('costChart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Cost ($)', data: prices, backgroundColor: '#16a34a' }] },
  });

  const nutrients = recipe.nutrition?.nutrients || [];
  const getAmt = (name) => nutrients.find((n) => n.name === name)?.amount || 0;

  if (macroChart) macroChart.destroy();
  macroChart = new Chart(document.getElementById('macroChart'), {
    type: 'doughnut',
    data: {
      labels: ['Protein (g)', 'Carbs (g)', 'Fat (g)'],
      datasets: [{
        data: [getAmt('Protein'), getAmt('Carbohydrates'), getAmt('Fat')],
        backgroundColor: ['#2563eb', '#16a34a', '#f59e0b'],
      }],
    },
  });
}

document.getElementById('searchForm').addEventListener('submit', searchRecipes);
document.getElementById('filter15Min').addEventListener('change', searchRecipes);
document.getElementById('filterUnder3').addEventListener('change', searchRecipes);
window.onload = searchRecipes;