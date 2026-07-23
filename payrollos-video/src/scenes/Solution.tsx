import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { Narration } from "../components/Narration";

export const Solution = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({ frame, fps, config: { damping: 14, stiffness: 60 } });
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  const sub1Opacity = interpolate(frame, [25, 45], [0, 1], { extrapolateRight: "clamp" });
  const sub2Opacity = interpolate(frame, [40, 60], [0, 1], { extrapolateRight: "clamp" });

  const glowSize = interpolate(frame, [0, 60], [300, 500], { extrapolateRight: "clamp" });
  const glowOpacity = interpolate(frame, [0, 30], [0, 0.25], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "linear-gradient(135deg, #020617 0%, #0a0f1e 60%, #020617 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Inter', -apple-system, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(37,99,235,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.05) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Center glow */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: glowSize,
          height: glowSize,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.3) 0%, transparent 70%)",
          opacity: glowOpacity,
        }}
      />

      <div
        style={{
          opacity,
          transform: `scale(${scale})`,
          textAlign: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 20px",
            borderRadius: 999,
            background: "rgba(37,99,235,0.15)",
            border: "1px solid rgba(37,99,235,0.4)",
            marginBottom: 32,
          }}
        >
          <span style={{ fontSize: 14, color: "#60a5fa", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
            The Solution
          </span>
        </div>

        <h2
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: "#ffffff",
            letterSpacing: "-2px",
            lineHeight: 1.15,
            maxWidth: 720,
            marginBottom: 0,
          }}
        >
          One platform.{" "}
          <span
            style={{
              background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Six countries.
          </span>{" "}
          Zero complexity.
        </h2>
      </div>

      <div
        style={{
          opacity: sub1Opacity,
          marginTop: 40,
          display: "flex",
          gap: 20,
          position: "relative",
          zIndex: 1,
        }}
      >
        {[
          { num: "14", label: "Modules" },
          { num: "8", label: "User Roles" },
          { num: "6", label: "Countries" },
          { num: "∞", label: "Scalability" },
        ].map((s) => (
          <div
            key={s.num}
            style={{
              padding: "20px 28px",
              borderRadius: 16,
              background: "rgba(37,99,235,0.08)",
              border: "1px solid rgba(37,99,235,0.2)",
              textAlign: "center",
              minWidth: 110,
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 900, color: "#3b82f6" }}>{s.num}</div>
            <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <Narration
        lines={[
          { text: "PayrollOS Global solves this with 14 integrated modules, 8 user roles, and built-in compliance for 6 countries — all in one TypeScript monorepo.", startFrame: 20, endFrame: 120 },
        ]}
      />

      <div style={{ opacity: sub2Opacity, marginTop: 24, position: "relative", zIndex: 1 }}>
        <p style={{ color: "#475569", fontSize: 16, fontWeight: 500 }}>
          Built with Next.js 14 · TypeScript · PostgreSQL · Turborepo
        </p>
      </div>
    </div>
  );
};
