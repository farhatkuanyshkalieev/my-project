"""Календарь мероприятий 2027 года, распределённый по 53 ОКЭД креативной индустрии.

Запуск:  python3 okad_events_2027.py
Результат: okad_events_2027.pdf
  стр. 1 — таблица ОКЭД x 12 месяцев с мероприятиями;
  стр. 2 — перечень мероприятий: сроки и привязанные коды ОКЭД.

Источники: «Окэд.docx» (перечень ОКЭД), «Проект на 2027 год на 07.12. общий.docx»
и «Проект на 2027 год на 07.12. рук страны.docx».
Мероприятия с участием руководства страны помечены ★ и выделены цветом.

Чтобы поправить распределение, измените список EVENTS ниже:
    (короткая подпись, полное название, сроки, [месяцы], [коды ОКЭД], ★?)
"""

from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.platypus import (SimpleDocTemplate, Table, TableStyle, Paragraph,
                                PageBreak, Spacer)

from okad_table import OKED_ROWS, MONTHS  # 53 кода и названия месяцев (+ шрифты)

OUTPUT = "okad_events_2027.pdf"
TITLE = ("КАЛЕНДАРЬ МЕРОПРИЯТИЙ НА 2027 ГОД ПО ВИДАМ ЭКОНОМИЧЕСКОЙ ДЕЯТЕЛЬНОСТИ, "
         "ОТНОСЯЩИМСЯ К КРЕАТИВНОЙ ИНДУСТРИИ")

ALL_YEAR = list(range(1, 13))
CRAFTS = ["32.99.3", "23.19.9", "13.93.0", "23.49.0", "25.71.0", "26.52.1",
          "25.50.1", "23.70.0", "23.41.1", "23.41.2", "32.40.0"]

# (подпись в ячейке, полное название, сроки, месяцы, коды ОКЭД, руководство страны)
EVENTS = [
    ("Премия «Народный любимец года»", "Премия «Народный любимец года»",
     "13 января", [1], ["90.02.0", "90.01.2", "60.20.0"], False),
    ("Симпозиум «Жылқы және тазы»",
     "Симпозиум художников и выставка «Жылқы және тазы». Выставка современного "
     "искусства Казахстана «Көкпар: ремесло, рожденное движением»",
     "январь – февраль", [1, 2], ["90.03.0", "91.02.0"], False),
    ("QAZAQ–CHINA Creative Bridge",
     "QAZAQ–CHINA Creative BRIDGE (Казахстанско-китайский культурный центр, Пекин): "
     "коллаборации креаторов, продвижение и экспорт казахстанских продуктов и услуг",
     "февраль – март", [2, 3], ["82.30.0", "74.10.0", "32.99.3"], False),
    ("«Ихтиандр» (инклюз. театр)",
     "Инклюзивные театральные постановки «Ихтиандр – легенда морских глубин»",
     "февраль – март", [2, 3], ["90.01.1", "90.04.0"], False),
    ("«Ұлттық рух» (18.03)", "Инклюзивный проект «Ұлттық рух»",
     "18 марта", [3], ["90.02.0"], False),
    ("Creative Aimaq (Алматы)", "Creative Aimaq (г. Алматы)",
     "март – апрель", [3, 4], ["82.30.0"] + CRAFTS, False),
    ("Creative Shift (отбор)", "Creative Shift (отбор в регионах)",
     "апрель – май", [4, 5], ["82.30.0"], False),
    ("Creative Shift", "Creative Shift", "май", [5], ["82.30.0"], False),
    ("Ұлттық өнер мектебі", "Ұлттық өнер мектебі",
     "июнь – август", [6, 7, 8], ["85.52.0"], False),
    ("Creative Aimaq Зергер",
     "Creative Aimaq Зергер (фестиваль ювелирных изделий)",
     "июнь (2 недели)", [6], ["32.12.0", "32.13.0"], False),
    ("Creative Aimaq Киім",
     "Creative Aimaq Киім (фестиваль локальных брендов: национальная и современная "
     "одежда, головные уборы, войлочные и трикотажные изделия, показ коллекций)",
     "июль (2 недели)", [7],
     ["14.19.9", "14.39.0", "13.99.2", "13.95.0", "13.92.0"], False),
    ("Creative Aimaq Шебер",
     "Creative Aimaq: Шебер (изделия из дерева и кожи, музыкальные инструменты)",
     "август (2 недели)", [8],
     ["16.29.2", "16.24.0", "16.29.1", "16.29.3", "15.12.2", "32.20.0"], False),
    ("Qazaq Creative Tech",
     "Qazaq Creative Tech «Технологии творческого производства»: разработчики ПО и "
     "игр, цифровые художники, фотографы, рекламные агентства, веб-платформы, "
     "анимационные и контент-студии",
     "сентябрь (2 недели)", [9],
     ["62.01.1", "58.21.0", "90.03.0", "74.20.0", "73.11.0", "63.12.0",
      "59.11.0", "59.12.0"], False),
    ("Creative Fashion Week", "Creative Fashion Week (CFW) Kazakhstan",
     "сентябрь", [9], ["14.19.9", "14.39.0", "74.10.0"], False),
    ("Pitching/Demo Day", "Pitching/Demo Day", "сентябрь", [9], ["82.30.0"], False),
    ("Kazakh seasons (Эдинбург)",
     "Kazakh seasons, Edinburgh festival (Эдинбург, Шотландия)",
     "октябрь", [10], ["90.01.1", "90.01.2", "90.02.0"], False),
    ("Симпозиум «Природа Казахстана»",
     "Симпозиум художников и выставка «Природа Казахстана»",
     "октябрь – ноябрь", [10, 11], ["90.03.0", "91.02.0"], False),
    ("Симпозиум «Виды столицы»",
     "Симпозиум художников и выставка «Виды столицы»",
     "декабрь", [12], ["90.03.0", "91.02.0"], False),
    ("QAZAQ SOUND",
     "QAZAQ SOUND – казахская музыка без границ: продвижение казахской музыки на "
     "стриминговых платформах (12 новых плейлистов)",
     "в течение года", ALL_YEAR, ["59.20.0"], False),
    # --- с участием руководства страны ---
    ("Qazaq Architecture & Design",
     "Форум Qazaq Architecture & Design 2027 «Архитектурная лаборатория регионов»: "
     "«Новая среда Казахстана»",
     "апрель", [4], ["71.11.2", "74.10.0"], True),
    ("Qazaq Content & IP (23.04)",
     "Qazaq Content & IP «Истории, которые становятся индустрией» (писатели, издатели, "
     "сценаристы, продюсеры, режиссёры, аниматоры, музыканты, лейблы, телеканалы, "
     "радиостанции, цифровые платформы). Награждение победителей марафона "
     "«Читающая нация»",
     "23 апреля", [4],
     ["58.11.0", "58.19.0", "18.12.0", "91.01.2", "59.11.0", "59.12.0", "59.13.0",
      "59.14.0", "59.20.0", "60.10.0", "60.20.0", "63.12.0", "90.03.0"], True),
    ("Старт тюркской акселерации",
     "Старт межгосударственной акселерационной программы Организации тюркских "
     "государств по развитию креативных индустрий",
     "апрель", [4], ["82.30.0"], True),
    ("Форум ОТГ, итоги акселерации",
     "Форум по развитию креативных индустрий Организации тюркских государств и "
     "подведение итогов акселерационной программы",
     "октябрь", [10], ["82.30.0"], True),
    ("«Жыл таланты»", "Итоговое мероприятие «Жыл таланты»",
     "декабрь", [12], ["90.02.0", "85.52.0"], True),
]

