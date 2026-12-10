/* Stackpile tool: curl-to-code (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("curl-to-code",{id:"curl-to-code",cat:"Developer",name:"cURL → Code (11 Languages)",desc:"Paste a cURL command and get the same request as fetch, Axios, Python requests or httpx, Go, PHP, Java HttpClient, C# HttpClient, Ruby, Rust reqwest — or the HTTPie command. Headers, auth, JSON bodies and methods carried over.",
 sample:"curl -X POST https://api.example.com/orders -H \"Content-Type: application/json\" -H \"Authorization: Bearer TOKEN\" -d '{\"customer\": \"Asha\", \"total\": 499.5}'",
 extras:'<label class="f" for="ccTarget">Target</label><select id="ccTarget"><option value="fetch">JavaScript — fetch</option><option value="axios">JavaScript — Axios</option><option value="requests">Python — requests</option><option value="httpx">Python — httpx</option><option value="go">Go — net/http</option><option value="php">PHP — cURL</option><option value="java">Java — HttpClient</option><option value="csharp">C# — HttpClient</option><option value="ruby">Ruby — Net::HTTP</option><option value="rust">Rust — reqwest</option><option value="httpie">HTTPie command</option></select>',
 run:function(inp){
   function toks(s){var out=[],cur="",q=null;for(var i=0;i<s.length;i++){var ch=s[i];if(q){if(ch===q)q=null;else if(ch==="\\"&&q==='"'&&i+1<s.length){cur+=s[++i];}else cur+=ch;}else if(ch==='"'||ch==="'")q=ch;else if(ch==="\\"&&i+1<s.length)cur+=s[++i];else if(/\s/.test(ch)){if(cur){out.push(cur);cur="";}}else cur+=ch;}if(cur)out.push(cur);return out;}
   var tk=toks(inp.replace(/\\\n/g," ")),url="",method="",headers=[],datas=[],user="",isJson=false;
   for(var i=0;i<tk.length;i++){var a=tk[i];
     if(a==="curl")continue;
     else if(a==="-X"||a==="--request")method=(tk[++i]||"").toUpperCase();
     else if(a==="-H"||a==="--header")headers.push(tk[++i]||"");
     else if(a==="-d"||a==="--data"||a==="--data-raw"||a==="--data-binary"||a==="--data-urlencode"||a==="--data-ascii")datas.push(tk[++i]||"");
     else if(a==="-u"||a==="--user")user=tk[++i]||"";
     else if(a==="--url")url=tk[++i]||"";
     else if(a==="--json"){isJson=true;if(!headers.some(function(h){return /content-type/i.test(h);}))headers.push("Content-Type: application/json");if(!headers.some(function(h){return /accept/i.test(h);}))headers.push("Accept: application/json");}
     else if(a==="-F"||a==="--form")throw new Error("Multipart form uploads (-F) are not converted by this tool — the boundary handling differs per language; build those from your HTTP client's form API.");
     else if(/^-/.test(a)){if(["-H","-d","-X","-u"].indexOf(a)<0&&a.length>2){/* unknown long/short flag: skip its value if it looks like one */}}
     else if(!url)url=a;
   }
   if(!url)throw new Error("No URL found — paste a full cURL command.");
   var body=datas.join("&");
   if(!method)method=body?"POST":"GET";
   if(user){var b64;try{b64=btoa(user);}catch(e){b64="<base64 of user:pass>";}headers.push("Authorization: Basic "+b64);}
   var hdrs=headers.map(function(h){var ix=h.indexOf(":");return {k:(ix<0?h:h.slice(0,ix)).trim(),v:(ix<0?"":h.slice(ix+1)).trim()};}).filter(function(h){return h.k;});
   var jsonBody=null;try{jsonBody=JSON.parse(body);}catch(e){}
   var target=($("ccTarget")&&$("ccTarget").value)||"fetch";
   function jsObj(o,ind){return JSON.stringify(o,null,2).split("\n").map(function(l,i){return i?ind+l:l;}).join("\n");}
   var hdrObj={};hdrs.forEach(function(h){hdrObj[h.k]=h.v;});
   var out=[];
   if(target==="fetch"){
     out.push("const response = await fetch(\""+url+"\", {","  method: \""+method+"\",");
     if(hdrs.length)out.push("  headers: "+jsObj(hdrObj,"  ")+",");
     if(body)out.push("  body: "+(jsonBody!==null?"JSON.stringify("+jsObj(jsonBody,"  ")+")":JSON.stringify(body))+",");
     out.push("});","if (!response.ok) throw new Error(`HTTP ${response.status}`);","const data = await response.json();");
   }else if(target==="axios"){
     out.push("import axios from \"axios\";","","const { data } = await axios({","  method: \""+method.toLowerCase()+"\",","  url: \""+url+"\",");
     if(hdrs.length)out.push("  headers: "+jsObj(hdrObj,"  ")+",");
     if(body)out.push("  data: "+(jsonBody!==null?jsObj(jsonBody,"  "):JSON.stringify(body))+",");
     out.push("});");
   }else if(target==="requests"||target==="httpx"){
     var lib=target;
     out.push("import "+lib,"");
     if(jsonBody!==null)out.push("payload = "+JSON.stringify(jsonBody,null,2).replace(/true/g,"True").replace(/false/g,"False").replace(/null/g,"None"));
     if(hdrs.length)out.push("headers = "+JSON.stringify(hdrObj,null,2));
     out.push("","response = "+lib+"."+method.toLowerCase()+"(","    \""+url+"\""+(hdrs.length?",\n    headers=headers":"")+(jsonBody!==null?",\n    json=payload":body?",\n    data="+JSON.stringify(body):"")+",","    timeout=30,","  )","response.raise_for_status()","data = response.json()");
   }else if(target==="go"){
     out.push("package main","","import (","  \"bytes\"","  \"fmt\"","  \"io\"","  \"net/http\"","  \"os\"","  )","","func main() {");
     if(body)out.push("  body := bytes.NewBufferString(`"+body.replace(/`/g,"'")+"`)");
     out.push("  req, err := http.NewRequest(\""+method+"\", \""+url+"\", "+(body?"body":"nil")+")","  if err != nil { panic(err) }");
     hdrs.forEach(function(h){out.push("  req.Header.Set(\""+h.k+"\", \""+h.v+"\")");});
     out.push("  resp, err := http.DefaultClient.Do(req)","  if err != nil { panic(err) }","  defer resp.Body.Close()","  b, _ := io.ReadAll(resp.Body)","  fmt.Fprintf(os.Stdout, \"%s\\n\", b)","}");
   }else if(target==="php"){
     out.push("<?php","$ch = curl_init(\""+url+"\");","curl_setopt_array($ch, [","  CURLOPT_RETURNTRANSFER => true,","  CURLOPT_CUSTOMREQUEST => \""+method+"\",");
     if(body)out.push("  CURLOPT_POSTFIELDS => "+(jsonBody!==null?"json_encode("+JSON.stringify(jsonBody)+")":"\""+body.replace(/"/g,'\\"')+"\"")+",");
     if(hdrs.length)out.push("  CURLOPT_HTTPHEADER => ["+hdrs.map(function(h){return "\""+h.k+": "+h.v+"\"";}).join(", ")+"],");
     out.push("]);","$response = curl_exec($ch);","if ($response === false) { throw new Exception(curl_error($ch)); }","curl_close($ch);","echo $response;");
   }else if(target==="java"){
     out.push("import java.net.URI;","import java.net.http.*;","","var client = HttpClient.newHttpClient();","var request = HttpRequest.newBuilder()","    .uri(URI.create(\""+url+"\"))");
     hdrs.forEach(function(h){out.push("    .header(\""+h.k+"\", \""+h.v.replace(/"/g,'\\"')+"\")");});
     if(body)out.push("    .method(\""+method+"\", HttpRequest.BodyPublishers.ofString(\""+body.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+"\"))");
     else out.push("    .method(\""+method+"\", HttpRequest.BodyPublishers.noBody())");
     out.push("    .build();","var response = client.send(request, HttpResponse.BodyHandlers.ofString());","System.out.println(response.body());");
   }else if(target==="csharp"){
     out.push("using System.Net.Http.Headers;","","using var client = new HttpClient();","var request = new HttpRequestMessage(HttpMethod."+(method.charAt(0)+method.slice(1).toLowerCase())+", \""+url+"\");");
     hdrs.forEach(function(h){if(/content-type/i.test(h.k))return;out.push("request.Headers.Add(\""+h.k+"\", \""+h.v+"\");");});
     if(body){var ct=hdrs.filter(function(h){return /content-type/i.test(h.k);})[0];out.push("request.Content = new StringContent(\""+body.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+"\", System.Text.Encoding.UTF8, \""+(ct?ct.v:"application/json")+"\");");}
     out.push("var response = await client.SendAsync(request);","response.EnsureSuccessStatusCode();","var data = await response.Content.ReadAsStringAsync();");
   }else if(target==="ruby"){
     out.push("require \"net/http\"","require \"json\"","","uri = URI(\""+url+"\")","request = Net::HTTP::"+(method.charAt(0)+method.slice(1).toLowerCase())+".new(uri)");
     hdrs.forEach(function(h){out.push("request[\""+h.k+"\"] = \""+h.v+"\"");});
     if(body)out.push("request.body = "+(jsonBody!==null?"JSON.generate("+JSON.stringify(jsonBody)+")":"\""+body.replace(/"/g,'\\"')+"\""));
     out.push("response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == \"https\") { |http| http.request(request) }","puts response.body");
   }else if(target==="rust"){
     out.push("// Cargo.toml: reqwest = { version = \"0.12\", features = [\"json\"] }, tokio = { version = \"1\", features = [\"full\"] }","", "#[tokio::main]","async fn main() -> Result<(), Box<dyn std::error::Error>> {","    let client = reqwest::Client::new();","    let response = client","        ."+method.toLowerCase()+"(\""+url+"\")");
     hdrs.forEach(function(h){out.push("        .header(\""+h.k+"\", \""+h.v+"\")");});
     if(body)out.push("        .body(\""+body.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+"\")");
     out.push("        .send()","        .await?","        .error_for_status()?;","    println!(\"{}\", response.text().await?);","    Ok(())","}");
   }else if(target==="httpie"){
     var parts=["http "+method+" \""+url+"\""];
     hdrs.forEach(function(h){parts.push("\""+h.k+":"+h.v+"\"");});
     if(jsonBody!==null)Object.keys(jsonBody).forEach(function(k){var v=jsonBody[k];parts.push(typeof v==="string"?k+"=\""+v+"\"":k+":="+JSON.stringify(v));});
     else if(body)parts.push("--raw \""+body.replace(/"/g,'\\"')+"\"");
     out.push(parts.join(" \\\n  "),"","# HTTPie sends JSON by default — no Content-Type header needed for the fields above.");
   }
   out.push("","-- Converted locally from your cURL command: method "+method+", "+hdrs.length+" header(s)"+(body?", body "+body.length+" chars":"")+". Secrets in headers stay in this tab — and in your shell history; rotate anything real you pasted.");
   return out.join("\n");
 }});
