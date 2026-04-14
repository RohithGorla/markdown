# 📝 MarkNotes — Full-Stack Markdown Notes App

A full-stack Notes application with Markdown editing, live split-screen preview, JWT authentication, debounced auto-save, full-text search, dark mode, and version history.

---

## 🏗️ Tech Stack

| Layer     | Technology                    |
|-----------|-------------------------------|
| Frontend  | React.js, react-markdown       |
| Backend   | Node.js + Express             |
| Database  | SQLite (via better-sqlite3)   |
| Auth      | JWT (jsonwebtoken + bcryptjs) |

---

## ✅ Features

### Core
- ✅ Create, edit, delete, list notes
- ✅ Markdown editor with live split-screen preview
- ✅ Renders: headings, bold/italic, lists, code blocks, links, tables, blockquotes
- ✅ Persistent SQLite database

### Bonus
- ✅ JWT-based user authentication (signup / login)
- ✅ Debounced auto-save (saves 800ms after you stop typing)
- ✅ Full-text search across title and content
- ✅ Dark / light mode toggle (persists across sessions)
- ✅ Version history — last 10 snapshots per note, with restore
- ✅ Tag support on notes
- ✅ Responsive design (mobile + desktop)
- ✅ Keyboard shortcut: `Ctrl+N` to create a new note

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18 or higher
- npm v9 or higher

---

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/markdown-notes-app.git
cd markdown-notes-app
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

#### Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and set:

```
PORT=5000
JWT_SECRET=replace_this_with_a_long_random_secret
NODE_ENV=development
```

> ⚠️ Change `JWT_SECRET` to any long random string before deploying.

#### Run database migrations

The database is created automatically when the server starts.  
No manual migration step is needed — `better-sqlite3` creates the `data/notes.db` file and all tables on first run.

#### Start the backend

```bash
# Development (auto-restarts on changes)
npm run dev

# Production
npm start
```

The server will run at **http://localhost:5000**

---

### 3. Frontend Setup

Open a new terminal tab:

```bash
cd frontend
npm install
npm start
```

The React app will run at **http://localhost:3000** and proxy API calls to port 5000 automatically.

---

## 📁 Project Structure

```
markdown-notes-app/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   └── database.js        # SQLite setup & schema
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT verification middleware
│   │   ├── routes/
│   │   │   ├── auth.js            # POST /api/auth/signup, /login, GET /me
│   │   │   └── notes.js           # Full CRUD + search + versions
│   │   └── index.js               # Express app entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── context/
│   │   │   ├── AuthContext.js     # Global auth state (login/logout)
│   │   │   └── ThemeContext.js    # Dark/light mode
│   │   ├── hooks/
│   │   │   ├── useDebounce.js     # Debounce utility hook
│   │   │   └── useNotes.js        # All notes API logic
│   │   ├── components/
│   │   │   ├── NotesList.js       # Sidebar with search
│   │   │   ├── MarkdownEditor.js  # Split-screen editor + preview
│   │   │   └── VersionHistory.js  # Modal for version restore
│   │   ├── pages/
│   │   │   ├── AuthPage.js        # Login / signup page
│   │   │   └── NotesApp.js        # Main app layout
│   │   ├── api.js                 # Axios instance with JWT interceptor
│   │   ├── App.js                 # Root component + routing
│   │   ├── App.css                # All styles (light + dark theme)
│   │   └── index.js               # React entry point
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint            | Description        | Auth Required |
|--------|---------------------|--------------------|---------------|
| POST   | /api/auth/signup    | Create account     | No            |
| POST   | /api/auth/login     | Login              | No            |
| GET    | /api/auth/me        | Get current user   | Yes           |

### Notes
| Method | Endpoint                            | Description               | Auth Required |
|--------|-------------------------------------|---------------------------|---------------|
| GET    | /api/notes?search=&page=&limit=     | List notes (with search)  | Yes           |
| GET    | /api/notes/:id                      | Get single note           | Yes           |
| POST   | /api/notes                          | Create note               | Yes           |
| PUT    | /api/notes/:id                      | Update note               | Yes           |
| DELETE | /api/notes/:id                      | Delete note               | Yes           |
| GET    | /api/notes/:id/versions             | Get version history       | Yes           |
| POST   | /api/notes/:id/restore/:versionId   | Restore a version         | Yes           |

---

## 🗃️ Database Schema

```sql
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT    NOT NULL UNIQUE,
  email      TEXT    NOT NULL UNIQUE,
  password   TEXT    NOT NULL,          -- bcrypt hashed
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT    NOT NULL DEFAULT 'Untitled Note',
  content    TEXT    NOT NULL DEFAULT '',
  tags       TEXT    NOT NULL DEFAULT '[]',   -- JSON array
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE note_versions (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  note_id  INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  title    TEXT    NOT NULL,
  content  TEXT    NOT NULL,
  saved_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🧠 Key Design Decisions

| Decision | Reason |
|---|---|
| `better-sqlite3` over `sqlite3` | Synchronous API — simpler, faster, no callback hell |
| Debounced auto-save (800ms) | Avoids API spam on every keystroke |
| JWT stored in localStorage | Simple for SPA — a HttpOnly cookie is more secure for production |
| Tags stored as JSON string | Avoids a separate join table for a fresher-level project |
| Version history capped at 10 | Prevents unbounded database growth |

---

## ☁️ Deployment

### Deploy Backend on Render
1. Push your repo to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Set build command: `cd backend && npm install`
4. Set start command: `node backend/src/index.js`
5. Add environment variables: `JWT_SECRET`, `NODE_ENV=production`, `FRONTEND_URL`

### Deploy Frontend on Vercel
1. Go to [vercel.com](https://vercel.com) → Import your repo
2. Set root directory to `frontend`
3. Add env variable: `REACT_APP_API_URL=https://your-render-backend.onrender.com`

> Update `frontend/src/api.js` baseURL to use `process.env.REACT_APP_API_URL` for production.

---

## 📬 Questions

Open an issue or reach out before the deadline!