HEAD_COLOR = colors.HexColor("#B00020")
FILL = colors.HexColor("#E3F0E3")
FILL_HEAD = colors.HexColor("#FBE3E6")

title_style = ParagraphStyle("title", fontName="Sans-Bold", fontSize=12,
                             alignment=TA_CENTER, leading=15)
head_style = ParagraphStyle("head", fontName="Sans-Bold", fontSize=7.5,
                            alignment=TA_CENTER, leading=9)
num_style = ParagraphStyle("num", fontName="Sans", fontSize=6.5,
                           alignment=TA_CENTER, leading=7.5)
code_style = ParagraphStyle("code", fontName="Sans-Bold", fontSize=6.5,
                            alignment=TA_CENTER, leading=7.5)
name_style = ParagraphStyle("name", fontName="Sans", fontSize=6,
                            alignment=TA_LEFT, leading=6.6)
list_style = ParagraphStyle("list", fontName="Sans", fontSize=8.5,
                            alignment=TA_LEFT, leading=10.5)
list_c = ParagraphStyle("listc", parent=list_style, alignment=TA_CENTER)
note_style = ParagraphStyle("note", fontName="Sans", fontSize=8, leading=10)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def label_markup(label, head):
    t = esc(label)
    return f'<font color="#B00020"><b>★ {t}</b></font>' if head else t


def fit_cell(markup, width, height):
    """Абзац с самым крупным шрифтом (5.2 → 3.2), который влезает в ячейку."""
    size = 5.2
    while True:
        st = ParagraphStyle("c", fontName="Sans", fontSize=size,
                            leading=size * 1.12, alignment=TA_CENTER)
        par = Paragraph(markup, st)
        _, h = par.wrap(width, height)
        if h <= height or size <= 3.2:
            return par
        size -= 0.2


