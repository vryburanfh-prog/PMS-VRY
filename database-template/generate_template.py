import json, csv
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

root=Path(__file__).parent
schema=json.loads((root/"schema.json").read_text(encoding="utf-8"))
out=Path("dist"); out.mkdir(exist_ok=True)
wb=Workbook(); wb.remove(wb.active)
manifest=wb.create_sheet("SCHEMA_MANIFEST")
manifest.append(["Sheet_Name","Header_Status","Verified_Column_Count","Notes"])
for name in schema["tabs"]:
    headers=schema["headers"].get(name, [])
    ws=wb.create_sheet(name)
    status="VERIFIED_ADDITIVE_HEADERS_ONLY" if headers else "PENDING_AUTHORITATIVE_HEADERS"
    note=("Exact additive headers explicitly present in Phase 4 migration/header constants; not necessarily complete." if headers else "Intentionally blank: complete authoritative header row not established.")
    manifest.append([name,status,len(headers),note])
    if headers:
        ws.append(headers); ws.freeze_panes="A2"; ws.row_dimensions[1].height=30
        for c in ws[1]:
            c.font=Font(bold=True,color="FFFFFF"); c.fill=PatternFill("solid",fgColor="244062")
            c.alignment=Alignment(wrap_text=True,vertical="center")
        for i,v in enumerate(headers,1): ws.column_dimensions[get_column_letter(i)].width=min(max(len(v)+2,14),32)
manifest.append(["AUDIT_GAP_COUNT","18","","Previously identified unresolved authoritative legacy-header gaps. Their identities/headers are not guessed."])
manifest.freeze_panes="A2"
for c in manifest[1]:
    c.font=Font(bold=True,color="FFFFFF"); c.fill=PatternFill("solid",fgColor="244062")
for col,w in {"A":32,"B":38,"C":24,"D":105}.items(): manifest.column_dimensions[col].width=w
for row in manifest.iter_rows(min_row=2):
    for c in row: c.alignment=Alignment(wrap_text=True,vertical="top")
wb.save(out/"PMS-VRY-Clean-TEST-Database-Scaffold.xlsx")
with (out/"schema-manifest.csv").open("w",newline="",encoding="utf-8") as f:
    w=csv.writer(f); w.writerow(["Sheet_Name","Header_Status","Verified_Column_Count","Notes"])
    for name in schema["tabs"]:
        h=schema["headers"].get(name,[])
        w.writerow([name,"VERIFIED_ADDITIVE_HEADERS_ONLY" if h else "PENDING_AUTHORITATIVE_HEADERS",len(h),"Additive only; may not be complete." if h else "Blank pending authoritative schema."])
    w.writerow(["AUDIT_GAP_COUNT","18","","Unresolved authoritative legacy-header gaps; not inferred."])
print("Generated dist/PMS-VRY-Clean-TEST-Database-Scaffold.xlsx")
