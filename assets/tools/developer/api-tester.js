/* Stackpile tool: api-tester (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-tester",{id:"api-tester",cat:"Developer",name:"API Tester",desc:"Send a request from your browser and read the status, headers and body — a pocket request bin for JSON APIs. The request goes from your browser straight to the URL you enter; APIs that do not send CORS headers will be blocked by the browser, and the tool tells you when that is what happened.",
 sample:"",noInput:true,
 extras:'<label>Method <select id="apiMethod"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></label> <label>URL <input id="apiUrl" type="text" value="https://jsonplaceholder.typicode.com/todos/1" placeholder="https://api.example.com/items" style="min-width:280px"></label><label style="display:block;margin-top:8px">Headers (one per line, Name: value)<textarea id="apiHeaders" rows="2" style="width:100%" placeholder="Authorization: Bearer …"></textarea></label><label style="display:block;margin-top:8px">Body (for POST / PUT / PATCH)<textarea id="apiBody" rows="3" style="width:100%" placeholder=\'{"name":"test"}\'></textarea></label>',
 run:function(){
  var method=($("apiMethod")&&$("apiMethod").value)||"GET";
  var url=(($("apiUrl")&&$("apiUrl").value)||"").trim();
  if(!/^https?:\/\//i.test(url))throw new Error("Enter a full http(s) URL to call.");
  var headers={};
  (($("apiHeaders")&&$("apiHeaders").value)||"").split(/\n/).forEach(function(l){var i=l.indexOf(":");if(i>0)headers[l.slice(0,i).trim()]=l.slice(i+1).trim();});
  var body=(($("apiBody")&&$("apiBody").value)||"").trim();
  var opts={method:method,headers:headers};
  if(body&&method!=="GET"&&method!=="DELETE")opts.body=body;
  var started=Date.now();
  return fetch(url,opts).then(function(r){
    return r.text().then(function(text){
      var hs=[];r.headers.forEach(function(v,k){hs.push(k+": "+v);});
      var pretty=text;
      try{pretty=JSON.stringify(JSON.parse(text),null,2);}catch(e){}
      return [method+" "+url,"Status: "+r.status+" "+r.statusText+"  ·  "+(Date.now()-started)+" ms  ·  "+text.length+" chars","", "— Response headers —"].concat(hs).concat(["","— Body —",pretty.slice(0,20000)+(text.length>20000?"\n… (truncated at 20,000 chars)":"")]).join("\n");
    });
  }).catch(function(e){
    return "The request failed before a response arrived: "+(e.message||String(e))+"\n\nThe usual cause is CORS: the API did not send an Access-Control-Allow-Origin header for this page's origin, so the browser blocked the response. That is the API's choice, not a fault in the URL — the same call from curl or a server would work. Check the URL is right, then try the API's documented CORS setting or call it from your own backend.";
  });
 }});
