(function(){
var U=JSON.parse(document.getElementById("ui").textContent),C=JSON.parse(document.getElementById("cars").textContent),ar=U.lang==="ar",M=U.m;
var $=function(i){return document.getElementById(i)},qa=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var dg=function(v){var s=String(v);return ar?s.replace(/\d/g,function(d){return"٠١٢٣٤٥٦٧٨٩"[d]}):s};
var money=function(v){return ar?dg(v)+"$":U.lang==="en"?"$"+v:v+" $"};
var td=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo"}).format(new Date()).split("-").map(Number);
var today=Date.UTC(td[0],td[1]-1,td[2]),DAY=864e5,MAXR=30;
var st={t:0,car:0,s:0,e:0,wait:false,y:td[0],m:td[1]-1,pax:2,vip:false,guide:false};
var dOf=function(ms){var d=new Date(ms);return{y:d.getUTCFullYear(),m:d.getUTCMonth(),d:d.getUTCDate()}};
var fmt=function(ms){var o=dOf(ms);return dg(o.d)+" "+U.months[o.m]};
var nDays=function(){return st.s?Math.round((st.e-st.s)/DAY)+1:0};
var dayTxt=function(n){return n===1?U.day1:n===2?U.day2:dg(n)+" "+U.dayN};
function cal(){
  $("cTitle").textContent=U.months[st.m]+" "+dg(st.y);
  var lead=new Date(Date.UTC(st.y,st.m,1)).getUTCDay(),len=new Date(Date.UTC(st.y,st.m+1,0)).getUTCDate(),h="";
  for(var i=0;i<lead;i++)h+="<span></span>";
  for(var d=1;d<=len;d++){var ms=Date.UTC(st.y,st.m,d),c=[];
    if(ms===today)c.push("today");
    if(st.s&&ms===st.s)c.push("s");if(st.s&&ms===st.e)c.push("e");
    if(st.s&&ms>=st.s&&ms<=st.e&&st.e!==st.s)c.push("in");
    var on=st.s&&ms>=st.s&&ms<=st.e;
    h+='<button type="button" data-ms="'+ms+'" class="'+c.join(" ")+'"'+(ms<today?" disabled":"")+' aria-pressed="'+!!on+'">'+dg(d)+"</button>"}
  $("cDays").innerHTML=h;
  $("cPrev").disabled=st.y===td[0]&&st.m===td[1]-1;
}
function det(anim){
  var c=C[st.car],im=$("dImg");
  var put=function(){im.src=c.img;im.alt=c.n;im.classList.remove("sw")};
  if(anim){im.classList.add("sw");setTimeout(put,180)}else put();
  $("dName").textContent=c.n;$("dPax").textContent=dg(c.pax);$("dBags").textContent=U.bagsT[c.bags]||"";
  $("dYearBox").hidden=!c.y;$("dYear").textContent=c.y?dg(c.y):"";
  if(st.pax>c.pax){st.pax=c.pax;$("pN").textContent=dg(st.pax)}
}
function extras(){var a=[],sum=0,n=nDays()||1;
  if(st.t&&st.vip){a.push(U.vipT+" ×"+dg(st.pax));sum+=30*st.pax}
  if(!st.t&&st.guide){a.push(U.guideT+(n>1?" ×"+dg(n):""));sum+=50*n}
  return{a:a,sum:sum}}
function sum(){
  var c=C[st.car],p=st.t?c.a:c.d,n=nDays(),x=extras();
  $("sCar").textContent=c.n;
  var ds=st.s?(st.e!==st.s?fmt(st.s)+U.to+fmt(st.e):fmt(st.s)):U.pick;$("sDates").textContent=ds;
  $("sDaysRow").hidden=!!st.t;$("sDays").textContent=n?dayTxt(n):"–";
  $("sExRow").hidden=!x.a.length;$("sEx").textContent=x.a.join(ar?"، ":", ");
  var tot=st.s?(st.t?p:p*n)+x.sum:0;$("sTot").textContent=tot?money(tot):money(p)+" / "+(st.t?U.oneWay:U.perDay);
  var pick=$("fPick").value.trim(),L=[st.t?M.hiAir:M.hiDay,M.car+": "+c.n,(st.t?M.arr:M.dates)+": "+ds+(n>1?" ("+dayTxt(n)+")":""),M.time+": "+dg($("fTime").value||""),M.pax+": "+dg(st.pax)];
  if(st.t){L.push(M.term+": "+$("fTerm").value);L.push(M.flight+": ");L.push(M.hotel+": "+pick)}
  else{L.push(M.pickup+": "+pick);var ds2=$("fDest").value.trim();if(ds2)L.push(M.dest+": "+ds2)}
  if(x.a.length)L.push(M.extras+": "+x.a.join(", "));
  L.push(M.price+": "+(tot?money(tot):money(p)));
  var b=$("book");b.href="https://wa.me/"+U.wa+"?text="+encodeURIComponent(L.join("\n"));b.setAttribute("aria-disabled",st.s?"false":"true");
}
function tab(){
  qa(".seg-b").forEach(function(b){b.setAttribute("aria-selected",+b.dataset.t===st.t?"true":"false")});
  qa("[data-for]").forEach(function(u){u.hidden=+u.dataset.for!==st.t});
  qa(".cp").forEach(function(e){e.textContent=st.t?e.dataset.a:e.dataset.d});
  qa(".cu").forEach(function(e){e.textContent=st.t?U.oneWay:U.perDay});
  $("fromP").textContent=money(st.t?U.minA:U.minD);$("fromU").textContent=st.t?U.oneWay:U.perDay;
  $("cHint").textContent=st.t?U.calHintAir:U.calHint;
  if(st.t&&st.s)st.e=st.s;st.wait=false;cal();sum();
}
function pickCar(i,anim){st.car=(i+C.length)%C.length;qa(".row").forEach(function(x){x.setAttribute("aria-checked",+x.dataset.i===st.car?"true":"false")});det(anim);sum()}
qa(".seg-b").forEach(function(b){b.addEventListener("click",function(){st.t=+b.dataset.t;tab()})});
qa(".row").forEach(function(b){b.addEventListener("click",function(){pickCar(+b.dataset.i,true)})});
$("carPrev").addEventListener("click",function(){pickCar(st.car-1,true)});
$("carNext").addEventListener("click",function(){pickCar(st.car+1,true)});
$("pM").addEventListener("click",function(){if(st.pax>1){st.pax--;$("pN").textContent=dg(st.pax);sum()}});
$("pP").addEventListener("click",function(){if(st.pax<C[st.car].pax){st.pax++;$("pN").textContent=dg(st.pax);sum()}});
["fPick","fDest","fTime","fTerm"].forEach(function(id){$(id).addEventListener("input",sum);$(id).addEventListener("change",sum)});
[["xVip","vip"],["xGuide","guide"]].forEach(function(p){var b=$(p[0]);b.addEventListener("click",function(){st[p[1]]=!st[p[1]];b.setAttribute("aria-pressed",st[p[1]]);sum()})});
$("cDays").addEventListener("click",function(ev){var b=ev.target.closest("button");if(!b||b.disabled)return;var ms=+b.dataset.ms;
  if(st.t||!st.wait||ms<st.s||ms-st.s>=MAXR*DAY){st.s=st.e=ms;st.wait=!st.t}else{st.e=ms;st.wait=false}
  cal();sum();var f=document.querySelector('#cDays [data-ms="'+ms+'"]');f&&f.focus()});
$("cPrev").addEventListener("click",function(){if(--st.m<0){st.m=11;st.y--}cal()});
$("cNext").addEventListener("click",function(){if(++st.m>11){st.m=0;st.y++}cal()});
$("book").addEventListener("click",function(e){if(!st.s){e.preventDefault();var c=document.querySelector(".cal");c.scrollIntoView({behavior:"smooth",block:"center"});c.animate&&c.animate([{transform:"translateX(0)"},{transform:"translateX(-6px)"},{transform:"translateX(6px)"},{transform:"translateX(0)"}],{duration:300})}});
var cb=document.querySelector("[data-clients]");if(cb){var b0=+cb.dataset.clients,p=+cb.dataset.cper||0,s=Date.parse(cb.dataset.cstart);if(p&&s)cb.textContent=dg(b0+Math.max(0,Math.floor((today-s)/DAY))*p)+"+"}
var ring=document.querySelector(".ring-c");if("IntersectionObserver"in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){ring.classList.add("on");io.disconnect()}});io.observe(ring)}else ring.classList.add("on");
det();tab();
})();
