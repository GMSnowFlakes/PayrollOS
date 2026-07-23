import { useCurrentFrame, interpolate } from "remotion";

interface Line {
  text: string;
  startFrame: number;
  endFrame: number;
}

interface NarrationProps {
  lines: Line[];
}

export const Narration = ({ lines }: NarrationProps) => {
  const frame = useCurrentFrame();

  const activeLine = lines.findLast((l) => frame >= l.startFrame) ?? null;
  if (!activeLine) return null;

  const opacity = interpolate(
    frame,
    [activeLine.startFrame, activeLine.startFrame + 12, activeLine.endFrame - 10, activeLine.endFrame],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const y = interpolate(frame, [activeLine.startFrame, activeLine.startFrame + 12], [8, 0], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 48,
        left: "50%",
        transform: `translateX(-50%) translateY(${y}px)`,
        opacity,
        zIndex: 100,
        textAlign: "center",
        maxWidth: 860,
        width: "90%",
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: "rgba(2,6,23,0.82)",
          border: "1px solid rgba(59,130,246,0.25)",
          borderRadius: 12,
          padding: "14px 28px",
          backdropFilter: "blur(8px)",
        }}
      >
        <p
          style={{
            color: "#e2e8f0",
            fontSize: 19,
            fontWeight: 500,
            lineHeight: 1.55,
            margin: 0,
            fontFamily: "'Inter', -apple-system, sans-serif",
            letterSpacing: "0.1px",
          }}
        >
          {activeLine.text}
        </p>
      </div>
    </div>
  );
};
