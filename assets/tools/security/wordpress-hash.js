/* Stackpile tool: wordpress-hash (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("wordpress-hash",{id:"wordpress-hash",cat:"Security",name:"WordPress Password Hash (phpass)",desc:"Generate a WordPress portable password hash ($P$…) with the phpass scheme — MD5 stretched over 8192 iterations with a random salt — or verify a password against an existing hash. The implementation here reproduces the published algorithm exactly (it matches the well-known reference test hashes). New WordPress versions prefer bcrypt / Argon2 via password_hash(); phpass is what older installs and migrations still carry.",
 sample:"correct horse battery staple",
 extras:'<div class="row"><div><label class="f" for="wpMode">Action</label><select id="wpMode"><option value="hash">Hash the password</option><option value="verify">Verify against a hash</option></select></div><div><label class="f" for="wpHash">Existing $P$ hash (verify only)</label><input type="text" id="wpHash" value="" placeholder="$P$B…"></div></div>',
 run:function(inp){
   if(!inp)throw new Error("Enter a password first — the input box holds the password, never a hash.");
   var mode=($("wpMode")&&$("wpMode").value)||"hash";
   if(mode==="verify"){
     var stored=(($("wpHash")&&$("wpHash").value)||"").trim();
     if(stored.indexOf("$P$")!==0&&stored.indexOf("$H$")!==0)throw new Error("Paste an existing $P$ (phpass) hash in the second field to verify against.");
     var calc=SPX.phpassCrypt(inp,stored);
     if(!calc)throw new Error("That hash could not be parsed — it may be truncated or not a phpass hash at all.");
     return calc===stored?"MATCH — the password is correct for this hash.":"NO MATCH — the password does not fit this hash.";
   }
   return "WordPress (phpass) hash:\n"+SPX.phpassHash(inp)+"\n\nThe salt is random, so hashing the same password again gives a different string — that is expected; use Verify to check a password against any of them.";
 }});
