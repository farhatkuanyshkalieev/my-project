"""Мастер настройки должен создавать файлы, которые бот принимает без правок."""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

from barberbot.config import load_config

ROOT = Path(__file__).resolve().parent.parent

ANSWERS = [
    'Barber "Club"', "ул. Абая 10, вход: со двора", "+7 700 123 45 67", "Kaspi: да",
    "1", "",                        # Алматы, валюта по умолчанию
    "10-21", "", "выходной",        # будни, суббота как будни, воскресенье выходной
    "Ахмед, Ақжол",
    "Стрижка", "6 000", "", "Борода", "abc", "3000", "30", "",
    "badtoken", "7712345678:AAHabcdefghijklmnopqrstuvwxyz123456", "",
]


def test_wizard_creates_valid_config(tmp_path):
    shutil.copy(ROOT / "setup_wizard.py", tmp_path)
    out = subprocess.run(
        [sys.executable, "setup_wizard.py"], cwd=tmp_path, input="\n".join(ANSWERS) + "\n",
        capture_output=True, text=True, timeout=30,
    )
    assert out.returncode == 0, out.stderr
    assert "/owner " in out.stdout
    cfg = load_config(tmp_path / "config.yaml")
    assert cfg.name == 'Barber "Club"' and cfg.address == "ул. Абая 10, вход: со двора"
    assert [m.name for m in cfg.masters] == ["Ахмед", "Ақжол"] and cfg.masters[1].id == "akzhol"
    assert [(s.name, s.price, s.duration) for s in cfg.services] == [("Стрижка", 6000, 60), ("Борода", 3000, 30)]
    assert cfg.masters[0].hours[5] is not None and cfg.masters[0].hours[6] is None
    env = (tmp_path / ".env").read_text(encoding="utf-8")
    assert "BOT_TOKEN=7712345678:AAH" in env and "OWNER_CODE=" in env
