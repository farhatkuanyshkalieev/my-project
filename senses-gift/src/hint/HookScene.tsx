import { AbsoluteFill } from "remotion";
import { Line, PopWord, SceneFrame } from "../components/Kit";
import { colors, fonts } from "../theme";

// Words land on beats 0 / 8 / 15 (frames).
export const HintHookScene: React.FC = () => (
  <SceneFrame bg={colors.ink} enter="none">
    <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 90 }}>
      <Line at={0}>
        <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 64, color: colors.powder }}>инструкция:</div>
      </Line>
      <div style={{ height: 24 }} />
      <PopWord text="КАК" at={2} size={120} color={colors.cream} stagger={1} />
      <div style={{ height: 14 }} />
      <PopWord text="НАМЕКНУТЬ" at={8} size={96} color={colors.coral} stagger={1} />
      <div style={{ height: 14 }} />
      <PopWord text="НА ПОДАРОК?" at={15} size={96} color={colors.cream} stagger={1} />
    </AbsoluteFill>
  </SceneFrame>
);
