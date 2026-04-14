import React from "react";

const NotesList = ({
  notes,
  selectedId,
  onSelect,
  onCreate,
  onDelete,
  searchQuery,
  onSearchChange,
  loading,
}) => {
  const formatDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1)   return "Just now";
    if (diffMins < 60)  return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getPreview = (content) => {
    // Strip markdown symbols for preview text
    return content
      .replace(/#+\s/g, "")
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/`/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .slice(0, 80) || "No content";
  };

  return (
    <aside className="notes-sidebar">
      <div className="sidebar-header">
        <h2 className="sidebar-title">
          <span>📝</span> MarkNotes
        </h2>
        <button className="btn-new-note" onClick={onCreate} title="New note (Ctrl+N)">
          +
        </button>
      </div>

      <div className="search-wrapper">
        <span className="search-icon">🔍</span>
        <input
          className="search-input"
          type="text"
          placeholder="Search notes…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button className="search-clear" onClick={() => onSearchChange("")}>
            ×
          </button>
        )}
      </div>

      <div className="notes-list">
        {loading && (
          <div className="list-state">
            <div className="spinner" />
            <span>Loading…</span>
          </div>
        )}

        {!loading && notes.length === 0 && (
          <div className="list-state empty">
            {searchQuery
              ? `No notes matching "${searchQuery}"`
              : "No notes yet. Create your first one!"}
          </div>
        )}

        {!loading && notes.map((note) => (
          <div
            key={note.id}
            className={`note-item ${selectedId === note.id ? "active" : ""}`}
            onClick={() => onSelect(note)}
          >
            <div className="note-item-header">
              <span className="note-item-title">{note.title || "Untitled Note"}</span>
              <button
                className="note-item-delete"
                onClick={(e) => { e.stopPropagation(); onDelete(note.id); }}
                title="Delete note"
              >
                🗑
              </button>
            </div>
            <p className="note-item-preview">{getPreview(note.content)}</p>
            <div className="note-item-meta">
              <span className="note-item-date">{formatDate(note.updated_at)}</span>
              {note.tags?.length > 0 && (
                <div className="note-item-tags">
                  {note.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="tag-chip">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default NotesList;
