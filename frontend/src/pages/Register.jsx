import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Mail, Lock, User as UserIcon, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { user, register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && user !== false && typeof user === "object") return <Navigate to="/" replace />;

  const handle = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const r = await register(email, password, name);
    setLoading(false);
    if (!r.ok) setError(r.error);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-3xl tracking-tight">English Quest</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-slate-900 mb-2">Crea tu cuenta</h1>
          <p className="text-slate-500">Empieza tu viaje hacia el inglés / Start your English journey</p>
        </div>

        <form onSubmit={handle} className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 space-y-5">
          <Field id="name" icon={UserIcon} type="text" label="Nombre / Name" value={name} onChange={setName} testid="register-name" />
          <Field id="email" icon={Mail} type="email" label="Email" value={email} onChange={setEmail} testid="register-email" />
          <Field id="password" icon={Lock} type="password" label="Contraseña / Password" value={password} onChange={setPassword} testid="register-password" />

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3" data-testid="register-error">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            data-testid="register-submit"
            className="btn-tactile w-full py-4 rounded-2xl font-bold text-white bg-indigo-600 border-b-4 border-indigo-800 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            Crear cuenta / Sign up
          </button>

          <p className="text-center text-sm text-slate-500">
            ¿Ya tienes cuenta? <Link to="/login" className="text-indigo-600 font-semibold" data-testid="link-to-login">Inicia sesión</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

function Field({ id, icon: Icon, type, label, value, onChange, testid }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
      <div className="relative">
        <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type={type}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          data-testid={testid}
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
        />
      </div>
    </div>
  );
}
