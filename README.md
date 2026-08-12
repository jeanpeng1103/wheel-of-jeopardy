# Wheel of Jeopardy

A web application combining **Wheel of Fortune** and **Jeopardy!** — spin the wheel, pick categories, and answer multiple-choice questions on a shared screen.

## Quick Start

```bash
cd /home/jeanpeng/wheel-of-jeopardy
npm install
cd client && npm install && cd ..
npm run dev
```

- **Game UI:** http://localhost:5173
- **API server:** http://localhost:3001

On first run, the server auto-seeds 8 categories with 40 sample questions.

## How to Play

1. Enter   player names on the home screen and click **Start Game**.
2. Six categories are randomly chosen from the question repository.
3. Players take turns **spinning the wheel**. Default is **30 spins per round** (official Target). Setup can shorten to 10 or 20, either **per round** or as a **total** split evenly across both rounds (practice/demo).
4. Wheel sectors:
   - **6 category sectors** — answer a question in that category
   - **Lose Turn** — lose your turn (unless you use a Free Spin token)
   - **Free Spin** — earn a token for a future second chance
   - **Bankrupt** — lose all points for the current round (no token use)
   - **Player's Choice** — pick any category
   - **Opponent's Choice** — opponents pick your category
5. Questions are multiple choice (A/B/C). Correct → +points and spin again. Wrong → −points and lose turn.
6. **Two rounds** — Round 2 doubles all point values. Highest combined total wins.

## Question Repository (CRUD)

Teachers can manage questions at **http://localhost:5173/admin** or via the REST API below.

Every admin edit (and every uploaded image/video, saved under `uploads/`) is automatically
mirrored to `content/question-data.json` — both are tracked in git, unlike the local
`data/woj.db` SQLite file. So to share new content: edit on your machine, then
`git add -A && git commit && git push`. Anyone who then `git pull`s and runs `npm run dev`
will have their local database rebuilt from that same file on startup, uploaded media included.

### Categories

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/categories` | — | List all categories |
| POST | `/api/categories` | `{ "name": "Biology" }` | Create category |
| PUT | `/api/categories/:id` | `{ "name": "Biology 101" }` | Update category |
| DELETE | `/api/categories/:id` | — | Delete category and its questions |

### Questions

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/questions` | — | List all questions (with category name) |
| GET | `/api/questions?categoryId=1` | — | List questions for one category |
| POST | `/api/questions` | see below | Create question |
| PUT | `/api/questions/:id` | see below | Update question |
| DELETE | `/api/questions/:id` | — | Delete question |

**Question body fields:**

```json
{
  "category_id": 1,
  "prompt": "What is H2O?",
  "option_a": "Hydrogen",
  "option_b": "Water",
  "option_c": "Helium",
  "correct_option": 1,
  "point_value": 200
}
```

- `correct_option`: 0 = A, 1 = B, 2 = C
- `point_value`: 200, 400, 600, 800, or 1000

### Seed Sample Data

```bash
curl -X POST http://localhost:3001/api/seed
```

Resets the database to 8 categories × 5 questions.

## Project Structure

```
wheel-of-jeopardy/
├── server/          Express + SQLite API
├── client/          React + Vite frontend
├── data/woj.db      SQLite database (created on first run)
└── README.md
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API + frontend dev servers |
| `npm run build` | Build frontend for production |
| `npm start` | Run production server (serves built client) |
| `npm test` | Run Vitest unit tests |

## Manual Test Checklist

- [ ] Start game with 1–3 players; 6 random categories appear
- [ ] Spin budget default 30/round; optional 10/20 and per-round vs total split
- [ ] Spin wheel — all 11 sector types resolve correctly
- [ ] Correct answer adds points; player spins again
- [ ] Wrong answer subtracts points; turn passes (negative scores work)
- [ ] Free Spin token earned and redeemable on Lose Turn / wrong answer
- [ ] Bankrupt clears round score; no token redemption allowed
- [ ] Player's Choice and Opponent's Choice category selection works
- [ ] Answered cells disappear from board
- [ ] Empty category forces re-spin
- [ ] Spin counter decrements; round ends at 0 spins
- [ ] Round 2 doubles point values; combined total determines winner
- [ ] Admin CRUD: create/edit/delete categories and questions
- [ ] Seed button restores sample data

## Production

See **[DEPLOY.md](DEPLOY.md)** for permanent hosting on Render or Railway.

```bash
npm run build
NODE_ENV=production npm start
```

Serves the app at http://localhost:3001
=======
# wheel-of-jeopardy
>>>>>>> 853a3a94a8ec76bc199664bb581ecf95a4aa13ed
