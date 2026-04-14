import React, { useEffect, useState } from "react";

const VersionHistory = ({ noteId, onRestore, onClose, getVersions }) => {
  const [versions, setVersions] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    getVersions(noteId).then((v) => {
      setVersions(v);
      setLoading(false);
    });
  }, [noteId, getVersions]);

  const formatDate = (iso) =>
    new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🕓 Version History</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {loading && <p className="modal-loading">Loading versions…</p>}

          {!loading && versions.length === 0 && (
            <p className="modal-empty">
              No previous versions yet. Versions are saved automatically when you edit.
            </p>
          )}

          {!loading && versions.map((v, i) => (
            <div key={v.id} className="version-item">
              <div className="version-meta">
                <span className="version-title">{v.title}</span>
                <span className="version-date">{formatDate(v.saved_at)}</span>
                {i === 0 && <span className="version-badge">Most Recent</span>}
              </div>
              <p className="version-preview">
                {v.content.slice(0, 120) || "Empty note"}
                {v.content.length > 120 ? "…" : ""}
              </p>
              <button
                className="btn-restore"
                onClick={() => { onRestore(noteId, v.id); onClose(); }}
              >
                Restore this version
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VersionHistory;
