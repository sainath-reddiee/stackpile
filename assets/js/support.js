/* Support links for the "Support Stackpile" page.
   Paste your own links below. A button only appears when its link is set, so an
   empty value simply hides it. Only https links on the hosts listed in ALLOWED
   are rendered. Stackpile never sees payment details: the buttons just open the
   provider's own page in a new tab.

   paypal  your PayPal.Me link, e.g. "https://www.paypal.me/yourname"
   github  optional GitHub Sponsors page, e.g. "https://github.com/sponsors/yourname"
           (leave empty until GitHub Sponsors is set up and available for your region) */
window.STACKPILE_SUPPORT={
  paypal:"https://www.paypal.me/PSATYASAINATHREDDY",
  paypalQr:"assets/img/paypal-qr.png",
  github:""
};

(function(){
  "use strict";
  var ALLOWED=["paypal.me","www.paypal.me","paypal.com","www.paypal.com","github.com","www.github.com"];
  function safe(u,prefix){
    if(typeof u!=="string")return "";
    u=u.trim();
    if(!/^https:\/\/[^\s"'<>]+$/i.test(u))return "";
    try{
      var x=new URL(u);
      if(ALLOWED.indexOf(x.hostname.toLowerCase())<0)return "";
      if(prefix&&x.pathname.indexOf(prefix)!==0)return "";
      return u;
    }catch(e){return "";}
  }
  window.fillSupportLinks=function(){
    var box=document.getElementById("supportLinks");
    if(!box)return;
    var c=window.STACKPILE_SUPPORT||{},items=[];
    var p=safe(c.paypal),g=safe(c.github,"/sponsors/");
    if(p)items.push(["Support with PayPal",p,"act"]);
    if(g)items.push(["Sponsor on GitHub",g,"act2"]);
    if(!items.length){box.hidden=true;return;}
    box.hidden=false;
    var row=document.createElement("div");
    row.className="actions";
    items.forEach(function(it){
      var a=document.createElement("a");
      a.className=it[2];a.href=it[1];a.target="_blank";a.rel="noopener noreferrer";
      a.textContent=it[0];
      row.appendChild(a);
    });
    box.appendChild(row);
    if(p&&c.paypalQr&&/^assets\/img\/[a-z0-9._-]+\.(png|svg|webp)$/i.test(c.paypalQr)){
      var fig=document.createElement("figure");
      fig.className="support-qr";
      var img=document.createElement("img");
      img.src=c.paypalQr;img.width=200;img.height=200;img.loading="lazy";
      img.alt="QR code that opens the Stackpile PayPal page";
      var cap=document.createElement("figcaption");
      cap.textContent="Or scan with your phone camera or PayPal app";
      fig.appendChild(img);fig.appendChild(cap);
      box.appendChild(fig);
    }
    var note=document.createElement("p");
    note.className="art-meta";
    note.textContent="Payments are handled entirely by the provider you choose. Stackpile never sees your payment details. Support is optional and does not unlock anything: every tool stays free.";
    box.appendChild(note);
  };
})();
