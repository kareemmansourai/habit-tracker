import { useState, useEffect, useRef } from "react";

const HABITS = {
  reading: {
    id: "reading",
    name: "Deep Reading",
    icon: "📖",
    unit: "pages",
    altUnit: "minutes",
    color: "#C8A96E",
    bgColor: "#1A1208",
    accentColor: "#F5E6C8",
    levels: [
      { level: 1, label: "Spark", target: 5, altTarget: 10, duration: "Week 1–2" },
      { level: 2, label: "Kindle", target: 10, altTarget: 20, duration: "Week 3–4" },
      { level: 3, label: "Flame", target: 15, altTarget: 30, duration: "Week 5–6" },
      { level: 4, label: "Burn", target: 20, altTarget: 40, duration: "Week 7–8" },
      { level: 5, label: "Blaze", target: 30, altTarget: 60, duration: "Week 9+" },
    ],
  },
  detox: {
    id: "detox",
    name: "Brain Detox",
    icon: "🧠",
    unit: "minutes",
    color: "#7EB8C9",
    bgColor: "#080E12",
    accentColor: "#D4EEF5",
    levels: [
      { level: 1, label: "Stillness", target: 5, duration: "Week 1–2" },
      { level: 2, label: "Quiet", target: 5, duration: "Week 3–4" },
      { level: 3, label: "Calm", target: 8, duration: "Week 5–6" },
      { level: 4, label: "Serenity", target: 12, duration: "Week 7–8" },
      { level: 5, label: "Flow", target: 20, duration: "Week 9+" },
    ],
  },
};

const getTodayKey = () => new Date().toISOString().split("T")[0];

const getInitialState = () => {
  try {
    const saved = localStorage.getItem("habitState");
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    reading: { level: 1, useAlt: false, log: {}, streak: 0, lastCompleted: null },
    detox: { level: 1, log: {}, streak: 0, lastCompleted: null },
  };
};

function pad(n) { return String(n).padStart(2, "0"); }

function TimerModal({ habit, minutes, onClose }) {
  const totalSecs = minutes * 60;
  const [remaining, setRemaining] = useState(totalSecs);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) { clearInterval(intervalRef.current); setDone(true); setRunning(false); return 0; }
          return r - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const pct = ((totalSecs - remaining) / totalSecs) * 100;
  const r = 80;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
    }}>
      <div style={{
        background: habit.bgColor, border: `1px solid ${habit.color}33`,
        borderRadius: 24, padding: "40px 48px", textAlign: "center", maxWidth: 360,
        boxShadow: `0 0 80px ${habit.color}22`
      }}>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 14, color: habit.color, letterSpacing: 4, textTransform: "uppercase", marginBottom: 32 }}>
          {done ? "Session Complete" : "Brain Detox"}
        </div>

        <div style={{ position: "relative", width: 200, height: 200, margin: "0 auto 32px" }}>
          <svg width="200" height="200" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="100" cy="100" r={r} fill="none" stroke={`${habit.color}18`} strokeWidth="6" />
            <circle cx="100" cy="100" r={r} fill="none" stroke={habit.color} strokeWidth="6"
              strokeDasharray={circ} strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 1s linear", strokeLinecap: "round" }} />
          </svg>
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center"
          }}>
            {done ? (
              <div style={{ fontSize: 48 }}>✨</div>
            ) : (
              <>
                <div style={{ fontFamily: "monospace", fontSize: 42, color: habit.accentColor, lineHeight: 1 }}>
                  {pad(Math.floor(remaining / 60))}:{pad(remaining % 60)}
                </div>
                <div style={{ fontSize: 11, color: `${habit.color}88`, marginTop: 6, letterSpacing: 2 }}>REMAINING</div>
              </>
            )}
          </div>
        </div>

        {done ? (
          <div>
            <div style={{ color: habit.accentColor, fontFamily: "'Playfair Display', serif", fontSize: 18, marginBottom: 8 }}>
              You did it. {minutes} minutes of pure presence.
            </div>
            <div style={{ color: `${habit.color}88`, fontSize: 13, marginBottom: 24 }}>
              Your mind just got a little cleaner.
            </div>
            <button onClick={onClose} style={{
              background: habit.color, color: "#000", border: "none", borderRadius: 12,
              padding: "12px 32px", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1
            }}>Log & Close</button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button onClick={() => setRunning(r => !r)} style={{
              background: running ? `${habit.color}22` : habit.color,
              color: running ? habit.color : "#000", border: `1px solid ${habit.color}`,
              borderRadius: 12, padding: "12px 32px", fontSize: 14, fontWeight: 700, cursor: "pointer"
            }}>{running ? "Pause" : remaining === totalSecs ? "Begin" : "Resume"}</button>
            <button onClick={onClose} style={{
              background: "transparent", color: `${habit.color}66`,
              border: `1px solid ${habit.color}33`, borderRadius: 12,
              padding: "12px 20px", fontSize: 14, cursor: "pointer"
            }}>✕</button>
          </div>
        )}
      </div>
    </div>
  );
}

