import React from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider }         from "./context/ThemeContext";
import AuthPage  from "./pages/AuthPage";
import NotesApp  from "./pages/NotesApp";
import "./App.css";

const AppContent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        <div className="spinner large" />
        <p>Loading…</p>
      </div>
    );
  }

  return user ? <NotesApp /> : <AuthPage />;
};

const App = () => (
  <ThemeProvider>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </ThemeProvider>
);

export default App;
