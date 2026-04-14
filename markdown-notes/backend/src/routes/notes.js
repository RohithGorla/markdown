const express = require("express");
const db = require("../db/database");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// All notes routes require authentication
router.use(authMiddleware);

// ── Helper: save version snapshot ──────────────────────────────────────────
const saveVersion = (noteId, title, content) => {
  // Keep only the last 10 versions per note
  const count = db
    .prepare("SELECT COUNT(*) as cnt FROM note_versions WHERE note_id = ?")
    .get(noteId).cnt;

  if (count >= 10) {
    const oldest = db
      .prepare(
        "SELECT id FROM note_versions WHERE note_id = ? ORDER BY saved_at ASC LIMIT 1"
      )
      .get(noteId);
    if (oldest) {
      db.prepare("DELETE FROM note_versions WHERE id = ?").run(oldest.id);
    }
  }

  db.prepare(
    "INSERT INTO note_versions (note_id, title, content) VALUES (?, ?, ?)"
  ).run(noteId, title, content);
};

// ── GET /api/notes ──────────────────────────────────────────────────────────
// Query params: ?search=text&page=1&limit=20
router.get("/", (req, res) => {
  const { search = "", page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const userId = req.user.id;

  let query, countQuery, params;

  if (search.trim()) {
    const searchTerm = `%${search.trim()}%`;
    query = `
      SELECT id, title, content, tags, created_at, updated_at
      FROM notes
      WHERE user_id = ? AND (title LIKE ? OR content LIKE ?)
      ORDER BY updated_at DESC
      LIMIT ? OFFSET ?
    `;
    countQuery = `
      SELECT COUNT(*) as total FROM notes
      WHERE user_id = ? AND (title LIKE ? OR content LIKE ?)
    `;
    params = [userId, searchTerm, searchTerm];
  } else {
    query = `
      SELECT id, title, content, tags, created_at, updated_at
      FROM notes
      WHERE user_id = ?
      ORDER BY updated_at DESC
      LIMIT ? OFFSET ?
    `;
    countQuery = `SELECT COUNT(*) as total FROM notes WHERE user_id = ?`;
    params = [userId];
  }

  const notes = db
    .prepare(query)
    .all(...params, parseInt(limit), offset)
    .map((n) => ({ ...n, tags: JSON.parse(n.tags) }));

  const { total } = db.prepare(countQuery).get(...params);

  res.json({
    notes,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ── GET /api/notes/:id ──────────────────────────────────────────────────────
router.get("/:id", (req, res) => {
  const note = db
    .prepare(
      "SELECT * FROM notes WHERE id = ? AND user_id = ?"
    )
    .get(req.params.id, req.user.id);

  if (!note) return res.status(404).json({ error: "Note not found." });

  res.json({ note: { ...note, tags: JSON.parse(note.tags) } });
});

// ── POST /api/notes ─────────────────────────────────────────────────────────
router.post("/", (req, res) => {
  const { title = "Untitled Note", content = "", tags = [] } = req.body;

  const result = db
    .prepare(
      "INSERT INTO notes (user_id, title, content, tags) VALUES (?, ?, ?, ?)"
    )
    .run(req.user.id, title.trim() || "Untitled Note", content, JSON.stringify(tags));

  const newNote = db
    .prepare("SELECT * FROM notes WHERE id = ?")
    .get(result.lastInsertRowid);

  res.status(201).json({
    message: "Note created.",
    note: { ...newNote, tags: JSON.parse(newNote.tags) },
  });
});

// ── PUT /api/notes/:id ──────────────────────────────────────────────────────
router.put("/:id", (req, res) => {
  const { title, content, tags } = req.body;
  const { id } = req.params;

  const existing = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(id, req.user.id);

  if (!existing) return res.status(404).json({ error: "Note not found." });

  const updatedTitle   = title   !== undefined ? title   : existing.title;
  const updatedContent = content !== undefined ? content : existing.content;
  const updatedTags    = tags    !== undefined ? JSON.stringify(tags) : existing.tags;

  // Save version before updating
  saveVersion(id, existing.title, existing.content);

  db.prepare(`
    UPDATE notes
    SET title = ?, content = ?, tags = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?
  `).run(updatedTitle, updatedContent, updatedTags, id, req.user.id);

  const updated = db.prepare("SELECT * FROM notes WHERE id = ?").get(id);

  res.json({
    message: "Note updated.",
    note: { ...updated, tags: JSON.parse(updated.tags) },
  });
});

// ── DELETE /api/notes/:id ───────────────────────────────────────────────────
router.delete("/:id", (req, res) => {
  const existing = db
    .prepare("SELECT id FROM notes WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user.id);

  if (!existing) return res.status(404).json({ error: "Note not found." });

  db.prepare("DELETE FROM notes WHERE id = ?").run(req.params.id);

  res.json({ message: "Note deleted successfully." });
});

// ── GET /api/notes/:id/versions ─────────────────────────────────────────────
router.get("/:id/versions", (req, res) => {
  const note = db
    .prepare("SELECT id FROM notes WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user.id);

  if (!note) return res.status(404).json({ error: "Note not found." });

  const versions = db
    .prepare(
      "SELECT * FROM note_versions WHERE note_id = ? ORDER BY saved_at DESC"
    )
    .all(req.params.id);

  res.json({ versions });
});

// ── POST /api/notes/:id/restore/:versionId ──────────────────────────────────
router.post("/:id/restore/:versionId", (req, res) => {
  const note = db
    .prepare("SELECT * FROM notes WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user.id);

  if (!note) return res.status(404).json({ error: "Note not found." });

  const version = db
    .prepare("SELECT * FROM note_versions WHERE id = ? AND note_id = ?")
    .get(req.params.versionId, req.params.id);

  if (!version) return res.status(404).json({ error: "Version not found." });

  // Save current state as a version before restoring
  saveVersion(note.id, note.title, note.content);

  db.prepare(`
    UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(version.title, version.content, note.id);

  const restored = db.prepare("SELECT * FROM notes WHERE id = ?").get(note.id);

  res.json({
    message: "Note restored.",
    note: { ...restored, tags: JSON.parse(restored.tags) },
  });
});

module.exports = router;
