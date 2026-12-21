# Campus Crunch — Developer Manual

## Installation
1. Clone the repository and open the project root.
2. Run `npm install`.
3. Create `.env` with `SUPABASE_URL`, `SUPABASE_KEY`, `SPOONACULAR_API_KEY`, and `PORT=3000`.
4. Create `pantry_items` (`id`, `created_at`, `item_name`, `category`, `estimated_cost`) and `saved_recipes` in Supabase.

## Running the Server
Run `npm start` and open `http://localhost:3000`.

## Testing
- Verify `GET /api/pantry`, `POST /api/pantry`, and `DELETE /api/pantry/:id` via `/pantry`.
- Verify `GET /api/recipes` and `GET /api/recipes/:id/breakdown` via `/`.

## API Endpoints
- `GET /api/pantry` — Retrieves pantry items ordered by `created_at`.
- `POST /api/pantry` — Inserts a new pantry item into Supabase.
- `DELETE /api/pantry/:id` — Deletes a pantry item by `id`.
- `GET /api/recipes` — Proxies Spoonacular recipe search.
- `GET /api/recipes/:id/breakdown` — Proxies Spoonacular ingredient price breakdown.

## Known Bugs & Roadmap
- Spoonacular free-tier daily quota limits can return `402`/`429`.
- Planned improvements: response caching, edit/quantity support, and user authentication.