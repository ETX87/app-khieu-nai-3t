"""Dựng hướng dẫn theo vai: noi_dung/<vai>.py -> <vai>.html (+ .pdf nếu thêm --pdf). Kiểu trình bày theo mẫu BRD chuẩn: ai · ở đâu · khi nào · bấm gì · app ghi gì.
Dùng: python huong-dan/cong-cu/dung.py [vai ...] [--pdf]"""
import glob, os, re, runpy, sys
G = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CSS = """:root{--c:#6d28d9;--x:#6e6e73;--v:#e5e5ea}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font:16px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Arial,sans-serif;color:#1d1d1f;background:#f5f5f7}
main{max-width:1080px;margin:0 auto;padding:22px 16px 70px}h1{font-size:28px;letter-spacing:-.02em;margin:10px 0 6px;line-height:1.25}h2{font-size:22px;letter-spacing:-.01em;margin:44px 0 12px}h3{font-size:16px;margin:0 0 6px}
.phu{color:var(--x);font-size:14.5px;margin:0 0 10px}.nhan{display:inline-block;font-size:12.5px;font-weight:600;padding:3px 11px;border-radius:99px;background:#efe8ff;color:var(--c);margin:0 4px 4px 0}.nhan.xam{background:#ececf0;color:var(--x)}
.the{background:#fff;border-radius:18px;padding:16px 20px;margin:12px 0;box-shadow:0 1px 3px rgba(0,0,0,.05),0 6px 20px rgba(0,0,0,.04)}.the ul,.the ol{margin:6px 0;padding-left:22px}.the li{margin:5px 0}
.luong{display:flex;overflow-x:auto;padding:16px 8px 10px}.luong a{flex:1;min-width:104px;text-align:center;font-size:12.5px;color:inherit;text-decoration:none;position:relative;padding:0 4px}.luong a:before{content:"";position:absolute;top:15px;left:-50%;width:100%;height:3px;background:#d8ccf5}.luong a:first-child:before{display:none}
.luong i{display:block;width:32px;height:32px;line-height:32px;border-radius:50%;margin:0 auto 6px;background:var(--c);color:#fff;font-style:normal;font-weight:700;position:relative;z-index:2}.luong small{display:block;color:var(--x);font-size:11.5px}
.dau{display:grid;grid-template-columns:repeat(4,1fr);gap:8px 14px;background:#f7f4ff;border-radius:14px;padding:12px 16px;margin:10px 0 14px}.dau small{display:block;color:var(--x);font-size:12px}.dau b{font-size:14px;font-weight:600}
.buoc{display:grid;grid-template-columns:36px 1fr;gap:4px 12px;margin:18px 0;break-inside:avoid}.so{width:32px;height:32px;line-height:32px;border-radius:50%;background:var(--c);color:#fff;font-weight:700;text-align:center}.buoc p{margin:4px 0 8px}.buoc .anh{grid-column:2}
.anh{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}figure{margin:4px 0;break-inside:avoid;max-width:100%}figure img{display:block;width:100%;height:auto;border-radius:12px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 6px 20px rgba(0,0,0,.08)}figure.dt{width:270px}figcaption{font-size:12.5px;color:var(--x);margin-top:6px}
kbd{font:inherit;font-weight:600;background:#efe8ff;color:var(--c);border-radius:7px;padding:1px 8px;white-space:nowrap}.ghi{background:#eefaf1;border-radius:14px;padding:10px 16px;margin:12px 0;font-size:15px;break-inside:avoid}.canh{background:#fff5e6;border-radius:14px;padding:10px 16px;margin:12px 0;font-size:15px;break-inside:avoid}
.bang{overflow-x:auto;border-radius:14px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.06);margin:10px 0}table{width:100%;border-collapse:collapse;font-size:14.5px}th,td{padding:9px 13px;text-align:left;vertical-align:top;border-bottom:1px solid #f0f0f2}th{background:#fafafa;font-weight:600}tr:last-child td{border:0}tr{break-inside:avoid}.bang a,.phu a{color:var(--c)}
@media(max-width:700px){.dau{grid-template-columns:1fr 1fr}h1{font-size:24px}.the{padding:14px 15px}.buoc{grid-template-columns:1fr}.buoc .anh{grid-column:1}figure.dt{width:100%;max-width:300px}}
@media print{.web{display:none}body{background:#fff;font-size:12.5px}main{max-width:none;padding:0}.the{box-shadow:none;border:1px solid var(--v)}h2{margin-top:26px}h2,h3,.phu,.dau{break-after:avoid}.dau{break-inside:avoid}figure.dt{width:200px}figure.mt{width:88%}.luong{overflow:visible}.luong a{min-width:0}}"""
ANH = set()
def anh(ds):
    o = ""
    for a in ([ds] if isinstance(ds, (str, tuple)) else ds):
        t, ct = a if isinstance(a, tuple) else (a, ""); f = os.path.join(G, "anh", t + ".jpg")
        if not os.path.exists(f): raise SystemExit(f"THIEU ANH {t}")
        from PIL import Image
        w, h = Image.open(f).size; ANH.add(t)
        o += f'<figure class="{"dt" if h > w else "mt"}"><img src="anh/{t}.jpg" width="{w}" height="{h}" alt="{re.sub("<[^>]+>", "", ct) or t}" loading="eager">' + (f"<figcaption>{ct}</figcaption>" if ct else "") + "</figure>"
    return f'<div class="anh">{o}</div>'
