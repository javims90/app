import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { ArrowLeft, Check, X, Star, ChevronRight, Trophy, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Lesson() {
  const { levelId, lessonId } = useParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [level, setLevel] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get("/curriculum").then((r) => {
      const lvl = r.data.levels.find((l) => l.id === levelId);
      const lsn = lvl?.lessons.find((l) => l.id === lessonId);
      setLevel(lvl || null);
      setLesson(lsn || null);
    });
  }, [levelId, lessonId]);

  const question = useMemo(() => lesson?.questions[qIndex], [lesson, qIndex]);

  if (!level || !lesson) return <div className="p-8 text-slate-500">Cargando...</div>;
  if (lesson === null) return <Navigate to={`/level/${levelId}`} replace />;

  const choose = (i) => {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    if (i === question.correct) {
      setCorrectCount((c) => c + 1);
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 }, colors: [level.color, "#FBBF24", "#22C55E"] });
    }
  };

  const next = async () => {
    if (qIndex < lesson.questions.length - 1) {
      setQIndex(qIndex + 1);
      setSelected(null);
      setRevealed(false);
    } else {
      // finish
      try {
        const { data } = await api.post("/progress/complete", {
          level_id: level.id,
          lesson_id: lesson.id,
          correct: correctCount + (selected === question.correct ? 0 : 0), // already counted
          total: lesson.questions.length,
        });
        setUser(data.user);
        setResult(data);
        if (data.lesson_completed) {
          confetti({ particleCount: 180, spread: 90, origin: { y: 0.5 }, colors: [level.color, "#FBBF24", "#22C55E", "#EC4899"] });
        }
      } catch (_) {}
      setFinished(true);
    }
  };

  const progressPct = ((qIndex + (revealed ? 1 : 0)) / lesson.questions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto" data-testid={`lesson-${lesson.id}`}>
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(`/level/${level.id}`)}
          className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
          data-testid="lesson-back"
        >
          <ArrowLeft strokeWidth={2.5} />
        </button>
        <div className="flex-1">
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: level.color }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
              data-testid="lesson-progress"
            />
          </div>
        </div>
        <div className="flex items-center gap-1 text-sm font-bold" style={{ color: level.color }}>
          <Star size={16} strokeWidth={2.5} />
          <span>{correctCount}</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!finished ? (
          <motion.div
            key={qIndex}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-3xl p-8 border border-slate-200"
          >
            <div className="flex items-center gap-2 mb-6">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                {lesson.title_es}
              </span>
              <span className="text-xs text-slate-400">Pregunta {qIndex + 1}/{lesson.questions.length}</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 mb-8 leading-tight">
              {question.q}
            </h2>

            <div className="space-y-3 mb-6">
              {question.options.map((opt, i) => {
                const isSelected = selected === i;
                const isCorrect = i === question.correct;
                let cls = "border-slate-200 bg-white hover:bg-slate-50";
                if (revealed) {
                  if (isCorrect) cls = "border-green-400 bg-green-50 text-green-700";
                  else if (isSelected) cls = "border-red-400 bg-red-50 text-red-700";
                  else cls = "border-slate-200 bg-white opacity-60";
                } else if (isSelected) {
                  cls = "border-indigo-500 bg-indigo-50";
                }
                return (
                  <motion.button
                    key={i}
                    whileTap={{ scale: 0.98 }}
                    disabled={revealed}
                    onClick={() => choose(i)}
                    data-testid={`option-${i}`}
                    className={`w-full text-left px-5 py-4 rounded-2xl border-2 font-semibold transition-colors flex items-center justify-between ${cls}`}
                  >
                    <span>{opt}</span>
                    {revealed && isCorrect && <Check className="text-green-600" strokeWidth={3} />}
                    {revealed && isSelected && !isCorrect && <X className="text-red-600" strokeWidth={3} />}
                  </motion.button>
                );
              })}
            </div>

            {revealed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl p-4 mb-4 flex items-center gap-3 ${
                  selected === question.correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                }`}
                data-testid="feedback"
              >
                {selected === question.correct ? (
                  <><Check strokeWidth={3} /> <span className="font-bold">¡Correcto! / Correct!</span></>
                ) : (
                  <><X strokeWidth={3} /> <span className="font-bold">Respuesta correcta: {question.options[question.correct]}</span></>
                )}
              </motion.div>
            )}

            <button
              disabled={!revealed}
              onClick={next}
              data-testid="next-button"
              className="btn-tactile w-full py-4 rounded-2xl font-bold text-white border-b-4 disabled:opacity-40 flex items-center justify-center gap-2"
              style={{
                backgroundColor: revealed ? level.color : "#cbd5e1",
                borderColor: revealed ? darken(level.color, 25) : "#94a3b8",
              }}
            >
              {qIndex < lesson.questions.length - 1 ? "Siguiente / Next" : "Terminar / Finish"}
              <ChevronRight strokeWidth={3} />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-10 border border-slate-200 text-center"
            data-testid="lesson-result"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
              className="w-24 h-24 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ backgroundColor: `${level.color}20` }}
            >
              <Trophy size={48} style={{ color: level.color }} strokeWidth={2.5} />
            </motion.div>
            <h2 className="font-display font-bold text-3xl text-slate-900 mb-2">
              ¡Lección terminada!
            </h2>
            <p className="text-slate-500 mb-6">Lesson complete</p>

            <div className="grid grid-cols-3 gap-3 mb-8 max-w-md mx-auto">
              <ResultStat label="Correctas" value={`${correctCount}/${lesson.questions.length}`} />
              <ResultStat label="XP ganada" value={`+${result?.earned_xp ?? 0}`} highlight />
              <ResultStat label="Total XP" value={result?.user?.xp ?? 0} />
            </div>

            <div className="flex gap-3 max-w-md mx-auto">
              <button
                onClick={() => navigate(`/level/${level.id}`)}
                className="flex-1 btn-tactile py-3 rounded-2xl font-bold bg-white border-2 border-b-4 border-slate-200 text-slate-700"
                data-testid="back-to-level"
              >
                Volver / Back
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex-1 btn-tactile py-3 rounded-2xl font-bold text-white border-b-4"
                style={{ backgroundColor: level.color, borderColor: darken(level.color, 25) }}
                data-testid="play-again"
              >
                <Sparkles size={16} className="inline mr-1" /> Repetir
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultStat({ label, value, highlight }) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-yellow-50 border border-yellow-200" : "bg-slate-50"}`}>
      <p className="font-display font-bold text-2xl text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mt-1">{label}</p>
    </div>
  );
}

function darken(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * -percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}
