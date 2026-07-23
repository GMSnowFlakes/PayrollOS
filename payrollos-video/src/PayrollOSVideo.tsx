import { Series, Audio, staticFile } from "remotion";
import { Hero } from "./scenes/Hero";
import { Problem } from "./scenes/Problem";
import { Solution } from "./scenes/Solution";
import { Modules } from "./scenes/Modules";
import { Countries } from "./scenes/Countries";
import { Architecture } from "./scenes/Architecture";
import { Roles } from "./scenes/Roles";
import { PayrollFlow } from "./scenes/PayrollFlow";
import { CTA } from "./scenes/CTA";

// Total: ~65 seconds @ 30fps = ~1950 frames
// Hero: 120f (4s), Problem: 150f (5s), Solution: 120f (4s),
// Modules: 360f (12s), Countries: 300f (10s), Architecture: 240f (8s),
// Roles: 240f (8s), PayrollFlow: 210f (7s), CTA: 210f (7s)

export const PayrollOSVideo = () => {
  return (
    <Series>
      <Series.Sequence durationInFrames={120}>
        <Audio src={staticFile("audio/hero.wav")} />
        <Hero />
      </Series.Sequence>
      <Series.Sequence durationInFrames={150}>
        <Audio src={staticFile("audio/problem.wav")} />
        <Problem />
      </Series.Sequence>
      <Series.Sequence durationInFrames={120}>
        <Audio src={staticFile("audio/solution.wav")} />
        <Solution />
      </Series.Sequence>
      <Series.Sequence durationInFrames={360}>
        <Audio src={staticFile("audio/modules.wav")} />
        <Modules />
      </Series.Sequence>
      <Series.Sequence durationInFrames={300}>
        <Audio src={staticFile("audio/countries.wav")} />
        <Countries />
      </Series.Sequence>
      <Series.Sequence durationInFrames={240}>
        <Audio src={staticFile("audio/architecture.wav")} />
        <Architecture />
      </Series.Sequence>
      <Series.Sequence durationInFrames={240}>
        <Audio src={staticFile("audio/roles.wav")} />
        <Roles />
      </Series.Sequence>
      <Series.Sequence durationInFrames={210}>
        <Audio src={staticFile("audio/payrollflow.wav")} />
        <PayrollFlow />
      </Series.Sequence>
      <Series.Sequence durationInFrames={210}>
        <Audio src={staticFile("audio/cta.wav")} />
        <CTA />
      </Series.Sequence>
    </Series>
  );
};
