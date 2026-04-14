import React, { useState, useEffect, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import useDebounce from "../hooks/useDebounce";

const MarkdownEditor = ({ note, onUpdate, saving }) => {
  const [title,   setTitle]   = useState(note.title   || "");
  const [content, setContent] = useState(note.content || "");
  const [tags,    setTags]    = useState((note.tags || []).join(", "));
  const [tab,     setTab]     = useState("split"); // "editor" | "preview" | "split"

  const debouncedTitle   = useDebounce(title,   600);
  const debouncedContent = useDebounce(content, 800);
  const debouncedTags    = useDebounce(tags,    800);

  const isMounted  = useRef(false);
  const isFirstRun = useRef(true);

  // Reset state when switching notes
  useEffect(() => {
    setTitle(note.title   || "");
    setContent(note.content || "");
    setTags((note.tags || []).join(", "));
    isFirstRun.current = true;
    isMounted.current  = true;
  }, [note.id]);

  // Debounced auto-save
  useEffect(() => {
    if (!isMounted.current) return;
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    const parsedTags = debouncedTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdate(note.id, {
      title:   debouncedTitle   || "Untitled Note",
      content: debouncedContent,
      tags:    parsedTags,
    });
  }, [debouncedTitle, debouncedContent, debouncedTags]); // eslint-disable-line

  // Keyboard shortcut: Tab inserts 2 spaces in editor
  const handleEditorKeyDown = useCallback((e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end   = e.target.selectionEnd;
      const val   = e.target.value;
      setContent(val.slice(0, start) + "  " + val.slice(end));
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      }, 0);
    }
  }, []);

  return (
    <div className="editor-container">
      {/* ── Top bar ─────────────────────────────────────────── */}
      <div className="editor-topbar">
        <input
          className="editor-title-input"
          type="text"
          placeholder="Note title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="editor-tags">
          <span className="tags-label">🏷</span>
          <input
            className="tags-input"
            type="text"
            placeholder="Add tags, comma-separated…"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        <div className="view-tabs">
          {["editor", "split", "preview"].map((t) => (
            <button
              key={t}
              className={`view-tab ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t === "editor" ? "✏️ Edit" : t === "split" ? "⬛ Split" : "👁 Preview"}
            </button>
          ))}
        </div>

        <div className="save-indicator">
          {saving ? (
            <span className="saving">⟳ Saving…</span>
          ) : (
            <span className="saved">✓ Saved</span>
          )}
        </div>
      </div>

      {/* ── Editor / Preview panels ──────────────────────────── */}
      <div className={`editor-panels ${tab}`}>
        {(tab === "editor" || tab === "split") && (
          <div className="panel editor-panel">
            <div className="panel-header">
              <span>Markdown</span>
              <span className="char-count">{content.length} chars</span>
            </div>
            <textarea
              className="markdown-textarea"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              placeholder={`# Start writing in Markdown…\n\n**Bold**, *italic*, \`code\`, and more.\n\n- List item\n- Another item\n\n[Link text](https://example.com)`}
              spellCheck
            />
          </div>
        )}

        {(tab === "preview" || tab === "split") && (
          <div className="panel preview-panel">
            <div className="panel-header">
              <span>Preview</span>
            </div>
            <div className="markdown-preview">
              {content.trim() ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              ) : (
                <p className="preview-empty">Preview will appear here as you type…</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MarkdownEditor;
