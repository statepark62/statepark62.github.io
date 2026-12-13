# -*- coding: utf-8 -*-
"""
enlarge_text.py — 본문 글자 크기를 약 15~18% 키운다 (제목은 그대로).
대상: template.html + tenseijingo_naver/YYYY-MM-DD.html (이미 발행된 페이지의 <style> 안 CSS만 치환)
멱등: 처리한 파일에는 /* fs-v2 */ 표시를 넣어 두 번 키우지 않는다.
사용: python enlarge_text.py [--dry-run]
"""
import re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent / "tenseijingo_naver"
MARK = "/* fs-v2 */"

# (선택자 앞부분, 옛 font-size, 새 font-size)
RULES = [
    (".topic-ko{", "17px", "19.5px"),
    (".keyquote .ja{", "19px", "22px"),
    (".keyquote .ko{", "13.5px", "16px"),
    (".keyquote .src{", "12px", "14px"),
    (".sec-label .tag-ko{", "13px", "15px"),
    (".summary .ja{", "17px", "20px"),
    (".summary .ko{", "14.5px", "17px"),
    (".vocab-body .mean{", "16.5px", "19px"),
    (".vocab-body .ex{", "14.5px", "17px"),
    (".grammar .pattern-ko{", "15px", "17.5px"),
    (".grammar .explain{", "15.5px", "18px"),
    (".grammar .ex{", "14.5px", "17px"),
    (".prose p{", "16px", "18.5px"),
    (".today .ko{", "14.5px", "17px"),
    ("footer{", "13px", "14.5px"),
]

def enlarge(html):
    if MARK in html:
        return html, 0
    n = 0
    for sel, old, new in RULES:
        i = html.find(sel)
        if i < 0:
            continue
        j = html.find("}", i)
        rule = html[i:j]
        r2 = rule.replace(f"font-size:{old}", f"font-size:{new}", 1)
        if r2 != rule:
            html = html[:i] + r2 + html[j:]
            n += 1
    # 목록형 본문(체크리스트·배경) 15.5px → 18px
    html2 = html.replace("font-size:15.5px;", "font-size:18px;")
    n += html.count("font-size:15.5px;") - html2.count("font-size:15.5px;")
    html = html2
    if n:
        html = html.replace("<style>", "<style>\n  " + MARK, 1)
    return html, n

def main():
    dry = "--dry-run" in sys.argv
    files = [HERE / "template.html"] + sorted(p for p in OUT_DIR.glob("*.html") if re.match(r"\d{4}-\d{2}-\d{2}\.html$", p.name))
    changed = 0
    for p in files:
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        t, n = enlarge(s)
        if n:
            changed += 1
            print(("[dry] " if dry else "") + f"{p.name}: {n}곳")
            if not dry:
                p.write_text(t, encoding="utf-8")
    print(f"처리 {changed}개 / 전체 {len(files)}개")

if __name__ == "__main__":
    main()