def build():
    page_w, page_h = landscape(A3)
    margin = 24
    usable_w = page_w - 2 * margin
    num_w, code_w, name_w = 22, 44, 310
    month_w = (usable_w - num_w - code_w - name_w) / 12
    col_widths = [num_w, code_w, name_w] + [month_w] * 12
    title_h, header_h = 26, 22
    row_h = (page_h - 2 * margin - title_h - header_h - 14) / len(OKED_ROWS)

    valid = {c for c, _ in OKED_ROWS}
    cells = {}  # (код, месяц) -> [(подпись, ★)]
    for label, _, _, months, codes, head in EVENTS:
        for c in codes:
            assert c in valid, c
            for m in months:
                cells.setdefault((c, m), []).append((label, head))

    data = [
        [Paragraph(TITLE, title_style)] + [""] * 14,
        [Paragraph("№", head_style), Paragraph("КОД ОКЭД", head_style),
         Paragraph("НАИМЕНОВАНИЕ", head_style)]
        + [Paragraph(m, head_style) for m in MONTHS],
    ]
    style = [
        ("SPAN", (0, 0), (-1, 0)),
        ("GRID", (0, 0), (-1, -1), 0.6, colors.black),
        ("BOX", (0, 0), (-1, -1), 1.2, colors.black),
        ("LINEBELOW", (0, 1), (-1, 1), 1.2, colors.black),
        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#E8EDF3")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("LEFTPADDING", (0, 0), (-1, -1), 1.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 1.5),
        ("LEFTPADDING", (2, 2), (2, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), 0.3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0.3),
    ]
    for i, (code, name) in enumerate(OKED_ROWS, start=1):
        r = i + 1
        row = [Paragraph(str(i), num_style), Paragraph(code, code_style),
               Paragraph(esc(name), name_style)]
        for m in range(1, 13):
            evs = cells.get((code, m), [])
            if evs:
                markup = "<br/>".join(label_markup(l, h) for l, h in evs)
                row.append(fit_cell(markup, month_w - 3, row_h - 0.6))
                fill = FILL_HEAD if any(h for _, h in evs) else FILL
                style.append(("BACKGROUND", (m + 2, r), (m + 2, r), fill))
            else:
                row.append("")
        data.append(row)

    table = Table(data, colWidths=col_widths,
                  rowHeights=[title_h, header_h] + [row_h] * len(OKED_ROWS))
    table.setStyle(TableStyle(style))

    # --- стр. 2: перечень мероприятий -------------------------------------
    lst = [[Paragraph("<b>№</b>", list_c), Paragraph("<b>Мероприятие</b>", list_c),
            Paragraph("<b>Сроки (2027)</b>", list_c),
            Paragraph("<b>Коды ОКЭД</b>", list_c)]]
    lst_style = [
        ("GRID", (0, 0), (-1, -1), 0.6, colors.black),
        ("BOX", (0, 0), (-1, -1), 1.2, colors.black),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8EDF3")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]
    for n, (label, full, dates, _, codes, head) in enumerate(EVENTS, start=1):
        txt = esc(full)
        if head:
            txt = f'<font color="#B00020"><b>★</b></font> {txt}'
            lst_style.append(("BACKGROUND", (0, n), (-1, n), FILL_HEAD))
        lst.append([Paragraph(str(n), list_c), Paragraph(txt, list_style),
                    Paragraph(dates, list_c), Paragraph(", ".join(codes), list_style)])
    lst_table = Table(lst, colWidths=[26, 620, 120, usable_w - 26 - 620 - 120],
                      repeatRows=1)
    lst_table.setStyle(TableStyle(lst_style))

    covered = {c for e in EVENTS for c in e[4]}
    empty = [f"{c} {n}" for c, n in OKED_ROWS if c not in covered]
    notes = [
        Paragraph("ПЕРЕЧЕНЬ МЕРОПРИЯТИЙ И ПРИВЯЗКА К ОКЭД", title_style),
        Spacer(1, 8),
        Paragraph('<font color="#B00020"><b>★</b></font> — мероприятия с участием '
                  "руководства страны (выделены красным). Зелёные ячейки — прочие "
                  "мероприятия общего календаря.", note_style),
        Spacer(1, 6),
        lst_table,
    ]
    if empty:
        notes += [Spacer(1, 8), Paragraph(
            "<b>ОКЭД без мероприятий в 2027 году:</b> " + esc("; ".join(empty)),
            note_style)]

    doc = SimpleDocTemplate(OUTPUT, pagesize=landscape(A3),
                            leftMargin=margin, rightMargin=margin,
                            topMargin=margin, bottomMargin=margin, title=TITLE)
    doc.build([table, PageBreak()] + notes)
    print(f"Готово: {OUTPUT}; без мероприятий: {len(empty)}")


if __name__ == "__main__":
    build()
