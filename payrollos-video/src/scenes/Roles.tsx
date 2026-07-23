import { useCurrentFrame, interpolate } from "remotion";
import { Narration } from "../components/Narration";

const ROLES = [
  { icon: "👑", role: "Super Admin", desc: "Platform-wide control", color: "#ef4444" },
  { icon: "🏢", role: "Company Admin", desc: "Full company management", color: "#3b82f6" },
  { icon: "👥", role: "HR Manager", desc: "Employee & HR operations", color: "#8b5cf6" },
  { icon: "💼", role: "Payroll Officer", desc: "Payroll processing", color: "#10b981" },
  { icon: "🔍", role: "Finance Auditor", desc: "Read-only audit access", color: "#f59e0b" },
  { icon: "🤝", role: "Reseller Admin", desc: "Manage client companies", color: "#06b6d4" },
  { icon: "👨‍💼", role: "Manager", desc: "Team leave approvals", color: "#64748b" },
  { icon: "🧑", role: "Employee", desc: "Self-service portal", color: "#84cc16" },
];

export const Roles = () => {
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
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(37,99,235,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.04) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div style={{ opacity: titleOpacity, marginBottom: 36, textAlign: "center", position: "relative", zIndex: 1 }}>
        <p style={{ color: "#3b82f6", fontSize: 12, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
          ROLE-BASED ACCESS CONTROL
        </p>
        <h2 style={{ fontSize: 38, fontWeight: 800, color: "#ffffff", letterSpacing: "-1px" }}>
          8 user roles. Zero compromise.
        </h2>
      </div>

      <Narration
        lines={[
          { text: "Access is controlled by 8 distinct roles — from Super Admin down to Employee self-service — each with scoped permissions enforced at every layer.", startFrame: 10, endFrame: 120 },
          { text: "Reseller Admins manage client companies. Finance Auditors get read-only access. Managers approve team leave. Everyone sees exactly what they need.", startFrame: 120, endFrame: 240 },
        ]}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 14,
          width: "100%",
          maxWidth: 860,
          position: "relative",
          zIndex: 1,
        }}
      >
        {ROLES.map((r, i) => {
          const delay = i * 5;
          const opacity = interpolate(frame, [10 + delay, 26 + delay], [0, 1], { extrapolateRight: "clamp" });
          const y = interpolate(frame, [10 + delay, 26 + delay], [16, 0], { extrapolateRight: "clamp" });

          return (
            <div
              key={i}
              style={{
                opacity,
                transform: `translateY(${y}px)`,
                background: `${r.color}08`,
                border: `1px solid ${r.color}25`,
                borderRadius: 14,
                padding: "18px 16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${r.color}18`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                }}
              >
                {r.icon}
              </div>
              <div style={{ color: r.color, fontWeight: 700, fontSize: 14 }}>{r.role}</div>
              <div style={{ color: "#475569", fontSize: 12 }}>{r.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
