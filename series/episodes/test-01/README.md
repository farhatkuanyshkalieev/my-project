# Test 01 — анимация героя кодом (10 с, 9:16)

Бесплатный тест: герой нарисован и анимирован кодом строго по паспорту
(`series/characters/hero/character.md`). Генеративные сервисы и кредиты не использовались.

- Тема-заглушка: прокрастинация — задачи копятся, пока герой листает телефон.
- 1080×1920, 24 fps, 10 с, H.264 + AAC. Голоса нет: музыка и звуки синтезированы кодом.

## Пересборка

```bash
cd series/tools/hero-rig && npm install
node scene-test01.mjs /tmp/video-noaudio.mp4
python3 audio_test01.py /tmp/audio.wav
ffmpeg -y -i /tmp/video-noaudio.mp4 -i /tmp/audio.wav -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart test-01.mp4
```
