import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Mail, Lock, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && user !== false && typeof user === "object") return <Navigate to="/" replace />;

  const handle = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const r = await login(email, password);
    setLoading(false);
    if (!r.ok) setError(r.error);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50 flex items-center justify-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-3xl tracking-tight">English Quest</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-slate-900 mb-2">Bienvenido / Welcome</h1>
          <p className="text-slate-500">Inicia sesión para continuar tu progreso</p>
        </div>

        <form onSubmit={handle} className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="email" type="email" required
                value={email} onChange={(e) => setEmail(e.target.value)}
                data-testid="login-email"
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-2">Contraseña / Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="password" type="password" required
                value={password} onChange={(e) => setPassword(e.target.value)}
                data-testid="login-password"
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3" data-testid="login-error">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            data-testid="login-submit"
            className="btn-tactile w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 border-b-4 border-indigo-800 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            Iniciar sesión / Log in
          </button>

          <div className="text-center text-xs text-slate-400 bg-slate-50 rounded-xl py-2">
            Demo: admin@example.com / admin123
          </div>

          <p className="text-center text-sm text-slate-500">
            ¿No tienes cuenta? <Link to="/register" className="text-indigo-600 font-semibold" data-testid="link-to-register">Regístrate</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
