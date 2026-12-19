# Сторис @mcvshet_enu: стиль «Что если…»

## Концепция стиля (по референсу «Что если МЦ были бы валютой?»)
- 1080×1920, золотисто-жёлтый фон с сильным зерном, летящие купюры и монеты
- мем: античная мраморная статуя + современный предмет (ноутбук, смартфон, микрофон)
- заголовок из четырёх строк в четырёх стилях:
  1. `ЧТО ЕСЛИ`: белые римские капители с объёмной тенью (Cormorant SC 700)
  2. **акцентное слово**: тёмно-бордовый #5B0E12, Playfair Display 900, прижато вправо
  3. *связка*: белый каллиграфический скрипт (Great Vibes), наезжает на акцент слева
  4. `ФИНАЛ?`: золотой градиент, капители, тёмная тень
- тигр-маскот сверху по центру, `MCVSHET_ENU` золотом внизу
- плашка с инфо в фирменном стиле МЦ (чёрный #141210, жёлтый #F5BE14, Oswald)

## Как сделать новую серию
1. Создать папку `stories/<тема>/` с `stories.json` и фонами `bg/<id>.png`
2. `cd stories/_kit && npm i && node build.js ../<тема>`

Поля `stories.json`: `id`, `l2` (бордовое слово), `l3` (скрипт), `l4` (золотой финал),
`info` (HTML плашки, `<small>` = надзаголовок, `<b>` = жёлтый), опционально `l1`, `shift` (сдвиг фона вниз, px).

Шаблон промпта для фона (9:16):
> Classical white marble statue of … holding a modern … . Rich golden-yellow background with heavy film grain,
> blurred flying dollar bills and gold coins. Photorealistic, cinematic. Upper 45% calm empty golden space
> for a headline, subject in lower 55%. No text, no letters, no logos.
