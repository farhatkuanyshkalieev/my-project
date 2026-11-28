import { AbsoluteFill } from "remotion";
import { SceneFrame } from "../components/Kit";
import { colors } from "../theme";
import { Flap } from "./Flap";

// Split-flap board clatters and lands on "ОТПУСК / ЗА 1 ЧАС?" (line 1 settles ~0.6 s, line 2 ~1.2 s).
export const FlightHookScene: React.FC = () => (
  <SceneFrame bg={colors.ink} enter="none">
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 26 }}>
      <Flap text="ОТПУСК" at={0} size={120} stagger={1.6} />
      <Flap text="ЗА 1 ЧАС?" at={16} size={96} stagger={1.6} color={colors.coral} />
    </AbsoluteFill>
  </SceneFrame>
);
