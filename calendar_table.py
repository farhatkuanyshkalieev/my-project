"""Генератор PDF-таблицы «Перечень чемпионатов Азии» по месяцам.

Запуск:  python3 calendar_table.py
Результат: calendar_2026.pdf

Чтобы заполнить таблицу, впишите данные в ROWS ниже:
    ("Стендовая стрельба", {1: "13-23\nг. Доха (Катар)"}),
Номер месяца: 1 = январь ... 12 = декабрь. Перенос строки — "\n".
Пустые строки ("", {}) остаются чистыми для заполнения от руки.
"""

from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph

# --- настройки -------------------------------------------------------------
OUTPUT = "calendar_2026.pdf"
TITLE = "ПЕРЕЧЕНЬ ЧЕМПИОНАТОВ АЗИИ ПО ЛЕТНИМ ОЛИМПИЙСКИМ ВИДАМ СПОРТА НА 2026 ГОД"
ROW_COUNT = 53  # сколько строк в таблице

MONTHS = ["ЯНВАРЬ", "ФЕВРАЛЬ", "МАРТ", "АПРЕЛЬ", "МАЙ", "ИЮНЬ",
          "ИЮЛЬ", "АВГУСТ", "СЕНТЯБРЬ", "ОКТЯБРЬ", "НОЯБРЬ", "ДЕКАБРЬ"]

# Данные: (вид спорта, {номер месяца: текст}). Пока пусто — макет.
ROWS = [("", {}) for _ in range(ROW_COUNT)]

# --- шрифты (кириллица) ----------------------------------------------------
pdfmetrics.registerFont(TTFont("Sans", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("Sans-Bold", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))

title_style = ParagraphStyle("title", fontName="Sans-Bold", fontSize=12,
                             alignment=TA_CENTER, leading=15)
head_style = ParagraphStyle("head", fontName="Sans-Bold", fontSize=8,
                            alignment=TA_CENTER, leading=10)
sport_style = ParagraphStyle("sport", fontName="Sans", fontSize=7,
                             alignment=TA_CENTER, leading=8.5)
cell_style = ParagraphStyle("cell", fontName="Sans", fontSize=5.3,
                            alignment=TA_CENTER, leading=6)


def p(text, style):
    return Paragraph(text.replace("\n", "<br/>"), style)


def build():
    page_w, page_h = landscape(A3)
    margin = 28
    usable_w = page_w - 2 * margin

    # ширины колонок: №, вид спорта, 12 месяцев
    num_w, sport_w = 26, 120
    month_w = (usable_w - num_w - sport_w) / 12
    col_widths = [num_w, sport_w] + [month_w] * 12

    # высота строк — чтобы всё влезло на один лист
    title_h, header_h = 26, 24
    usable_h = page_h - 2 * margin - title_h - header_h - 12
    row_h = usable_h / len(ROWS)

    data = [
        [p(TITLE, title_style)] + [""] * 13,
        [p("№", head_style), p("ВИДЫ СПОРТА", head_style)]
        + [p(m, head_style) for m in MONTHS],
    ]
    for i, (sport, events) in enumerate(ROWS, start=1):
        row = [p(str(i), sport_style), p(sport, sport_style)]
        row += [p(events.get(m, ""), cell_style) for m in range(1, 13)]
        data.append(row)

    table = Table(data, colWidths=col_widths,
                  rowHeights=[title_h, header_h] + [row_h] * len(ROWS),
                  repeatRows=2)
    table.setStyle(TableStyle([
        ("SPAN", (0, 0), (-1, 0)),                       # заголовок на всю ширину
        ("GRID", (0, 0), (-1, -1), 0.6, colors.black),
        ("BOX", (0, 0), (-1, -1), 1.2, colors.black),
        ("LINEBELOW", (0, 1), (-1, 1), 1.2, colors.black),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
        ("TOPPADDING", (0, 0), (-1, -1), 0.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0.5),
    ]))

    doc = SimpleDocTemplate(OUTPUT, pagesize=landscape(A3),
                            leftMargin=margin, rightMargin=margin,
                            topMargin=margin, bottomMargin=margin,
                            title=TITLE)
    doc.build([table])
    print(f"Готово: {OUTPUT} ({len(ROWS)} строк)")


if __name__ == "__main__":
    build()
