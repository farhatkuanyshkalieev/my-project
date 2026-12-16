import { Composition, Folder } from "remotion";
import { SCENES, SensesGift, TOTAL } from "./SensesGift";
import { SERUM_SCENES, SERUM_TOTAL, SerumGift } from "./serum/SerumGift";
import { HINT_SCENES, HINT_TOTAL, HintGift } from "./hint/HintGift";
import { FLIGHT_SCENES, FLIGHT_TOTAL, FlightGift } from "./flight/FlightGift";
import { GIFT_SCENES, GIFT_TOTAL, GiftOfBeauty } from "./gift/GiftOfBeauty";
import { GiftShort, SHORT_TOTAL } from "./gift/short";
import { MONKE_TOTAL, MonkeGift } from "./monke/MonkeGift";

const W = 1080;
const H = 1920;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="SensesGift" component={SensesGift} width={W} height={H} fps={30} durationInFrames={TOTAL} defaultProps={{ watermark: true }} />
    <Folder name="Scenes">
      {SCENES.map((s) => (
        <Composition key={s.name} id={s.name} component={s.component} width={W} height={H} fps={30} durationInFrames={s.durationInFrames} />
      ))}
    </Folder>
    <Composition id="SerumGift" component={SerumGift} width={W} height={H} fps={30} durationInFrames={SERUM_TOTAL} />
    <Folder name="Serum-Scenes">
      {SERUM_SCENES.map((s) => (
        <Composition key={s.name} id={s.name} component={s.component} width={W} height={H} fps={30} durationInFrames={s.durationInFrames} />
      ))}
    </Folder>
    <Composition id="HintGift" component={HintGift} width={W} height={H} fps={30} durationInFrames={HINT_TOTAL} defaultProps={{ watermark: true }} />
    <Folder name="Hint-Scenes">
      {HINT_SCENES.map((s) => (
        <Composition key={s.name} id={s.name} component={s.component} width={W} height={H} fps={30} durationInFrames={s.durationInFrames} />
      ))}
    </Folder>
    <Composition id="FlightGift" component={FlightGift} width={W} height={H} fps={30} durationInFrames={FLIGHT_TOTAL} />
    <Folder name="Flight-Scenes">
      {FLIGHT_SCENES.map((s) => (
        <Composition key={s.name} id={s.name} component={s.component} width={W} height={H} fps={30} durationInFrames={s.durationInFrames} />
      ))}
    </Folder>
    <Composition id="GiftOfBeauty" component={GiftOfBeauty} width={W} height={H} fps={30} durationInFrames={GIFT_TOTAL} defaultProps={{ watermark: true }} />
    <Composition id="GiftShort15" component={GiftShort} width={W} height={H} fps={30} durationInFrames={SHORT_TOTAL} defaultProps={{ watermark: true }} />
    <Composition id="MonkeGift" component={MonkeGift} width={W} height={H} fps={30} durationInFrames={MONKE_TOTAL} defaultProps={{ watermark: true }} />
    <Folder name="Gift-Scenes">
      {GIFT_SCENES.map((s) => (
        <Composition key={s.name} id={s.name} component={s.component} width={W} height={H} fps={30} durationInFrames={s.durationInFrames} />
      ))}
    </Folder>
  </>
);
