"""Verify website assets, internal links and visitor-submission destinations without sending visitor data."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from collections import Counter
root=Path(__file__).resolve().parents[1]
recipient="strategicfreedom@icloud.com"
expected={"index.html":2,"contact.html":2,"about.html":1,"services.html":1,"knowledge.html":1}
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.forms=[]; self.form=None; self.refs=[]; self.ids=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if a.get("id"): self.ids.append(a["id"])
        for k in ("href","src"):
            if a.get(k) and tag in ("a","link","script","img","source"):self.refs.append(a[k])
        if tag=="form":
            assert self.form is None,"Nested form"
            self.form={"attrs":a,"fields":{}}; self.forms.append(self.form)
        if self.form is not None and tag in ("input","select","textarea") and a.get("name"):
            self.form["fields"][a["name"]]=a
    def handle_endtag(self,tag):
        if tag=="form": self.form=None
pages={}
for path in root.glob("*.html"):
    obj=Page();obj.feed(path.read_text(encoding="utf-8"));pages[path.name]=obj
for name,count in expected.items():
    p=pages[name];assert len(p.forms)==count,(name,"form count")
    for form in p.forms:
        a=form["attrs"];f=form["fields"]
        assert a.get("action")=="#" and a.get("method","").upper()=="POST",(name,"destination")
        assert "subject" in f and "_next" not in f,(name,"subject and safe local fallback")
        assert f["source_page"]["value"]==name
        assert "required" in f["email"] and f["email"]["type"]=="email"
        assert "_honey" in f and "botcheck" in f and "submitted_at_utc" in f
        assert f.get("_captcha",{}).get("value","true")!="false"
        if a["data-submission"]=="updates":
            assert f["express_consent"]["type"]=="checkbox" and "checked" not in f["express_consent"] and "required" in f["express_consent"]
            assert recipient in f["consent_wording"]["value"]
        else:
            assert "required" in f["message"] and "required" in f["service"]
    assert "assets/submissions.js" in p.refs,(name,"script missing")
assert sum(len(p.forms) for p in pages.values())==7
for name,p in pages.items():
    for ref in p.refs:
        u=urlsplit(ref)
        if u.scheme or u.netloc or ref.startswith("//"):continue
        if not u.path:continue
        target=(root / unquote(u.path.lstrip("/"))).resolve()
        assert target.exists(),(name,"missing local asset/link",ref)
assert "submission-received.html" in pages
assert recipient in (root/"privacy.html").read_text(encoding="utf-8")
assert recipient in (root/"terms.html").read_text(encoding="utf-8")
import re
assert re.search(r\'accessKey:"[0-9a-f-]{36}"\',(root/"assets/submission-config.js").read_text())
print("PASS all 7 resilient email forms, consent requirements, confirmation route and local assets across",len(pages),"HTML pages.")
