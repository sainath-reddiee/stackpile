/* Stackpile tool: certificate-pem-decoder (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("certificate-pem-decoder",{id:"certificate-pem-decoder",cat:"IT & Workplace",name:"Certificate (PEM) Decoder & Expiry Checker",desc:"Decode a PEM certificate or chain on-device: subject, issuer, SANs, validity and days left, key type and size, extensions and SHA-256 fingerprint.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="certPem">PEM certificate (or full chain, leaf first). Sample is a self-signed example for example.com — replace it with yours</label><textarea id="certPem" rows="12">-----BEGIN CERTIFICATE-----\nMIIDiDCCAnCgAwIBAgIUebSQJI6RmrvZzOXSQmRN2thGIjYwDQYJKoZIhvcNAQEL\nBQAwPzELMAkGA1UEBhMCSU4xGjAYBgNVBAoMEVN0YWNrcGlsZSBFeGFtcGxlMRQw\nEgYDVQQDDAtleGFtcGxlLmNvbTAeFw0yNjEyMTMwNzU1NDRaFw0zNjEyMTAwNzU1\nNDRaMD8xCzAJBgNVBAYTAklOMRowGAYDVQQKDBFTdGFja3BpbGUgRXhhbXBsZTEU\nMBIGA1UEAwwLZXhhbXBsZS5jb20wggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEK\nAoIBAQDTXPWFvX30AKqPfxclx5LYWm5CpSbIO2xVIKfrPna/5XtRB+cMQpsJwK34\nmyd6OBHc+yEZ0vEIKBgrEN82TBsdZbnbuGm8mMlfcXci9RAGD2ytUkfg9Wkp46Ky\nmJDl36vXwvXVb1AFWKG84AaV3KcQIKMsFbVYKvqr+6iVrWZVj7VH+5ADvciaamiz\nxS7NFstqYeenoJoCNop06Dq0rUBQmRJRLvanLP5Zvm6RKBDzKKGdzuxjHsY7oAqO\nDyWJgt8ZhetGpSJjrs1HAOq9dFLlFcmT9ymYnH4MStiGSdid+dWONgY45VuE9e18\n+Tx8JChBT3au2U35kaGGPBS18CBHAgMBAAGjfDB6MB0GA1UdDgQWBBSPu2dIoB5N\nkw7BLpPn6faaiTDnczAfBgNVHSMEGDAWgBSPu2dIoB5Nkw7BLpPn6faaiTDnczAP\nBgNVHRMBAf8EBTADAQH/MCcGA1UdEQQgMB6CC2V4YW1wbGUuY29tgg93d3cuZXhh\nbXBsZS5jb20wDQYJKoZIhvcNAQELBQADggEBAB/sm3tEoQ/fcNqsUXsQvPixiUAr\n6L79WOCPEYt28irtglFd42oEdC+KkoJcdrkgcAZvTQgxAuoh5veUqccjpVeas2Gf\nkqT1Ku25eLx3Angcs4NtlI33O67vQX0b9Rzz0GTOXYemUqyCNYETMPRlmn6eyMOX\n7OIfZ+gPTdXJ3AamN2x5NU0tsB574x7gUG0zFUJATzkrOFG1HEEwYTogFSRjrkf9\nw6foxr5mTWFJZpt43rY6e8drnRNicSCv1xk4RcTc1TigwZ+xrbzu/zj5KSA0MIYl\nxn3n+knoQd/VHW/vf4+werByAM/CrF9qtqw0xfAyFkC4xQ5j6dL8D7XlnQc=\n-----END CERTIFICATE-----</textarea></div></div><div class="row"><div><label class="f" for="certDate">Check expiry as of (blank = today)</label><input type="text" id="certDate" value="" placeholder="YYYY-MM-DD"></div><div><label class="f" for="certHost">Hostname to check against SANs (optional)</label><input type="text" id="certHost" value="www.example.com"></div></div><p class="mono">Decoding happens on your device. Never paste a private key anywhere — this tool refuses to decode one and tells you to rotate it if it was shared. Guidance only, not a trust or revocation check.</p>',
 noInput:true,
 run:function(){
  var raw=($("certPem").value||"").trim();
  if(!raw)throw new Error("Paste a PEM certificate starting with -----BEGIN CERTIFICATE-----");
  if(/BEGIN [A-Z ]*PRIVATE KEY/.test(raw))throw new Error("That is a PRIVATE KEY, not a certificate. This tool will not decode it. If you pasted it into any website, chat or ticket, treat it as compromised: generate a new key and reissue the certificate.");
  var blocks=raw.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g);
  if(!blocks)throw new Error("No -----BEGIN CERTIFICATE----- block found. Paste PEM text (base64 between the BEGIN/END lines), not a DER binary file or a CSR.");
  var dateStr=($("certDate").value||"").trim(),host=($("certHost").value||"").trim().toLowerCase();
  var asOf=new Date();
  if(dateStr){if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))throw new Error("Check date must be YYYY-MM-DD, for example 2027-01-31.");
    asOf=new Date(dateStr+"T00:00:00Z");if(isNaN(asOf.getTime()))throw new Error("Check date '"+dateStr+"' is not a real calendar date.");}
  if(host&&!/^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host))throw new Error("Hostname must look like www.example.com (no scheme, no path).");
  function b64decode(s){
    s=s.replace(/[^A-Za-z0-9+/=]/g,"");
    if(s.length%4===1)throw new Error("Base64 body has an impossible length — the PEM was probably truncated when copying.");
    var bin;try{bin=atob(s);}catch(e){throw new Error("Base64 body could not be decoded — check for missing lines or stray characters.");}
    var b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;
  }
  function sha256(bytes){
    var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var l=bytes.length,total=((l+9+63)>>6)<<6,msg=new Uint8Array(total);msg.set(bytes);msg[l]=0x80;
    var dv=new DataView(msg.buffer);dv.setUint32(total-4,(l<<3)>>>0);dv.setUint32(total-8,Math.floor(l/536870912));
    function rr(x,n){return (x>>>n)|(x<<(32-n));}
    var w=new Uint32Array(64);
    for(var off=0;off<total;off+=64){
      for(var t=0;t<16;t++)w[t]=dv.getUint32(off+t*4);
      for(var t2=16;t2<64;t2++){var s0=rr(w[t2-15],7)^rr(w[t2-15],18)^(w[t2-15]>>>3),s1=rr(w[t2-2],17)^rr(w[t2-2],19)^(w[t2-2]>>>10);w[t2]=(w[t2-16]+s0+w[t2-7]+s1)>>>0;}
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(var t3=0;t3<64;t3++){var S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[t3]+w[t3])>>>0,S0=rr(a,2)^rr(a,13)^rr(a,22),mj=(a&b)^(a&c)^(b&c),t2b=(S0+mj)>>>0;
        h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2b)>>>0;}
      H=[(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
    }
    return H.map(function(x){return ("00000000"+x.toString(16)).slice(-8);}).join("");
  }
  function tlv(buf,off){
    if(off>=buf.length)throw new Error("Certificate data ends unexpectedly — the PEM is truncated or corrupted.");
    var tag=buf[off],p=off+1,len=buf[p++];
    if(len&0x80){var n=len&0x7f;if(n===0||n>4)throw new Error("Unsupported DER length encoding — this does not look like a valid X.509 certificate.");
      len=0;for(var i=0;i<n;i++)len=(len<<8)|buf[p++];}
    if(p+len>buf.length)throw new Error("Certificate data is truncated (a field claims "+len+" bytes beyond the end). Re-copy the full PEM.");
    return {tag:tag,cls:tag>>6,constructed:!!(tag&0x20),num:tag&0x1f,start:off,valStart:p,end:p+len};
  }
  function children(buf,node){var out=[],p=node.valStart;while(p<node.end){var c=tlv(buf,p);out.push(c);p=c.end;}return out;}
  function oid(buf,node){var parts=[],v=0,first=buf[node.valStart];parts.push(Math.floor(first/40),first%40);
    for(var i=node.valStart+1;i<node.end;i++){v=(v<<7)|(buf[i]&0x7f);if(!(buf[i]&0x80)){parts.push(v);v=0;}}return parts.join(".");}
  function str(buf,node){
    if(node.num===30){var s="";for(var i=node.valStart;i+1<node.end;i+=2)s+=String.fromCharCode((buf[i]<<8)|buf[i+1]);return s;} // BMPString
    var out="";for(var j=node.valStart;j<node.end;j++)out+=String.fromCharCode(buf[j]);
    try{return decodeURIComponent(escape(out));}catch(e){return out;}
  }
  function hex(buf,node,sep){var p=[];for(var i=node.valStart;i<node.end;i++)p.push(("0"+buf[i].toString(16)).slice(-2).toUpperCase());return p.join(sep||"");}
  var OIDNAME={"2.5.4.3":"CN","2.5.4.6":"C","2.5.4.7":"L","2.5.4.8":"ST","2.5.4.10":"O","2.5.4.11":"OU","2.5.4.5":"serialNumber","1.2.840.113549.1.9.1":"emailAddress","0.9.2342.19200300.100.1.25":"DC"};
  var ALG={"1.2.840.113549.1.1.11":"SHA256withRSA","1.2.840.113549.1.1.12":"SHA384withRSA","1.2.840.113549.1.1.13":"SHA512withRSA","1.2.840.113549.1.1.5":"SHA1withRSA (weak)","1.2.840.113549.1.1.4":"MD5withRSA (broken)","1.2.840.10045.4.3.2":"ECDSA with SHA256","1.2.840.10045.4.3.3":"ECDSA with SHA384","1.2.840.10045.4.3.4":"ECDSA with SHA512","1.3.101.112":"Ed25519","1.2.840.113549.1.1.1":"RSA","1.2.840.10045.2.1":"EC public key","1.3.101.110":"X25519"};
  var CURVE={"1.2.840.10045.3.1.7":"P-256 (prime256v1)","1.3.132.0.34":"P-384 (secp384r1)","1.3.132.0.35":"P-521 (secp521r1)"};
  function name(buf,node){var parts=[];
    children(buf,node).forEach(function(rdn){children(buf,rdn).forEach(function(atv){var kv=children(buf,atv);
      parts.push((OIDNAME[oid(buf,kv[0])]||oid(buf,kv[0]))+"="+str(buf,kv[1]));});});
    return parts.join(", ")||"(empty)";}
  function parseTime(buf,node){var s=str(buf,node),m;
    if(node.num===23){m=s.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/);if(!m)throw new Error("Unrecognised UTCTime value: "+s);
      var y=parseInt(m[1],10);y+=y<50?2000:1900;return new Date(Date.UTC(y,+m[2]-1,+m[3],+m[4],+m[5],+m[6]));}
    m=s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/);if(!m)throw new Error("Unrecognised GeneralizedTime value: "+s);
    return new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]));}
  function fmtDate(d){return d.toISOString().replace("T"," ").replace(/\.\d+Z$/," UTC");}
  function decodeCert(pem,idx){
    var body=pem.replace(/-----BEGIN CERTIFICATE-----/,"").replace(/-----END CERTIFICATE-----/,"");
    var buf=b64decode(body);
    var top=tlv(buf,0);
    if(top.num!==16||top.end!==buf.length)throw new Error("Certificate #"+(idx+1)+" is not a well-formed X.509 structure (trailing or missing bytes).");
    var parts=children(buf,top);if(parts.length!==3)throw new Error("Certificate #"+(idx+1)+" does not have the expected 3-part X.509 structure.");
    var tbs=children(buf,parts[0]),p=0,version=1;
    if(tbs[0].cls===2&&tbs[0].num===0){var v=tlv(buf,tbs[0].valStart);version=buf[v.valStart]+1;p=1;}
    var serial=hex(buf,tbs[p++],":");
    var sigAlg=oid(buf,children(buf,tbs[p++])[0]);
    var issuer=name(buf,tbs[p++]);
    var validity=children(buf,tbs[p++]);
    var notBefore=parseTime(buf,validity[0]),notAfter=parseTime(buf,validity[1]);
    var subject=name(buf,tbs[p++]);
    var spki=children(buf,tbs[p++]),spkiAlg=children(buf,spki[0]),keyAlg=oid(buf,spkiAlg[0]);
    var keyInfo=ALG[keyAlg]||keyAlg;
    if(keyAlg==="1.2.840.113549.1.1.1"){
      var rsaSeq=tlv(buf,spki[1].valStart+1),rsa=children(buf,rsaSeq),mod=rsa[0];
      var mb=mod.end-mod.valStart;while(mb>1&&buf[mod.end-mb]===0)mb--;
      var firstByte=buf[mod.end-mb],bits=(mb-1)*8+Math.floor(Math.log2(firstByte))+1;
      keyInfo="RSA "+bits+"-bit"+(bits<2048?"  WARNING: below the 2048-bit floor — reissue with a stronger key":"");
    }else if(keyAlg==="1.2.840.10045.2.1"&&spkiAlg[1]&&spkiAlg[1].num===6){
      keyInfo="EC "+(CURVE[oid(buf,spkiAlg[1])]||oid(buf,spkiAlg[1]));
    }
    var sans=[],extLines=[],isCA=null;
    for(var i=p;i<tbs.length;i++){
      if(tbs[i].cls===2&&tbs[i].num===3){
        var extSeq=tlv(buf,tbs[i].valStart);
        children(buf,extSeq).forEach(function(ext){
          var kv=children(buf,ext),eoid=oid(buf,kv[0]),valNode=kv[kv.length-1];
          var inner=buf.subarray(valNode.valStart,valNode.end);
          try{
            if(eoid==="2.5.29.17"){var seq=tlv(inner,0);children(inner,seq).forEach(function(gn){
              if(gn.num===2)sans.push("DNS:"+str(inner,gn));
              else if(gn.num===6)sans.push("URI:"+str(inner,gn));
              else if(gn.num===1)sans.push("email:"+str(inner,gn));
              else if(gn.num===7){var ip=[];for(var k=gn.valStart;k<gn.end;k++)ip.push(inner[k]);sans.push("IP:"+ip.join("."));}
              else sans.push("otherName["+gn.num+"]");});}
            else if(eoid==="2.5.29.19"){var bc=tlv(inner,0),bcKids=bc.end>bc.valStart?children(inner,bc):[];
              isCA=bcKids.length>0&&bcKids[0].num===1&&inner[bcKids[0].valStart]!==0;
              extLines.push("BasicConstraints: CA="+(isCA?"TRUE":"FALSE")+(bcKids.length>1?", pathLen="+inner[bcKids[1].valStart]:""));}
            else if(eoid==="2.5.29.15"){var ku=tlv(inner,0),byte=inner[ku.valStart+1]||0,byte2=inner[ku.valStart+2]||0;
              var names=["digitalSignature","nonRepudiation","keyEncipherment","dataEncipherment","keyAgreement","keyCertSign","cRLSign"];
              var on=names.filter(function(n,bit){return byte&(0x80>>bit);});if(byte2&0x80)on.push("encipherOnly");
              extLines.push("KeyUsage: "+(on.join(", ")||"(none)"));}
            else if(eoid==="2.5.29.37"){var eku=tlv(inner,0);
              var EK={"1.3.6.1.5.5.7.3.1":"serverAuth","1.3.6.1.5.5.7.3.2":"clientAuth","1.3.6.1.5.5.7.3.3":"codeSigning","1.3.6.1.5.5.7.3.4":"emailProtection","1.3.6.1.5.5.8.2.2":"IKE intermediate"};
              extLines.push("ExtKeyUsage: "+children(inner,eku).map(function(o){var id=oid(inner,o);return EK[id]||id;}).join(", "));}
            else if(eoid==="2.5.29.14"||eoid==="2.5.29.35"){extLines.push((eoid==="2.5.29.14"?"SubjectKeyIdentifier":"AuthorityKeyIdentifier")+": present");}
            else if(eoid==="1.3.6.1.5.5.7.1.1"){extLines.push("AuthorityInfoAccess (OCSP/CA issuers): present");}
            else if(eoid==="2.5.29.31"){extLines.push("CRLDistributionPoints: present");}
            else extLines.push("Extension "+eoid+": present");
          }catch(e){extLines.push("Extension "+eoid+": (could not parse detail)");}
        });
      }
    }
    var fp=sha256(buf).toUpperCase().replace(/(..)(?=.)/g,"$1:");
    return {version:version,serial:serial,sigAlg:ALG[sigAlg]||sigAlg,issuer:issuer,subject:subject,
      notBefore:notBefore,notAfter:notAfter,keyInfo:keyInfo,sans:sans,extLines:extLines,isCA:isCA,fp:fp,derLen:buf.length};
  }
  var certs=blocks.map(function(b,i){return decodeCert(b,i);});
  var out=["=== Certificate decode ("+certs.length+" certificate"+(certs.length>1?"s — chain, leaf first as pasted":"")+") ===",
    "Checked as of: "+fmtDate(asOf)+". All decoding on-device; no revocation (CRL/OCSP) or trust-store check is performed."];
  certs.forEach(function(c,i){
    var daysLeft=Math.floor((c.notAfter-asOf)/86400000);
    var state=asOf<c.notBefore?"NOT YET VALID":asOf>c.notAfter?"EXPIRED":daysLeft<=30?"EXPIRING SOON":"VALID";
    out.push("","--- Certificate "+(i+1)+" ---",
      "Subject:      "+c.subject,
      "Issuer:       "+c.issuer+(c.subject===c.issuer?"   (self-signed)":""),
      "Serial:       "+c.serial,
      "Version:      X.509 v"+c.version+"   DER size: "+c.derLen+" bytes",
      "Signature:    "+c.sigAlg,
      "Public key:   "+c.keyInfo,
      "Not before:   "+fmtDate(c.notBefore),
      "Not after:    "+fmtDate(c.notAfter),
      "Validity:     "+state+" — "+(state==="EXPIRED"?Math.abs(daysLeft)+" day(s) past expiry":daysLeft+" day(s) remaining")+" (total lifetime "+Math.round((c.notAfter-c.notBefore)/86400000)+" days)",
      "SANs:         "+(c.sans.length?c.sans.join(", "):"(none — modern browsers reject CN-only certificates)"),
      "CA cert:      "+(c.isCA===null?"(no BasicConstraints extension)":c.isCA?"YES":"no"));
    c.extLines.forEach(function(l){out.push("  "+l);});
    out.push("SHA-256 fingerprint: "+c.fp);
    if(state==="EXPIRING SOON")out.push("ACTION: renew now and automate renewal (ACME) — 30 days disappears fast over holidays and change freezes.");
    if(state==="EXPIRED")out.push("ACTION: browsers will hard-fail. Reissue immediately; check why renewal automation did not fire.");
    if(!c.sans.length)out.push("ACTION: reissue with subjectAltName entries for every hostname — CN matching was removed from browsers years ago.");
    if(/SHA1|MD5/.test(c.sigAlg))out.push("ACTION: weak signature algorithm — reissue with SHA-256 or better; public CAs will not issue this today.");
  });
  if(host&&certs.length){
    var dns=certs[0].sans.filter(function(s){return s.indexOf("DNS:")===0;}).map(function(s){return s.slice(4).toLowerCase();});
    var match=dns.some(function(d){return d===host||(d.indexOf("*.")===0&&host.split(".").length===d.split(".").length&&host.slice(host.indexOf("."))===d.slice(1));});
    out.push("","Hostname check: "+host+" "+(match?"MATCHES":"does NOT match")+" leaf SANs ["+(dns.join(", ")||"none")+"]. A wildcard covers exactly one label: *.example.com matches www.example.com, not a.b.example.com or example.com.");
  }
  if(certs.length>1){
    out.push("","Chain order check (name matching only, signatures not verified):");
    for(var i=0;i<certs.length-1;i++)out.push("  Cert "+(i+1)+" issuer "+(certs[i].issuer===certs[i+1].subject?"== cert "+(i+2)+" subject  OK":"!= cert "+(i+2)+" subject  MISMATCH — chain may be incomplete or out of order"));
  }
  out.push("","Limits: parsing and expiry only. This does not verify the signature chain to a trusted root, revocation status, or that the matching private key is installed — test with your server and a TLS scanner for that. Guidance, not certification.");
  return out.join("\n");
 }});