def bang(cot, dong): return '<div class="bang"><table><tr>' + "".join(f"<th>{c}</th>" for c in cot) + "</tr>" + "".join("<tr>" + "".join(f"<td>{x}</td>" for x in d) + "</tr>" for d in dong) + "</table></div>"
def ul(x, t="ul"): return f"<{t}>" + "".join(f"<li>{i}</li>" for i in x) + f"</{t}>"
def dung(H):
    o = [f'<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hướng dẫn {H["vai"]} — Tiếp nhận phản ánh 3T</title><style>{CSS}</style></head><body><main>',
         f'<span class="nhan">{H["vai"]}</span><span class="nhan xam">App v{H["ban"]} · {H["ngay"]}</span><p class="phu web"><a href="index.html">Vai trò khác</a> · <a href="{H["f"]}.pdf">Bản PDF để in, gửi</a></p>', f'<h1>{H["tieu_de"]}</h1><p class="phu">{H["phu"]}</p>',
         '<div class="the"><h3>Luồng việc của bạn</h3><div class="luong">' + "".join(f'<a href="#v{i}"><i>{i}</i><b>{v["ten"]}</b><small>{v["nhanh"]}</small></a>' for i, v in enumerate(H["viec"], 1)) + "</div></div>",
         f'<div class="the"><h3>Cần nhớ</h3>{ul(H["nho"])}</div>']
    if H.get("lich"): o.append('<h2 class="lien">Một ngày làm việc</h2>' + bang(["Khi nào", "Làm gì", "Xem mục"], H["lich"]))
    for i, v in enumerate(H["viec"], 1):
        o.append(f'<h2 id="v{i}">{i}. {v["ten"]}</h2><p class="phu">{v["vi_sao"]}</p><div class="dau">' + "".join(f"<div><small>{k}</small><b>{v[x]}</b></div>" for k, x in [("Ai làm", "ai"), ("Khi nào", "khi"), ("Ở đâu", "o_dau"), ("Kết quả", "ket_qua")]) + "</div>")
        n = 0
        for b in v["buoc"]:
            n += 1; o.append(f'<div class="buoc"><div class="so">{n}</div><div><p>{b[0]}</p></div>' + (anh(b[1]) if len(b) > 1 else "") + "</div>")
        if v.get("ghi"): o.append(f'<div class="ghi"><b>App ghi lại:</b> {v["ghi"]}</div>')
        if v.get("canh"): o.append(f'<div class="canh"><b>Lưu ý:</b> {v["canh"]}</div>')
        if v.get("loi"): o.append(bang(["Nếu app báo / bạn thấy", "Nghĩa là", "Cách xử lý"], v["loi"]))
        o.append(v.get("them", ""))
    if H.get("hoi"): o.append("<h2>Hỏi nhanh</h2>" + bang(["Câu hỏi", "Trả lời"], H["hoi"]))
    o.append('<p class="phu">Ảnh chụp từ app chạy dữ liệu mẫu: tên, số điện thoại và mã đều không có thật. Khung đỏ là chỗ cần bấm.</p></main></body></html>'); return "\n".join(o)
