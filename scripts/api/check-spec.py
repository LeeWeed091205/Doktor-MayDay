"""Cross-checks the API spec sheet against the backend's real contract and writes a Markdown report.

For every API of the sheet "ĐẶC TẢ API" it compares, with the OpenAPI document saved by `npm run api:fetch`:
  - whether method + path exist on the backend;
  - names of path parameters, query parameters and body fields ([O] in the sheet means required);
  - names of the fields of `data` in the response (and of `items` / `content` for lists).
Field types are not compared: the sheet writes them loosely ("int 0-3", "string YYYY-MM-DD").

Needs Python 3 and openpyxl (pip install openpyxl). The workbook is not in the repo; pass its path.
Usage: python scripts/api/check-spec.py "API Design - IT4788.xlsx" [report.md]
"""

import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
OPENAPI = ROOT / "src/shared/api/generated/openapi.json"
METHODS = ("get", "post", "put", "patch", "delete")
LINE = re.compile(r"^(\s*)-\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$")
SECTIONS = {"header": "header", "path": "path", "query": "query", "body": "body", "path variable": "path",
            "path params": "path", "path parameters": "path", "query params": "query", "request body": "body",
            "form-data": "body", "form data": "body", "multipart": "body"}


def norm_path(path):
    path = re.sub(r"^/api/v1", "", path.strip())
    return re.sub(r"\{[^}]+\}", "{}", path).rstrip("/")


def spec_inputs(text):
    """{'path': {...}, 'query': {...}, 'body': {...}} of name -> required, from the Input column."""
    found = {"path": {}, "query": {}, "body": {}}
    section = None
    for raw in str(text or "").splitlines():
        head = raw.strip().rstrip(":").lower()
        if head in SECTIONS:
            section = SECTIONS[head]
            continue
        match = LINE.match(raw)
        # Only top-level fields: nested ones (indented) belong to an object or array field.
        if match and section in found and len(match.group(1)) == 0:
            found[section][match.group(2)] = "[O]" in match.group(3)
    return found


def spec_output_fields(text):
    """Top-level field names of `data`, and of its list items when `data` holds `items` or `content`."""
    lines = str(text or "").splitlines()
    fields, items = set(), set()
    in_data = False
    list_field = None
    for raw in lines:
        stripped = raw.strip()
        if stripped.startswith("data"):
            in_data = True
            # "data: object [O]: a, b, c" lists the fields on one line.
            tail = stripped.split(":", 2)[-1] if stripped.count(":") >= 2 else ""
            for name in re.findall(r"\b([a-z][a-z0-9_]*)\b", tail):
                if name not in ("object", "array", "string", "integer", "boolean", "number", "null"):
                    fields.add(name)
            continue
        if not in_data:
            continue
        match = LINE.match(raw)
        if not match:
            continue
        indent = len(match.group(1))
        if indent == 0:
            fields.add(match.group(2))
            list_field = match.group(2) if match.group(2) in ("items", "content") else None
        elif list_field and indent <= 2:
            items.add(match.group(2))
    return fields, items


def resolve(doc, schema):
    while isinstance(schema, dict) and "$ref" in schema:
        schema = doc["components"]["schemas"][schema["$ref"].split("/")[-1]]
    return schema or {}


def be_inputs(doc, path_item, op):
    params = [resolve(doc, p) for p in path_item.get("parameters", []) + op.get("parameters", [])]
    found = {"path": {}, "query": {}, "body": {}}
    for p in params:
        if p.get("in") in ("path", "query"):
            found[p["in"]][p["name"]] = bool(p.get("required"))
    content = op.get("requestBody", {}).get("content", {})
    media = content.get("application/json") or content.get("multipart/form-data") or next(iter(content.values()), None)
    if media:
        body = resolve(doc, media.get("schema"))
        required = set(body.get("required", []))
        for name in body.get("properties", {}):
            found["body"][name] = name in required
    return found


def be_output_fields(doc, op):
    responses = op.get("responses", {})
    status = sorted(code for code in responses if re.match(r"^2\d\d$", code))
    if not status:
        return set(), set()
    content = responses[status[0]].get("content", {})
    media = content.get("application/json") or content.get("*/*") or next(iter(content.values()), None)
    envelope = resolve(doc, (media or {}).get("schema"))
    data = resolve(doc, envelope.get("properties", {}).get("data"))
    if data.get("type") == "array":
        return set(), set(resolve(doc, data.get("items")).get("properties", {}))
    props = data.get("properties", {})
    items = set()
    for key in ("items", "content"):
        if key in props:
            items = set(resolve(doc, resolve(doc, props[key]).get("items")).get("properties", {}))
    return set(props), items


def diff(spec, be):
    missing = sorted(set(spec) - set(be))
    extra = sorted(set(be) - set(spec))
    return missing, extra


