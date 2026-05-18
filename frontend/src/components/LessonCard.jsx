import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import * as Icons from "lucide-react";
import { ProgressBar } from "./ProgressBar";

export function LessonCard({ level, lesson, completed, index }) {
  const navigate = useNavigate();
  const Icon = Icons[lesson.icon] || Icons.BookOpen;
  const typeLabel = {
    vocabulary: { es: "Vocabulario", color: "#14B8A6" },
    grammar: { es: "Gramática", color: "#8B5CF6" },
    "mini-project": { es: "Mini-proyecto", color: "#F97316" },
  }[lesson.type] || { es: lesson.type, color: "#64748B" };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-3xl p-6 shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-200 cursor-pointer relative overflow-hidden"
      onClick={() => navigate(`/lesson/${level.id}/${lesson.id}`)}
      data-testid={`lesson-card-${lesson.id}`}
    >
      {completed && (
        <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center" data-testid={`completed-${lesson.id}`}>
          <Icons.Check size={18} className="text-green-600" strokeWidth={3} />
        </div>
      )}
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
        style={{ backgroundColor: `${level.color}15` }}
      >
        <Icon size={28} strokeWidth={2.5} style={{ color: level.color }} />
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span
          className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
          style={{ backgroundColor: `${typeLabel.color}15`, color: typeLabel.color }}
        >
          {typeLabel.es}
        </span>
        <span className="text-xs text-slate-400 font-medium">+{lesson.xp} XP</span>
      </div>
      <h3 className="font-display font-bold text-lg mb-1 text-slate-900">{lesson.title_es}</h3>
      <p className="text-sm text-slate-500 mb-4">{lesson.title_en}</p>
      <p className="text-sm text-slate-600 leading-relaxed mb-5">{lesson.description_es}</p>
      <button
        className="btn-tactile w-full py-3 rounded-2xl font-bold text-white tracking-wide border-b-4"
        style={{ backgroundColor: level.color, borderColor: shade(level.color, -25) }}
        data-testid={`start-lesson-${lesson.id}`}
      >
        {completed ? "Repetir / Replay" : "Iniciar / Start"}
      </button>
    </motion.div>
  );
}

function shade(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}
