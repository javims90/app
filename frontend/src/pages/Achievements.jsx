import React from "react";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BADGE_META, ALL_BADGES } from "../lib/badges";

export default function Achievements() {
  const { user } = useAuth();
  const earned = new Set(user?.badges || []);

  return (
    <div className="space-y-8" data-testid="achievements-page">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 rounded-[2rem] p-8 md:p-10 text-white relative overflow-hidden"
      >
        <Icons.Trophy size={60} className="mb-4" strokeWidth={2.5} />
        <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl mb-3 tracking-tight">
          Tus logros / Your achievements
        </h1>
        <p className="text-white/90 text-base sm:text-lg max-w-xl">
          Desbloquea medallas mientras avanzas. ¡Mantén la racha encendida!
        </p>
        <div className="mt-6 inline-flex items-center gap-3 bg-white/20 backdrop-blur px-5 py-3 rounded-2xl">
          <Icons.Award strokeWidth={2.5} />
          <span className="font-bold text-xl" data-testid="earned-count">{earned.size}</span>
          <span className="opacity-90">/ {ALL_BADGES.length} medallas</span>
        </div>
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
      </motion.div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {ALL_BADGES.map((b, i) => {
          const meta = BADGE_META[b];
          const Icon = Icons[meta.icon] || Icons.Award;
          const got = earned.has(b);
          return (
            <motion.div
              key={b}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              whileHover={{ y: -4, scale: 1.02 }}
              className={`rounded-3xl p-6 text-center border ${got ? "bg-white border-slate-200" : "bg-slate-50 border-slate-100"}`}
              data-testid={`badge-${b}`}
            >
              <motion.div
                animate={got ? { rotate: [0, -8, 8, -8, 0] } : {}}
                transition={{ duration: 1, repeat: Infinity, repeatDelay: 3 }}
                className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                style={{
                  backgroundColor: got ? `${meta.color}20` : "#e2e8f0",
                  opacity: got ? 1 : 0.5,
                }}
              >
                <Icon size={32} strokeWidth={2.5} style={{ color: got ? meta.color : "#94a3b8" }} />
              </motion.div>
              <p className={`font-display font-bold text-sm ${got ? "text-slate-900" : "text-slate-400"}`}>
                {meta.name_es}
              </p>
              <p className={`text-xs mt-1 ${got ? "text-slate-500" : "text-slate-400"}`}>{meta.name_en}</p>
              {!got && <p className="text-[10px] text-slate-400 mt-2 uppercase tracking-wider">Bloqueado</p>}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
