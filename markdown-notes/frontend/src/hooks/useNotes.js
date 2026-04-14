import { useState, useCallback } from "react";
import api from "../api";

const useNotes = () => {
  const [notes,      setNotes]      = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const fetchNotes = useCallback(async (search = "", page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 20 };
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get("/notes", { params });
      setNotes(data.notes);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to fetch notes.");
    } finally {
      setLoading(false);
    }
  }, []);

  const createNote = useCallback(async () => {
    const { data } = await api.post("/notes", {
      title:   "Untitled Note",
      content: "",
      tags:    [],
    });
    return data.note;
  }, []);

  const updateNote = useCallback(async (id, fields) => {
    setSaving(true);
    try {
      const { data } = await api.put(`/notes/${id}`, fields);
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, ...data.note } : n))
      );
      return data.note;
    } finally {
      setSaving(false);
    }
  }, []);

  const deleteNote = useCallback(async (id) => {
    await api.delete(`/notes/${id}`);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const getVersions = useCallback(async (id) => {
    const { data } = await api.get(`/notes/${id}/versions`);
    return data.versions;
  }, []);

  const restoreVersion = useCallback(async (noteId, versionId) => {
    const { data } = await api.post(`/notes/${noteId}/restore/${versionId}`);
    return data.note;
  }, []);

  return {
    notes, loading, saving, error, pagination,
    fetchNotes, createNote, updateNote, deleteNote,
    getVersions, restoreVersion,
  };
};

export default useNotes;
