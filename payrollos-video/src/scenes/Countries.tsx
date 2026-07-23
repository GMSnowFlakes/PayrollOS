import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { Narration } from "../components/Narration";

const COUNTRIES = [
  { flag: "🇵🇭", code: "PH", name: "Philippines", currency: "PHP", tax: "BIR / SSS / PhilHealth / Pag-IBIG", color: "#3b82f6" },
  { flag: "🇺🇸", code: "US", name: "United States", currency: "USD", tax: "Federal / FICA / State", color: "#10b981" },
  { flag: "🇦🇺", code: "AU", name: "Australia", currency: "AUD", tax: "PAYG / Super 11%", color: "#f59e0b" },
  { flag: "🇨🇦", code: "CA", name: "Canada", currency: "CAD", tax: "CPP / EI / Federal + Provincial", color: "#8b5cf6" },
  { flag: "🇬🇧", code: "GB", name: "United Kingdom", currency: "GBP", tax: "PAYE / NIC / Pension", color: "#ef4444" },
  { flag: "🇸🇬", code: "SG", name: "Singapore", currency: "SGD", tax: "CPF / SDL / SHG Funds", color: "#06b6d4" },
];

export const Countries = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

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
          COMPLIANCE PACKS
        </p>
        <h2 style={{ fontSize: 38, fontWeight: 800, color: "#ffffff", letterSpacing: "-1px" }}>
          6 countries. Native compliance built-in.
        </h2>
      </div>

      <Narration
        lines={[
          { text: "Each country ships with a native compliance pack — handling tax calculations, mandatory contributions, and statutory deductions automatically.", startFrame: 10, endFrame: 120 },
          { text: "Philippines covers SSS, PhilHealth, and Pag-IBIG. Australia handles Superannuation. The UK computes PAYE and National Insurance — all with 28 passing tests.", startFrame: 120, endFrame: 300 },
        ]}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 14,
          width: "100%",
          maxWidth: 900,
          position: "relative",
          zIndex: 1,
        }}
      >
        {COUNTRIES.map((c, i) => {
          const s = spring({ frame: frame - i * 5, fps, config: { damping: 14, stiffness: 70 } });
          const opacity = interpolate(frame, [i * 5, i * 5 + 20], [0, 1], { extrapolateRight: "clamp" });

          return (
            <div
              key={c.code}
              style={{
                opacity,
                transform: `scale(${Math.min(s, 1)})`,
                background: `linear-gradient(135deg, ${c.color}0a, ${c.color}04)`,
                border: `1px solid ${c.color}30`,
                borderRadius: 16,
                padding: "22px 24px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 36 }}>{c.flag}</span>
                <div>
                  <div style={{ color: "#ffffff", fontWeight: 800, fontSize: 18 }}>{c.name}</div>
                  <div style={{ color: c.color, fontWeight: 600, fontSize: 13 }}>{c.currency}</div>
                </div>
              </div>
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "rgba(0,0,0,0.3)",
                  color: "#64748b",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {c.tax}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
