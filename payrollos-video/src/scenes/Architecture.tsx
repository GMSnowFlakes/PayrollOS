import { useCurrentFrame, interpolate } from "remotion";
import { Narration } from "../components/Narration";

const LAYERS = [
  {
    label: "Frontend",
    tech: "Next.js 14 · App Router · Server Components · TypeScript",
    color: "#3b82f6",
    icon: "🖥️",
  },
  {
    label: "Backend / API",
    tech: "Server Actions · NextAuth.js v5 · RBAC Middleware · BullMQ",
    color: "#8b5cf6",
    icon: "⚙️",
  },
  {
    label: "Database Layer",
    tech: "PostgreSQL 16 · Prisma ORM · UUID PKs · Soft Deletes",
    color: "#10b981",
    icon: "🗄️",
  },
  {
    label: "Worker & Queue",
    tech: "BullMQ · Redis · Async Payroll Calculation Engine",
    color: "#f59e0b",
    icon: "🔄",
  },
  {
    label: "Compliance Packs",
    tech: "PH · US · AU · CA · GB · SG — 28 Vitest Tests Passing",
    color: "#ef4444",
    icon: "✅",
  },
];

export const Architecture = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const titleY = interpolate(frame, [0, 20], [20, 0], { extrapolateRight: "clamp" });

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
        overflow: "hidden",
      }}
    >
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
          marginBottom: 36,
          textAlign: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        <p style={{ color: "#3b82f6", fontSize: 12, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
          TURBOREPO MONOREPO
        </p>
        <h2 style={{ fontSize: 38, fontWeight: 800, color: "#ffffff", letterSpacing: "-1px" }}>
          Production-grade architecture
        </h2>
      </div>

      <Narration
        lines={[
          { text: "The platform is built as a Turborepo monorepo — Next.js 14 App Router on the frontend, Prisma with PostgreSQL on the backend.", startFrame: 10, endFrame: 120 },
          { text: "BullMQ and Redis power the async payroll calculation worker, while NextAuth.js v5 handles authentication with full RBAC middleware.", startFrame: 120, endFrame: 240 },
        ]}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          width: "100%",
          maxWidth: 800,
          position: "relative",
          zIndex: 1,
        }}
      >
        {LAYERS.map((layer, i) => {
          const delay = i * 10;
          const opacity = interpolate(frame, [10 + delay, 28 + delay], [0, 1], { extrapolateRight: "clamp" });
          const x = interpolate(frame, [10 + delay, 28 + delay], [-40, 0], { extrapolateRight: "clamp" });

          return (
            <div
              key={i}
              style={{
                opacity,
                transform: `translateX(${x}px)`,
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 20px",
                borderRadius: 12,
                background: `${layer.color}08`,
                border: `1px solid ${layer.color}25`,
                borderLeft: `3px solid ${layer.color}`,
              }}
            >
              <span style={{ fontSize: 24, flexShrink: 0 }}>{layer.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: layer.color, fontWeight: 700, fontSize: 15, marginBottom: 2 }}>
                  {layer.label}
                </div>
                <div style={{ color: "#475569", fontSize: 13 }}>{layer.tech}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
