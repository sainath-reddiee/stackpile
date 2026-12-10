from pathlib import Path

p = Path(__file__).resolve().parents[1] / "assets" / "js" / "app-part-12.js"
s = p.read_text(encoding="utf-8")

s = s.replace(
    "async function loadFirst(){return await PD.load(await files[0].arrayBuffer(),{ignoreEncryption:true});}",
    "async function loadFirst(){return await loadPdfForEdit(files[0]);}",
)
s = s.replace(
    "var d=await PD.load(await files[i].arrayBuffer(),{ignoreEncryption:true});",
    "var d=await loadPdfForEdit(files[i]);",
)

repls = [
    (
        "var sdoc=await PD.load(await files[0].arrayBuffer(),{ignoreEncryption:true});",
        "var sdoc=await loadPdfForEdit(files[0]);",
    ),
    (
        "var sdocB=await PD.load(await files[0].arrayBuffer(),{ignoreEncryption:true});",
        "var sdocB=await loadPdfForEdit(files[0]);",
    ),
    (
        "var pdocA=await PD.load(await files[0].arrayBuffer(),{ignoreEncryption:true});",
        "var pdocA=await loadPdfForEdit(files[0]);",
    ),
    (
        "var sdocK=await PD.load(await files[0].arrayBuffer(),{ignoreEncryption:true});",
        "var sdocK=await loadPdfForEdit(files[0]);",
    ),
    (
        "var rdoc=await PDFLib.PDFDocument.load(await files[0].arrayBuffer(),{ignoreEncryption:true});",
        "var rdoc=await loadPdfForEdit(files[0]);",
    ),
    (
        "var docAI=await PD.load(await pdfFile.arrayBuffer(),{ignoreEncryption:true});",
        "var docAI=await loadPdfForEdit(pdfFile);",
    ),
    (
        "var backsDoc=await PD.load(await files[1].arrayBuffer(),{ignoreEncryption:true});",
        "var backsDoc=await loadPdfForEdit(files[1]);",
    ),
    (
        "var dDocI=await PD.load(await files[1].arrayBuffer(),{ignoreEncryption:true});",
        "var dDocI=await loadPdfForEdit(files[1]);",
    ),
    (
        "var docAM2=await PD.load(await files[1].arrayBuffer(),{ignoreEncryption:true});",
        "var docAM2=await loadPdfForEdit(files[1]);",
    ),
]
for old, new in repls:
    if old not in s:
        raise SystemExit(f"MISSING: {old[:80]}")
    s = s.replace(old, new)

s = s.replace(
    "    var data=await files[0].arrayBuffer();\n",
    "    var fileBytes=await pdfReadBytes(files[0]);\n",
)
s = s.replace(
    'qpdfRun(["--password="+pwU,"/in.pdf","--decrypt","/out.pdf"],new Uint8Array(data),[pwU]);',
    'qpdfRun(["--password="+pwU,"/in.pdf","--decrypt","/out.pdf"],fileBytes.slice(),[pwU]);',
)
s = s.replace(
    "var bytesA=new Uint8Array(data),rawA=",
    "var bytesA=fileBytes,rawA=",
)
s = s.replace(
    "var pdf=await pdfjsLib.getDocument({data:data}).promise;",
    "var pdf=await pdfjsLib.getDocument({data:fileBytes.slice()}).promise;",
)
s = s.replace(
    "    var pdata42=await files[0].arrayBuffer();\n    var pdoc42=await pdfjsLib.getDocument({data:pdata42}).promise;",
    "    var pdata42=(await pdfReadBytes(files[0])).slice();\n    var pdoc42=await pdfjsLib.getDocument({data:pdata42}).promise;",
)
s = s.replace(
    "    var pdataC=await files[0].arrayBuffer();\n    var pdocC=await pdfjsLib.getDocument({data:pdataC}).promise;",
    "    var pdataC=(await pdfReadBytes(files[0])).slice();\n    var pdocC=await pdfjsLib.getDocument({data:pdataC}).promise;",
)
s = s.replace(
    'var specR=(($("fpPages")&&$("fpPages").value)||"").trim();',
    'var specR=(($("fpPages")&&$("fpPages").value)||($("fpText")&&$("fpText").value)||"").trim();',
)

p.write_text(s, encoding="utf-8")
print("patched", p)