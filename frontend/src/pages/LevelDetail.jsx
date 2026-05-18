import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Trophy } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { LessonCard } from "../components/LessonCard";
import { ProgressBar } from "../components/ProgressBar";

export default function LevelDetail() {
  const { levelId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [level, setLevel] = useState(null);

  useEffect(() => {
    api.get("/curriculum").then((r) => {
      const found = r.data.levels.find((l) => l.id === levelId);
      setLevel(found || null);
    });
  }, [levelId]);

  if (!level) return <div className="p-8 text-slate-500">Cargando...</div>;
  if (level === null) return <Navigate to="/" replace />;

  const completed = new Set(user?.completed_lessons || []);
  const doneCount = level.lessons.filter((ls) => completed.has(`${level.id}::${ls.id}`)).length;

  return (
    <div className="space-y-8" data-testid={`level-detail-${level.id}`}>
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-semibold"
        data-testid="back-to-home"
      >
        <ArrowLeft size={18} /> Volver / Back
      </button>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[2rem] p-8 md:p-10 text-white relative overflow-hidden"
        style={{ backgroundColor: level.color }}
      >
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-3 mb-4">
            <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-sm font-bold">{level.id}</span>
            <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-sm font-semibold">{level.name}</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl mb-3 tracking-tight">
            {level.title_es}
          </h1>
          <p className="text-white/90 text-base sm:text-lg mb-5">{level.description_es}</p>
          <p className="text-white/70 text-sm mb-6">{level.description_en}</p>
          <div className="flex items-center gap-3 max-w-md">
            <div className="flex-1">
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>{doneCount}/{level.lessons.length} lecciones completas</span>
                <span>{Math.round((doneCount / level.lessons.length) * 100)}%</span>
              </div>
              <div className="h-3 bg-white/25 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full transition-all" style={{ width: `${(doneCount / level.lessons.length) * 100}%` }} />
              </div>
            </div>
            {doneCount === level.lessons.length && (
              <Trophy className="text-yellow-300" strokeWidth={2.5} />
            )}
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
      </motion.div>

      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 mb-5">Lecciones / Lessons</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {level.lessons.map((lesson, i) => (
            <LessonCard
              key={lesson.id}
              level={level}
              lesson={lesson}
              completed={completed.has(`${level.id}::${lesson.id}`)}
              index={i}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
