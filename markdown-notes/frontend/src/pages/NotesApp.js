import React, { useState, useEffect, useCallback } from "react";
import NotesList      from "../components/NotesList";
import MarkdownEditor from "../components/MarkdownEditor";
import VersionHistory from "../components/VersionHistory";
import { useAuth }  from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import useNotes     from "../hooks/useNotes";
import useDebounce  from "../hooks/useDebounce";

const NotesApp = () => {
  const { user, logout }  = useAuth();
  const { dark, toggle }  = useTheme();

  const {
    notes, loading, saving, error,
    fetchNotes, createNote, updateNote, deleteNote,
    getVersions, restoreVersion,
  } = useNotes();

  const [selectedNote,   setSelectedNote]   = useState(null);
  const [searchQuery,    setSearchQuery]    = useState("");
  const [showVersions,   setShowVersions]   = useState(false);
  const [sidebarOpen,    setSidebarOpen]    = useState(true);

  const debouncedSearch = useDebounce(searchQuery, 400);

  // Fetch notes whenever search changes
  useEffect(() => {
    fetchNotes(debouncedSearch);
  }, [debouncedSearch, fetchNotes]);

  // Auto-select first note
  useEffect(() => {
    if (notes.length > 0 && !selectedNote) {
      setSelectedNote(notes[0]);
    }
    // If selected note was deleted, clear it
    if (selectedNote && !notes.find((n) => n.id === selectedNote.id)) {
      setSelectedNote(notes[0] || null);
    }
  }, [notes]); // eslint-disable-line

  const handleCreate = useCallback(async () => {
    const note = await createNote();
    await fetchNotes(debouncedSearch);
    setSelectedNote(note);
  }, [createNote, fetchNotes, debouncedSearch]);

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm("Delete this note? This cannot be undone.")) return;
    await deleteNote(id);
    if (selectedNote?.id === id) setSelectedNote(null);
  }, [deleteNote, selectedNote]);

  const handleRestore = useCallback(async (noteId, versionId) => {
    const restored = await restoreVersion(noteId, versionId);
    setSelectedNote(restored);
    fetchNotes(debouncedSearch);
  }, [restoreVersion, fetchNotes, debouncedSearch]);

  // Keyboard shortcut: Ctrl+N = new note
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        handleCreate();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [handleCreate]);

  return (
    <div className="app-layout">
      {/* ── Sidebar toggle (mobile) ────────────────────────── */}
      <button
        className="sidebar-toggle"
        onClick={() => setSidebarOpen((o) => !o)}
        title="Toggle sidebar"
      >
        {sidebarOpen ? "◀" : "▶"}
      </button>

      {/* ── Sidebar ────────────────────────────────────────── */}
      {sidebarOpen && (
        <NotesList
          notes={notes}
          selectedId={selectedNote?.id}
          onSelect={setSelectedNote}
          onCreate={handleCreate}
          onDelete={handleDelete}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          loading={loading}
        />
      )}

      {/* ── Main area ──────────────────────────────────────── */}
      <main className="main-area">
        {/* Top toolbar */}
        <div className="main-toolbar">
          <div className="toolbar-left">
            {selectedNote && (
              <button
                className="btn-toolbar"
                onClick={() => setShowVersions(true)}
                title="View version history"
              >
                🕓 History
              </button>
            )}
          </div>
          <div className="toolbar-right">
            {error && <span className="toolbar-error">{error}</span>}
            <span className="toolbar-user">👤 {user?.username}</span>
            <button
              className="btn-toolbar"
              onClick={toggle}
              title="Toggle dark mode"
            >
              {dark ? "☀️" : "🌙"}
            </button>
            <button
              className="btn-toolbar btn-logout"
              onClick={logout}
              title="Logout"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Editor or empty state */}
        {selectedNote ? (
          <MarkdownEditor
            key={selectedNote.id}
            note={selectedNote}
            onUpdate={updateNote}
            saving={saving}
          />
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h2>No note selected</h2>
            <p>Select a note from the sidebar or create a new one.</p>
            <button className="btn-primary" onClick={handleCreate}>
              + New Note
            </button>
          </div>
        )}
      </main>

      {/* ── Version history modal ──────────────────────────── */}
      {showVersions && selectedNote && (
        <VersionHistory
          noteId={selectedNote.id}
          getVersions={getVersions}
          onRestore={handleRestore}
          onClose={() => setShowVersions(false)}
        />
      )}
    </div>
  );
};

export default NotesApp;
