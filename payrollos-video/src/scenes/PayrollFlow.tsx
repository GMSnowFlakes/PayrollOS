import { useCurrentFrame, interpolate } from "remotion";
import { Narration } from "../components/Narration";

const STATES = [
  { label: "PENDING", color: "#64748b" },
  { label: "PROCESSING", color: "#f59e0b" },
  { label: "PREVIEW", color: "#3b82f6" },
  { label: "AWAITING\nAPPROVAL", color: "#8b5cf6" },
  { label: "APPROVED", color: "#06b6d4" },
  { label: "FINALIZED", color: "#10b981" },
];

export const PayrollFlow = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  const activeIndex = Math.floor(interpolate(frame, [20, 100], [0, STATES.length - 0.01], { extrapolateRight: "clamp" }));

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

      <div style={{ opacity: titleOpacity, marginBottom: 48, textAlign: "center", position: "relative", zIndex: 1 }}>
        <p style={{ color: "#3b82f6", fontSize: 12, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
          STATE MACHINE
        </p>
        <h2 style={{ fontSize: 38, fontWeight: 800, color: "#ffffff", letterSpacing: "-1px" }}>
          Payroll lifecycle — every step tracked
        </h2>
      </div>

      {/* State machine flow */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 0,
          position: "relative",
          zIndex: 1,
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: 900,
        }}
      >
        {STATES.map((s, i) => {
          const isActive = i <= activeIndex;
          const isCurrent = i === activeIndex;
          const stateOpacity = interpolate(frame, [10 + i * 13, 24 + i * 13], [0, 1], { extrapolateRight: "clamp" });

          return (
            <div key={i} style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  opacity: stateOpacity,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    background: isActive ? `${s.color}20` : "rgba(30,41,59,0.5)",
                    border: `2px solid ${isActive ? s.color : "#1e293b"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: isCurrent ? `0 0 20px ${s.color}60` : "none",
                    transition: "all 0.3s",
                  }}
                >
                  {i < activeIndex && (
                    <span style={{ fontSize: 22, color: s.color }}>✓</span>
                  )}
                  {i === activeIndex && (
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        background: s.color,
                        boxShadow: `0 0 12px ${s.color}`,
                      }}
                    />
                  )}
                  {i > activeIndex && (
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#334155" }} />
                  )}
                </div>
                <span
                  style={{
                    color: isActive ? s.color : "#334155",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    textAlign: "center",
                    whiteSpace: "pre-line",
                    width: 70,
                  }}
                >
                  {s.label}
                </span>
              </div>

              {i < STATES.length - 1 && (
                <div
                  style={{
                    width: 48,
                    height: 2,
                    background: i < activeIndex ? `${STATES[i + 1].color}60` : "#1e293b",
                    margin: "0 4px",
                    marginBottom: 28,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <Narration
        lines={[
          { text: "Every payroll run moves through a strict state machine — from Pending through Processing and Preview, into an approval gate, before final payslip generation.", startFrame: 10, endFrame: 105 },
          { text: "The async worker handles heavy computation in the background. Approvers review a live preview before any numbers are finalized.", startFrame: 105, endFrame: 210 },
        ]}
      />

      <div
        style={{
          opacity: interpolate(frame, [30, 50], [0, 1], { extrapolateRight: "clamp" }),
          marginTop: 40,
          position: "relative",
          zIndex: 1,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#475569", fontSize: 14 }}>
          Powered by BullMQ worker · Approval workflows · Audit trail
        </p>
      </div>
    </div>
  );
};