if __name__ == "__main__":
    vai = [a for a in sys.argv[1:] if not a.startswith("--")] or [os.path.basename(f)[:-3] for f in sorted(glob.glob(G + "/noi_dung/[0-9]*.py"))]
    sys.path.insert(0, G + "/noi_dung"); sys.dont_write_bytecode = True
    for t in vai:
        H = runpy.run_path(f"{G}/noi_dung/{t}.py", init_globals=dict(bang=bang, ul=ul, anh=anh))["H"] | {"f": t}
        open(f"{G}/{t}.html", "w", encoding="utf-8", newline="\n").write(dung(H)); print(t, "xong")
    muc = [runpy.run_path(f, init_globals=dict(bang=bang, ul=ul, anh=anh))["H"] | {"f": os.path.basename(f)[:-3]} for f in sorted(glob.glob(G + "/noi_dung/[0-9]*.py"))]
    the = "".join(f'<a class="the vai" href="{m["f"]}.html"><span class="nhan">{m["vai"]}</span><h3>{m["tieu_de"]}</h3><p class="phu">{len(m["viec"])} mục · {" · ".join(v["ten"] for v in m["viec"][1:5])}{"…" if len(m["viec"]) > 5 else ""}</p></a>' for m in muc)
    BUOC = [("Tạo phản ánh", "NV Sale, Tổng đài"), ("Tiếp nhận", "CSKH"), ("Xử lý, giải trình 24h", "CSKH phụ trách"), ("Đánh giá 4 lỗi + kết luận", "CSKH phụ trách"), ("Đóng ca", "TN CSKH"), ("Chốt kết thúc", "QL")]
    open(f"{G}/index.html", "w", encoding="utf-8", newline="\n").write(f'''<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hướng dẫn sử dụng — Tiếp nhận phản ánh 3T</title><style>{CSS}.luoi{{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}}.vai{{display:block;color:inherit;text-decoration:none;margin:0}}.vai:hover{{box-shadow:0 0 0 2px var(--c)}}.vai h3{{font-size:18px;margin:8px 0 4px}}</style></head><body><main>
<span class="nhan xam">App v{muc[0]["ban"]} · {muc[0]["ngay"]}</span><h1>Hướng dẫn sử dụng app Tiếp nhận phản ánh</h1><p class="phu">Chọn đúng vai trò của bạn. Không chắc mình giữ vai gì thì bấm ảnh đại diện trong app, vai trò ghi ngay dưới tên.</p>
<div class="the"><h3>Một ca đi qua 6 mốc</h3><div class="luong">{"".join(f"<a><i>{i}</i><b>{a}</b><small>{b}</small></a>" for i, (a, b) in enumerate(BUOC, 1))}</div><p class="phu">QL chốt thẳng được từ mốc 4 mà không cần chờ mốc 5. Mã mốc trong app là C1 đến C6.</p></div>
<div class="luoi">{the}</div><p class="phu">Mỗi hướng dẫn có bản PDF cùng tên trong thư mục này để gửi hoặc in.</p></main></body></html>''')
    if "--pdf" in sys.argv:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch(channel="msedge")
            for t in vai:
                g = b.new_page(); g.goto("file:///" + G.replace("\\", "/") + f"/{t}.html"); g.wait_for_load_state("networkidle")
                g.evaluate("""document.querySelectorAll('a[href*=".html"]').forEach(a=>a.replaceWith(...a.childNodes))""")  # PDF gửi rời: bỏ link sang tệp khác
                g.pdf(path=f"{G}/{t}.pdf", format="A4", print_background=True, margin=dict(top="12mm", bottom="14mm", left="11mm", right="11mm"), display_header_footer=True, header_template="<span></span>", footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#888"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'); g.close()
            b.close()
