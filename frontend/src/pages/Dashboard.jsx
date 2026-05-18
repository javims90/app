import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Flame, Star, Trophy, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { ProgressBar } from "../components/ProgressBar";

export default function Dashboard() {
  const { user } = useAuth();
  const [curriculum, setCurriculum] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/curriculum").then((r) => setCurriculum(r.data.levels)).catch(() => {});
  }, []);

  const completed = new Set(user?.completed_lessons || []);
  const totalLessons = curriculum.reduce((s, l) => s + l.lessons.length, 0);
  const doneCount = curriculum.reduce(
    (s, l) => s + l.lessons.filter((ls) => completed.has(`${l.id}::${ls.id}`)).length,
    0
  );

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 rounded-[2rem] p-8 md:p-10 text-white relative overflow-hidden"
      >
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
            <Sparkles size={16} strokeWidth={2.5} />
            <span>Hola, {user?.name?.split(" ")[0] || "explorador"}!</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl mb-3 tracking-tight">
            Aprende inglés a tu ritmo.
          </h1>
          <p className="text-indigo-100 text-base sm:text-lg max-w-xl mb-6">
            Todos los niveles desde A1 hasta C2 desbloqueados. Empieza por donde quieras.
            <span className="block opacity-80 text-sm mt-1">All levels unlocked. Pick where you want to start.</span>
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            <Stat label="XP" value={user?.xp || 0} icon={Star} />
            <Stat label="Racha" value={user?.streak || 0} icon={Flame} />
            <Stat label="Logros" value={(user?.badges || []).length} icon={Trophy} />
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -right-6 top-6 w-32 h-32 bg-yellow-400/30 rounded-full blur-2xl" />
      </motion.div>

      {/* Progress overview */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-xl text-slate-900">Tu progreso global / Overall progress</h2>
          <span className="text-sm font-semibold text-slate-500" data-testid="global-progress">
            {doneCount}/{totalLessons}
          </span>
        </div>
        <ProgressBar value={doneCount} max={totalLessons} color="#4F46E5" testid="global-progress-bar" />
      </div>

      {/* Levels grid */}
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 mb-5">Niveles / Levels</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {curriculum.map((level, i) => {
            const levelDone = level.lessons.filter((ls) => completed.has(`${level.id}::${ls.id}`)).length;
            return (
              <motion.button
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/level/${level.id}`)}
                data-testid={`level-card-${level.id}`}
                className="text-left bg-white rounded-3xl p-6 border border-slate-200 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center font-display font-bold text-2xl text-white"
                    style={{ backgroundColor: level.color }}
                  >
                    {level.id}
                  </div>
                  <ChevronRight className="text-slate-300" />
                </div>
                <h3 className="font-display font-bold text-xl mb-1 text-slate-900">{level.title_es}</h3>
                <p className="text-sm text-slate-500 mb-1">{level.name}</p>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">{level.description_es}</p>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                  <span>{levelDone}/{level.lessons.length} lecciones</span>
                  <span>{Math.round((levelDone / level.lessons.length) * 100)}%</span>
                </div>
                <ProgressBar value={levelDone} max={level.lessons.length} color={level.color} />
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="bg-white/15 backdrop-blur rounded-2xl px-3 py-3 flex items-center gap-2">
      <Icon size={18} strokeWidth={2.5} />
      <div>
        <p className="font-display font-bold text-xl leading-none" data-testid={`stat-${label.toLowerCase()}`}>{value}</p>
        <p className="text-[10px] uppercase tracking-wider opacity-80">{label}</p>
      </div>
    </div>
  );
}
