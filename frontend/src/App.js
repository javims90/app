import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Sidebar } from "./components/Sidebar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import LevelDetail from "./pages/LevelDetail";
import Lesson from "./pages/Lesson";
import Achievements from "./pages/Achievements";
import "./App.css";

function Protected() {
  const { user } = useAuth();
  if (user === null) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        <div className="animate-pulse">Cargando...</div>
      </div>
    );
  }
  if (user === false) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main className="md:ml-72 px-4 py-6 md:px-10 md:py-10 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <Toaster position="top-right" richColors />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<Protected />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/levels" element={<Dashboard />} />
              <Route path="/level/:levelId" element={<LevelDetail />} />
              <Route path="/lesson/:levelId/:lessonId" element={<Lesson />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
