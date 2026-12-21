const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_KEY in .env');
  process.exit(1);
}

const supabase = supabaseClient.createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

const SPOONACULAR_API_KEY = process.env.SPOONACULAR_API_KEY;

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/pantry', (req, res) => res.sendFile(path.join(__dirname, 'public', 'pantry.html')));
app.get('/about', (req, res) => res.sendFile(path.join(__dirname, 'public', 'about.html')));
app.get('/help', (req, res) => res.sendFile(path.join(__dirname, 'public', 'help.html')));

// DB READ
app.get('/api/pantry', async (req, res) => {
  const { data, error } = await supabase
    .from('pantry_items')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase read error:', error);
    return res.status(500).json({ message: error.message || 'Failed to load pantry.' });
  }
  res.json(data || []);
});

// DB WRITE
app.post('/api/pantry', async (req, res) => {
  const { item_name, category, estimated_cost } = req.body || {};
  if (!item_name || !String(item_name).trim()) {
    return res.status(400).json({ message: 'item_name is required.' });
  }

  const parsedCost = Number(estimated_cost);
  const payload = {
    item_name: String(item_name).trim(),
    category: category || 'Pantry Staple',
    estimated_cost: Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0,
  };

  const { data, error } = await supabase
    .from('pantry_items')
    .insert([payload])
    .select();

  if (error) {
    console.error('Supabase insert error:', error);
    return res.status(500).json({ message: error.message || 'Failed to save item.' });
  }

  res.status(201).json(data?.[0] || payload);
});

// DB DELETE
app.delete('/api/pantry/:id', async (req, res) => {
  const { error } = await supabase
    .from('pantry_items')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    console.error('Supabase delete error:', error);
    return res.status(500).json({ message: error.message || 'Failed to delete item.' });
  }
  res.json({ message: 'Deleted.' });
});

// EXTERNAL API: Recipe search
app.get('/api/recipes', async (req, res) => {
  const ingredients = req.query.ingredients || 'rice,eggs';
  const maxReadyTime = req.query.maxReadyTime || '';

  if (!SPOONACULAR_API_KEY) {
    return res.status(500).json({ message: 'SPOONACULAR_API_KEY is missing.' });
  }

  const params = new URLSearchParams({
    apiKey: SPOONACULAR_API_KEY,
    includeIngredients: ingredients,
    addRecipeInformation: 'true',
    addRecipeNutrition: 'true',
    fillIngredients: 'true',
    number: '6',
  });
  if (maxReadyTime) params.append('maxReadyTime', maxReadyTime);

  const apiRes = await fetch(`https://api.spoonacular.com/recipes/complexSearch?${params}`);
  if (!apiRes.ok) {
    return res.status(apiRes.status).json({ message: 'Spoonacular search failed.' });
  }
  const data = await apiRes.json();
  res.json(data.results || []);
});

// EXTERNAL API: Price breakdown
app.get('/api/recipes/:id/breakdown', async (req, res) => {
  if (!SPOONACULAR_API_KEY) {
    return res.status(500).json({ message: 'SPOONACULAR_API_KEY is missing.' });
  }

  const apiRes = await fetch(
    `https://api.spoonacular.com/recipes/${req.params.id}/priceBreakdownWidget.json?apiKey=${SPOONACULAR_API_KEY}`
  );
  if (!apiRes.ok) {
    return res.status(apiRes.status).json({ message: 'Breakdown lookup failed.' });
  }
  res.json(await apiRes.json());
});

if (require.main === module) {
  app.listen(port, () => console.log(`Campus Crunch running at http://localhost:${port}`));
}

module.exports = app;