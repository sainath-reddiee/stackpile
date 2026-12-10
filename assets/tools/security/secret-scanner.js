/* Stackpile tool: secret-scanner (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("secret-scanner",{id:"secret-scanner",cat:"Security",name:"Secret Scanner (paste text)",desc:"Scan pasted text, logs or a config file for leaked secrets — AWS keys, GitHub / Slack / Stripe tokens, private keys, JWTs and generic api_key = assignments. Matches are masked in the output; nothing is uploaded.",
 sample:"aws_key = AKIAIOSFODNN7EXAMP" + "LE\nconfig: {\"api_key\": \"sk_live_4eC39HqLyjWDarjtT1zdp7d" + "c\"}\nnormal line, nothing here",
 run:function(inp){
   var PATS=[
     ["AWS access key ID",/\bAKIA[0-9A-Z]{16}\b/g,"High"],
     ["GitHub token",/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}\b/g,"High"],
     ["Slack token",/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,"High"],
     ["Stripe live secret",/\bsk_live_[A-Za-z0-9]{16,}\b/g,"Critical"],
     ["Google API key",/\bAIza[0-9A-Za-z\-_]{35}\b/g,"Medium"],
     ["SendGrid API key",/\bSG\.[A-Za-z0-9\-_]{22}\.[A-Za-z0-9\-_]{43}\b/g,"High"],
     ["Private key block",/-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g,"Critical"],
     ["JWT",/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,"Medium"],
     ["Generic credential assignment",/\b(api[_-]?key|secret|passwd|password|auth[_-]?token)\s*[:=]\s*["'][^"'\s]{8,}["']/gi,"Medium"]
   ];
   var lines=inp.split("\n"),findings=[];
   PATS.forEach(function(p){
     lines.forEach(function(line,li){
       var m; p[1].lastIndex=0;
       while((m=p[1].exec(line))!==null){
         var v=m[0]; var masked=v.length>10?v.slice(0,6)+"…"+v.slice(-2):"••••";
         findings.push("  Line "+(li+1)+" · "+p[0]+" ["+p[2]+"] · "+masked);
       }
     });
   });
   if(!findings.length)return "No known secret patterns found.\n\nThat is not a guarantee — this scanner knows ~9 pattern families. Custom tokens, connection strings with embedded passwords, and secrets split across lines won't match. Read the text yourself before sharing it.";
   return ["FOUND "+findings.length+" possible secret(s):",""].concat(findings).concat(["","Treat every hit as compromised if this text has been shared anywhere: rotate the credential first, then remove it from the text. Masking here is display-only — the original value is still in your input box."]).join("\n");
 }});
