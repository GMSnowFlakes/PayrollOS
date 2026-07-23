import { Composition, registerRoot } from "remotion";
import { PayrollOSVideo } from "./PayrollOSVideo";

// Total frames: 120+150+120+360+300+240+240+210+210 = 1950
const TOTAL_FRAMES = 1950;
const FPS = 30;

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="PayrollOSVideo"
        component={PayrollOSVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};

registerRoot(RemotionRoot);
