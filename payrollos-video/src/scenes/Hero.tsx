import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { Narration } from "../components/Narration";

export const Hero = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 12, stiffness: 80 } });
  const logoOpacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: "clamp" });

  const taglineOpacity = interpolate(frame, [20, 40], [0, 1], { extrapolateRight: "clamp" });
  const taglineY = interpolate(frame, [20, 40], [20, 0], { extrapolateRight: "clamp" });

  const subOpacity = interpolate(frame, [40, 60], [0, 1], { extrapolateRight: "clamp" });

  const glowOpacity = interpolate(
    frame,
    [0, 30, 60, 90],
    [0, 0.6, 0.3, 0.5],
    { extrapolateRight: "clamp" }
  );

  const pillOpacity = interpolate(frame, [60, 80], [0, 1], { extrapolateRight: "clamp" });
  const pillY = interpolate(frame, [60, 80], [10, 0], { extrapolateRight: "clamp" });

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
      {/* Grid background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(37,99,235,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.06) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Blue glow orb */}
      <div
        style={{
          position: "absolute",
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.18) 0%, transparent 70%)",
          opacity: glowOpacity,
        }}
      />

      {/* Second glow — accent */}
      <div
        style={{
          position: "absolute",
          top: "60%",
          left: "30%",
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)",
          opacity: glowOpacity * 0.7,
        }}
      />

      {/* Logo */}
      <div
        style={{
          opacity: logoOpacity,
          transform: `scale(${logoScale})`,
          display: "flex",
          alignItems: "center",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: "linear-gradient(135deg, #2563eb, #3b82f6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            boxShadow: "0 0 32px rgba(37,99,235,0.5)",
          }}
        >
          💰
        </div>
        <span
          style={{
            fontSize: 52,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-2px",
          }}
        >
          PayrollOS
          <span style={{ color: "#3b82f6" }}> Global</span>
        </span>
      </div>

      {/* Tagline */}
      <div
        style={{
          opacity: taglineOpacity,
          transform: `translateY(${taglineY}px)`,
          fontSize: 26,
          fontWeight: 400,
          color: "#94a3b8",
          letterSpacing: "0.5px",
          marginBottom: 40,
        }}
      >
        Payroll. Simplified. Everywhere.
      </div>

      <Narration
        lines={[
          { text: "Introducing PayrollOS Global — a production-ready, multi-country payroll platform built for modern SMEs.", startFrame: 30, endFrame: 90 },
          { text: "Six countries. One unified platform. Zero payroll headaches.", startFrame: 90, endFrame: 120 },
        ]}
      />

      {/* Country pills */}
      <div
        style={{
          opacity: pillOpacity,
          transform: `translateY(${pillY}px)`,
          display: "flex",
          gap: 12,
        }}
      >
        {["🇵🇭 PH", "🇺🇸 US", "🇦🇺 AU", "🇨🇦 CA", "🇬🇧 GB", "🇸🇬 SG"].map((c) => (
          <div
            key={c}
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              background: "rgba(37,99,235,0.12)",
              border: "1px solid rgba(37,99,235,0.3)",
              color: "#93c5fd",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {c}
          </div>
        ))}
      </div>
    </div>
  );
};
