// Sidebar/drawer mobile contract (23 Dec 2026 triage): the browse
// drawer is a 420px side sheet on desktop and an 88dvh bottom sheet
// on mobile; the mobile dock is covered by z-order, not display:none;
// the Bergamot picker download lives in page-translate.js (per-language
// data-lang-dl icon), with Settings download/delete in bergamot.js.
import {readFileSync} from "fs";import assert from "assert";
const css=readFileSync(new URL("../assets/css/recent-files.css",import.meta.url),"utf8");
const shell=readFileSync(new URL("../assets/css/shell.css",import.meta.url),"utf8");
const js=readFileSync(new URL("../assets/js/shell-extras.js",import.meta.url),"utf8");
let n=0;const t=(c,m)=>{assert(c,m);n++};
t(css.includes("height:100dvh"),"drawer dvh");
t(css.includes("width:min(420px,94vw)"),"drawer width desktop");
t(css.includes("width:100%;height:88dvh;max-height:88dvh"),"mobile bottom sheet 88dvh");
t(css.includes("body.bd-open{overflow:hidden}"),"scroll lock");
/* Dock covered by z-order: drawer 121 / backdrop 120 above dock 80,
   and no display:none hiding rule for the dock under the drawer. */
const zOf=(src,re)=>{const m=src.match(re);assert(m,"z rule "+re);return +m[1];};
const drawerZ=zOf(css,/\.bd\{[^}]*z-index:(\d+)/);
const backdropZ=zOf(css,/\.bd-backdrop\{[^}]*z-index:(\d+)/);
const dockZ=zOf(shell,/\.mob-tab\{display:flex;position:fixed;[^}]*z-index:(\d+)/);
t(drawerZ>backdropZ&&backdropZ>dockZ,`z-order drawer ${drawerZ} > backdrop ${backdropZ} > dock ${dockZ}`);
t(!css.includes("body.bd-open .mob-tab{display:none"),"dock not display-none under drawer");
t(css.includes(".bd-links{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr"),"links grid not mashed");
t(css.includes(".bd input[type=search]{font-size:16px}"),"input no iOS zoom");
t(shell.includes(".lang-panel{")&&shell.includes("width:min(560px,100%);max-height:84vh"),"lang modal capped");
t(shell.includes(".cmd-palette{width:min(640px,100%)")&&shell.includes("max-height:min(76vh,600px)"),"cmd palette capped");
const studioZ=zOf(shell,/body\.studio-focus\.drawer-open \.tool-list\{[^}]*z-index:(\d+)/);
t(studioZ>dockZ,`studio drawer ${studioZ} above dock ${dockZ}`);
t(js.includes('classList.add("bd-open")')&&js.includes('classList.remove("bd-open")'),"bd-open toggle");
t(js.includes("pointer:coarse"),"no autofocus keyboard on touch");
console.log(`sidebar-mobile ${n}/${n}`);
const pt=readFileSync(new URL("../assets/js/page-translate.js",import.meta.url),"utf8");
const bg=readFileSync(new URL("../assets/js/bergamot.js",import.meta.url),"utf8");
assert(!js.includes("All categories")&&!js.includes("Search everything"),"drawer buttons removed");
/* Picker download: per-language icon in page-translate.js, wired to
   Bergamot download; tapping it never selects the language. */
assert(pt.includes('icon.setAttribute("data-lang-dl", code)')&&pt.includes("function startLangDownload(code)"),"picker download icon in page-translate.js");
assert(pt.includes("berg.download(code")&&pt.includes("decorateLangGrid"),"picker download wired to bergamot");
assert(pt.includes("Download the \" + name + \" full-page model"),"picker download accessible label");
assert(bg.includes("data-bergamot-download"),"settings download button in bergamot.js");
console.log("drawer+picker 5/5");