function HabitCard({ habitDef, state, onToggleUnit, onLevelChange, onLog, onStartTimer }) {
  const todayKey = getTodayKey();
  const completed = !!state.log[todayKey];
  const currentLevel = habitDef.levels[state.level - 1];
  const useAlt = state.useAlt || false;
  const target = useAlt ? currentLevel.altTarget : currentLevel.target;
  const unit = useAlt ? habitDef.altUnit : habitDef.unit;
  const isDetox = habitDef.id === "detox";

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = d.toISOString().split("T")[0];
    return { key: k, done: !!state.log[k], isToday: k === todayKey };
  });

  const totalDone = Object.values(state.log).filter(Boolean).length;

  return (
    <div style={{
      background: `linear-gradient(135deg, ${habitDef.bgColor} 0%, #0a0a0a 100%)`,
      border: `1px solid ${habitDef.color}28`,
      borderRadius: 20, padding: 28, flex: 1, minWidth: 280,
      boxShadow: completed ? `0 8px 40px ${habitDef.color}18` : "none",
      transition: "box-shadow 0.4s ease",
      position: "relative", overflow: "hidden"
    }}>
      {completed && (
        <div style={{
          position: "absolute", top: 0, right: 0, width: 120, height: 120,
          background: `radial-gradient(circle at top right, ${habitDef.color}12, transparent)`,
          pointerEvents: "none"
        }} />
      )}

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 28, marginBottom: 4 }}>{habitDef.icon}</div>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: habitDef.accentColor }}>{habitDef.name}</div>
          <div style={{ fontSize: 12, color: `${habitDef.color}88`, letterSpacing: 3, textTransform: "uppercase", marginTop: 2 }}>
            Level {state.level} · {currentLevel.label}
          </div>
        </div>
        <div style={{
          background: completed ? habitDef.color : `${habitDef.color}18`,
          color: completed ? "#000" : habitDef.color,
          borderRadius: 50, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, cursor: "pointer", transition: "all 0.2s", border: `1px solid ${habitDef.color}44`,
          fontWeight: 700
        }} onClick={onLog} title="Mark today as done">
          {completed ? "✓" : "○"}
        </div>
      </div>

      <div style={{ background: `${habitDef.color}10`, borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: "monospace", fontSize: 36, color: habitDef.color, lineHeight: 1 }}>{target}</span>
          <span style={{ color: `${habitDef.color}88`, fontSize: 13 }}>{unit} / day</span>
        </div>
        <div style={{ fontSize: 11, color: `${habitDef.color}55`, marginTop: 4 }}>{currentLevel.duration}</div>
        {habitDef.altUnit && (
          <button onClick={onToggleUnit} style={{
            marginTop: 8, background: "transparent", border: `1px solid ${habitDef.color}33`,
            color: `${habitDef.color}77`, borderRadius: 8, padding: "4px 10px", fontSize: 11,
            cursor: "pointer", letterSpacing: 1
          }}>
            Switch to {useAlt ? habitDef.unit : habitDef.altUnit}
          </button>
        )}
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, color: `${habitDef.color}55`, letterSpacing: 2, marginBottom: 8, textTransform: "uppercase" }}>This Week</div>
        <div style={{ display: "flex", gap: 6 }}>
          {weekDays.map((d, i) => {
            const labels = ["S", "M", "T", "W", "T", "F", "S"];
            const dayIdx = new Date(d.key).getDay();
            return (
              <div key={i} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ fontSize: 9, color: `${habitDef.color}55`, marginBottom: 4 }}>{labels[dayIdx]}</div>
                <div style={{
                  height: 28, borderRadius: 6,
                  background: d.done ? habitDef.color : `${habitDef.color}14`,
                  border: d.isToday ? `2px solid ${habitDef.color}` : "2px solid transparent",
                  transition: "background 0.3s"
                }} />
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "monospace", fontSize: 24, color: habitDef.color }}>{state.streak}</div>
          <div style={{ fontSize: 10, color: `${habitDef.color}55`, letterSpacing: 2 }}>STREAK</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "monospace", fontSize: 24, color: habitDef.color }}>{totalDone}</div>
          <div style={{ fontSize: 10, color: `${habitDef.color}55`, letterSpacing: 2 }}>TOTAL DAYS</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "monospace", fontSize: 24, color: habitDef.color }}>{state.level}/5</div>
          <div style={{ fontSize: 10, color: `${habitDef.color}55`, letterSpacing: 2 }}>LEVEL</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {isDetox ? (
          <button onClick={onStartTimer} style={{
            width: "100%", background: habitDef.color, color: "#000",
            border: "none", borderRadius: 12, padding: "12px 0",
            fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1
          }}>▶ Start Timer</button>
        ) : (
          <button onClick={onLog} style={{
            width: "100%", background: completed ? `${habitDef.color}18` : habitDef.color,
            color: completed ? habitDef.color : "#000",
            border: `1px solid ${habitDef.color}44`,
            borderRadius: 12, padding: "12px 0",
            fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1
          }}>{completed ? "✓ Done Today" : "Log Today"}</button>
        )}
        <button onClick={state.level < 5 ? onLevelChange : undefined} style={{
          width: "100%", background: "transparent",
          border: `1px solid ${state.level < 5 ? habitDef.color + "44" : "#222"}`,
          color: state.level < 5 ? habitDef.color : "#333",
          borderRadius: 12, padding: "12px 0",
          fontSize: 12, cursor: state.level < 5 ? "pointer" : "default", letterSpacing: 1
        }}>{state.level < 5 ? "Level Up →" : "✓ Max Level"}</button>
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(getInitialState);
  const [timer, setTimer] = useState(null);

  useEffect(() => {
    try { localStorage.setItem("habitState", JSON.stringify(state)); } catch {}
  }, [state]);

  const updateStreak = (habit, log) => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const k = d.toISOString().split("T")[0];
      if (log[k]) streak++;
      else break;
    }
    return streak;
  };

  const handleLog = (habitId) => {
    const todayKey = getTodayKey();
    setState(prev => {
      const h = prev[habitId];
      const newLog = { ...h.log, [todayKey]: !h.log[todayKey] };
      const streak = updateStreak(habitId, newLog);
      return { ...prev, [habitId]: { ...h, log: newLog, streak } };
    });
  };

  const handleLevelChange = (habitId) => {
    setState(prev => {
      const h = prev[habitId];
      if (h.level >= 5) return prev;
      return { ...prev, [habitId]: { ...h, level: h.level + 1 } };
    });
  };

  const handleToggleUnit = () => {
    setState(prev => ({
      ...prev,
      reading: { ...prev.reading, useAlt: !prev.reading.useAlt }
    }));
  };

  const handleTimerClose = (didComplete) => {
    if (didComplete) handleLog("detox");
    setTimer(null);
  };

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const bothDone = state.reading.log[getTodayKey()] && state.detox.log[getTodayKey()];

  return (
    <div style={{
      minHeight: "100vh", background: "#080808",
      fontFamily: "'DM Sans', sans-serif", color: "#e8e8e8",
      padding: "40px 24px"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=DM+Sans:wght@300;400;500;700&display=swap" rel="stylesheet" />

      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{ fontSize: 11, letterSpacing: 5, color: "#666", textTransform: "uppercase", marginBottom: 12 }}>
            Atomic Habits Tracker
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', serif", fontSize: 38, fontWeight: 400,
            color: "#f0f0f0", margin: "0 0 8px", lineHeight: 1.2
          }}>
            Build the <em style={{ fontStyle: "italic", color: "#C8A96E" }}>mind</em> you deserve
          </h1>
          <div style={{ color: "#555", fontSize: 14 }}>{today}</div>
        </div>

        {bothDone && (
          <div style={{
            background: "linear-gradient(135deg, #1a1208, #080e12)",
            border: "1px solid #C8A96E33",
            borderRadius: 16, padding: "16px 24px", marginBottom: 32,
            textAlign: "center", animation: "fadeIn 0.5s ease"
          }}>
            <span style={{ fontFamily: "'Playfair Display', serif", color: "#C8A96E", fontSize: 16 }}>
              ✨ Both habits complete today. Your future self is grateful.
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <HabitCard
            habitDef={HABITS.reading}
            state={state.reading}
            onToggleUnit={handleToggleUnit}
            onLevelChange={() => handleLevelChange("reading")}
            onLog={() => handleLog("reading")}
          />
          <HabitCard
            habitDef={HABITS.detox}
            state={state.detox}
            onToggleUnit={() => {}}
            onLevelChange={() => handleLevelChange("detox")}
            onLog={() => handleLog("detox")}
            onStartTimer={() => setTimer(HABITS.detox.levels[state.detox.level - 1].target)}
          />
        </div>

        <div style={{ marginTop: 40, background: "#0f0f0f", borderRadius: 16, padding: 24, border: "1px solid #222" }}>
          <div style={{ fontSize: 11, letterSpacing: 3, color: "#555", textTransform: "uppercase", marginBottom: 16 }}>
            The Progression Path
          </div>
          <div style={{ display: "flex", gap: 0, overflowX: "auto" }}>
            {HABITS.reading.levels.map((lvl, i) => (
              <div key={i} style={{ flex: 1, minWidth: 100, padding: "12px 8px", textAlign: "center", borderRight: "1px solid #1a1a1a" }}>
                <div style={{ fontSize: 10, color: state.reading.level > i ? "#C8A96E" : "#333", marginBottom: 4, letterSpacing: 2 }}>
                  LVL {lvl.level}
                </div>
                <div style={{ fontSize: 13, color: state.reading.level > i ? "#C8A96E" : state.reading.level === i + 1 ? "#C8A96E" : "#444", fontWeight: state.reading.level === i + 1 ? 700 : 400 }}>
                  {lvl.label}
                </div>
                <div style={{ fontSize: 10, color: "#333", marginTop: 4 }}>
                  📖 {lvl.target}p · 🧠 {HABITS.detox.levels[i].target}m
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: "center", marginTop: 32, color: "#333", fontSize: 12, letterSpacing: 1 }}>
          "You do not rise to the level of your goals. You fall to the level of your systems."
        </div>
      </div>

      {timer !== null && (
        <TimerModal
          habit={HABITS.detox}
          minutes={timer}
          onClose={() => handleTimerClose(true)}
        />
      )}
    </div>
  );
}
