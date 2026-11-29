import { AbsoluteFill } from "remotion";
import { Line, SceneFrame } from "../components/Kit";
import { IgBox } from "./IgText";
import { colors, fonts } from "../theme";

// Words land on beats 0 / 8 / 15 (frames).
export const HintHookScene: React.FC = () => (
  <SceneFrame bg={colors.ink} enter="none">
    <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 90 }}>
      <Line at={0}>
        <div style={{ fontFamily: fonts.serif, fontSize: 90, color: colors.powder }}>инструкция:</div>
      </Line>
      <div style={{ height: 24 }} />
      <div><IgBox text="как намекнуть" at={2} size={104} bg={colors.cream} color={colors.ink} /></div>
      <div style={{ height: 12 }} />
      <div><IgBox text="на подарок?" at={8} size={104} bg={colors.coral} color={colors.cream} /></div>
      <div style={{ height: 22 }} />
      <div><IgBox text="(и получить его)" at={15} size={52} bg="transparent" color={colors.powder} /></div>
    </AbsoluteFill>
  </SceneFrame>
);
