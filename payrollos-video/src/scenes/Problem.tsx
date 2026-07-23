import { useCurrentFrame, interpolate } from "remotion";
import { Narration } from "../components/Narration";

const PROBLEMS = [
  { icon: "🌏", text: "Different tax rules per country" },
  { icon: "📅", text: "Multiple pay schedules and cycles" },
  { icon: "⚖️", text: "Complex compliance requirements" },
  { icon: "📊", text: "Manual calculations prone to errors" },
  { icon: "🔐", text: "Scattered employee data across systems" },
  { icon: "⏱️", text: "Payroll runs taking days, not hours" },
];

export const Problem = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const titleY = interpolate(frame, [0, 20], [30, 0], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#020617",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Inter', -apple-system, sans-serif",
        padding: "0 80px",
        position: "relative",
      }}
    >
      {/* Background grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(37,99,235,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.04) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div
        style={{
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          marginBottom: 48,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#ef4444", fontSize: 13, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>
          THE PROBLEM
        </p>
        <h2
          style={{
            fontSize: 42,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-1.5px",
            lineHeight: 1.2,
          }}
        >
          Global payroll is{" "}
          <span
            style={{
              background: "linear-gradient(90deg, #ef4444, #f97316)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            painful
          </span>
        </h2>
      </div>

      <Narration
        lines={[
          { text: "Managing payroll across borders is painful. Every country has its own tax rules, deadlines, and compliance requirements.", startFrame: 10, endFrame: 75 },
          { text: "Teams waste days on manual calculations, scattered data, and costly compliance errors.", startFrame: 75, endFrame: 150 },
        ]}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 16,
          width: "100%",
          maxWidth: 860,
          position: "relative",
          zIndex: 1,
        }}
      >
        {PROBLEMS.map((p, i) => {
          const itemOpacity = interpolate(frame, [20 + i * 8, 38 + i * 8], [0, 1], { extrapolateRight: "clamp" });
          const itemY = interpolate(frame, [20 + i * 8, 38 + i * 8], [20, 0], { extrapolateRight: "clamp" });

          return (
            <div
              key={i}
              style={{
                opacity: itemOpacity,
                transform: `translateY(${itemY}px)`,
                background: "rgba(239,68,68,0.06)",
                border: "1px solid rgba(239,68,68,0.2)",
                borderRadius: 12,
                padding: "20px 24px",
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <span style={{ fontSize: 26 }}>{p.icon}</span>
              <span style={{ color: "#cbd5e1", fontSize: 15, fontWeight: 500, lineHeight: 1.4 }}>
                {p.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