def main():
    workbook_path = Path(sys.argv[1])
    report_path = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / ".planning/api-contract-check.md"
    doc = json.loads(OPENAPI.read_text(encoding="utf-8"))
    ops = {}
    for path, item in doc["paths"].items():
        for method in METHODS:
            if method in item:
                ops[(method, norm_path(path))] = (path, item, item[method])

    sheet = openpyxl.load_workbook(workbook_path, read_only=True, data_only=True)["ĐẶC TẢ API"]
    rows = [list(r) + [None] * 15 for r in sheet.iter_rows(values_only=True)]
    header = next(i for i, r in enumerate(rows[:15]) if any(c and "Endpoint" in str(c) for c in r))

    missing_ops, mismatches, clean, seen = [], [], 0, set()
    for r in rows[header + 1:]:
        api_id, endpoint, method = r[2], r[4], r[5]
        if not api_id or not endpoint or not method:
            continue
        method = str(method).strip().lower()
        key = (method, norm_path(str(endpoint).splitlines()[0]))
        if key not in ops:
            missing_ops.append((api_id, method.upper(), str(endpoint).splitlines()[0]))
            continue
        seen.add(key)
        _, item, op = ops[key]
        spec_in, be_in = spec_inputs(r[9]), be_inputs(doc, item, op)
        problems = []
        for where in ("path", "query", "body"):
            missing, extra = diff(spec_in[where], be_in[where])
            if missing:
                problems.append(f"{where}: sheet có, BE không có: `{'`, `'.join(missing)}`")
            if extra:
                problems.append(f"{where}: BE có, sheet không có: `{'`, `'.join(extra)}`")
            if where == "query":
                for name in sorted(set(spec_in[where]) & set(be_in[where])):
                    if spec_in[where][name] != be_in[where][name]:
                        want = "bắt buộc" if spec_in[where][name] else "không bắt buộc"
                        problems.append(f"query `{name}`: sheet ghi {want}, BE ngược lại")
        spec_fields, spec_items = spec_output_fields(r[10])
        be_fields, be_items = be_output_fields(doc, op)
        for label, spec_set, be_set in (("data", spec_fields, be_fields), ("data[] / items", spec_items, be_items)):
            if not spec_set or not be_set:
                continue
            missing, extra = diff(spec_set, be_set)
            if missing:
                problems.append(f"{label}: sheet có, BE không trả: `{'`, `'.join(missing)}`")
            if extra:
                problems.append(f"{label}: BE trả thêm: `{'`, `'.join(extra)}`")
        if problems:
            mismatches.append((api_id, method.upper(), key[1], problems))
        else:
            clean += 1

    be_only = sorted((path, key[0].upper(), op.get("operationId", "")) for key, (path, _item, op) in ops.items()
                     if key not in seen)

    out = ["# Đối chiếu sheet API với contract thật của backend", "",
           "Sinh bởi `scripts/api/check-spec.py` từ sheet \"ĐẶC TẢ API\" và `src/shared/api/generated/openapi.json`.",
           "Chỉ so tên (path, query, body, field của `data`), không so kiểu. Phía FE theo **backend**: type sinh từ OpenAPI.", "",
           "Đọc kết quả cần biết:", "",
           "- Body của nhóm hồ sơ bệnh án dùng tên chính tiếng Việt (`@JsonProperty(\"chan_doan_tuyen_truoc\")`) kèm alias tiếng"
           " Anh của sheet (`@JsonAlias(\"referral_diagnosis\")`). OpenAPI chỉ ghi tên chính, nên dòng \"sheet có, BE không có\""
           " ở body các API này vẫn có thể được BE nhận. Response thì dùng tên tiếng Anh. FE gửi theo type sinh ra (tên chính).",
           "- `validUpdate`, `phoneNumberProvided` không phải field: đó là getter Java (`isValidUpdate()` có `@AssertTrue`,"
           " `isPhoneNumberProvided()`) lọt vào OpenAPI. Không gửi.",
           "- Path param chỉ khác tên (`id` / `record_id`) không ảnh hưởng lúc chạy, chỉ là tên trong hợp đồng.", "",
           f"- Khớp hoàn toàn: **{clean}** API",
           f"- Lệch tên tham số hoặc field: **{len(mismatches)}** API",
           f"- Có trong sheet, BE không có method + path này: **{len(missing_ops)}**",
           f"- Có trên BE, không có trong sheet: **{len(be_only)}**", "",
           "## Có trong sheet, BE không có", "", "| API | Method | Endpoint trong sheet |", "|---|---|---|"]
    out += [f"| {a} | {m} | `{e}` |" for a, m, e in missing_ops]
    out += ["", "## Có trên BE, không có trong sheet", "", "| Endpoint | Method | operationId |", "|---|---|---|"]
    out += [f"| `{p}` | {m} | {o} |" for p, m, o in be_only]
    out += ["", "## Lệch tên", ""]
    for api_id, method, path, problems in mismatches:
        out.append(f"### {api_id} — {method} `{path}`")
        out += [f"- {p}" for p in problems]
        out.append("")
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"clean={clean} mismatched={len(mismatches)} sheet_only={len(missing_ops)} be_only={len(be_only)} -> {report_path}")


if __name__ == "__main__":
    main()
