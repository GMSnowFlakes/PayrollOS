import { useCurrentFrame, interpolate } from "remotion";
import { Narration } from "../components/Narration";

const MODULES = [
  { icon: "👥", name: "Employee Management", color: "#3b82f6" },
  { icon: "💰", name: "Payroll Processing", color: "#10b981" },
  { icon: "⏰", name: "Time & Attendance", color: "#f59e0b" },
  { icon: "🏖️", name: "Leave Management", color: "#8b5cf6" },
  { icon: "📋", name: "Compliance Engine", color: "#ef4444" },
  { icon: "📊", name: "Reports & Analytics", color: "#06b6d4" },
  { icon: "📑", name: "Payslips & Pay Runs", color: "#3b82f6" },
  { icon: "🔔", name: "Notifications", color: "#f59e0b" },
  { icon: "🚀", name: "Onboarding Flow", color: "#10b981" },
  { icon: "📁", name: "Document Center", color: "#8b5cf6" },
  { icon: "⚙️", name: "Settings & Config", color: "#64748b" },
  { icon: "🛡️", name: "Admin Panel", color: "#ef4444" },
  { icon: "🤝", name: "Reseller Portal", color: "#06b6d4" },
  { icon: "✅", name: "Approval Workflows", color: "#10b981" },
];

export const Modules = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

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
        padding: "0 60px",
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
            "linear-gradient(rgba(37,99,235,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.04) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div style={{ opacity: titleOpacity, marginBottom: 32, textAlign: "center", position: "relative", zIndex: 1 }}>
        <p style={{ color: "#3b82f6", fontSize: 12, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
          14 PRODUCTION MODULES
        </p>
        <h2 style={{ fontSize: 38, fontWeight: 800, color: "#ffffff", letterSpacing: "-1px" }}>
          Everything you need to run payroll
        </h2>
      </div>

      <Narration
        lines={[
          { text: "Every module is production-ready — from employee management and payroll processing to leave approvals and compliance tracking.", startFrame: 10, endFrame: 120 },
          { text: "The document center, onboarding flows, notification system, and reseller portal are all included out of the box.", startFrame: 120, endFrame: 240 },
          { text: "14 fully integrated modules — no bolt-ons, no workarounds. Every feature built with TypeScript end-to-end.", startFrame: 240, endFrame: 360 },
        ]}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 10,
          width: "100%",
          maxWidth: 1000,
          position: "relative",
          zIndex: 1,
        }}
      >
        {MODULES.map((mod, i) => {
          const delay = i * 4;
          const opacity = interpolate(frame, [10 + delay, 26 + delay], [0, 1], { extrapolateRight: "clamp" });
          const y = interpolate(frame, [10 + delay, 26 + delay], [12, 0], { extrapolateRight: "clamp" });
          const scale = interpolate(frame, [10 + delay, 26 + delay], [0.9, 1], { extrapolateRight: "clamp" });

          return (
            <div
              key={i}
              style={{
                opacity,
                transform: `translateY(${y}px) scale(${scale})`,
                background: "rgba(15,23,42,0.9)",
                border: `1px solid ${mod.color}30`,
                borderRadius: 12,
                padding: "14px 12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: `${mod.color}18`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                }}
              >
                {mod.icon}
              </div>
              <span style={{ color: "#cbd5e1", fontSize: 11, fontWeight: 600, lineHeight: 1.3 }}>
                {mod.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
