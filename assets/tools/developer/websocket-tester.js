/* Stackpile tool: websocket-tester (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("websocket-tester",{id:"websocket-tester",cat:"Developer",name:"WebSocket Tester",desc:"Connect to a WebSocket server from this tab, send messages and read the replies live. Honest limits: the browser cannot set custom headers on the handshake, the server must accept connections from this page's origin, and it must be reachable over wss:// — if a server refuses, the log says so plainly.",
 noInput:true,widget:"wstest",
 extras:'<div class="sf-row"><div style="flex:1;min-width:240px"><label class="f" for="wsUrl">Server URL</label><input type="text" id="wsUrl" placeholder="wss://your-server.example/socket"></div></div>'
 +'<div class="actions"><button type="button" class="act" id="wsConnect">Connect</button><button type="button" class="act2" id="wsClose">Disconnect</button></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="wsMsg">Message</label><input type="text" id="wsMsg" value="{\"type\":\"ping\"}"></div></div>'
 +'<div class="actions"><button type="button" class="act2" id="wsSend">Send message</button><button type="button" class="act2" id="wsClear">Clear log</button></div>'
 +'<div class="ws-log" id="wsLog">Not connected. Enter a wss:// URL and tap Connect.</div>'});
