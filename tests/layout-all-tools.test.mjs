// Layout audit ALL tools (12 Dec): root guards so no tool/studio/page
// exceeds the ~330px usable panel width at 390px or squeezes its title.
import {readFileSync} from 'node:fs';
import assert from 'node:assert';
const shell=readFileSync(new URL('../assets/css/shell.css',import.meta.url),'utf8');
const studios=readFileSync(new URL('../assets/js/studios-pro.js',import.meta.url),'utf8');
const office=readFileSync(new URL('../assets/js/office-ui.js',import.meta.url),'utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// media never wider than panel
ok(/\.panel img,\.panel video[^{]*\{max-width:100%;height:auto\}/.test(shell),'panel media guard');
ok(/\.panel canvas:not\(\.sp-overlay\)[^{]*\{max-width:100%;height:auto\}/.test(shell),'canvas guard');
// wide tables scroll in-panel on phones; docs tables keep stacking
ok(/@media \(max-width:640px\)\{[^}]*\.panel table:not\(\.td-table\)[^{]*\{display:block;overflow-x:auto/.test(shell),'table scroll guard');
// inputs/buttons cannot exceed panel; flex children can shrink
ok(/\.panel input,\.panel select,\.panel textarea,\.panel button\{max-width:100%/.test(shell),'control max-width');
ok(/:is\(input,select,textarea\)\{min-width:0\}/.test(shell),'flex input shrink');
// long action labels get their own row space instead of squeezing
ok(/\.actions>\.act,\.actions>\.act2,\.actions>button\{flex:1 1 140px/.test(shell),'actions wrap basis');
// filename chips ellipsize instead of pushing past panel
ok(/\.dchip \.dmeta\{overflow:hidden;text-overflow:ellipsis/.test(shell),'dchip ellipsis');
// section heads wrap (no nowrap squeeze)
ok(/\.sec-head \.sec-title,\.sec-head \.all\{white-space:normal/.test(shell),'sec-head wrap');
// A4 paper previews fit phone
ok(/\.gi-prevwrap>div,\.rb-prevwrap>div\{width:100%!important;min-width:0!important/.test(shell),'paper fit');
// invoice studio: totals + paper padding mobile, fixed stage fluid
ok(studios.includes('width:min(260px,100%)'),'invoice totals fluid');
ok(studios.includes('width:min(300px,100%);aspect-ratio:1'),'dbl stage fluid');
ok(studios.includes('@media(max-width:560px){.sp-paper-wrap{padding:8px}.sp-paper{padding:20px 16px'),'invoice paper mobile');
// office menu cannot drop off-panel
ok(office.includes('max-width:calc(100vw - 32px)'),'office menu capped');
// header fix from earlier audit still present
ok(/\.panel-head\{flex-wrap:wrap\}/.test(shell),'panel-head wraps');
ok(/\.panel-head>div:first-child\{flex:1 1 240px/.test(shell),'title min basis');
console.log('layout-all-tools',n,'pass');
