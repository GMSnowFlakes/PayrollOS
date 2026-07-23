import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { Narration } from "../components/Narration";

export const CTA = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 14, stiffness: 60 } });
  const logoOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  const tagOpacity = interpolate(frame, [20, 40], [0, 1], { extrapolateRight: "clamp" });
  const tagY = interpolate(frame, [20, 40], [20, 0], { extrapolateRight: "clamp" });

  const ctaOpacity = interpolate(frame, [40, 60], [0, 1], { extrapolateRight: "clamp" });
  const ctaScale = spring({ frame: frame - 40, fps, config: { damping: 12, stiffness: 80 } });

  const glowPulse = interpolate(
    frame % 60,
    [0, 30, 60],
    [0.2, 0.5, 0.2],
    { extrapolateRight: "clamp" }
  );

  const stackOpacity = interpolate(frame, [60, 80], [0, 1], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "linear-gradient(135deg, #020617 0%, #0a0f1e 50%, #020617 100%)",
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

      {/* Pulsing glow */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.2) 0%, transparent 70%)",
          opacity: glowPulse,
        }}
      />

      {/* Logo */}
      <div
        style={{
          opacity: logoOpacity,
          transform: `scale(${logoScale})`,
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 20,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: "linear-gradient(135deg, #2563eb, #3b82f6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            boxShadow: "0 0 28px rgba(37,99,235,0.5)",
          }}
        >
          💰
        </div>
        <span style={{ fontSize: 44, fontWeight: 900, color: "#ffffff", letterSpacing: "-1.5px" }}>
          PayrollOS<span style={{ color: "#3b82f6" }}> Global</span>
        </span>
      </div>

      {/* Tagline */}
      <div
        style={{
          opacity: tagOpacity,
          transform: `translateY(${tagY}px)`,
          color: "#94a3b8",
          fontSize: 22,
          fontWeight: 400,
          marginBottom: 40,
          position: "relative",
          zIndex: 1,
        }}
      >
        Production-ready. Multi-country. Built for scale.
      </div>

      {/* CTA Button */}
      <div
        style={{
          opacity: ctaOpacity,
          transform: `scale(${Math.min(ctaScale, 1)})`,
          position: "relative",
          zIndex: 1,
          marginBottom: 40,
        }}
      >
        <div
          style={{
            padding: "16px 40px",
            borderRadius: 999,
            background: "linear-gradient(90deg, #2563eb, #3b82f6)",
            color: "#ffffff",
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: "0.5px",
            boxShadow: "0 0 32px rgba(37,99,235,0.4)",
          }}
        >
          Start building. →
        </div>
      </div>

      <Narration
        lines={[
          { text: "PayrollOS Global is built and ready. 14 modules, 6 countries, 8 roles — production-grade from day one.", startFrame: 20, endFrame: 105 },
          { text: "Next.js 14, TypeScript, PostgreSQL, Prisma, BullMQ, Turborepo. Every layer typed, tested, and designed to scale.", startFrame: 105, endFrame: 180 },
          { text: "Start building the future of global payroll.", startFrame: 180, endFrame: 210 },
        ]}
      />

      {/* Tech stack */}
      <div
        style={{
          opacity: stackOpacity,
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: 700,
          position: "relative",
          zIndex: 1,
        }}
      >
        {["Next.js 14", "TypeScript", "PostgreSQL", "Prisma", "BullMQ", "NextAuth.js", "Turborepo", "Zod"].map((t) => (
          <div
            key={t}
            style={{
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(37,99,235,0.08)",
              border: "1px solid rgba(37,99,235,0.2)",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </div>
  );
};
