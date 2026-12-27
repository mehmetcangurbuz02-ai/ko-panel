/* FARM uygulaması. Bu dosya build.py ile üretilir: çizelge kodu farm.html'den, üyelik ve grup kodu src/tail.js'ten gelir. Elle düzenleme. */
(function(){
"use strict";
var CFG=window.FARM_CONFIG||{};
var state=null;
var canEdit=false;
var dropFilter="Hepsi";
var TABS = [["ozet","Özet"],["gunluk","Günlük"],["droplar","Droplar"],["masraflar","Masraflar"],["pay","Haftalık Pay"]];
var WD = ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"];
var nf0 = new Intl.NumberFormat("tr-TR",{maximumFractionDigits:0});
var nf1 = new Intl.NumberFormat("tr-TR",{minimumFractionDigits:0,maximumFractionDigits:1});
var nf2 = new Intl.NumberFormat("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2});

function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];});}
function sum(a,f){var t=0;for(var i=0;i<a.length;i++){t+=Number(f(a[i]))||0;}return t;}
var nf3 = new Intl.NumberFormat("tr-TR",{minimumFractionDigits:0,maximumFractionDigits:3});
function M(v){if(!v)return "-";var a=Math.abs(v),s=a<1?nf0.format(Math.max(1,Math.round(a*1000)))+"K":(a<100?nf3:nf1).format(a)+"M";return v<0?"−"+s:s;}
function Mcls(v){return v<0?" neg":"";}
function GB(v){if(!v)return "-";return (v<0?"−":"")+nf2.format(Math.abs(v))+" GB";}
function H(v){return v?nf1.format(v):"-";}
function CASH(v){return v?nf0.format(v)+" cash":"-";}
function rates(){return state.rates||{};}
function TLm(m){var r=rates();if(!r.gbTl||!m)return "";return (m<0?"−":"")+"₺"+nf0.format(Math.abs(m)/state.group.gbM*r.gbTl);}
function TLc(c){var r=rates();if(!r.cashTl||!c)return "";return "₺"+nf0.format(c*r.cashTl);}
function pd(s){if(!s)return null;var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function add(d,n){var x=new Date(d.getTime());x.setDate(x.getDate()+n);return x;}
function addMonths(d,n){var x=new Date(d.getFullYear(),d.getMonth()+n,1);var last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(d.getDate(),last));return x;}
function fd(s){var d=pd(s);return d?String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+"."+d.getFullYear():"-";}
function fs(s){var d=pd(s);return d?String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0"):"-";}
function wd(s){var d=pd(s);return d?WD[d.getDay()]:"";}
function today(){return iso(new Date());}
function charById(id){for(var i=0;i<state.chars.length;i++){if(state.chars[i].id===id)return state.chars[i];}return null;}
function soldDate(d){return d.soldDate||d.date;}
function dur(a,b){if(!a||!b)return 0;var x=a.split(":"),y=b.split(":");var m=(+y[0]*60+ +y[1])-(+x[0]*60+ +x[1]);if(m<0)m+=1440;return m/60;}
function dayHours(d){return (d.hours!=null&&d.hours!=="")?Number(d.hours)||0:dur(d.start,d.end);}
function dropVal(d){if(d.status==="Satıldı"&&Number(d.sold))return Number(d.sold);return (Number(d.unit)||0)*(Number(d.qty)||0);}
function pill(text,kind){return '<span class="pill p-'+kind+'">'+esc(text)+'</span>';}
function statusKind(s){return {"Satıldı":"good","Pazarda":"warn","Depoda":"none","Kapandı":"good","Açık":"warn"}[s]||"none";}
function farmChars(){return state.chars.filter(function(c){return Number(c.share)>0;});}
function byDateDesc(a,b){return a.date<b.date?1:a.date>b.date?-1:(b.id||0)-(a.id||0);}

function calc(){
  var s=Object.assign({},state,{drops:state.drops.filter(function(d){return !isMS(d);})}), g=s.group, fc=farmChars();
  var sold=s.drops.filter(function(d){return d.status==="Satıldı";});
  var wait=s.drops.filter(function(d){return d.status!=="Satıldı";});
  var r={sales:sum(sold,dropVal),soldQty:sum(sold,function(d){return d.qty;}),
    waitQty:sum(wait,function(d){return d.qty;}),waitVal:sum(wait,dropVal),
    dropQty:sum(s.drops,function(d){return d.qty;}),exp:sum(s.expenses,function(e){return e.amount;}),
    hours:sum(s.days,dayHours),farmCount:fc.length};
  r.net=r.sales-r.exp;
  r.shares=sum(fc,function(c){return c.share;});
  r.perShare=r.shares?r.net/r.shares:0;
  var start=pd(g.start), last=pd(today());
  s.drops.forEach(function(d){var x=pd(soldDate(d));if(x&&x>last)last=x;});
  s.expenses.forEach(function(e){var x=pd(e.date);if(x&&x>last)last=x;});
  s.days.forEach(function(d){var x=pd(d.date);if(x&&x>last)last=x;});
  function between(A,B){
    var ws=sum(sold.filter(function(d){var x=soldDate(d);return x>=A&&x<=B;}),dropVal);
    var we=sum(s.expenses.filter(function(e){return e.date>=A&&e.date<=B;}),function(e){return e.amount;});
    var hh=sum(s.days.filter(function(d){return d.date>=A&&d.date<=B;}),dayHours);
    return {sales:ws,exp:we,net:ws-we,hours:hh};
  }
  r.weeks=[];
  for(var i=0;i<520;i++){
    var a=add(start,7*i), b=add(a,6); if(a>last)break;
    var A=iso(a),B=iso(b),w=between(A,B);
    var wp=r.shares?w.net/r.shares:0, own=wp*(1-g.ownerShare), mgr=w.net*g.ownerShare;
    var per={};s.people.forEach(function(p){per[p]=own*sum(fc.filter(function(c){return c.owner===p;}),function(c){return c.share;});});
    yarimPay(g).forEach(function(x){if(per[x.name]==null)return;var v=wp*g.ownerShare*x.n;per[x.name]+=v;mgr-=v;});
    r.weeks.push({n:i+1,a:A,b:B,sales:w.sales,exp:w.exp,net:w.net,perShare:wp,own:own,mgr:mgr,per:per,paid:s.paid.indexOf(A)>=0});
  }
  r.months=[];
  for(var k=0;k<120;k++){
    var ma=addMonths(start,k), mb=add(addMonths(start,k+1),-1); if(ma>last)break;
    var MA=iso(ma),MB=iso(mb),m=between(MA,MB);
    r.months.push({n:k+1,a:MA,b:MB,sales:m.sales,exp:m.exp,net:m.net,hours:m.hours,closed:(s.months||[]).indexOf(MA)>=0});
  }
  var paidW=r.weeks.filter(function(w){return w.paid;});
  r.people=s.people.map(function(p){
    var cs=fc.filter(function(c){return c.owner===p;});
    var earned=sum(r.weeks,function(w){return w.per[p];}), paid=sum(paidW,function(w){return w.per[p];});
    return {name:p,chars:cs.length,earned:earned,paid:paid,left:earned-paid};
  });
  var me=sum(r.weeks,function(w){return w.mgr;}), mp=sum(paidW,function(w){return w.mgr;});
  r.mgr={earned:me,paid:mp,left:me-mp};
  /* aylık gider: prelerin biteceği son tam hafta */
  var mo=s.monthly||{}, dueIdx=Math.max(0,Math.floor(((mo.dueDays||30)-7)/7));
  r.due={a:iso(add(start,7*dueIdx)),b:iso(add(start,7*dueIdx+6)),cash:(mo.perCharCash||0)*fc.length};
  return r;
}

function route_old(){var h=(location.hash||"").replace("#","");for(var i=0;i<TABS.length;i++){if(TABS[i][0]===h)return h;}return "ozet";}

function render_old(){
  var tab=route(), r=calc(), g=state.group;
  var pazar=state.chars.length-r.farmCount;
  var h='<header class="top"><div class="wrap"><div class="brand"><b>'+esc(g.name)+'</b><span>'+esc(g.server)+' · Başlangıç '+fd(g.start)+' · '+r.farmCount+' farm karakteri'+(pazar?' + pazar çarı':'')+(r.hours?' · Toplam '+H(r.hours)+' saat farm':'')+'</span></div>'+
    '<nav class="tabs" aria-label="Sayfalar">'+TABS.map(function(t){return '<a href="#'+t[0]+'"'+(t[0]===tab?' aria-current="page"':'')+'>'+t[1]+'</a>';}).join("")+(g.screenUrl&&/^https:\/\//.test(g.screenUrl)?'<a href="'+esc(g.screenUrl)+'" target="_blank" rel="noopener noreferrer">Ekran ↗</a>':'')+'</nav></div></header>';
  h+='<main class="wrap">';
  if(window.__PREVIEW_NOTE__)h+='<div class="banner">'+esc(window.__PREVIEW_NOTE__)+'</div>';
  if(canEdit)h+='<div class="ownerbar"><span><span class="dot" aria-hidden="true"></span>Düzenleme açık. Ekleme ve düzeltme düğmelerini sadece sen görürsün, ekip sadece bakar.</span></div>';
  h+=({ozet:vOzet,gunluk:vGunluk,droplar:vDrop,masraflar:vMasraf,pay:vPay}[tab])(r);
  h+='</main>';
  if(canEdit)h+='<div class="fab"><button class="btn" data-act="new-exp">+ Masraf</button><button class="btn" data-act="new-day">+ Gün</button><button class="btn pri" data-act="new-drop">+ Drop</button></div>';
  document.getElementById("app").innerHTML=h;
}

function dayFigures(d){
  var dr=state.drops.filter(function(x){return x.date===d.date&&!isMS(x);});
  return {ms:sum(state.drops.filter(function(x){return x.date===d.date&&isMS(x);}),function(x){return x.qty;}),qty:sum(dr,function(x){return x.qty;}),val:sum(dr,dropVal),exp:sum(state.expenses.filter(function(x){return x.date===d.date;}),function(x){return x.amount;})};
}

function vOzet(r){
  var g=state.group, rt=rates(), mo=state.monthly||{};
  var tl=TLm(r.net);
  var h='<section class="kpis" aria-label="Genel durum">'+
    kasaKpi(r)+
    '<div class="kpi"><span class="lab">Satış</span><span class="val num">'+M(r.sales)+'</span><span class="sub">'+nf0.format(r.soldQty)+' item satıldı'+(r.waitQty?' · '+nf0.format(r.waitQty)+' bekliyor (yaklaşık '+M(r.waitVal)+')':'')+'</span></div>'+
    '<div class="kpi"><span class="lab">Masraf</span><span class="val num">'+M(r.exp)+'</span><span class="sub">'+state.expenses.length+' kayıt</span></div></section>';
  // paylar
  h+='<section class="card"><div class="hd"><h2>Paylar</h2><span class="small muted">Bir karakterin sahibine '+M(r.perShare*(1-g.ownerShare))+'</span></div>'+
     '<div class="tbl"><table><thead><tr><th>Kime</th><th class="r">Hak edilen</th><th class="r">Ödenen</th><th class="r">Kalan</th></tr></thead><tbody>';
  r.people.forEach(function(p){
    h+='<tr><td><div class="who"><b>'+esc(p.name)+'</b><span>'+payKimde(p.name,p.chars)+'</span></div></td><td class="r num'+Mcls(p.earned)+'">'+M(p.earned)+'</td><td class="r num">'+M(p.paid)+'</td><td class="r num'+Mcls(p.left)+'"><b>'+M(p.left)+'</b></td></tr>';
  });
  h+='<tr class="mgr"><td class="wrap"><div class="who"><b>Yönetim</b><span>'+esc(g.mgrLabel)+'</span></div></td><td class="r num'+Mcls(r.mgr.earned)+'">'+M(r.mgr.earned)+'</td><td class="r num">'+M(r.mgr.paid)+'</td><td class="r num'+Mcls(r.mgr.left)+'"><b>'+M(r.mgr.left)+'</b></td></tr>';
  var tE=sum(r.people,function(p){return p.earned;})+r.mgr.earned,tP=sum(r.people,function(p){return p.paid;})+r.mgr.paid;
  h+='<tr class="total"><td>Toplam</td><td class="r num">'+M(tE)+'</td><td class="r num">'+M(tP)+'</td><td class="r num">'+M(tE-tP)+'</td></tr>';
  h+='</tbody></table></div><div class="ft">Önce masraflar düşülür, kalan '+r.farmCount+' farm karakterine bölünür. Her payın yarısı karakterin sahibine, yarısı yönetime gider ('+esc(g.mgrLabel)+').'+yarimNot()+' Pazar çarı pay almaz. Ödeme haftalık, trade ile.</div></section>';
  // aylık kapanış
  h+='<section class="card"><div class="hd"><h2>Aylık kapanış</h2><span class="small muted">Ay, başlangıç gününden sayılır</span></div><div class="tbl"><table><thead><tr><th>Ay</th><th class="r sm-hide">Satış</th><th class="r sm-hide">Masraf</th><th class="r">Temiz kar</th><th>Durum</th></tr></thead><tbody>';
  if(!r.months.length)h+='<tr><td colspan="5" class="muted">Farm '+fd(g.start)+' tarihinde başlıyor.</td></tr>';
  r.months.slice().reverse().forEach(function(m){
    h+='<tr><td><b>'+m.n+'. ay</b> <span class="small muted">'+fs(m.a)+'–'+fs(m.b)+'</span></td><td class="r num sm-hide">'+M(m.sales)+'</td><td class="r num sm-hide">'+M(m.exp)+'</td><td class="r num'+Mcls(m.net)+'"><b>'+M(m.net)+'</b></td><td>'+(canEdit?'<button class="chip" data-act="toggle-month" data-m="'+m.a+'" aria-pressed="'+m.closed+'">'+(m.closed?"Kapandı":"Açık")+'</button>':pill(m.closed?"Kapandı":"Açık",m.closed?"good":"warn"))+'</td></tr>';
  });
  h+='</tbody></table></div></section>';
  // ekip
  var fc=farmChars(), entry=sum(fc,function(c){return c.entryCash;});
  h+='<section class="card"><div class="hd"><h2>Ekip ve karakterler</h2>'+(canEdit?'<button class="chip" data-act="new-char">+ Karakter</button>':'<span class="small muted">'+esc(g.server)+' server</span>')+'</div><div class="tbl"><table><thead><tr><th>Karakter</th><th class="sm-hide">Sahibi</th><th class="sm-hide">Sınıf</th><th class="sm-hide">Görev</th><th class="r">Başlangıç masrafı</th></tr></thead><tbody>';
  state.chars.forEach(function(c){
    var t=TLc(c.entryCash);
    var role=c.role==="Pazar"?"Pazar çarı":"Farm";
    h+='<tr'+(canEdit?' class="click" data-act="edit-char" data-id="'+c.id+'"':'')+'><td><div class="who"><b>'+esc(c.nick||"Karakter "+c.id)+'</b><span class="sm-only">'+esc(c.owner)+' · '+esc(c.cls||"-")+' · '+role+'</span></div></td><td class="sm-hide">'+esc(c.owner)+'</td><td class="sm-hide">'+esc(c.cls||"-")+'</td><td class="sm-hide">'+pill(role,c.role==="Pazar"?"none":"good")+'</td><td class="r">'+(c.costNote?'<span class="small muted">'+esc(c.costNote)+'</span>':'<div class="who r"><b class="num">'+CASH(c.entryCash)+'</b>'+(t?'<span class="num">'+t+'</span>':'<span class="wait">TL fiyatı bekleniyor</span>')+'</div>')+'</td></tr>';
  });
  var tt=TLc(entry);
  h+='<tr class="total"><td>'+fc.length+' farm karakteri</td><td class="sm-hide"></td><td class="sm-hide"></td><td class="sm-hide"></td><td class="r num">'+CASH(entry)+(tt?' · '+tt:'')+'</td></tr></tbody></table></div>';
  h+=(g.entryNote?'<div class="ft">'+esc(g.entryNote)+'</div>':'')+'</section>';
  // itemler
  if(state.gear.length){
  h+='<section class="card"><div class="hd"><h2>Karakter itemleri</h2><span class="small muted">'+(rt.itemDate?'Fiyatlar '+fd(rt.itemDate)+(rt.time?' '+esc(rt.time):'')+' · pazardaki en dip':'Pazardaki en dip satış fiyatı')+'</span></div><div class="tbl"><table><thead><tr><th>Item</th><th class="c">Adet</th><th>En dip fiyat</th></tr></thead><tbody>';
  var groups=[];(state.gear||[]).forEach(function(x){if(groups.indexOf(x["for"])<0)groups.push(x["for"]);});
  groups.forEach(function(gr){
    var n=fc.filter(function(c){return c.cls===gr;}).length;
    h+='<tr class="sep"><td colspan="3">'+esc(gr)+' · '+n+' karakter</td></tr>';
    var gt=0, gmiss=false, gany=false;
    state.gear.filter(function(x){return x["for"]===gr;}).forEach(function(x){
      var pr;
      if(!x.prices||!x.prices.length)pr='<span class="muted">-</span>';
      else{
        pr=x.prices.map(function(p){return (p.l?'<span class="small muted">'+esc(p.l)+'</span> ':'')+(p.m?'<b class="num">'+M(p.m)+'</b>':(p.none?'<span class="wait">pazarda yok</span>':'<span class="wait">fiyat bekleniyor</span>'));}).join('<br>');
        var mp=x.prices.filter(function(p){return p.main;})[0]||x.prices[0];
        gany=true; if(mp.m)gt+=mp.m*(Number(x.qty)||1); else gmiss=true;
      }
      h+='<tr><td class="wrap"><div class="who"><b>'+esc(x.item)+(x.plus?' '+esc(x.plus):'')+'</b><span>'+esc(x.src)+'</span></div></td><td class="c num">'+nf0.format(x.qty)+'</td><td class="pr">'+pr+'</td></tr>';
    });
    if(gany&&!gmiss){var gtl=TLm(gt);h+='<tr class="total"><td class="wrap" colspan="2">Pazardan alınacaklar, bir karakter için</td><td class="pr num">'+M(gt)+(gtl?'<br><span class="small muted">yaklaşık '+gtl+'</span>':'')+'</td></tr>';}
  });
  h+='</tbody></table></div><div class="ft">Adet bir karakter içindir. Itemleri karakter sahibi alır. Fiyatlar oyundaki '+esc(g.server)+' pazarlarının en dip satış fiyatıdır.'+(rt.autoNote?' '+esc(rt.autoNote):'')+'</div></section>';
  }
  // aylık gider
  if(mo.perCharCash){
  var per=mo.perCharCash||0, tot=per*fc.length, t1=TLc(per), t2=TLc(tot);
  h+='<section class="card"><div class="hd"><h2>Aylık gider</h2><span class="small muted">Her ay, ortak havuzdan</span></div><div class="body">'+
     '<div class="fact"><span class="big">'+CASH(per)+'</span><span class="eq">karakter başı ('+esc(mo.parts||"")+')'+(t1?' · '+t1:'')+'</span></div>'+
     '<div class="fact"><span class="big">'+CASH(tot)+'</span><span class="eq">'+fc.length+' farm karakteri için toplam'+(t2?' · '+t2:'')+'</span></div>'+
     '<div class="tags">'+(mo.items||[]).map(function(x){return '<span class="tag">'+esc(x)+'</span>';}).join("")+'</div></div>'+
     '<div class="ft">Bu gider prelerin biteceği son hafta havuzdan düşülür. İlk ay için '+fs(r.due.a)+'–'+fs(r.due.b)+' haftası. Paketle gelen hediye Trina\'lar satılıp cash\'e çevrilir.</div></section>';
  }
  // fiyat kaynakları
  h+='<section class="card"><div class="hd"><h2>Fiyat kaynakları</h2>'+(rt.date?'<span class="small muted">Son güncelleme '+fd(rt.date)+(rt.time?' '+esc(rt.time):'')+'</span>':'')+'</div><div class="tbl"><table><thead><tr><th>Ne</th><th class="r">Güncel fiyat</th></tr></thead><tbody>'+
     '<tr><td><div class="who"><b>Cash → TL</b><span>'+esc(rt.cashNote||"Kopazarı")+'</span></div></td><td class="r num">'+(rt.cashTl?'6.400 cash = ₺'+nf0.format(6400*rt.cashTl):'<span class="wait">bekleniyor</span>')+'</td></tr>'+
     '<tr><td><div class="who"><b>Oyun parası → TL</b><span>Kopazarı, '+esc(g.server)+' GB'+(rt.gbNote?'. '+esc(rt.gbNote):'')+'</span></div></td><td class="r num">'+(rt.gbTl?'1 GB = ₺'+nf0.format(rt.gbTl):'<span class="wait">bekleniyor</span>')+'</td></tr>'+
     '<tr><td><div class="who"><b>Item ve drop fiyatları</b><span>Oyundaki '+esc(g.server)+' pazarları, en dip satış'+(rt.itemSrc?'. '+esc(rt.itemSrc)+' üzerinden okunur':'')+'</span></div></td><td class="r num">'+(rt.itemDate?fd(rt.itemDate)+(rt.time?' '+esc(rt.time):''):'<span class="wait">bekleniyor</span>')+'</td></tr>'+
     '</tbody></table></div>'+(rt.autoNote?'<div class="ft">'+esc(rt.autoNote)+'</div>':'')+'</section>';
  // bundan sonra nasıl işleyecek
  if((state.rules||[]).length){
    h+='<section class="card"><div class="hd"><h2>Bundan sonra nasıl işleyecek</h2></div><ol class="rules">'+state.rules.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ol></section>';
  }
  return h;
}

function vGunluk(r){
  var days=state.days.slice().sort(byDateDesc);
  var h=msCard()+'<section class="card"><div class="hd"><h2>Günlük</h2><span class="small muted">Bütün karakterler aynı anda başlar, aynı anda bırakır</span></div><div class="tbl"><table class="daytbl"><thead><tr><th>Tarih</th><th>Saat</th><th class="r">Farm süresi</th><th>Yer</th><th class="r">Drop</th><th class="r">Masraf</th><th class="r">Sonuç</th><th>Kapanış</th></tr></thead><tbody>';
  if(!days.length)h+='<tr><td colspan="8" class="muted">Henüz gün kaydı yok.</td></tr>';
  days.forEach(function(d){
    var f=dayFigures(d);
    var ca=canEdit?' class="click" data-act="edit-day" data-date="'+esc(d.date)+'"':'';
    h+='<tr'+ca+'><td><b>'+fd(d.date)+'</b> <span class="small muted">'+wd(d.date)+'</span></td><td class="num" data-l="Saat">'+esc(d.start||"?")+'–'+esc(d.end||"?")+'</td><td class="r num" data-l="Farm süresi"><b>'+H(dayHours(d))+' sa</b></td><td data-l="Yer">'+esc(d.place||"-")+'</td>';
    h+='<td class="r num" data-l="Drop">'+nf0.format(f.qty)+(f.val?' · '+M(f.val):'')+(f.ms?'<br><span class="small muted">+'+nf0.format(f.ms)+' Monster Stone</span>':'')+'</td><td class="r num" data-l="Masraf">'+M(f.exp)+'</td><td class="r num'+Mcls(f.val-f.exp)+'" data-l="Sonuç"><b>'+M(f.val-f.exp)+'</b></td><td>'+pill(d.closed?"Kapandı":"Açık",d.closed?"good":"warn")+'</td></tr>';
    var ev=(d.events||[]).map(function(e){return '<span class="hchip ev">'+esc(e)+'</span>';}).join("");
    if(ev||d.note)h+='<tr class="sub'+(canEdit?' click" data-act="edit-day" data-date="'+esc(d.date):'')+'"><td colspan="8">'+(ev?'<div class="hrow"><span class="small muted">Olaylar</span>'+ev+'</div>':'')+(d.note?'<div class="small muted" style="margin-top:4px">Not: '+esc(d.note)+'</div>':'')+'</td></tr>';
  });
  h+='</tbody></table></div><div class="ft">Farm süresi bütün karakterler için aynıdır. Olaylar: elektrik kesintisi, DC, KS (başkasının bizim moba vurması), genie durması. Sonuç = o günün droplarının değeri − o günün masrafı.</div></section>';
  return h;
}

function groupByDate(list){var ds=[];list.forEach(function(x){if(ds.indexOf(x.date)<0)ds.push(x.date);});return ds;}

function vDrop(r){
  var list=state.drops.filter(function(d){return !isMS(d)&&(dropFilter==="Hepsi"||d.status===dropFilter);}).sort(byDateDesc);
  var h='<section class="card"><div class="hd"><h2>Droplar</h2><div class="chips" role="group" aria-label="Duruma göre süz">'+["Hepsi","Depoda","Pazarda","Satıldı"].map(function(f){return '<button class="chip" data-act="filter" data-f="'+f+'" aria-pressed="'+(f===dropFilter)+'">'+f+'</button>';}).join("")+'</div></div>';
  if(!list.length)h+='<div class="empty">Bu listede drop yok.</div>';
  groupByDate(list).forEach(function(dt,i){
    var it=list.filter(function(x){return x.date===dt;});
    h+='<details class="grp"'+(i===0?' open':'')+'><summary><b>'+fd(dt)+'</b><span class="small muted">'+wd(dt)+'</span><span class="sum num"><b>'+nf0.format(sum(it,function(x){return x.qty;}))+'</b> drop · <b>'+M(sum(it,dropVal))+'</b></span></summary>';
    h+='<div class="tbl"><table><thead><tr><th>Item</th><th class="r">Adet</th><th class="r">'+(it.some(function(x){return x.unitDay;})?'Gün sonu fiyatı':'Güncel fiyat')+'</th><th class="r">Değer</th></tr></thead><tbody>';
    it.forEach(function(d){
      var soldTxt=d.status==="Satıldı"?' '+fs(soldDate(d)):'';
      h+='<tr'+(canEdit?' class="click" data-act="edit-drop" data-id="'+d.id+'"':'')+'><td><div class="who"><b>'+esc(d.item)+'</b><span>'+pill(d.status,statusKind(d.status))+soldTxt+(d.src==="gozcu"&&isAdmin()?' · gözcü':'')+(d.note?' '+esc(d.note):'')+'</span></div></td><td class="r num">'+nf0.format(d.qty)+'</td><td class="r num">'+unitCell(d)+'</td><td class="r num"><b>'+M(dropVal(d))+'</b></td></tr>';
    });
    h+='</tbody></table></div></details>';
  });
  h+='<div class="ft">Stoktaki itemin fiyatı pazardaki en ucuz satıştan %3 vergi düşülerek kendiliğinden gelir ve saatte bir yenilenir (pazarda 10M ise burada 9,7M). Tek bir pahalı satış ilanı fiyat sayılmaz: o zaman alıcıların verdiği fiyat yazılır. Pazarda fiyatı bulunamayan itemde fiyat boş kalır; dropa dokunup kendin yazarsın, elle yazılan fiyat değişmez. Yazım: 2,32M = 2.320.000, 900K = 900.000.'+(rates().time?' Son okuma '+fd(rates().itemDate)+' '+esc(rates().time)+'.':'')+' Satılınca tanesinin pazardaki satış fiyatı yazılır; uygulama toplamdan %3 pazar vergisini düşer, paya kalan girer. Bir kısmı satıldıysa kalanı depoda kalır. Monster Stone burada sayılmaz.</div></section>';
  return h;
}

function vMasraf(r){
  var list=state.expenses.slice().sort(byDateDesc);
  var by={};list.forEach(function(e){by[e.item]=(by[e.item]||0)+(Number(e.amount)||0);});
  var h='<section class="card"><div class="hd"><h2>Masraflar</h2><span class="small muted">Toplam '+M(r.exp)+'</span></div>';
  var keys=Object.keys(by);
  if(keys.length)h+='<div class="split" style="padding:0 16px 12px">'+keys.map(function(k){return '<span>'+esc(k)+' <b>'+M(by[k])+'</b></span>';}).join("")+'</div>';
  if(!list.length)h+='<div class="empty">Henüz masraf yok.</div>';
  groupByDate(list).forEach(function(dt,i){
    var it=list.filter(function(x){return x.date===dt;});
    h+='<details class="grp"'+(i===0?' open':'')+'><summary><b>'+fd(dt)+'</b><span class="small muted">'+wd(dt)+'</span><span class="sum num"><b>'+M(sum(it,function(x){return x.amount;}))+'</b></span></summary>';
    h+='<div class="tbl"><table><thead><tr><th>Kalem</th><th class="r">Adet</th><th class="r">Tutar</th></tr></thead><tbody>';
    it.forEach(function(e){
      h+='<tr'+(canEdit?' class="click" data-act="edit-exp" data-id="'+e.id+'"':'')+'><td><div class="who"><b>'+esc(e.item)+'</b>'+(e.note?'<span>'+esc(e.note)+'</span>':'')+'</div></td><td class="r num">'+(e.qty?nf0.format(e.qty):"-")+'</td><td class="r num">'+M(e.amount)+'</td></tr>';
    });
    h+='</tbody></table></div></details>';
  });
  h+='<div class="ft">Masraflar toplu yazılır, kişi kişi ayrılmaz: genie, genie hammer, pot ve aylık cash gideri. Hepsi ortak havuzdan düşülür. Genie ve hammer stoku pazar çarında tutulur.</div></section>';
  return h;
}

function vPay(r){
  var g=state.group;
  var h='<section class="card"><div class="hd"><h2>Haftalık pay</h2><span class="small muted">Haftalar '+fd(g.start)+' tarihinden başlar, 7 gün sürer</span></div><div class="tbl"><table><thead><tr><th>Hafta</th><th class="r">Satış</th><th class="r">Masraf</th><th class="r">Temiz kar</th><th class="r">Karakter başı</th>';
  state.people.forEach(function(p){h+='<th class="r">'+esc(p)+'</th>';});
  h+='<th class="r">Yönetim</th><th>Ödeme</th></tr></thead><tbody>';
  if(!r.weeks.length)h+='<tr><td colspan="'+(7+state.people.length)+'" class="muted">Farm '+fd(g.start)+' tarihinde başlıyor.</td></tr>';
  r.weeks.slice().reverse().forEach(function(w){
    h+='<tr><td><b>'+w.n+'. hafta</b> <span class="small muted">'+fs(w.a)+'–'+fs(w.b)+'</span></td><td class="r num">'+M(w.sales)+'</td><td class="r num">'+M(w.exp)+'</td><td class="r num'+Mcls(w.net)+'"><b>'+M(w.net)+'</b></td><td class="r num">'+M(w.own)+'</td>';
    state.people.forEach(function(p){h+='<td class="r num'+Mcls(w.per[p])+'">'+M(w.per[p])+'</td>';});
    h+='<td class="r num'+Mcls(w.mgr)+'">'+M(w.mgr)+'</td>';
    var pl=w.paid?pill("Ödendi","good"):pill("Bekliyor","warn");
    h+='<td>'+(canEdit?'<button class="chip" data-act="toggle-paid" data-w="'+w.a+'" aria-pressed="'+w.paid+'">'+(w.paid?"Ödendi":"Ödenmedi")+'</button>':pl)+'</td></tr>';
  });
  h+='</tbody></table></div><div class="ft">Pay, masraflar düşüldükten sonra cebe kalan paradır. Hafta, satış tarihine göre hesaplanır: o hafta satılanlar − o hafta yapılan masraflar. "Karakter başı" bir karakterin sahibine düşen tutardır. İki karakteri olan iki pay alır. Yönetim sütunu: '+esc(g.mgrLabel)+'.'+yarimNot()+'</div></section>';
  return h;
}

/* ---------- düzenleme (yalnız sahibi) ---------- */
var dlg=null;
function nextId(a){var m=0;a.forEach(function(x){if(x.id>m)m=x.id;});return m+1;}
function opt(v,cur,label){return '<option value="'+esc(v)+'"'+(String(v)===String(cur)?' selected':'')+'>'+esc(label==null?v:label)+'</option>';}
function openForm(title,body,onSave,onDelete){
  if(!dlg){dlg=document.createElement("dialog");document.body.appendChild(dlg);}
  dlg.innerHTML='<form method="dialog" id="f-edit"><h2>'+esc(title)+'</h2><div class="fields">'+body+'</div><div class="actions">'+(onDelete?'<button type="button" class="btn danger" id="f-del">Sil</button>':'')+'<div class="r"><button type="button" class="btn" id="f-cancel">Vazgeç</button><button type="submit" class="btn pri" id="f-save">Kaydet</button></div></div></form>';
  var f=dlg.querySelector("form");
  f.addEventListener("submit",function(ev){ev.preventDefault();var fd_=new FormData(f);onSave(fd_);dlg.close();commit();});
  dlg.querySelector("#f-cancel").onclick=function(){dlg.close();};
  var del=dlg.querySelector("#f-del");
  if(del)del.onclick=function(){if(del.dataset.sure){onDelete();dlg.close();commit();}else{del.dataset.sure="1";del.textContent="Emin misin? Tekrar bas";}};
  dlg.showModal();coinHints(dlg);
}
function dropForm(d){
  var isNew=!d; d=d||{date:today(),item:"",qty:1,unit:"",status:"Depoda",sold:"",soldDate:"",note:""};
  openForm(isNew?"Drop ekle":"Dropu düzenle",
    '<label>Farm günü<input type="date" name="date" id="i-date" required value="'+esc(d.date)+'"></label>'+
    '<label>Adet<input type="number" name="qty" id="i-qty" min="1" step="1" required value="'+esc(d.qty)+'"></label>'+
    '<label class="full">Item adı<input name="item" id="i-item" required value="'+esc(d.item)+'"></label>'+
    '<label>Güncel fiyat (M, tanesi)<input type="number" inputmode="decimal" data-coin name="unit" id="i-unit" min="0" step="0.001" placeholder="2,32" value="'+esc(d.unit)+'"></label>'+
    '<label>Durum<select name="status" id="i-status">'+["Depoda","Pazarda","Satıldı"].map(function(s){return opt(s,d.status);}).join("")+'</select></label>'+
    '<label>Satış fiyatı (M, toplam)<input type="number" inputmode="decimal" data-coin name="sold" id="i-soldp" min="0" step="0.001" value="'+esc(d.sold)+'"></label>'+
    '<label>Satış tarihi<input type="date" name="soldDate" id="i-sold" value="'+esc(d.soldDate)+'"></label>'+
    '<label class="full">Not<input name="note" id="i-note" value="'+esc(d.note)+'"></label>',
    function(f){
      var o={id:isNew?nextId(state.drops):d.id,date:f.get("date"),item:f.get("item").trim(),qty:Number(f.get("qty"))||1,unit:Number(f.get("unit"))||0,status:f.get("status"),sold:Number(f.get("sold"))||0,soldDate:f.get("soldDate")||"",note:f.get("note").trim()};
      if(d.src)o.src=d.src;
      /* (v250) günü biten satırın kilidi düzenlemede kaybolmasın (fiyat ve tarih değişmediyse) */
      if(d.unitDay&&o.date===d.date&&o.unit===(Number(d.unit)||0)){o.unitDay=d.unitDay;if(d.unitRaw)o.unitRaw=d.unitRaw;}
      /* fiyatı yönetici değiştirdiyse "elle" sayılır, pazar fiyatı üstüne yazmaz; kutu boşaltılırsa pazar fiyatına döner */
      if(o.unit&&(d.unitBy==="el"||o.unit!==(Number(d.unit)||0)))o.unitBy="el";else if(o.unit&&d.unitSrc)o.unitSrc=d.unitSrc;
      if(o.status==="Satıldı"&&!o.soldDate)o.soldDate=today();
      if(isNew){
        /* aynı gün, aynı isim, depoda: ayrı satır açılmaz, adet üstüne eklenir */
        var same=o.status==="Depoda"?state.drops.filter(function(x){return x.status==="Depoda"&&x.date===o.date&&String(x.item||"").trim().toLowerCase()===o.item.toLowerCase();})[0]:null;
        if(same){same.qty=(Number(same.qty)||0)+o.qty;if(o.unitBy==="el"){same.unit=o.unit;same.unitBy="el";delete same.unitSrc;}if(o.note&&!same.note)same.note=o.note;}
        else state.drops.push(o);
      }else{
        state.drops[state.drops.indexOf(d)]=o;
        if(o.status==="Satıldı"&&d.status!=="Satıldı"&&o.qty<Number(d.qty)){var rest=JSON.parse(JSON.stringify(d));rest.id=nextId(state.drops);rest.qty=Number(d.qty)-o.qty;state.drops.push(rest);}
      }
    }, isNew?null:function(){state.drops.splice(state.drops.indexOf(d),1);});
}
function expForm_old(e){
  var isNew=!e; e=e||{date:today(),item:"",qty:"",amount:"",note:""};
  openForm(isNew?"Masraf ekle":"Masrafı düzenle",
    '<label>Tarih<input type="date" name="date" id="e-date" required value="'+esc(e.date)+'"></label>'+
    '<label>Adet<input type="number" name="qty" id="e-qty" min="0" step="1" value="'+esc(e.qty)+'"></label>'+
    '<label class="full">Kalem<input name="item" id="e-item" list="kalemler" required value="'+esc(e.item)+'"><datalist id="kalemler"><option value="Genie"><option value="Genie hammer"><option value="HP pot"><option value="MP pot"><option value="Aylık cash gideri"><option value="Cash (pazar çarı stoku)"><option value="Scroll"><option value="Tamir"></datalist></label>'+
    '<label class="full">Tutar (M, toplam)<input type="number" inputmode="decimal" data-coin name="amount" id="e-amount" min="0" step="0.001" required value="'+esc(e.amount)+'"></label>'+
    '<label class="full">Not<input name="note" id="e-note" value="'+esc(e.note)+'"></label>',
    function(f){
      var o={id:isNew?nextId(state.expenses):e.id,date:f.get("date"),item:f.get("item").trim(),qty:Number(f.get("qty"))||0,amount:Number(f.get("amount"))||0,note:f.get("note").trim()};
      if(isNew)state.expenses.push(o);else state.expenses[state.expenses.indexOf(e)]=o;
    }, isNew?null:function(){state.expenses.splice(state.expenses.indexOf(e),1);});
}
function dayForm(d){
  var isNew=!d; d=d||{date:today(),start:"",end:"",hours:"",place:"",events:[],closed:false,note:""};
  openForm(isNew?"Gün ekle":"Günü düzenle",
    '<label>Tarih<input type="date" name="date" id="d-date" required value="'+esc(d.date)+'"></label>'+
    '<label>Kapanış<select name="closed" id="d-closed">'+opt("false",String(!!d.closed),"Açık")+opt("true",String(!!d.closed),"Kapandı")+'</select></label>'+
    '<label>Farm başladı<input type="time" name="start" id="d-start" value="'+esc(d.start)+'"></label>'+
    '<label>Farm bitti<input type="time" name="end" id="d-end" value="'+esc(d.end)+'"></label>'+
    '<label>Farm süresi (saat, boşsa saatlerden)<input type="number" name="hours" id="d-hours" min="0" max="24" step="0.25" value="'+esc(d.hours==null?"":d.hours)+'"></label>'+
    '<label>Yer<input name="place" id="d-place" value="'+esc(d.place)+'"></label>'+
    '<label class="full">Olaylar (her satıra bir olay)<textarea name="events" id="d-events" placeholder="14:20 Elektrik kesintisi, 25 dk">'+esc((d.events||[]).join("\n"))+'</textarea></label>'+
    '<label class="full">Not<input name="note" id="d-note" value="'+esc(d.note)+'"></label>',
    function(f){
      var hv=f.get("hours");
      var o={date:f.get("date"),start:f.get("start"),end:f.get("end"),hours:(hv===""||hv==null)?"":Number(hv),place:f.get("place").trim(),events:String(f.get("events")||"").split("\n").map(function(x){return x.trim();}).filter(Boolean),closed:f.get("closed")==="true",note:f.get("note").trim()};
      var ex=state.days.filter(function(x){return x.date===o.date;})[0];
      if(!isNew)state.days.splice(state.days.indexOf(d),1);
      else if(ex)state.days.splice(state.days.indexOf(ex),1);
      state.days.push(o);
    }, isNew?null:function(){state.days.splice(state.days.indexOf(d),1);});
}
function charForm(c){
  var owners=state.people.slice();[state.group.mgrName,c.owner].forEach(function(o){if(o&&owners.indexOf(o)<0)owners.push(o);});
  openForm(state.chars.indexOf(c)<0?"Karakter ekle":"Karakteri düzenle",
    '<label>Karakter adı (oyunda)<input name="nick" id="c-nick" value="'+esc(c.nick)+'"></label>'+
    '<label>Sınıf<select name="cls" id="c-cls">'+["","Warrior","Asas","Mage","Priest","Kurian"].map(function(s){return opt(s,c.cls,s||"Seç");}).join("")+'</select></label>'+
    '<label>Sahibi<select name="owner" id="c-owner">'+owners.map(function(p){return opt(p,c.owner);}).join("")+'</select></label>'+
    '<label>Görev<select name="role" id="c-role">'+opt("Farm",c.role,"Farm")+opt("Pazar",c.role,"Pazar çarı")+'</select></label>'+
    '<label>Pay (pazar çarı için 0)<input type="number" name="share" id="c-share" min="0" step="0.5" value="'+esc(c.share)+'"></label>'+
    '<label>Başlangıç masrafı (cash)<input type="number" name="entryCash" id="c-entry" min="0" step="100" value="'+esc(c.entryCash)+'"></label>'+
    '<label class="full">Not<input name="note" id="c-note" value="'+esc(c.note)+'"></label>',
    function(f){
      c.nick=f.get("nick").trim();c.cls=f.get("cls");c.owner=f.get("owner");c.role=f.get("role");c.share=Number(f.get("share"))||0;
      c.entryCash=Number(f.get("entryCash"))||0;c.note=f.get("note").trim();
      if(state.chars.indexOf(c)<0)state.chars.push(c);
    }, state.chars.indexOf(c)>=0?function(){state.chars.splice(state.chars.indexOf(c),1);}:null);
}


/* ====== uygulama: oturum, gruplar, üyeler, kayıt ====== */
var $=function(id){return document.getElementById(id);};
var store={
  get:function(k){try{return localStorage.getItem("farm."+k)||"";}catch(e){return "";}},
  set:function(k,v){try{if(v)localStorage.setItem("farm."+k,v);else localStorage.removeItem("farm."+k);}catch(e){}}
};
var sess={token:store.get("token"),me:null};
var cur=null, market=null, members=null, sys=null, pay=null, payN=0;
var authMode="login", bekle=null, unsaved=false, saving=false, loadErr="", lastLoad=0, installEvt=null;
var baseDoc=null, mergeTries=0;   /* baseDoc: sunucudaki son hâl; çakışmada birleştirmek için */
var DATA_TABS={ozet:vOzet,gunluk:vGunluk,droplar:vDrop,masraflar:vMasraf,pay:vPay,slotlar:vSlot};
var NTFY="https://ntfy.sh/";
var ERR={
  auth:"Oturum kapandı. Tekrar giriş yap.",
  bad_login:"Kullanıcı adı ya da şifre yanlış.",
  locked:"Çok fazla yanlış deneme oldu. Biraz sonra tekrar dene.",
  username_taken:"Bu kullanıcı adı alınmış. Başka bir ad dene.",
  email_taken:"Bu e-posta ile daha önce kayıt olunmuş. Giriş yapmayı dene.",
  bad_username:"Kullanıcı adı 3 ile 20 harf arasında olmalı: küçük harf, rakam, nokta ya da alt çizgi.",
  bad_email:"E-posta adresi hatalı görünüyor.",
  bad_password:"Şifre en az 6 harf olmalı.",
  bad_code:"Bu kodla bir grup bulunamadı. Kodu kontrol et.",
  bad_giris:"Giriş kodunun süresi dolmuş. Kullanıcı adın ve şifrenle gir.",
  no_paket:"Ödeme henüz açılmadı.",
  bad_kod2:"Kodu kontrol et: sadece harf, rakam ve tire olmalı.",
  bekleyen_var:"Bekleyen bir isteğin var. Önce o sonuçlansın.",
  kod_kullanilmis:"Bu kod daha önce gönderilmiş.",
  karar_verilmis:"Bu isteğe zaten karar verilmiş.",
  bad_kod:"Kod yanlış. E-postana gelen 6 haneli kodu kontrol et.",
  kod_yok:"Kodun süresi dolmuş ya da deneme hakkın bitmiş. Yeni kod iste.",
  mail_fail:"E-posta gönderilemedi. Biraz sonra tekrar dene.",
  no_mail:"E-postayla şifre yenileme şu an kapalı. Grup yöneticine yaz, sana yeni şifre verir.",
  verify:"Uygulama güncellendi. Sayfayı kapatıp yeniden aç, sonra kayıt ol.",
  too_many:"Çok fazla deneme oldu. Biraz sonra tekrar dene.",
  forbidden:"Buna yetkin yok.",
  not_member:"Bu grubun üyesi değilsin.",
  not_found:"Bulunamadı.",
  expired:"Grubun süresi dolmuş. Değişiklik yapılamaz.",
  last_admin:"Grupta en az bir yönetici kalmalı.",
  conflict:"Çizelge başka yerde değişti. Sayfayı yenile.",
  too_big:"Kayıt çok büyük.",
  bad_data:"Eksik ya da hatalı bilgi.",
  net:"İnternet bağlantısı yok gibi. Tekrar dene."
};
function msg(e){
  if(e&&e.code==="locked"&&e.data&&e.data.minutes)return "Çok fazla yanlış deneme oldu. "+e.data.minutes+" dakika sonra tekrar dene.";
  return ERR[e&&e.code]||"Bir hata oldu. Tekrar dene.";
}
function rpc(fn,args){
  var hd={"Content-Type":"application/json","apikey":CFG.key||""};
  if(/^eyJ/.test(CFG.key||""))hd.Authorization="Bearer "+CFG.key;
  return fetch(CFG.url+"/rest/v1/rpc/"+fn,{method:"POST",headers:hd,body:JSON.stringify(args||{}),cache:"no-store"}).then(function(res){
    return res.text().then(function(t){
      var j=null;try{j=t?JSON.parse(t):null;}catch(e){}
      var er;
      if(!res.ok){er=new Error("rpc");er.code=(j&&j.message&&ERR[j.message])?j.message:"http";throw er;}
      if(j&&j.error){er=new Error("rpc");er.code=j.error;er.data=j;throw er;}
      return j;
    });
  },function(){var er=new Error("net");er.code="net";throw er;});
}
function api(fn,args){args=args||{};args.p_token=sess.token;return rpc(fn,args);}
function toast(t){var el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(function(){el.remove();},3200);}
function toggle(arr,v){var i=arr.indexOf(v);if(i>=0)arr.splice(i,1);else arr.push(v);}
function dropSession(){sess.token="";sess.me=null;cur=null;state=null;market=null;members=null;sys=null;canEdit=false;unsaved=false;store.set("token","");store.set("push","");uyReset();uy.gid="";ps.sub=null;ps.checked=false;}
function fail(e){if(e&&e.code==="auth"){dropSession();render();}toast(msg(e));}
function isAdmin(){return !!cur&&(cur.role==="admin"||cur.role==="owner");}
function fdt(s){var d=s?new Date(s):null;return d&&!isNaN(d)?String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+"."+d.getFullYear():"-";}
function fdtm(s){var d=s?new Date(s):null;if(!d||isNaN(d))return "";var p=function(n){return String(n).padStart(2,"0");};return p(d.getDate())+"."+p(d.getMonth()+1)+" "+p(d.getHours())+":"+p(d.getMinutes());}
function untilText(g){if(!g.active_until)return "Süresiz";return (g.locked?"Süresi doldu: ":"Bitiş: ")+fdt(g.active_until);}
function sure(t,text){if(t.dataset.sure)return true;t.dataset.sure="1";t.textContent=text||"Emin misin?";setTimeout(function(){delete t.dataset.sure;},4000);return false;}

/* ---------- açılış ve grup ---------- */
function start(){
  loadErr="";
  if(!sess.token){render();return Promise.resolve();}
  return api("farm_me").then(function(j){
    sess.me=j;
    var a=j.groups.filter(function(g){return g.status==="approved";}), gid=store.get("gid");
    var g=a.filter(function(x){return x.id===gid;})[0]||a[0];
    var id=g?g.id:(j.user.is_owner&&gid?gid:"");
    if(!id){cur=null;state=null;render();return;}
    return openGroup(id);
  }).catch(function(e){
    if(e.code==="auth"){dropSession();render();return;}
    if((e.code==="not_member"||e.code==="not_found")&&store.get("gid")){store.set("gid","");return start();}
    loadErr=msg(e);render();
  });
}
function normalize(){
  var s=state;
  ["people","chars","gear","days","drops","expenses","paid","months","rules","slots","ks","slotTopics"].forEach(function(k){if(!Array.isArray(s[k]))s[k]=[];});
  if(!s.group||typeof s.group!=="object")s.group={};
  var g=s.group;
  if(!g.name)g.name=cur.name; if(!g.server)g.server="Carnac"; if(!g.start)g.start=today();
  if(!(Number(g.gbM)>0))g.gbM=100; if(g.ownerShare==null||isNaN(Number(g.ownerShare)))g.ownerShare=0.5;
  if(g.mgrName==null)g.mgrName=""; if(g.mgrLabel==null)g.mgrLabel="";
  if(!s.rates||typeof s.rates!=="object")s.rates={};
  if(!s.monthly||typeof s.monthly!=="object")s.monthly={};
}
/* Fiyatlar ayrı tutulur (saatte bir kendiliğinden yenilenir); açılışta çizelgeye işlenir. */
function applyMarket(){
  if(!state||!market)return;
  var it=market.items||{}, rt=state.rates, latest=0;
  function seen(at){var t=Date.parse(at)||0;if(t>latest)latest=t;}
  if(market.gb&&Number(market.gb.buy)>0){rt.gbTl=Number(market.gb.buy);seen(market.gb.at);}
  state.gear.forEach(function(x){(x.prices||[]).forEach(function(p){
    var m=p.q&&it[p.q]; if(!m)return;
    var v=(m.s!==undefined)?m.s:m.m;                 /* alınacak eşya: pazardaki en ucuz satış ilanı */
    if(v!=null){p.m=Number(v);delete p.none;}else{p.m=null;p.none=true;}
    seen(m.at);
  });});
  /* stoktaki drop: sunucunun güvenli fiyatı (tek pahalı ilan fiyat sayılmaz). Elle yazılan fiyata dokunulmaz.
     (v250) Günü biten satır o günün sonundaki fiyatta kalır (unitDay, gece sunucu yazar); sadece bugünün satırları güncel fiyatı alır.
     Mehmet 13.12: "sadece o güne ait olanı güncelle, diğer günlere karışma".
     (v251) Mehmet 16.12 kartta "Evet, satılmayan her şey": gece kilidi kapalı, satılmayan her satır saatlik fiyatı alır (unitDay yazılmıyor). */
  state.drops.forEach(function(d){
    if(d.status==="Satıldı"||d.unitBy==="el"||d.unitDay)return;
    var m=it[String(d.item||"").trim()]; if(!m)return;
    if(m.m!=null){d.unit=Number(m.m);if(m.src)d.unitSrc=m.src;else delete d.unitSrc;}
    else{d.unit=0;delete d.unitSrc;}
    seen(m.at);
  });
  if(latest){var dt=new Date(latest);rt.date=iso(dt);rt.itemDate=rt.date;rt.time=String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");rt.itemSrc="USKO Pazar";rt.autoNote="Fiyatlar USKO Pazar'dan çekilmiştir, %3 vergi düşülmüştür, saatte bir yenilenir. Satılmayan itemlerin fiyatı satılana kadar her saat güncellenir.";}
}
function openGroup(id){
  return api("farm_group",{p_group:id}).then(function(j){
    cur={id:j.id,name:j.name,role:j.role,person:j.person||"",locked:!!j.locked,version:j.version,join_code:j.join_code||"",pending:Number(j.pending)||0,active_until:j.active_until||null,feed:j.feed||null,feedAt:Date.now(),screen:j.screen||""};
    state=j.data||null; market=j.market||null; members=null; unsaved=false; mergeTries=0;
    canEdit=!!state&&(j.role==="owner"||(j.role==="admin"&&!j.locked));
    if(state){normalize();applyMarket();}
    baseDoc=state?JSON.stringify(state):null;
    if(uy.gid!==id){uyReset();uy.gid=id;}
    store.set("gid",id); lastLoad=Date.now(); render(); uyPull();
    if(sess.me&&sess.me.user.is_owner)payCount();
  });
}
function commit(){applyMarket();render();save();}
/* Droplar'da fiyat hücresi: fiyatın nereden geldiği küçük yazıyla belli olur */
function unitCell(d){
  /* satılmış satırda tanesinin satış fiyatı görünür */
  if(d.status==="Satıldı"&&Number(d.sold)&&Number(d.qty))return M(Number(d.sold)/Number(d.qty))+'<br><span class="src">'+(d.tax?'vergi düşülmüş':'satış fiyatı')+'</span>';
  if(Number(d.unit)){
    var tag=d.status==="Satıldı"?"":(d.unitBy==="el"?"elle yazıldı":(d.unitSrc==="alis"?"alıcı fiyatı":""));
    return M(Number(d.unit))+(tag?'<br><span class="src">'+tag+'</span>':'');
  }
  if(d.status==="Satıldı")return "-";
  var m=market&&market.items&&market.items[String(d.item||"").trim()];
  return '<span class="wait">'+(m?"fiyat yok":"bekleniyor")+'</span>';
}
/* para kutusunun altında tam yazım: 2,32 yazınca "= 2.320.000 oyun parası" (yanlış basamak yazılmasın) */
function coinText(v){
  var n=Number(String(v==null?"":v).replace(",","."));
  if(!n||n<0)return "";
  var c=Math.round(n*1e6);
  return "= "+nf0.format(c)+" oyun parası"+(c>=1e8?" ("+nf2.format(c/1e8)+" GB)":"");
}
function coinHints(root){
  [].forEach.call(root.querySelectorAll("input[data-coin]"),function(i){
    var s=document.createElement("small");s.className="coin";i.parentNode.appendChild(s);
    var u=function(){s.textContent=coinText(i.value);};
    i.addEventListener("input",u);u();
  });
}
/* Para kutusu (satış ve masraf): sayı + K/M. "365" K = 365.000; "2,32" M = 2.320.000; 1000 ve üstü ya da 2.320.000 gibi yazılırsa tam sayı sayılır. Sonuç tam oyun parası. */
function amtParse(v,unit){
  var s=String(v==null?"":v).replace(/\s/g,"");
  if(!s)return 0;
  var n;
  if(/^\d{1,3}(\.\d{3}){2,}$/.test(s))n=Number(s.replace(/\./g,""));
  else{n=Number(s.replace(",","."));if(!isFinite(n)||n<=0)return 0;if(n<1000)n=n*(unit==="M"?1e6:1e3);}
  return Math.round(n);
}
function amtBox(id,unit,ph){
  return '<span class="amt"><input type="text" inputmode="decimal" autocomplete="off" name="'+id+'" id="'+id+'" required placeholder="'+ph+'"><span class="seg" role="group" aria-label="Birim">'+
    ["K","M"].map(function(u){return '<button type="button" data-u="'+u+'" aria-pressed="'+(u===unit)+'">'+u+'</button>';}).join("")+'</span></span><input type="hidden" name="'+id+'-u" value="'+unit+'">';
}
/* kutu + birim düğmeleri + adet: her değişişte alttaki yazı yenilenir; anlaşılmayan fiyatla kaydedilmez */
function amtWire(id,qtyId,hint){
  var i=$(id),q=qtyId?$(qtyId):null,h=$(id+"-h"),u=dlg.querySelector('input[name="'+id+'-u"]');
  function up(){
    var c=amtParse(i.value,u.value),n=q?Math.max(1,Math.round(Number(q.value)||1)):1;
    i.setCustomValidity(c?"":"Fiyatı yaz: 365 ve K, ya da 2,32 ve M");
    h.textContent=c?hint(c,n):"";
  }
  [].forEach.call(i.parentNode.querySelectorAll(".seg button"),function(b){
    b.onclick=function(){u.value=b.dataset.u;[].forEach.call(b.parentNode.children,function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});up();i.focus();};
  });
  i.addEventListener("input",up);if(q)q.addEventListener("input",up);up();
  return up;
}
function coins(c){return nf0.format(c);}
/* Satış (Mehmet 01.12: "item düşmüşse oraya şu fiyata satıldı gireyim, bitti"): kaç tane, tanesi kaça; toplamı uygulama hesaplar */
var TAX=0.03; /* pazar vergisi %3 (Mehmet 11.12: "satıldığında %3 vergiyi düşerek hesaplicaksın") */
function sellForm(d){
  var max=Math.max(1,Number(d.qty)||1),ref=Number(d.unit)||0,unit=ref>=1?"M":"K";
  var mi=market&&market.items&&market.items[String(d.item||"").trim()],mk=d.unitDay?(Number(d.unitRaw)||0):(mi&&mi.s!=null&&d.unitBy!=="el"?Number(mi.s):0); /* pazardaki ham fiyat (vergi düşülmemiş); günü biten satırda o günün fiyatı */
  openForm(d.item,
    '<p class="full small muted">'+nf0.format(max)+' tane '+(d.status==="Pazarda"?"pazarda":"depoda")+(ref?(d.unitDay?', o günün fiyatı ':', güncel fiyat ')+M(ref)+(mk?' (pazarda '+M(mk)+', %3 vergi düşülmüş)':''):'')+'. Sattığın kadarını yaz, kalanı depoda kalır.</p>'+
    '<label class="full">Kaç tane sattın?<input type="number" inputmode="numeric" name="n" id="s-n" min="1" max="'+max+'" step="1" required value="'+max+'"></label>'+
    '<label class="full">Tanesi kaça sattın? (pazardaki satış fiyatı)'+amtBox("s-p",unit,unit==="M"?"2,32":"365")+'<small class="coin" id="s-p-h"></small></label>',
    function(f){
      var n=Math.min(max,Math.max(1,Math.round(Number(f.get("n"))||max))),c=amtParse(f.get("s-p"),f.get("s-p-u"));
      var o=JSON.parse(JSON.stringify(d));
      o.qty=n;o.status="Satıldı";o.sold=Math.round(c*n*(1-TAX))/1e6;o.soldGross=c*n/1e6;o.tax=TAX;o.soldDate=today();
      state.drops[state.drops.indexOf(d)]=o;
      if(n<max){var rest=JSON.parse(JSON.stringify(d));rest.id=nextId(state.drops);rest.qty=max-n;state.drops.push(rest);}
    });
  dlg.querySelector("h2").insertAdjacentHTML("beforeend",' <span class="small muted">satıldı</span>');
  $("f-save").textContent="Satıldı";
  var b=document.createElement("button");b.type="button";b.className="btn";b.id="f-more";b.textContent="Düzenle";
  b.onclick=function(){dlg.close();dropForm(d);};
  dlg.querySelector(".actions").insertBefore(b,dlg.querySelector(".actions .r"));
  amtWire("s-p","s-n",function(c,n){return "= tanesi "+coins(c)+" · toplam "+coins(c*n)+" ("+nf0.format(n)+" tane) · %3 vergi "+coins(Math.round(c*n*TAX))+" · cebe giren "+coins(Math.round(c*n*(1-TAX)));});
  $("s-p").focus();
}
/* Masraf (Mehmet 01.12: "bu kadar genie aldım, şunu aldım diyeyim, düşülsün"): ne, kaç tane, tanesi kaça; kasadan düşülür */
var EXP_QUICK=["Genie","Genie hammer","HP pot","MP pot","Görev malzemesi"];
function expForm(e){
  var isNew=!e;e=e||{date:today(),item:"",qty:1,amount:0,note:""};
  var q=Math.max(1,Number(e.qty)||1),each=Number(e.amount)?Number(e.amount)/q:0,unit=each>=1?"M":"K";
  openForm(isNew?"Masraf ekle":"Masrafı düzenle",
    '<p class="full small muted">Kaydedince kasadan düşülür.</p>'+
    '<div class="full chips" role="group" aria-label="Sık alınanlar">'+EXP_QUICK.map(function(k){return '<button type="button" class="chip" data-k="'+esc(k)+'">'+esc(k)+'</button>';}).join("")+'</div>'+
    '<label class="full">Ne aldın?<input name="item" id="e-item" required value="'+esc(e.item)+'"></label>'+
    '<label>Kaç tane?<input type="number" inputmode="numeric" name="qty" id="e-qty" min="1" step="1" required value="'+q+'"></label>'+
    '<label>Tarih<input type="date" name="date" id="e-date" required value="'+esc(e.date)+'"></label>'+
    '<label class="full">Tanesi kaça? (tek kalemse toplamı yaz)'+amtBox("e-p",unit,unit==="M"?"2,5":"40")+'<small class="coin" id="e-p-h"></small></label>'+
    '<label class="full">Not<input name="note" id="e-note" value="'+esc(e.note)+'"></label>',
    function(f){
      var n=Math.max(1,Math.round(Number(f.get("qty"))||1)),c=amtParse(f.get("e-p"),f.get("e-p-u"));
      var o={id:isNew?nextId(state.expenses):e.id,date:f.get("date"),item:f.get("item").trim(),qty:n,amount:c*n/1e6,note:f.get("note").trim()};
      if(isNew)state.expenses.push(o);else state.expenses[state.expenses.indexOf(e)]=o;
    }, isNew?null:function(){state.expenses.splice(state.expenses.indexOf(e),1);});
  if(each)$("e-p").value=String(each>=1?each:each*1000).replace(".",",");
  var up=amtWire("e-p","e-qty",function(c,n){return "= tanesi "+coins(c)+(n>1?" · toplam "+coins(c*n)+" ("+nf0.format(n)+" tane)":"");});
  /* sık alınana dokununca adı yazılır, daha önce aldıysan son tane fiyatı da gelir */
  [].forEach.call(dlg.querySelectorAll(".chips .chip"),function(b){
    b.onclick=function(){
      $("e-item").value=b.dataset.k;
      var last=state.expenses.filter(function(x){return x.item===b.dataset.k&&Number(x.amount);}).sort(byDateDesc)[0];
      if(last&&!$("e-p").value){var m=Number(last.amount)/Math.max(1,Number(last.qty)||1),u=m>=1?"M":"K";$("e-p").value=String(u==="M"?m:Math.round(m*1000*1000)/1000).replace(".",",");dlg.querySelector('.seg button[data-u="'+u+'"]').click();}
      up();$("e-qty").focus();
    };
  });
}
/* Monster Stone (Mehmet 01.12: "ona girilir, ondan bir şey çıkarsa drop olarak yazılır"): drop sayılmaz, satışa ve kasaya
   girmez. Günlük'te ne zaman kaç tane düştüğü, kaç tane kullanıldığı ve elimizde kaç tane olduğu görünür.
   Yönetici elimizdeki sayıyı yazar: azsa fark kullanıldı sayılır (en eski düşenden), fazlaysa önce bugün kullanıldı
   denenler geri sayılır (yanlış yazılmışsa düzelsin), yetmezse bugüne yeni satır açılır. Satır silinmez. */
function isMS(d){return /^monster\s*stone\b/i.test(String(d&&d.item||"").trim());}
function msInHand(d){return isMS(d)&&d.status!=="Kullanıldı"&&d.status!=="Satıldı";}
function msHand(){return sum(state.drops.filter(msInHand),function(d){return d.qty;});}
function msCard(){
  var rows=state.drops.filter(isMS);
  if(!rows.length&&!canEdit)return "";
  var by={};
  function at(k){if(!by[k])by[k]={d:0,u:0};return by[k];}
  rows.forEach(function(d){
    var q=Number(d.qty)||0;
    if(d.date)at(d.date).d+=q;
    if(d.status==="Kullanıldı"&&d.usedDate)at(d.usedDate).u+=q;
  });
  var ds=Object.keys(by).sort().reverse(),hand=msHand();
  var h='<section class="card ms"><div class="hd"><h2>Monster Stone</h2>'+(canEdit?'<button class="chip" data-act="ms-count">Elimizdeki sayıyı yaz</button>':'')+'</div>'+
    '<div class="ms-hand"><span class="small muted">Elimizde (depoda)</span><b class="num">'+nf0.format(hand)+'</b></div>';
  if(ds.length){
    h+='<div class="tbl"><table><thead><tr><th>Tarih</th><th class="r">Düşen</th><th class="r">Kullanılan</th></tr></thead><tbody>';
    ds.forEach(function(k){h+='<tr><td><b>'+fd(k)+'</b> <span class="small muted">'+wd(k)+'</span></td><td class="r num">'+(by[k].d?nf0.format(by[k].d):'-')+'</td><td class="r num">'+(by[k].u?nf0.format(by[k].u):'-')+'</td></tr>';});
    h+='</tbody></table></div>';
  }else h+='<div class="empty">Henüz Monster Stone düşmedi.</div>';
  return h+'<div class="ft">Monster Stone drop sayılmaz, satışa ve kasaya girmez. Girilince içinden çıkan item drop olarak yazılır.</div></section>';
}
function msSet(target){
  var diff=msHand()-target,t=today();
  function cp(d){return JSON.parse(JSON.stringify(d));}
  function move(list,n,to){
    list.forEach(function(d){
      if(n<=0)return;
      var q=Number(d.qty)||0,k=Math.min(n,q),o=cp(d);if(k<=0)return;
      if(k<q){o.qty=q-k;state.drops[state.drops.indexOf(d)]=o;o=cp(d);o.id=nextId(state.drops);o.qty=k;state.drops.push(o);}
      else state.drops[state.drops.indexOf(d)]=o;
      o.status=to;if(to==="Kullanıldı")o.usedDate=t;else delete o.usedDate;
      n-=k;
    });
    return n;
  }
  if(diff>0)move(state.drops.filter(msInHand).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:(a.id||0)-(b.id||0);}),diff,"Kullanıldı");
  else if(diff<0){
    var add=move(state.drops.filter(function(d){return isMS(d)&&d.status==="Kullanıldı"&&d.usedDate===t;}).sort(function(a,b){return (b.id||0)-(a.id||0);}),-diff,"Depoda");
    if(add>0)state.drops.push({id:nextId(state.drops),date:t,item:"Monster Stone",qty:add,unit:0,status:"Depoda",sold:0,soldDate:"",note:"elle sayıldı"});
  }
}
function msForm(){
  var n=msHand();
  openForm("Monster Stone",
    '<p class="full small muted">Uygulamada elimizde '+nf0.format(n)+' tane görünüyor. Oyunda kaç tane varsa onu yaz: azsa farkı kullanıldı sayılır, fazlaysa eklenir.</p>'+
    '<label class="full">Elimizde kaç Monster Stone var?<input type="number" inputmode="numeric" name="n" id="ms-n" min="0" step="1" required value="'+n+'"></label>',
    function(f){msSet(Math.max(0,Math.round(Number(f.get("n"))||0)));});
  $("f-save").textContent="Kaydet";$("ms-n").select();
}
/* Ada Türkçe ek: adEk("Mehmet","in")="Mehmet'in", adEk("Orhan","in")="Orhan'ın", adEk("Ali","e")="Ali'ye".
   Uygulama başka gruplara da gidecek; yöneticinin adı ne olursa olsun yazı doğru çıksın. */
function adEk(ad,tip){
  var s=String(ad==null?"":ad).trim(); if(!s)return s;
  var k=s.toLocaleLowerCase("tr"),m=k.match(/[aeıioöuü]/g),v=m?m[m.length-1]:"e",unlu=/[aeıioöuü]$/.test(k);
  if(tip==="e")return s+"'"+(unlu?"y":"")+("aıou".indexOf(v)>=0?"a":"e");
  return s+"'"+(unlu?"n":"")+({a:"ı","ı":"ı",o:"u",u:"u",e:"i",i:"i","ö":"ü","ü":"ü"})[v]+"n";
}
/* Özet'in ana kutusu: kasadaki para = satış − masraf − ödenen paylar. Toplu yazılır; "yarısı yöneticinin" yazmaz (Mehmet 12.12) */
function kasaKpi(r){
  var g=state.group,paid=sum(r.people,function(p){return p.paid;})+r.mgr.paid,kasa=r.net-paid,tl=TLm(kasa);
  return '<div class="kpi main"><span class="lab">Kasa</span><span class="val num">'+M(kasa)+'</span>'+
    '<span class="sub">'+GB(kasa/g.gbM)+(tl?' · '+tl:'')+(paid?' · şimdiye kadar ödenen '+M(paid):'')+'</span></div>';
}
/* (v249) Yönetim payından kişilere verilen yarım paylar: group.mgrSplit = [{name, n}] (Mehmet 12.12: "3 karakterin yarı payını
   Orhan'a verdim, hem kendi karakterinin payını tam alacak hem 2 yarım pay"). Yarım pay = bir karakterin yönetime giden yarısı. */
function yarimPay(g){
  return ((g&&g.mgrSplit)||[]).map(function(x){return {name:String((x&&x.name)||"").trim(),n:Math.max(0,Number(x&&x.n)||0)};})
    .filter(function(x){return x.name&&x.n>0&&x.name!==g.mgrName;});
}
function yarimSay(ad){return sum(yarimPay(state.group).filter(function(x){return x.name===ad;}),function(x){return x.n;});}
/* Paylar tablosunda kişinin altında: "1 karakter" ya da "1 karakter tam pay + 2 yarım pay" */
function payKimde(ad,k){
  var n=yarimSay(ad); if(!n)return k+' karakter';
  if(k>0&&n>=k)return k+' karakter tam pay'+(n>k?' + '+(n-k)+' yarım pay':'');
  return (k?k+' karakter + ':'')+n+' yarım pay';
}
function yarimNot(){
  var fc=farmChars();
  return yarimPay(state.group).map(function(x){
    var k=fc.filter(function(c){return c.owner===x.name;}).length;
    if(k>0&&x.n>=k)return ' '+esc(x.name)+' kendi karakter'+(k>1?'lerinin':'inin')+' payını tam alır'+(x.n>k?', ayrıca '+(x.n-k)+' yarım pay alır':'')+'.';
    return ' '+esc(x.name)+' yönetim payından '+x.n+' yarım pay alır.';
  }).join("");
}
function save(){
  if(!cur||!state||!canEdit||saving)return;
  saving=true;
  var sent=JSON.stringify(state);
  api("farm_save",{p_group:cur.id,p_version:cur.version,p_data:JSON.parse(sent)}).then(function(j){
    saving=false; cur.version=j.version; cur.name=state.group.name||cur.name; baseDoc=sent; mergeTries=0;
    if(JSON.stringify(state)!==sent){save();return;}
    if(unsaved){unsaved=false;render();}
    toast("Kaydedildi");
  },function(e){
    saving=false;
    if(e.code==="auth"){fail(e);return;}
    if(e.code==="conflict"){
      /* Çizelge bu sırada başka yerde değişti (çoğunlukla gözcü drop ekledi): ikisini birleştir, tekrar kaydet. */
      if(dlg&&dlg.open){unsaved=true;render();return;}
      if(baseDoc&&mergeTries<3){
        mergeTries++; saving=true;
        var B=JSON.parse(baseDoc);
        api("farm_group",{p_group:cur.id}).then(function(j){
          if(!j.data)throw new Error("veri yok");
          var L=JSON.parse(JSON.stringify(state));
          cur.version=j.version; cur.feed=j.feed||null; cur.feedAt=Date.now(); cur.screen=j.screen||""; cur.pending=Number(j.pending)||0; market=j.market||null;
          state=j.data; normalize(); applyMarket();
          var R=JSON.parse(JSON.stringify(state));
          state=merge3(B,L,R); baseDoc=JSON.stringify(R);
          saving=false; render(); save();
        }).catch(function(er){saving=false;if(er&&er.code==="auth"){fail(er);return;}unsaved=true;render();toast("Kaydedilemedi. Tekrar dene.");});
        return;
      }
      mergeTries=0;toast("Çizelge başka yerde değişti ve yenilendi. Son kaydı tekrar gir.");openGroup(cur.id).catch(fail);return;
    }
    unsaved=true;render();toast(e.code==="net"?"Kaydedilemedi: internet yok.":msg(e));
  });
}
/* ---------- çakışmada birleştirme: B = açılıştaki hâl, L = buradaki hâl, R = sunucudaki yeni hâl ---------- */
function J(x){return JSON.stringify(x);}
function mergeRows(B,L,R,k){
  var b={},l={},used={},out=[];
  (B||[]).forEach(function(x){b[x[k]]=x;}); (L||[]).forEach(function(x){l[x[k]]=x;});
  (R||[]).forEach(function(x){
    var id=x[k], inB=b.hasOwnProperty(id), inL=l.hasOwnProperty(id);
    if(inB&&!inL)return;                                      /* burada silindi */
    if(inB&&inL&&J(l[id])!==J(b[id])){                        /* burada değişti: buradaki kalır */
      out.push(l[id]); used[id]=1;
      var dq=(Number(x.qty)||0)-(Number(b[id].qty)||0);       /* o sırada gözcü bu satıra adet eklediyse kaybolmasın */
      if(k==="id"&&x.status!=null&&dq>0){
        var mine=l[id];
        if(mine.status==="Depoda"&&mine.date===x.date&&String(mine.item||"").trim().toLowerCase()===String(x.item||"").trim().toLowerCase()){
          mine=JSON.parse(J(mine));mine.qty=(Number(mine.qty)||0)+dq;out[out.length-1]=mine;   /* aynı satırsa üstüne eklenir */
        }else{var e=JSON.parse(J(x));e.qty=dq;e.id=null;out.push(e);}                          /* satır değiştiyse ayrı satır olur */
      }
      return;
    }
    out.push(x); used[id]=1;
  });
  (L||[]).forEach(function(x){
    if(b.hasOwnProperty(x[k]))return;
    if(!used[x[k]]){out.push(x);used[x[k]]=1;return;}
    if(k==="id"){var y=JSON.parse(J(x));y.id=null;out.push(y);}  /* iki tarafta aynı numarayla yeni satır: buradakine yeni numara */
    else for(var i=0;i<out.length;i++){if(out[i][k]===x[k])out[i]=x;}
  });
  if(k==="id"){var mx=0;out.forEach(function(x){if(Number(x.id)>mx)mx=Number(x.id);});out.forEach(function(x){if(x.id==null)x.id=++mx;});}
  return out;
}
function mergeList(B,L,R){
  B=B||[];L=L||[];
  var out=(R||[]).filter(function(x){return !(B.indexOf(x)>=0&&L.indexOf(x)<0);});
  L.forEach(function(x){if(B.indexOf(x)<0&&out.indexOf(x)<0)out.push(x);});
  return out;
}
function mergeObj(B,L,R){
  B=B||{};L=L||{};
  var out=JSON.parse(J(R||{})), ks={};
  Object.keys(B).concat(Object.keys(L)).forEach(function(k){ks[k]=1;});
  Object.keys(ks).forEach(function(k){if(J(L[k])!==J(B[k])){if(L[k]===undefined)delete out[k];else out[k]=L[k];}});
  return out;
}
function merge3(B,L,R){
  var out=mergeObj(B,L,R);
  ["drops","expenses","chars","gear","slots","ks","slotTopics"].forEach(function(k){out[k]=mergeRows(B[k],L[k],R[k],"id");});
  out.days=mergeRows(B.days,L.days,R.days,"date");
  ["paid","months"].forEach(function(k){out[k]=mergeList(B[k],L[k],R[k]);});
  ["group","rates","monthly"].forEach(function(k){out[k]=mergeObj(B[k],L[k],R[k]);});
  return out;
}

/* ---------- gözcü: düşen itemin kendiliğinden yazılması ---------- */
/* Alıcı iki dakikada bir "buradayım" der (ping_at). Yaş, sunucu saatiyle hesaplanır. */
function gzAge(f){
  if(!f||!f.ping_at)return null;
  var a=(Date.parse(f.now)-Date.parse(f.ping_at))/1000+(Date.now()-(cur.feedAt||Date.now()))/1000;
  return isFinite(a)?Math.max(0,a):null;
}
function gzLive(f){var a=gzAge(f);return a!=null&&a<390;}
function agoTxt(s){s=Math.max(0,Math.round(s));return s<60?s+" sn önce":s<3600?Math.round(s/60)+" dk önce":s<86400?Math.round(s/3600)+" saat önce":Math.round(s/86400)+" gün önce";}
var GZ_MOD={acik:["Takip açık","Bildirim gelir, droplar kaydedilir","good"],sessiz:["Sessiz","Bildirim yok, droplar kaydedilir","warn"],kapali:["Temelli durdu","Bildirim yok, drop kaydedilmez","bad"]};
/* ---------- "İlk adımlar": yeni grubun yöneticisi neyi nereden yapacağını görsün (Mehmet 21.12: alan kişi her şeyi kendi kursun) ----------
   Grup "yeni" sayılır: gözcü henüz hiç item yazmadıysa ya da karakter girilmediyse. İkisi de olunca kart bir daha çıkmaz. */
function iaYeni(){var f=cur.feed||{};return !(Number(f.added)>0&&state.chars.length>0);}
function ilkAdimlar(){
  if(!canEdit||!isAdmin()||!iaYeni()||store.get("ia."+cur.id))return "";
  var f=cur.feed||{exists:false}, live=!!f.exists&&!!f.ping_at&&gzLive(f), okur=live&&!!f.pc&&Number(f.kare)<=45;
  var s3=!!store.get("ia3."+cur.id)||Number(f.added)>0, s4=state.chars.length>0;
  function li(n,ok,b,x,btn){return '<li'+(ok?' class="ok"':'')+'><span class="n" aria-hidden="true">'+(ok?'✓':n)+'</span><div><b>'+b+'</b><small>'+x+'</small></div>'+(btn?'<div class="do">'+btn+'</div>':'')+'</li>';}
  var h='<section class="card ia"><div class="hd"><h2>İlk adımlar</h2><button class="chip" data-act="ia-gizle">Gizle</button></div><ol>';
  h+=li(1,live,"Programı farm bilgisayarına kur",
    live?"Program kurulu ve bağlı.":(f.ping_at?"Programdan "+agoTxt(gzAge(f))+" beri haber yok. Farm bilgisayarı ya da program kapalı olabilir.":"Oyunun açık olduğu bilgisayara FARM programını kur. Kurulum bu hesabının kullanıcı adını ve şifresini sorar, gerisini kendisi yapar."),
    live?"":'<a class="btn" href="'+esc(CFG.kurulum||"../farm/")+'" target="_blank" rel="noopener">Kurulumu indir</a>');
  h+=li(2,okur,"Oyunu aç, ekran okunsun",
    okur?"Oyun ekranı okunuyor.":"Karakterinle oyuna gir. Oyun penceresi önde dursun, sağ alttaki yazı kutusu \"All\" sekmesinde ve siyah olsun. Oyun sanaldaysa kurulumun sonunda verilen satırı sanalın içine yaz.","");
  h+=li(3,s3,"Yazılacak itemleri seç","Exceptional itemler kendiliğinden yazılır. Başka hangi item düşünce yazılsın istiyorsan Gözcü sayfasında \"Sayılan itemler\" bölümüne oyundaki adını ekle.",'<button class="btn" data-act="ia-item">Itemleri seç</button>');
  h+=li(4,s4,"Ekibini yaz","Farm atan karakterleri ve sahiplerini ekle. Paylar buna göre hesaplanır.",'<button class="btn" data-act="new-char">+ Karakter</button>');
  h+='</ol><div class="ft">Item satılınca <a href="#droplar">Droplar</a> sayfasında üstüne dokunup satış fiyatını yazarsın. Masrafı <a href="#masraflar">Masraflar</a> sayfasından eklersin. Kasa ve paylar kendiliğinden hesaplanır.'+
    (cur.join_code?' Arkadaşların uygulamaya kayıt olup şu grup kodunu yazar, sen <a href="#uyeler">Üyeler</a> sayfasından onaylarsın: <b>'+esc(cur.join_code)+'</b>':'')+'</div></section>';
  return h;
}
function feedBar(){
  var f=cur.feed; if(!f||!f.exists||!isAdmin())return "";
  var live=gzLive(f), ok=f.enabled, t;
  if(!f.enabled)t='<b>Gözcü durduruldu.</b> Düşen item buraya yazılmıyor.';
  else if(f.ping_at&&!live){ok=false;t='<b>Gözcüden haber yok.</b> Alıcı kapalı olabilir, düşen item yazılmıyor.';}
  else if(f.ping_at&&f.mod==="kapali"){ok=false;t='<b>Takip temelli durdurulmuş.</b> Düşen item yazılmıyor. Başlatmak için <a href="#gozcu">Gözcü</a> sayfasına git.';}
  else t='Gözcü açık: düşen item kendiliğinden yazılıyor.'+(f.last_at?' Son gelen: '+esc(f.last_item||"-")+', '+fdtm(f.last_at)+'.':'');
  return '<div class="banner feedbar'+(ok?' ok':'')+'"><span>'+t+'</span>'+
    (canEdit?'<button class="btn" data-act="feed-toggle">'+(f.enabled?'Durdur':'Aç')+'</button>':'')+'</div>';
}
/* Gözcü sayfası: durum kartı + kişisel panel (sadece gözcüyü kuran kişide). Üyeler bu sayfayı görmez. */
function gzRow(k,v,cls,btn){return '<div class="gzr'+(cls?' '+cls:'')+'"><span class="k">'+k+'</span><span class="v">'+v+'</span>'+(btn||'')+'</div>';}
function gzStatus(){
  var f=cur.feed||{exists:false};
  if(!f.exists)return '<div class="hd"><h2>Gözcü</h2><span class="small muted">Bağlı değil</span></div><div class="body"><p>Gözcü bağlanınca düşen itemler Droplar sayfasına kendiliğinden "Depoda" diye yazılır. Fiyatı pazardan gelir, satışı sen yazarsın.</p></div>';
  var age=gzAge(f), live=gzLive(f), m=GZ_MOD[f.mod]||null;
  var h='<div class="hd"><h2>Gözcü</h2>'+(f.ping_at?pill(live?"Bağlı":"Haber yok",live?"good":"bad"):'<span class="small muted">Alıcı henüz bağlanmadı</span>')+'</div><div class="gz">';
  if(f.ping_at){
    if(!live)h+=gzRow("Takip",'<b>Bilinmiyor</b><small>Alıcıdan '+agoTxt(age)+' beri haber yok. Bilgisayar ya da alıcı kapalı olabilir.</small>',"bad");
    else if(m)h+=gzRow("Takip",'<b>'+m[0]+'</b><small>'+m[1]+'</small>',m[2]);
    var gk;
    if(!f.pc)gk='<b>Resim yok</b><small>Gözcü sanalından henüz resim gelmedi</small>';
    else if(live&&Number(f.kare)<=45)gk='<b>'+esc(f.pc)+'</b><small>Oyun ekranı okunuyor</small>';
    else gk='<b>'+esc(f.pc)+'</b><small>Son resim '+agoTxt((Number(f.kare)||0)+age)+'</small>';
    h+=gzRow("Gözcü sanalı",gk,(live&&f.pc&&Number(f.kare)<=45)?"":"warn");
    h+=gzRow("Alıcı",'<b>Sürüm '+esc(f.ver||"?")+'</b><small>Son haber '+agoTxt(age)+'</small>');
  }
  h+=gzRow("Uygulamaya yazma",'<b>'+(f.enabled?"Açık":"Durduruldu")+'</b><small>'+(f.last_at?'Son yazılan: '+esc(f.last_item||"-")+', '+fdtm(f.last_at):'Henüz item yazılmadı')+' · toplam '+nf0.format(f.added||0)+(f.skipped?' · durdurulmuşken gelen '+nf0.format(f.skipped):'')+'</small>',f.enabled?"":"warn",
    canEdit?'<button class="btn'+(f.enabled?'':' pri')+'" data-act="feed-toggle">'+(f.enabled?'Durdur':'Aç')+'</button>':'');
  return h+'</div>';
}
function gzPanelUrl(){
  var p=cur&&cur.feed&&cur.feed.panel, ok=/^[A-Za-z0-9_-]{4,64}$/;
  if(!p||!ok.test(p.k||"")||!ok.test(p.b||""))return "";
  /* ?v=: panel sayfası güncellenince tarayıcı eskisini göstermesin */
  return (CFG.panel||"../")+"?v=252#k="+p.k+"&b="+p.b;
}
function vGozcu(){
  var f=cur.feed||{exists:false}, pl=gzPanelUrl(), old=store.get("panel");
  var h='<section class="card" id="gz-status">'+gzStatus()+'</section>', gu=gzUyari();
  h+='<section class="card" id="gz-uyari"'+(gu?'':' hidden')+'>'+gu+'</section>';
  if(pl)h+='<section class="card"><div class="hd"><h2>Gözcü paneli</h2><span class="small muted">Sadece sende görünür</span></div><iframe class="gzframe" id="gz-frame" title="Gözcü paneli" data-src="'+esc(pl)+'" src="'+esc(pl)+'"></iframe></section>';
  else if(f.exists)h+='<section class="card"><div class="hd"><h2>Gözcü paneli</h2></div><div class="empty">Panel bu hesapta görünmüyor. Panel sadece gözcüyü kuran kişide açılır.'+(old?' <a href="'+esc(old)+'" target="_blank" rel="noopener">Kayıtlı panel linkini aç</a>':'')+'</div></section>';
  if(canEdit)h+='<details class="card gzadv"><summary>Gelişmiş</summary><div class="body"><p class="small muted">Bağlantı çalışıyorsa buraya dokunma. Yeni anahtar üretirsen eskisi çalışmaz; yenisini farmın döndüğü bilgisayardaki farm-anahtar.txt dosyasına yazman gerekir.</p>'+
    '<div class="row"><button class="btn" data-act="feed-key">'+(f.exists?'Yeni anahtar üret':'Anahtar üret')+'</button><button class="btn" data-act="panel-link">'+(old?'Panel linkini değiştir':'Panel linkini kaydet')+'</button></div></div></details>';
  return h;
}
var gz={t:null,fit:null};
function gzPaint(){var s=$("gz-status");if(s)s.innerHTML=gzStatus();}
function gzFit(){
  var fr=$("gz-frame"); if(!fr)return;
  try{var d=fr.contentDocument, a=d&&d.getElementById("app"); if(a){var hh=Math.ceil(a.getBoundingClientRect().height)+28; if(hh>200&&Math.abs(hh-fr.offsetHeight)>4)fr.style.height=hh+"px";}}catch(e){}
}
function gzPull(){
  if(document.hidden||!sess.token||!cur||!isAdmin())return;
  var id=cur.id;
  uyLogPull();
  api("farm_feed_get",{p_group:id}).then(function(j){
    if(!cur||cur.id!==id)return;
    var before=gzPanelUrl(); cur.feed=j; cur.feedAt=Date.now();
    if(route()!=="gozcu"||(dlg&&dlg.open))return;
    if(gzPanelUrl()!==before||!$("gz-status"))render(); else gzPaint();
  }).catch(function(e){if(e&&e.code==="auth")fail(e);});
}
function gzStart(){
  if(!gz.fit)gz.fit=setInterval(gzFit,1200);
  if(!gz.t){gzPull();gz.t=setInterval(gzPull,20000);}
  uyLogPull();
}
function gzStop(){if(gz.t){clearInterval(gz.t);gz.t=null;}if(gz.fit){clearInterval(gz.fit);gz.fit=null;}}
function keyDialog(k){
  if(!dlg){dlg=document.createElement("dialog");document.body.appendChild(dlg);}
  dlg.innerHTML='<form method="dialog"><h2>Gözcü anahtarı</h2><div class="fields"><label class="full">Anahtar<input id="fk-key" readonly value="'+esc(k)+'"></label>'+
    '<p class="full small muted">Bu anahtar bir kere gösterilir. Farmın döndüğü bilgisayardaki gözcüye yazılır, kimseyle paylaşma. Kaybedersen yenisini üretirsin.</p></div>'+
    '<div class="actions"><div class="r"><button type="button" class="btn" id="fk-copy">Kopyala</button><button type="submit" class="btn pri" id="f-ok">Kapat</button></div></div></form>';
  dlg.querySelector("#fk-copy").onclick=function(){
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(k).then(function(){toast("Anahtar kopyalandı");},function(){toast("Kopyalanamadı, elle seç");});
    else toast("Kopyalanamadı, elle seç");
  };
  dlg.showModal();
}
function panelForm(){
  askForm("Gözcü paneli linki",
    '<label class="full">Panel linki<input name="u" id="pl-url" autocomplete="off" autocapitalize="none" spellcheck="false" value="'+esc(store.get("panel"))+'"></label><p class="full small muted">Link sadece bu telefonda saklanır. Boş bırakıp kaydedersen silinir.</p>',
    "Kaydet",function(f){
      var u=String(f.get("u")||"").trim();
      if(u&&!/^https:\/\//i.test(u))throw say("Link https:// ile başlamalı.");
      store.set("panel",u); render();
    });
}
function loadMembers(){
  return api("farm_members",{p_group:cur.id}).then(function(j){
    members=j;cur.pending=j.filter(function(m){return m.status==="pending";}).length;render();
  },function(e){members=[];render();fail(e);});
}
function memberSet(u,args,okMsg){
  args.p_group=cur.id;args.p_user=u;
  return api("farm_member_set",args).then(function(){toast(okMsg);return loadMembers();},fail);
}
function loadSys(){
  return api("farm_admin_groups").then(function(j){
    return api("farm_admin_payments").then(function(p){j.pay=p;payN=(p.bekleyen||[]).length;},function(){j.pay=null;}).then(function(){sys=j;render();});
  },function(e){sys={groups:[],users:[],pay:null};render();fail(e);});
}
/* sistem sahibine: bekleyen ödeme sayısı (Sistem sekmesindeki sayı) */
function payCount(){api("farm_admin_payments").then(function(j){var n=(j.bekleyen||[]).length;if(sys)sys.pay=j;if(n!==payN){payN=n;render();}},function(){});}

/* ---------- grup uyarıları ve telefona bildirim (Mehmet 05.12) ---------- */
/* Slotta KS olup kutu gelmeyince, party eksilince, birinin manası bitince ya da biri ölünce bütün gruba uyarı düşer:
   uygulamanın üstünde kırmızı kart + telefona bildirim. Herkes "Haberim var"a basabilir; biri basınca bildirim herkes için susar.
   Üyelerde susturma yoktur; yönetici kendisi için Gözcü sayfasından susturabilir. */
var uy={gid:"",on:false,key:"",muted:false,list:[],now:0,at:0,log:null,logAt:0};
var ps={sub:null,checked:false,busy:false};
function uyReset(){uy.on=false;uy.key="";uy.muted=false;uy.list=[];uy.now=0;uy.at=0;uy.log=null;uy.logAt=0;}
function uySet(j){
  uy.on=!!(j&&j.on);uy.key=(j&&j.key)||"";uy.muted=!!(j&&j.muted);uy.list=(j&&Array.isArray(j.list))?j.list:[];
  uy.now=Date.parse(j&&j.now)||Date.now();uy.at=Date.now();
}
function uyPull(){
  if(!sess.token||!cur||!state)return Promise.resolve();
  var id=cur.id;
  return api("farm_alerts",{p_group:id}).then(function(j){
    if(!cur||cur.id!==id)return;
    uySet(j);uyPaint();
    if(!ps.checked)psCheck();
  }).catch(function(e){if(e&&e.code==="auth")fail(e);});
}
function uyNow(){return uy.at?uy.now+(Date.now()-uy.at):Date.now();}
function uyHm(s){
  var d=new Date(s);if(isNaN(d))return "";
  var p=function(n){return String(n).padStart(2,"0");},t=p(d.getHours())+":"+p(d.getMinutes());
  return new Date(uyNow()).toDateString()===d.toDateString()?t:p(d.getDate())+"."+p(d.getMonth()+1)+" "+t;
}
function uyDur(a,b){var m=Math.max(0,Math.round(((b?Date.parse(b):uyNow())-Date.parse(a))/60000));return m<60?m+" dk":Math.floor(m/60)+" sa"+(m%60?" "+(m%60)+" dk":"");}
function uyHtml(){
  var h="";
  (uy.list||[]).forEach(function(a){
    var gzk=a.kind==="gozcu", m=Math.round((uyNow()-Date.parse(a.since))/60000);
    h+='<section class="alarm'+(a.ack?' ack':'')+(gzk?' gz':'')+'" role="alert"><div class="al-h"><span class="al-ic" aria-hidden="true">!</span><b>'+esc(a.t)+'</b></div>'+
      '<p>'+esc(a.b)+'</p><p class="al-s">Başlangıç '+uyHm(a.since)+(m>=1?' · '+uyDur(a.since)+' oldu':'')+'</p>'+
      (gzk?'':a.ack?'<div class="al-ok">'+esc(a.ack)+' haberdar · '+uyHm(a.ack_at)+'</div>'
        :'<button type="button" class="btn pri wide" data-act="al-ack" data-id="'+a.id+'">Haberim var</button><p class="al-n">Biri basınca bildirim herkes için susar.</p>')+
      '</section>';
  });
  return h+pushBar();
}
function uyPaint(){
  var el=$("uyari");if(el)el.innerHTML=uyHtml();
  var g=$("gz-uyari");if(g){var gh=gzUyari();g.innerHTML=gh;g.hidden=!gh;}
}
/* Telefonun bildirim durumu: yok (grupta gözcü yok) | bekle | ios | desteksiz | kapali | sor | acik */
function psSup(){return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;}
function psState(){
  if(!uy.on||!uy.key)return "yok";
  if(!psSup())return (/iPhone|iPad|iPod/.test(navigator.userAgent)&&!navigator.standalone)?"ios":"desteksiz";
  if(Notification.permission==="denied")return "kapali";
  if(!ps.checked)return "bekle";
  return (Notification.permission==="granted"&&ps.sub)?"acik":"sor";
}
var PS_TXT={
  ios:'<b>Uyarılar telefonuna gelsin.</b> iPhone\'da önce uygulamayı ana ekrana ekle: Safari\'de Paylaş, sonra "Ana Ekrana Ekle". Sonra FARM\'ı oradaki simgesinden aç.',
  desteksiz:'<b>Bu tarayıcı bildirim göstermiyor.</b> Uyarıların gelmesi için uygulamayı telefonda Chrome ile aç.',
  kapali:'<b>Bildirim izni kapalı.</b> Uyarıların gelmesi için telefonun ayarlarından FARM bildirimlerine izin ver.',
  sor:'<b>Uyarılar telefonuna bildirim olarak gelsin.</b> KS, party, mana ve ölüm uyarıları bütün gruba gider.'
};
function pushBar(){
  var s=psState();if(!PS_TXT[s])return "";
  return '<div class="banner pushbar'+(s==="sor"?'':' bad')+'"><span>'+PS_TXT[s]+'</span>'+(s==="sor"?'<button type="button" class="btn pri" data-act="push-on">Bildirimleri aç</button>':'')+'</div>';
}
function pushCard(){
  var s=psState();if(s==="yok"||s==="bekle")return "";
  var h='<section class="card"><div class="hd"><h2>Bildirimler</h2>'+pill(s==="acik"?"Açık":"Kapalı",s==="acik"?"good":"bad")+'</div><div class="body">';
  if(s==="acik")h+='<p>Uyarılar bu telefona bildirim olarak gelir.</p><div class="row"><button class="btn" data-act="push-test">Deneme bildirimi gönder</button></div>';
  else h+='<p>'+PS_TXT[s]+'</p>'+(s==="sor"?'<div class="row"><button class="btn pri" data-act="push-on">Bildirimleri aç</button></div>':'');
  return h+'<p class="small muted">Slotta KS olup kutu gelmezse, partiden biri çıkarsa, birinin manası biterse ya da biri ölürse bütün gruba bildirim gider. Gören "Haberim var"a basar, bildirim herkes için susar.</p></div></section>';
}
function psB64(a){var t="";for(var i=0;i<a.length;i++)t+=String.fromCharCode(a[i]);return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function psBytes(k){var t=atob(String(k).replace(/-/g,"+").replace(/_/g,"/")),a=new Uint8Array(t.length);for(var i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a;}
function psKeyOk(sub){var k=sub&&sub.options&&sub.options.applicationServerKey;return !k||psB64(new Uint8Array(k))===uy.key;}
function psSend(sub){
  var j=sub.toJSON(),k=j.keys||{},ua=/iPhone|iPad/.test(navigator.userAgent)?"iPhone":/Android/.test(navigator.userAgent)?"Android":"Bilgisayar";
  return api("farm_push_sub",{p_endpoint:sub.endpoint,p_p256dh:k.p256dh,p_auth:k.auth,p_ua:ua}).then(function(){if(sess.me)store.set("push",sess.me.user.id+"|"+sub.endpoint);});
}
function psAfter(){
  uyPaint();
  var ae=document.activeElement;
  if(cur&&state&&route()==="hesap"&&!(dlg&&dlg.open)&&!(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))render();
}
/* Açılışta: bu telefonda abonelik var mı; varsa sunucu bu hesaba yazmış mı (hesap değiştiyse yeniden yazılır) */
function psCheck(){
  if(!psSup()||!uy.key){ps.checked=true;return;}
  navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription();}).then(function(sub){
    ps.sub=(sub&&psKeyOk(sub))?sub:null;ps.checked=true;
    if(ps.sub&&Notification.permission==="granted"&&sess.me&&store.get("push")!==sess.me.user.id+"|"+sub.endpoint)return psSend(sub);
  }).catch(function(){ps.checked=true;}).then(psAfter);
}
function psEnable(t){
  if(ps.busy||!psSup()||!uy.key)return;
  ps.busy=true;if(t)t.disabled=true;
  var ask=null;
  try{ask=Notification.requestPermission();}catch(e){}
  if(!ask||!ask.then)ask=new Promise(function(res){try{Notification.requestPermission(res);}catch(e){res(Notification.permission);}});
  ask.then(function(pm){
    if(pm!=="granted")throw say("Bildirim izni verilmedi. Telefonun ayarlarından açabilirsin.");
    return navigator.serviceWorker.ready;
  }).then(function(reg){
    return reg.pushManager.getSubscription().then(function(old){
      if(old&&!psKeyOk(old))return old.unsubscribe().then(function(){return null;});
      return old;
    }).then(function(sub){return sub||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:psBytes(uy.key)});});
  }).then(function(sub){ps.sub=sub;ps.checked=true;return psSend(sub);
  }).then(function(){ps.busy=false;toast("Bildirimler açıldı");psAfter();},
          function(e){ps.busy=false;toast(e&&e.text?e.text:"Bildirim açılamadı. Tekrar dene.");psAfter();});
}
/* Gözcü sayfası (yönetici): grup uyarılarını kendisi için susturma + son uyarılar */
function gzUyari(){
  if(!uy.on)return "";
  var h='<div class="hd"><h2>Grup uyarıları</h2><span class="small muted">KS, party, mana, ölüm</span></div><div class="gz">'+
    gzRow("Bana bildirim",uy.muted?'<b>Sessizde</b><small>Grup uyarıları sana gelmez, üyelere gelir. Gözcü uyarıları sana gelmeye devam eder.</small>':'<b>Açık</b><small>Grup uyarıları senin telefonuna da gelir</small>',uy.muted?"warn":"",
      '<button class="btn" data-act="al-mute" data-m="'+(uy.muted?0:1)+'">'+(uy.muted?'Aç':'Sessize al')+'</button>')+'</div>';
  if(uy.log&&uy.log.length){
    h+='<div class="hd alsub"><h2>Son uyarılar</h2></div><div class="list">'+uy.log.slice(0,10).map(function(a){
      return '<div class="item"><div class="who"><b>'+esc(a.t)+'</b><span>'+uyHm(a.since)+(a.until?(Date.parse(a.until)-Date.parse(a.since)<45000?' · 1 dk sürmedi':' · '+uyDur(a.since,a.until)+' sürdü'):' · sürüyor')+' · '+
        (a.kind==="gozcu"?'sadece sana':(a.ack?esc(a.ack)+' haberdar':'kimse basmadı'))+' · '+nf0.format(a.push_n||0)+' bildirim</span></div></div>';
    }).join("")+'</div>';
  }
  return h+'<div class="ft">Bu uyarılar bütün üyelerin telefonuna gider, üyelerde susturma yoktur. Biri "Haberim var"a basana kadar 10 dakikada bir tekrar eder. Basıldıktan 3 saat sonra hâlâ sürüyorsa yine sorar.</div>';
}
function uyLogPull(){
  if(!sess.token||!cur||!isAdmin()||!uy.on||Date.now()-uy.logAt<55000)return;
  var id=cur.id;uy.logAt=Date.now();
  api("farm_alert_log",{p_group:id}).then(function(j){if(cur&&cur.id===id){uy.log=Array.isArray(j)?j:[];uyPaint();}}).catch(function(){});
}

/* ---------- ekranlar ---------- */
/* Üst şerit düğmeleri (Mehmet 01.12: "uygulamayı açınca üstte yanıp sönsün nasıl kullanılır diye", "panele çıkış giriş gibi şeyler olmalı").
   "Nasıl kullanılır?" izlenene kadar yanıp söner, izlenince sakin durur. "Çıkış" yanlışlıkla basılmasın diye iki dokunuş ister. */
var NK_VIDEO="nasil-kullanilir.mp4?v=1", NK_POSTER="nasil-kullanilir.jpg?v=1";
var NK_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
function topBtns(){
  return '<div class="topbtns"><button type="button" class="tb nk'+(store.get("nk")?'':' yeni')+'" data-act="nk">'+NK_ICON+'Nasıl kullanılır?</button>'+
    '<button type="button" class="tb" data-act="logout-ask">Çıkış</button></div>';
}
function nkOpen(){
  store.set("nk","1");
  [].forEach.call(document.querySelectorAll(".tb.nk.yeni"),function(b){b.classList.remove("yeni");});
  var d=document.createElement("dialog"); d.className="nk"; d.setAttribute("aria-label","Nasıl kullanılır videosu");
  d.innerHTML='<div class="nkbar"><b>Nasıl kullanılır?</b><button type="button" class="btn" data-act="nk-close">Kapat</button></div>'+
    '<video src="'+NK_VIDEO+'" poster="'+NK_POSTER+'" controls playsinline preload="metadata"></video>';
  document.body.appendChild(d);
  var v=d.querySelector("video");
  d.addEventListener("close",function(){try{v.pause();}catch(e){} d.remove();});
  d.addEventListener("click",function(ev){if(ev.target===d)d.close();});
  d.showModal();
  try{var p=v.play(); if(p&&p.catch)p.catch(function(){});}catch(e){}
}
function doLogout(){
  var tk=sess.token,pe=(store.get("push")||"").split("|")[1]||"";dropSession();render();if(!tk)return;
  (pe?rpc("farm_push_unsub",{p_token:tk,p_endpoint:pe}).catch(function(){}):Promise.resolve()).then(function(){return rpc("farm_logout",{p_token:tk});}).catch(function(){});
}
function navTabs(){
  var t=[["ozet","Özet"],["droplar","Droplar"],["masraflar","Masraflar"],["pay","Haftalık Pay"],["slotlar","Slotlar"],["ekran","Ekran"]];
  if(isAdmin())t.push(["gozcu","Gözcü"]);
  if(isAdmin())t.push(["uyeler","Üyeler"+(cur.pending?' <span class="badge">'+cur.pending+'</span>':'')]);
  t.push(["hesap","Hesap"]);
  if(sess.me.user.is_owner)t.push(["sistem","Sistem"+(payN?' <span class="badge">'+payN+'</span>':'')]);
  return t;
}
function route(){var h=(location.hash||"").replace("#",""),t=navTabs();for(var i=0;i<t.length;i++){if(t[i][0]===h)return h;}return "ozet";}

/* Giriş ekranının arka planı: gün batımı, kale, nöbetçi, dökülen yapraklar, süslü çerçeve. Kendi çizimimizdir, hazır resim ya da oyun görseli değildir. */
function sceneInit(){
  if($("scene"))return;
  var el=document.createElement("div"), cols=["#b5531c","#8f3a14","#d98a2b","#7a2f12","#c2742a"];
  var h='<div class="sun"></div><div class="haze h1"></div><div class="haze h2"></div>'+
    '<svg class="birds" viewBox="0 0 120 40" aria-hidden="true"><g fill="none" stroke="#5a3214" stroke-width="1.6" stroke-linecap="round"><path d="M8 20q5-7 10 0q5-7 10 0"/><path d="M44 10q4-5 8 0q4-5 8 0"/><path d="M78 24q3-4 6 0q3-4 6 0"/></g></svg>'+
    '<svg class="hills" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">'+
      '<path fill="#b9773a" opacity=".55" d="M0 120V44l38-26 30 20 44-40 36 34 40-22 52 30 46-36 44 28 30-16 40 26V120z"/>'+
      '<path fill="#8a4f22" opacity=".8" d="M0 120V66c40-12 70 6 110-2 44-9 80 8 130 0 50-8 100 6 160-4V120z"/>'+
      '<path fill="#2a1508" d="M0 120V92c50-10 90 4 150-2 60-6 120 6 180 0 30-3 50 2 70 0V120z"/></svg>'+
    '<svg class="ruin" viewBox="0 0 90 80" aria-hidden="true"><g fill="#8a4f22"><path d="M8 80V26h11v54zM36 80V12h11v68zM5 28c0-26 45-26 45 0v7H5z"/><path d="M2 32h50v-6H2zM64 80V44l12-5v41z"/><path d="M60 46h20v-5H60z"/></g></svg>'+
    '<svg class="fort" viewBox="0 0 170 160" aria-hidden="true"><g fill="#2a1508">'+
      '<rect x="24" y="92" width="122" height="68"/><path d="M24 92v-9h9v9zm18 0v-9h9v9zm18 0v-9h9v9zm18 0v-9h9v9zm18 0v-9h9v9zm18 0v-9h9v9zm18 0v-9h10v9z"/>'+
      '<rect x="8" y="58" width="32" height="102"/><path d="M4 58V47h8v6h7v-6h8v6h7v-6h8v11z"/>'+
      '<rect x="118" y="38" width="38" height="122"/><path d="M114 38V26h10v7h8v-7h8v7h8v-7h10v12z"/>'+
      '<path d="M136 26V0h2.200v26zM138 1c11-3 15 5 26 1v14c-11 4-15-4-26-1z"/><path d="M22 47V28h2v19zM24 29c7-2 10 3 17 1v9c-7 2-10-3-17-1z"/></g>'+
      '<path d="M72 160v-28a13 13 0 0 1 26 0v28z" fill="#e89a3c" opacity=".9"/><g stroke="#2a1508" stroke-width="2"><path d="M78.500 121v39M85 119v41M91.500 121v39M72 138h26M72 149h26"/></g>'+
      '<g fill="#f2b65a" opacity=".9"><rect x="21" y="76" width="5" height="11"/><rect x="134" y="60" width="6" height="12"/><rect x="134" y="92" width="6" height="12"/></g></svg>'+
    '<svg class="knight" viewBox="0 0 120 220" aria-hidden="true"><g fill="#1c0d05">'+
      '<path d="M95.800 14h2.800v200h-2.800zM97.200 0l5 16h-10z"/><path d="M96 20C84 15 76 26 62 20l5 13-6 13c15 5 23-5 35 0z"/>'+
      '<path d="M46 80C30 110 28 160 33 208l22-18 1-64z"/>'+
      '<path d="M70 35C66 20 48 18 40 30c10-4 18 0 22 8z"/>'+
      '<path d="M52 52c0-12 10-18 18-18s18 6 18 18v14c0 4-4 6-8 6H60c-4 0-8-2-8-6z"/>'+
      '<ellipse cx="48" cy="83" rx="11" ry="8"/><ellipse cx="92" cy="83" rx="11" ry="8"/>'+
      '<path d="M50 78h40l-4 48H54z"/><path d="M88 80l13 20-3 18-6-2 1-14-9-12z"/>'+
      '<path d="M54 126h32l4 26H50z"/>'+
      '<path d="M53 150h15l-1 56 5 8H52l3-8zM72 150h16l-1 56 5 8H72l3-8z"/>'+
      '<path d="M20 92h38v30c0 18-19 32-19 32s-19-14-19-32z"/></g>'+
      '<path d="M25 97h28v25c0 13-14 25-14 25s-14-12-14-25z" fill="none" stroke="#d99a45" stroke-width="1.600" opacity=".85"/>'+
      '<path d="M39 104v32M30 114h18" stroke="#d99a45" stroke-width="1.600" opacity=".7"/>'+
      '<path d="M58 55h24" stroke="#d99a45" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>'+
    '<i class="cn tl"></i><i class="cn tr"></i><i class="cn bl"></i><i class="cn br"></i>';
  el.id="scene"; el.setAttribute("aria-hidden","true");
  for(var i=0;i<12;i++){
    var x=(i*61+7)%100, dur=12+(i*7)%9, delay=-((i*37)%170)/10, size=13+(i*5)%12, drift=((i%2)?1:-1)*(18+(i*11)%40);
    h+='<span class="leaf" style="left:'+x+'%;--d:'+dur+'s;--w:'+delay+'s;--s:'+size+'px;--x:'+drift+'px;--y:'+((i*53)%86+4)+'vh"><svg viewBox="0 0 24 24"><path fill="'+cols[i%5]+'" d="M12 1C7 5 4 10 5 16c1 4 4 6 7 7 3-1 6-3 7-7 1-6-2-11-7-15z"/><path d="M12 4v19" stroke="rgba(0,0,0,.35)" stroke-width="1" fill="none"/></svg></span>';
  }
  el.innerHTML=h; document.body.insertBefore(el,document.body.firstChild);
}
function render(){
  var app=$("app");
  document.body.classList.toggle("at-auth",!sess.token);
  if(!sess.token){ekStop();gzStop();sceneInit();app.innerHTML=vAuth();return;}
  if(!sess.me){app.innerHTML='<div class="wrap" style="padding-block:40px"><p class="muted">'+(loadErr?esc(loadErr)+'</p><p style="margin-top:12px"><button class="btn pri" data-act="reload">Tekrar dene</button> <button class="btn" data-act="logout">Çıkış yap</button>':'Yükleniyor…')+'</p></div>';return;}
  if(!cur||!state){ekStop();gzStop();app.innerHTML=vOutside();if(sess.me.user.is_owner&&!sys)loadSys();return;}
  var tab=route(), g=state.group, r=calc(), pazar=state.chars.length-r.farmCount;
  /* Gözcü sayfası açıkken panel yeniden yüklenmesin: sadece durum kartı tazelenir */
  if(tab==="gozcu"){var fr0=$("gz-frame");if(fr0&&$("gz-status")&&fr0.getAttribute("data-src")===gzPanelUrl()){gzPaint();gzStart();return;}}
  var h='<header class="top"><div class="wrap"><div class="brand"><div class="bt"><b>FARM</b>'+topBtns()+'</div><span><strong>'+esc(g.name)+'</strong> · '+esc(g.server)+' · Başlangıç '+fd(g.start)+' · '+r.farmCount+' farm karakteri'+(pazar?' + pazar çarı':'')+(r.hours?' · Toplam '+H(r.hours)+' saat farm':'')+'</span></div>'+
    '<nav class="tabs" aria-label="Sayfalar">'+navTabs().map(function(t){return '<a href="#'+t[0]+'"'+(t[0]===tab?' aria-current="page"':'')+'>'+t[1]+'</a>';}).join("")+'</nav></div></header>';
  h+='<main class="wrap"><div id="uyari">'+uyHtml()+'</div>';
  if(unsaved)h+='<div class="banner bad">Son değişiklik kaydedilemedi. <button class="btn" data-act="save-retry">Tekrar dene</button></div>';
  if(cur.locked)h+='<div class="banner">Bu grubun süresi doldu. Kayıtlar görünür ama değiştirilemez.'+(cur.role==="admin"?'<button class="btn" data-act="pay">Süreyi uzat</button>':'')+'</div>';
  if(DATA_TABS[tab]){
    if(canEdit)h+='<div class="ownerbar"><span><span class="dot" aria-hidden="true"></span>Düzenleme açık. Ekleme ve düzeltme düğmelerini sadece yönetici görür, üyeler sadece bakar.</span></div>';
    if(tab==="ozet")h+=sureBanner()+ilkAdimlar();
    if(tab==="droplar")h+=feedBar();
    h+=DATA_TABS[tab](r);
  }else h+=({ekran:vEkran,gozcu:vGozcu,uyeler:vUyeler,hesap:vHesap,sistem:vSistem}[tab])();
  h+='</main>';
  if(canEdit&&tab==="slotlar")h+='<div class="fab"><button class="btn" data-act="new-ks">+ KS kaydı</button><button class="btn pri" data-act="new-slot">+ Slot bakışı</button></div>';
  else if(canEdit&&DATA_TABS[tab])h+='<div class="fab"><button class="btn" data-act="new-exp">+ Masraf</button><button class="btn pri" data-act="new-drop">+ Drop</button></div>';
  app.innerHTML=h;
  var act=app.querySelector('nav.tabs a[aria-current="page"]');
  if(act){var nv=act.parentNode;nv.scrollLeft+=act.getBoundingClientRect().left-nv.getBoundingClientRect().left-48;}
  if(tab==="ekran"){ekPaint();ekStart();}else ekStop();
  if(tab==="gozcu")gzStart();else gzStop();
  if(tab==="uyeler"&&!members)loadMembers();
  if(tab==="sistem"&&!sys)loadSys();
}

function vAuth(){
  var reg=authMode==="register", ek=authMode==="verify"||authMode==="forgot"||authMode==="reset";
  var plate={login:"Giriş",register:"Kayıt",verify:"Onay kodu",forgot:"Şifremi unuttum",reset:"Yeni şifre"}[authMode]||"Giriş";
  var kodKutu='<label>Kod (6 hane)<input name="k" id="a-k" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="123456"></label>';
  var h='<main class="auth"><div class="hero"><b>FARM</b><span>Farm çizelgesi</span></div><section class="card authcard"><div class="plate">'+plate+'</div>';
  if(!ek)h+='<div class="seg" role="group" aria-label="Giriş ya da kayıt"><button type="button" data-act="auth-mode" data-m="login" aria-pressed="'+!reg+'">Giriş</button><button type="button" data-act="auth-mode" data-m="register" aria-pressed="'+reg+'">Kayıt ol</button></div>';
  h+='<form id="f-auth" class="stack" data-form="auth" novalidate>';
  if(authMode==="verify")h+='<p class="authnote"><b>'+esc(bekle&&bekle.e||"")+'</b> adresine 6 haneli bir kod gönderdik. Kodu aşağıya yaz. Gelmediyse Spam klasörüne de bak.</p>'+kodKutu;
  else if(authMode==="forgot")h+='<p class="authnote">Kullanıcı adını ya da e-postanı yaz. Hesabının e-postasına 6 haneli bir kod göndeririz.</p><label>Kullanıcı adı ya da e-posta<input name="u" id="a-u" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="120"></label>';
  else if(authMode==="reset")h+='<p class="authnote"><b>'+esc(bekle&&bekle.e||"")+'</b> adresine 6 haneli bir kod gönderdik. Kodu ve yeni şifreni yaz. Gelmediyse Spam klasörüne de bak.</p>'+kodKutu+
    '<label>Yeni şifre<input name="p" id="a-p" type="password" autocomplete="new-password" maxlength="72"></label><label>Yeni şifre (tekrar)<input name="p2" id="a-p2" type="password" autocomplete="new-password" maxlength="72"></label>';
  else h+='<label>'+(reg?'Kullanıcı adı':'Kullanıcı adı ya da e-posta')+'<input name="u" id="a-u" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="120"></label>'+
    (reg?'<label>E-posta<input name="e" id="a-e" type="email" autocomplete="email" autocapitalize="none" maxlength="120"></label>':'')+
    '<label>Şifre<input name="p" id="a-p" type="password" autocomplete="'+(reg?'new-password':'current-password')+'" maxlength="72"></label>'+
    (reg?'<label>Şifre (tekrar)<input name="p2" id="a-p2" type="password" autocomplete="new-password" maxlength="72"></label>':'');
  h+='<p class="err" role="alert"></p><button class="btn pri wide" type="submit">'+({register:"Kayıt ol",verify:"Onayla",forgot:"Kod gönder",reset:"Şifreyi değiştir"}[authMode]||"Giriş yap")+'</button></form>';
  if(authMode==="verify"||authMode==="reset")h+='<div class="authlinks"><button type="button" class="alink" data-act="kod-yeniden">Kodu tekrar gönder</button><button type="button" class="alink" data-act="auth-mode" data-m="login">Girişe dön</button></div>';
  else if(authMode==="forgot")h+='<div class="authlinks"><button type="button" class="alink" data-act="auth-mode" data-m="login">Girişe dön</button></div>';
  else if(reg)h+='<p class="small muted">Kullanıcı adı en az 3 harf: küçük harf ve rakam. Şifre en az 6 harf. Kayıttan sonra sana verilen grup kodunu girersin. Yönetici onaylayınca çizelgeyi görürsün.</p>';
  else h+='<div class="authlinks"><button type="button" class="alink" data-act="auth-mode" data-m="forgot">Şifremi unuttum</button></div>';
  return h+'<button type="button" class="nklink" data-act="nk">'+NK_ICON+'Nasıl kullanılır? Videoyu izle</button></section></main>';
}
function joinCard(title){
  return '<section class="card"><div class="hd"><h2>'+title+'</h2></div><div class="body"><form class="stack" data-form="join" novalidate>'+
    '<label>Grup kodu<input name="code" id="j-code" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="12" placeholder="Örnek: ABCD2345"></label>'+
    '<p class="err" role="alert"></p><div class="row"><button class="btn pri" type="submit">Katıl</button></div></form>'+
    '<p class="small muted">Kodu grup yöneticisi verir. Kodu girince isteğin yöneticiye gider. O onaylayana kadar çizelgeyi göremezsin.</p></div></section>';
}
function groupRows(list){
  return list.map(function(g){
    var st={pending:pill("Onay bekliyor","warn"),rejected:pill("Kabul edilmedi","bad"),approved:g.locked?pill("Süresi doldu","bad"):pill("Üyesin","good")}[g.status];
    return '<div class="item"><div class="who"><b>'+esc(g.name)+'</b><span>'+st+'</span></div>'+(g.status==="approved"&&!(cur&&cur.id===g.id)?'<div class="row"><button class="btn" data-act="g-open" data-id="'+g.id+'">Aç</button></div>':'')+'</div>';
  }).join("");
}
function vOutside(){
  var u=sess.me.user, gs=sess.me.groups;
  var pend=gs.filter(function(g){return g.status==="pending";}), rest=gs.filter(function(g){return g.status!=="pending";});
  var h='<header class="top"><div class="wrap"><div class="brand"><div class="bt"><b>FARM</b>'+topBtns()+'</div><span>'+esc(u.username)+'</span></div></div></header><main class="wrap narrow">';
  if(cur&&cur.locked)h+='<div class="banner"><b>'+esc(cur.name)+'</b> grubunun süresi doldu. Yeniden açılması için grup yöneticine yaz.</div>';
  if(pend.length)h+='<section class="card"><div class="hd"><h2>Onay bekleniyor</h2></div><div class="body">'+pend.map(function(g){return '<p><b>'+esc(g.name)+'</b> grubuna katılma isteğin yöneticiye gitti. Onaylayınca çizelge burada açılır.</p>';}).join("")+'<div class="row"><button class="btn pri" data-act="reload">Yenile</button></div></div></section>';
  if(rest.length)h+='<section class="card"><div class="hd"><h2>Gruplarım</h2></div><div class="list">'+groupRows(rest)+'</div></section>';
  h+=joinCard(gs.length?"Başka bir gruba katıl":"Gruba katıl");
  if(u.is_owner)h+=vSistem();
  h+='<div class="row"><button class="btn" data-act="logout">Çıkış yap</button></div></main>';
  return h;
}

function vUyeler(){
  if(!members)return '<section class="card"><div class="empty">Üyeler yükleniyor…</div></section>';
  var pend=members.filter(function(m){return m.status==="pending";}), okm=members.filter(function(m){return m.status==="approved";}), rej=members.filter(function(m){return m.status==="rejected";});
  var ppl=state.people.slice(); if(state.group.mgrName&&ppl.indexOf(state.group.mgrName)<0)ppl.push(state.group.mgrName);
  var ro=!canEdit?' disabled':'';
  var h='<section class="card"><div class="hd"><h2>Katılma kodu</h2></div><div class="body"><div class="row"><span class="code" id="join-code">'+esc(cur.join_code)+'</span><button class="btn" data-act="copy-code">Kopyala</button></div>'+
    '<p class="small muted">Bu kodu sadece gruba almak istediğin kişiye ver. Kişi uygulamaya kayıt olur ve kodu girer. Sen onaylayana kadar hiçbir şey göremez.</p></div></section>';
  h+='<section class="card"><div class="hd"><h2>Onay bekleyenler</h2><span class="small muted">'+pend.length+' kişi</span></div><div class="list">';
  if(!pend.length)h+='<div class="empty">Bekleyen yok.</div>';
  pend.forEach(function(m){
    h+='<div class="item"><div class="who"><b>'+esc(m.username)+'</b><span>'+esc(m.email||"")+' · '+fdt(m.at)+'</span></div><div class="row"><button class="btn pri" data-act="m-approve" data-u="'+m.user_id+'"'+ro+'>Onayla</button><button class="btn danger" data-act="m-reject" data-u="'+m.user_id+'"'+ro+'>Reddet</button></div></div>';
  });
  h+='</div></section><section class="card"><div class="hd"><h2>Üyeler</h2><span class="small muted">'+okm.length+' kişi</span></div><div class="list">';
  okm.forEach(function(m){
    h+='<div class="item"><div class="who"><b>'+esc(m.username)+(m.me?' (sen)':'')+'</b><span>'+(m.role==="admin"?pill("Yönetici","good")+' ':'')+esc(m.email||"")+'</span></div><div class="row">'+
      '<select data-person="'+m.user_id+'" aria-label="'+esc(m.username)+' çizelgede kim"'+ro+'><option value="">Çizelgede kim?</option>'+ppl.map(function(p){return opt(p,m.person||"");}).join("")+'</select>'+
      (m.me||!canEdit?'':'<button class="btn" data-act="m-pw" data-u="'+m.user_id+'" data-n="'+esc(m.username)+'">Şifre ver</button><button class="btn" data-act="m-role" data-u="'+m.user_id+'" data-r="'+(m.role==="admin"?"member":"admin")+'">'+(m.role==="admin"?"Üye yap":"Yönetici yap")+'</button><button class="btn danger" data-act="m-remove" data-u="'+m.user_id+'">Çıkar</button>')+
      '</div></div>';
  });
  h+='</div><div class="ft">"Çizelgede kim" seçimi, üyenin çizelgedeki hangi kişi olduğunu gösterir. Paylar herkese açıktır: her üye kimin ne aldığını görür. Kayıt girmek ve düzeltmek sadece yöneticidedir.</div></section>';
  if(rej.length){
    h+='<section class="card"><div class="hd"><h2>Çıkarılanlar ve reddedilenler</h2></div><div class="list">';
    rej.forEach(function(m){h+='<div class="item"><div class="who"><b>'+esc(m.username)+'</b><span>'+esc(m.email||"")+'</span></div><div class="row"><button class="btn" data-act="m-approve" data-u="'+m.user_id+'"'+ro+'>Onayla</button></div></div>';});
    h+='</div></section>';
  }
  return h;
}

function vHesap(){
  var u=sess.me.user, others=sess.me.groups.filter(function(g){return g.id!==cur.id;});
  var roleTxt={owner:"Sistem sahibi",admin:"Grup yöneticisi",member:"Üye"}[cur.role]||"";
  var h='<section class="card"><div class="hd"><h2>Hesap</h2><span class="small muted">'+roleTxt+'</span></div><div class="body"><div class="fact"><span class="big">'+esc(u.username)+'</span><span class="eq">'+esc(u.email||"")+(cur.person?' · Çizelgede: '+esc(cur.person):'')+'</span></div>'+
    '<div class="row"><button class="btn" data-act="pw">Şifre değiştir</button><button class="btn" data-act="logout">Çıkış yap</button></div></div></section>';
  h+=pushCard();
  if(isAdmin())h+='<section class="card"><div class="hd"><h2>Grup</h2><span class="small muted">'+esc(untilText(cur))+'</span></div><div class="body"><div class="fact"><span class="big">'+esc(state.group.name)+'</span><span class="eq">'+esc(state.group.server)+' · Başlangıç '+fd(state.group.start)+'</span></div>'+((canEdit||(cur.role==="admin"&&cur.active_until))?'<div class="row">'+(canEdit?'<button class="btn" data-act="group-settings">Grup ayarları</button>'+(iaYeni()&&store.get("ia."+cur.id)?'<button class="btn" data-act="ia-goster">İlk adımları göster</button>':''):'')+(cur.role==="admin"&&cur.active_until?'<button class="btn" data-act="pay">Süreyi uzat</button>':'')+'</div>':'')+'</div></section>';
  h+='<section class="card"><div class="hd"><h2>Telefona kur</h2></div><div class="body">'+(installEvt?'<div class="row"><button class="btn pri" data-act="install">Telefona kur</button></div>':'')+
    '<p><b>iPhone:</b> Safari\'de alttaki Paylaş düğmesine, sonra "Ana Ekrana Ekle"ye dokun.</p><p><b>Android:</b> Chrome\'da sağ üstteki üç noktaya, sonra "Uygulamayı yükle" ya da "Ana ekrana ekle"ye dokun.</p>'+
    '<p class="small muted">Kurunca FARM telefonda kendi simgesiyle, diğer uygulamalar gibi açılır.</p></div></section>';
  if(others.length)h+='<section class="card"><div class="hd"><h2>Diğer gruplarım</h2></div><div class="list">'+groupRows(others)+'</div></section>';
  h+=joinCard("Başka bir gruba katıl");
  return h;
}

/* ---------- süre uzatma: yönetici cash kodunu yazar, sistem sahibi kodu kullanıp onaylar ---------- */
function binlik(n){return String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,".");}
function sureBanner(){
  if(!cur||cur.role!=="admin"||!cur.active_until||cur.locked)return "";
  var k=(new Date(cur.active_until).getTime()-Date.now())/86400000;
  if(!(k<=3))return "";
  return '<div class="banner sure">Süre bitişi: <b>'+fdtm(cur.active_until)+'</b>. Bitince grup kilitlenir, kayıtların silinmez.<button class="btn" data-act="pay">Süreyi uzat</button></div>';
}
function payOpen(){api("farm_pay_info",{p_group:cur.id}).then(function(j){pay=j;payDialog();},fail);}
function payDialog(){
  if(!dlg){dlg=document.createElement("dialog");document.body.appendChild(dlg);}
  var j=pay, b=j.bekleyen, form=!b&&j.paketler.length>0;
  var h='<form method="dialog" novalidate><h2>Süreyi uzat</h2><div class="fields">';
  h+='<p class="full">'+(j.locked?'Grubun süresi <b>'+fdtm(j.active_until)+'</b> tarihinde doldu.':'Süre bitişi: <b>'+fdtm(j.active_until)+'</b>')+'</p>';
  if(b)h+='<p class="full paybek"><b>Kodun gönderildi.</b> '+esc(b.paket)+', '+binlik(b.cash)+' cash, kod '+esc(b.kod)+'. Kontrol edilince süren uzar, telefonuna bildirim gelir.</p>';
  else if(!form)h+='<p class="full">Ödeme henüz açılmadı.</p>';
  else{
    if(j.son&&j.son.status==="red")h+='<p class="full payred"><b>Son kodun kabul edilmedi:</b> '+esc(j.son.neden||"Kod geçersiz")+'</p>';
    h+='<div class="full paylist">'+j.paketler.map(function(k,i){return '<label class="payopt"><input type="radio" name="paket" value="'+esc(k.id)+'"'+(i===0?' checked':'')+'><span><b>'+esc(k.ad)+'</b><small>'+k.gun+' gün</small></span><em>'+binlik(k.cash)+' cash</em></label>';}).join("")+'</div>'+
      '<label class="full">Cash kodu<input name="kod" id="pay-kod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="48" placeholder="Kodu buraya yaz"></label>'+
      (j.not?'<p class="full small muted">'+esc(j.not)+'</p>':'')+
      '<p class="full small muted">Kod kontrol edilince süren, kalan sürenin üstüne eklenir.</p>';
  }
  h+='</div><p class="err" role="alert"></p><div class="actions"><div class="r">'+(b?'<button type="button" class="btn" id="pay-geri">İsteği geri al</button>':'')+
    '<button type="button" class="btn" id="f-cancel">'+(form?'Vazgeç':'Kapat')+'</button>'+(form?'<button type="submit" class="btn pri" id="f-ok">Gönder</button>':'')+'</div></div></form>';
  dlg.innerHTML=h;
  var f=dlg.querySelector("form"), err=f.querySelector(".err"), g=dlg.querySelector("#pay-geri");
  dlg.querySelector("#f-cancel").onclick=function(){dlg.close();};
  var ki=dlg.querySelector("#pay-kod"); if(ki)ki.oninput=function(){err.textContent="";};
  if(g)g.onclick=function(){
    g.disabled=true;
    api("farm_pay_cancel",{p_group:cur.id}).then(function(){toast("İstek geri alındı");return api("farm_pay_info",{p_group:cur.id});}).then(function(x){pay=x;payDialog();},function(e){g.disabled=false;err.textContent=msg(e);});
  };
  f.addEventListener("submit",function(ev){
    ev.preventDefault(); if(!form)return;
    var fd=new FormData(f), kod=String(fd.get("kod")||"").trim(), btn=dlg.querySelector("#f-ok");
    if(kod.replace(/\s+/g,"").length<6){err.textContent="Cash kodunu yaz.";return;}
    err.textContent=""; btn.disabled=true;
    api("farm_pay_request",{p_group:cur.id,p_paket:String(fd.get("paket")||""),p_code:kod}).then(function(x){pay.bekleyen=x.bekleyen;toast("Kodun gönderildi");payDialog();},
      function(e){btn.disabled=false;if(e&&e.code==="auth"){dlg.close();fail(e);}else err.textContent=msg(e);});
  });
  if(!dlg.open)dlg.showModal();
}
/* sistem sahibi: bekleyen kodlar, son kararlar, paketler */
function sysPay(){
  var p=sys&&sys.pay; if(!p)return "";
  var h='<section class="card" id="odemeler"><div class="hd"><h2>Ödemeler</h2><span class="small muted">'+(p.bekleyen.length?p.bekleyen.length+' bekleyen':'Bekleyen yok')+'</span></div><div class="list">';
  p.bekleyen.forEach(function(x){
    h+='<div class="item payitem"><div class="who"><b>'+esc(x.grup)+'</b><span>'+esc(x.kisi)+' · '+esc(x.paket)+' ('+x.gun+' gün) · '+binlik(x.cash)+' cash · '+fdtm(x.at)+(x.kilitli?' · '+pill("Kilitli","bad"):'')+'</span>'+
      '<span class="paykod"><code>'+esc(x.kod)+'</code><button class="chip" data-act="pay-kopya" data-k="'+esc(x.kod)+'">Kopyala</button></span></div>'+
      '<div class="row"><button class="btn pri" data-act="pay-ok" data-id="'+x.id+'" data-n="'+esc(x.grup)+'" data-g="'+x.gun+'">Onayla</button><button class="btn" data-act="pay-red" data-id="'+x.id+'" data-n="'+esc(x.grup)+'">Reddet</button></div></div>';
  });
  if(!p.bekleyen.length)h+='<div class="empty">Bekleyen ödeme yok. Müşteri kod gönderince burada görünür, telefonuna bildirim gelir.</div>';
  h+='</div>';
  if(p.son.length)h+='<div class="list paylog">'+p.son.slice(0,5).map(function(x){
    return '<div class="item"><div class="who"><b>'+esc(x.grup)+'</b><span>'+esc(x.paket)+' · '+binlik(x.cash)+' cash · kod '+esc(x.kod)+' · '+fdtm(x.karar_at)+(x.status==="red"&&x.neden?' · '+esc(x.neden):'')+'</span></div>'+pill(x.status==="onay"?"Onaylandı":"Reddedildi",x.status==="onay"?"good":"bad")+'</div>';}).join("")+'</div>';
  h+='<div class="ft"><b>Paketler:</b> '+(p.paketler.length?p.paketler.map(function(k){return esc(k.ad)+' = '+k.gun+' gün, '+binlik(k.cash)+' cash';}).join(" · "):'henüz yok, ödeme kapalı')+' <button class="chip" data-act="pay-paket">Paketleri düzenle</button></div></section>';
  return h;
}
function payDecide(id,name,gun,okay){
  if(okay)askForm(name+": ödemeyi onayla",'<p class="full">Kodu kullandıysan onayla. Gruba <b>'+esc(String(gun))+' gün</b> eklenir, müşteriye bildirim gider.</p>',"Onayla",function(){
    return api("farm_admin_payment_decide",{p_id:Number(id),p_ok:true}).then(function(){toast("Süre uzatıldı");return loadSys();});});
  else askForm(name+": kodu reddet",'<label class="full">Neden (müşteri görür)<input name="neden" id="pay-neden" maxlength="120" value="Kod geçersiz"></label>',"Reddet",function(f){
    return api("farm_admin_payment_decide",{p_id:Number(id),p_ok:false,p_neden:String(f.get("neden")||"")}).then(function(){toast("Reddedildi");return loadSys();});});
}
function payPaketForm(){
  var p=(sys&&sys.pay&&sys.pay.paketler)||[], rows="";
  for(var i=0;i<3;i++){var k=p[i]||{};
    rows+='<div class="full pkrow"><label>Paket '+(i+1)+' adı<input name="ad'+i+'" id="pk-ad'+i+'" maxlength="30" value="'+esc(k.ad||"")+'" placeholder="'+["1 ay","3 ay","6 ay"][i]+'"></label>'+
      '<label>Gün<input name="gun'+i+'" id="pk-gun'+i+'" type="number" min="1" max="366" step="1" value="'+(k.gun||"")+'"></label>'+
      '<label>Cash<input name="cash'+i+'" id="pk-cash'+i+'" type="number" min="0" max="9999999" step="1" value="'+(k.cash!=null?k.cash:"")+'"></label></div>';}
  askForm("Paketler",rows+'<label class="full">Müşteriye not (örnek: kodun nereden alınacağı)<input name="not" id="pk-not" maxlength="300" value="'+esc((sys&&sys.pay&&sys.pay.not)||"")+'"></label>'+
    '<p class="full small muted">Adı boş bırakılan paket yok sayılır. Hiç paket yoksa ödeme kapalı olur.</p>',"Kaydet",function(f){
    var out=[];
    for(var i=0;i<3;i++){
      var ad=String(f.get("ad"+i)||"").trim(); if(!ad)continue;
      var g=Number(f.get("gun"+i)), cs=String(f.get("cash"+i)||"").trim(), c=Number(cs);
      if(!(g>=1&&g<=366))throw say("Gün sayısını yaz (1-366).");
      if(cs===""||!(c>=0))throw say("Cash tutarını yaz.");
      out.push({ad:ad,gun:Math.round(g),cash:Math.round(c)});
    }
    return api("farm_admin_packages_set",{p_paketler:out,p_not:String(f.get("not")||"")}).then(function(){toast("Paketler kaydedildi");return loadSys();});
  });
}
function vSistem(){
  if(!sys)return '<section class="card"><div class="empty">Gruplar yükleniyor…</div></section>';
  var h=sysPay()+'<section class="card"><div class="hd"><h2>Gruplar</h2><button class="chip" data-act="g-new">+ Grup aç</button></div><div class="list">';
  if(!sys.groups.length)h+='<div class="empty">Henüz grup yok. "Grup aç" ile ilk grubu kur.</div>';
  sys.groups.forEach(function(g){
    h+='<div class="item"><div class="who"><b>'+esc(g.name)+'</b><span>Yönetici: '+esc((g.admins||[]).join(", ")||"-")+' · '+g.members+' üye'+(g.pending?' · '+g.pending+' bekleyen':'')+' · Kod '+esc(g.join_code)+'</span><span>'+pill(g.locked?"Kilitli":"Açık",g.locked?"bad":"good")+' '+esc(untilText(g))+'</span></div>'+
      '<div class="row"><button class="btn" data-act="g-open" data-id="'+g.id+'">Aç</button><button class="btn" data-act="g-time" data-id="'+g.id+'" data-n="'+esc(g.name)+'">Süre</button></div></div>';
  });
  h+='</div><div class="ft">Grup açtığın kişi o grubun yöneticisi olur, kendi üyelerini kendisi onaylar ve sadece kendi grubunu görür. Süre dolunca grup kilitlenir.</div></section>';
  h+='<section class="card"><div class="hd"><h2>Kayıtlı kullanıcılar</h2><span class="small muted">'+sys.users.length+' kişi</span></div><div class="list">'+
    sys.users.map(function(u){return '<div class="item"><div class="who"><b>'+esc(u.username)+'</b><span>'+esc(u.email||"")+' · '+fdt(u.at)+' · '+u.groups+' grup</span></div><div class="row"><button class="btn" data-act="u-pw" data-n="'+esc(u.username)+'">Şifre ver</button></div></div>';}).join("")+'</div></section>';
  return h;
}

/* ---------- anlık ekran (gözcünün kurulu olduğu sanalın o anki resmi) ---------- */
var ek={topic:"",msgs:[],seen:{},lastId:"",timer:null,fastUntil:0,waitFrom:0,waitT:null,text:"",kind:"",cool:0,on:false};
function ekTopic(){var t=(cur&&cur.screen)||(state&&state.group&&state.group.screenTopic)||"";return /^[A-Za-z0-9_-]{8,64}$/.test(t)?t:"";}
function ekIsShot(m){return m.attachment&&(/image/.test(m.attachment.type||"")||/\.jpe?g$/i.test(m.attachment.name||""));}
function ekIsReply(m){return ekIsShot(m)||(m.title||"").trim()==="Ekran yok";}
function vEkran(){
  if(!ekTopic())return '<section class="card"><div class="hd"><h2>Anlık ekran</h2></div><div class="empty">Anlık ekran bu grupta henüz kurulmadı.'+(canEdit?' Gözcünün alıcısı uygulamaya bağlanınca kendiliğinden açılır.':'')+'</div></section>';
  return '<section class="card"><div class="hd"><h2>Anlık ekran</h2><span class="small muted" id="ek-time"></span></div><div class="body"><button class="btn pri wide" id="ek-btn" data-act="ek-ask">Ekranı göster</button><p class="small" id="ek-state" role="status" aria-live="polite"></p><div class="shot" id="ek-shot"></div></div>'+
    '<div class="ft"><b>Not:</b> Canlı görüntü değildir. Amaç partinin nerede olduğunu ve karakterlerin ne yaptığını görmektir. Dokununca o anki resim 10 ile 30 saniye içinde gelir.</div></section>';
}
function ekPaint(){
  var box=$("ek-shot"); if(!box)return;
  var st=$("ek-state"); st.textContent=ek.text; st.className="small"+(ek.kind==="bad"?" neg":"");
  $("ek-btn").disabled=Date.now()<ek.cool;
  var m=null,i; for(i=0;i<ek.msgs.length;i++){if(ekIsReply(ek.msgs[i])){m=ek.msgs[i];break;}}
  box.textContent="";
  function note(t){var e=document.createElement("div");e.className="muted small";e.textContent=t;box.appendChild(e);}
  if(!m){$("ek-time").textContent="";note('Henüz resim yok. "Ekranı göster"e dokun.');return;}
  var d=new Date(m.time*1000), ago=Math.max(0,Math.round(Date.now()/1000-m.time));
  $("ek-time").textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+" · "+(ago<60?ago+" sn önce":ago<3600?Math.round(ago/60)+" dk önce":Math.round(ago/3600)+" saat önce");
  if(!ekIsShot(m)){note(m.message||"Şu an resim gelmiyor.");return;}
  if(m.attachment.expires&&m.attachment.expires*1000<Date.now()){note('Bu resmin süresi doldu. Yenisi için "Ekranı göster"e dokun.');return;}
  var url=String(m.attachment.url||"");
  if(url.indexOf("https://")!==0){note("Resim açılamadı.");return;}
  var a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";
  var img=document.createElement("img");img.alt="Oyun ekranı";img.src=url;a.appendChild(img);box.appendChild(a);
  note(((m.title||"Ekran").trim())+(m.message?" · "+m.message:""));
}
function ekPoll(){
  var t=ek.topic;
  return fetch(NTFY+t+"/json?poll=1&since="+encodeURIComponent(ek.lastId||"3h"),{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("http");return r.text();}).then(function(txt){
    if(t!==ek.topic)return;
    var yeni=[];
    txt.split("\n").forEach(function(line){
      line=line.trim(); if(!line)return;
      var m; try{m=JSON.parse(line);}catch(e){return;}
      if(!m||m.event!=="message"||ek.seen[m.id])return;
      ek.seen[m.id]=true; yeni.push(m);
    });
    if(!yeni.length)return;
    yeni.sort(function(a,b){return a.time-b.time;});
    ek.lastId=yeni[yeni.length-1].id;
    ek.msgs=yeni.slice().reverse().concat(ek.msgs).slice(0,60);
    if(ek.waitFrom&&yeni.some(function(m){return ekIsReply(m)&&m.time>=ek.waitFrom-5;})){ek.waitFrom=0;clearTimeout(ek.waitT);ek.fastUntil=0;ek.text="Resim geldi.";ek.kind="";}
    ekPaint();
  }).catch(function(){});
}
function ekLoop(ms){
  clearTimeout(ek.timer);
  ek.timer=setTimeout(function(){
    if(!ek.on)return;
    if(document.hidden){ekLoop(20000);return;}
    ekPoll().then(function(){if(ek.on)ekLoop(Date.now()<ek.fastUntil?3000:20000);});
  },ms);
}
function ekStart(){
  var t=ekTopic(); if(!t){ekStop();return;}
  if(t!==ek.topic){ek.topic=t;ek.msgs=[];ek.seen={};ek.lastId="";ek.text="";}
  if(ek.on)return;
  ek.on=true;ekLoop(50);
}
function ekStop(){ek.on=false;clearTimeout(ek.timer);}
function ekAsk(){
  if(!ek.topic||Date.now()<ek.cool)return;
  ek.cool=Date.now()+15000; ek.text="İstek gönderiliyor…"; ek.kind=""; ekPaint();
  /* (v252) ntfy.sh internet sayfalarından gönderimi engelliyor: istek uygulamanın sunucusu üzerinden gider */
  rpc("farm_ntfy_send",{p_topic:ek.topic,p_body:"ekran-iste"}).then(function(j){
    if(!j||!j.ok){var er=new Error("ntfy");er.code=(j&&j.status===429)?"too_many":"http";throw er;}
    ek.waitFrom=Math.floor(Date.now()/1000); ek.text="İstek gitti. Resim bekleniyor…"; ek.fastUntil=Date.now()+45000; ekLoop(2500);
    clearTimeout(ek.waitT);
    ek.waitT=setTimeout(function(){if(ek.waitFrom){ek.waitFrom=0;ek.text="Cevap gelmedi. Bilgisayar kapalı olabilir. Biraz sonra tekrar dene.";ek.kind="bad";ekPaint();}},45000);
    ekPaint();
  }).catch(function(e){ek.text=(e&&e.code==="net")?"Gönderilemedi. İnternet bağlantısını kontrol et.":(e&&e.code==="too_many")?"Çok sık istendi. Bir dakika sonra tekrar dene.":"Gönderilemedi. Biraz sonra tekrar dene.";ek.kind="bad";ek.cool=0;ekPaint();});
  setTimeout(ekPaint,15200);
}

/* ---------- pencereler ---------- */
function askForm(title,body,label,handler){
  if(!dlg){dlg=document.createElement("dialog");document.body.appendChild(dlg);}
  dlg.innerHTML='<form method="dialog" novalidate><h2>'+esc(title)+'</h2><div class="fields">'+body+'</div><p class="err" role="alert"></p><div class="actions"><div class="r"><button type="button" class="btn" id="f-cancel">Vazgeç</button><button type="submit" class="btn pri" id="f-ok">'+esc(label)+'</button></div></div></form>';
  var f=dlg.querySelector("form"), err=f.querySelector(".err"), btn=f.querySelector("#f-ok");
  f.addEventListener("submit",function(ev){
    ev.preventDefault(); err.textContent=""; btn.disabled=true;
    Promise.resolve().then(function(){return handler(new FormData(f));}).then(function(){dlg.close();},function(e){
      btn.disabled=false;
      if(e&&e.code==="auth"){dlg.close();fail(e);}else err.textContent=(e&&e.text)||msg(e);
    });
  });
  dlg.querySelector("#f-cancel").onclick=function(){dlg.close();};
  dlg.showModal();
}
function say(t){var e=new Error(t);e.text=t;return e;}
function pwField(label,name,id){return '<label class="full">'+label+'<input name="'+name+'" id="'+id+'" type="password" autocomplete="new-password" maxlength="72"></label>';}
function pwSelfForm(){
  askForm("Şifre değiştir",
    '<label class="full">Şimdiki şifre<input name="old" id="pw-old" type="password" autocomplete="current-password" maxlength="72"></label>'+pwField("Yeni şifre","p","pw-new")+pwField("Yeni şifre (tekrar)","p2","pw-new2"),
    "Değiştir",function(f){
      if(f.get("p")!==f.get("p2"))throw say("İki yeni şifre aynı değil.");
      return api("farm_password",{p_old:String(f.get("old")||""),p_new:String(f.get("p")||"")}).then(function(){toast("Şifren değişti");});
    });
}
function pwGiveForm(name,call){
  askForm(name+" için yeni şifre",
    '<label class="full">Yeni şifre (en az 6 harf)<input name="p" id="pw-give" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="72"></label><p class="full small muted">Şifreyi kişiye kendin iletirsin. Girdikten sonra Hesap sayfasından değiştirebilir.</p>',
    "Şifreyi ver",function(f){return call(String(f.get("p")||"")).then(function(){toast("Yeni şifre verildi");});});
}
function groupNewForm(){
  askForm("Grup aç",
    '<label class="full">Grup adı<input name="name" id="gn-name" maxlength="40"></label>'+
    '<label class="full">Yöneticinin kullanıcı adı<input name="admin" id="gn-admin" list="gn-users" autocapitalize="none" autocomplete="off" value="'+esc(sess.me.user.username)+'"><datalist id="gn-users">'+((sys&&sys.users)||[]).map(function(u){return '<option value="'+esc(u.username)+'">';}).join("")+'</datalist></label>'+
    '<label class="full">Süre (gün). Boş bırakırsan süresiz olur<input name="days" id="gn-days" type="number" min="1" max="3650" step="1"></label>'+
    '<p class="full small muted">Yönetici olacak kişi önce uygulamaya kayıt olmuş olmalı.</p>',
    "Grubu aç",function(f){
      var n=String(f.get("name")||"").trim(), d=String(f.get("days")||"").trim();
      if(!n)throw say("Grup adını yaz.");
      return api("farm_admin_group_create",{p_name:n,p_admin:String(f.get("admin")||"").trim(),p_days:d?Number(d):null}).then(function(){toast("Grup açıldı");sys=null;return start();});
    });
}
function groupTimeForm(id,name){
  askForm(name+": süre",
    '<label class="full">Ne yapılsın<select name="mode" id="gt-mode"><option value="add">Süreyi uzat</option><option value="free">Süresiz yap</option><option value="lock">Şimdi kilitle</option></select></label>'+
    '<label class="full">Kaç gün uzatılsın<input name="days" id="gt-days" type="number" min="1" max="3650" step="1" value="30"></label>',
    "Kaydet",function(f){
      var m=f.get("mode"), d=m==="free"?null:m==="lock"?0:Number(f.get("days"))||0;
      if(m==="add"&&d<1)throw say("Gün sayısını yaz.");
      return api("farm_admin_group_extend",{p_group:id,p_days:d}).then(function(){toast("Süre güncellendi");sys=null;if(cur&&cur.id===id)return openGroup(id);render();});
    });
}
function groupForm(){
  var g=state.group;
  openForm("Grup ayarları",
    '<label class="full">Grup adı<input name="name" id="g-name" required maxlength="40" value="'+esc(g.name)+'"></label>'+
    '<label>Server<input name="server" id="g-server" required maxlength="20" value="'+esc(g.server)+'"></label>'+
    '<label>Başlangıç tarihi<input type="date" name="start" id="g-start" required value="'+esc(g.start)+'"></label>'+
    '<label>Yöneticinin adı<input name="mgrName" id="g-mgr" required maxlength="30" value="'+esc(g.mgrName)+'"></label>'+
    '<label>Yöneticinin payı (%)<input type="number" name="share" id="g-share" min="0" max="100" step="1" value="'+esc(Math.round((Number(g.ownerShare)||0)*100))+'"></label>'+
    '<label class="full">Yönetici payının açıklaması<input name="mgrLabel" id="g-label" maxlength="80" value="'+esc(g.mgrLabel)+'"></label>'+
    '<label class="full">Kişiler (virgülle ayır)<input name="people" id="g-people" value="'+esc(state.people.join(", "))+'"></label>'+
    '<label class="full">Anlık ekran konusu (kurulumda verilir)<input name="topic" id="g-topic" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="64" value="'+esc(g.screenTopic||"")+'"></label>',
    function(f){
      g.name=String(f.get("name")).trim()||g.name; g.server=String(f.get("server")).trim()||g.server; g.start=f.get("start")||g.start;
      g.mgrName=String(f.get("mgrName")).trim(); g.mgrLabel=String(f.get("mgrLabel")).trim();
      g.ownerShare=Math.min(100,Math.max(0,Number(f.get("share"))||0))/100;
      var seen={}; state.people=String(f.get("people")||"").split(",").map(function(x){return x.trim();}).filter(function(x){if(!x||seen[x])return false;seen[x]=1;return true;});
      var t=String(f.get("topic")||"").trim(); if(t)g.screenTopic=t; else delete g.screenTopic;
    },null);
}

/* ---------- olaylar ---------- */
function authGo(m){authMode=m;render();setTimeout(function(){var k=$("a-k")||$("a-u");if(k)k.focus();},40);}
function authIn(j){sess.token=j.token;store.set("token",j.token);authMode="login";bekle=null;return start();}
function doAuth(f){
  var fd=new FormData(f), u=String(fd.get("u")||"").trim(), p=String(fd.get("p")||""), k=String(fd.get("k")||"").replace(/\D/g,""), err=f.querySelector(".err"), btn=f.querySelector("[type=submit]"), call;
  function kodEksik(){if(k.length!==6){err.textContent="E-postana gelen 6 haneli kodu yaz.";return true;}return false;}
  if(authMode==="verify"){
    if(!bekle){authGo("register");return;}
    if(kodEksik())return;
    call=rpc("farm_register_verify",{p_email:bekle.e,p_code:k}).then(authIn);
  }else if(authMode==="forgot"){
    if(!u){err.textContent="Kullanıcı adını ya da e-postanı yaz.";return;}
    call=rpc("farm_password_forgot",{p_login:u}).then(function(j){bekle={t:"sifre",u:u,e:j.email||""};authGo("reset");});
  }else if(authMode==="reset"){
    if(!bekle){authGo("forgot");return;}
    if(kodEksik())return;
    if(p.length<6){err.textContent="Yeni şifre en az 6 harf olmalı.";return;}
    if(p!==String(fd.get("p2")||"")){err.textContent="İki şifre aynı değil.";return;}
    call=rpc("farm_password_reset",{p_login:bekle.u,p_code:k,p_new:p}).then(function(j){toast("Şifren değişti");return authIn(j);});
  }else{
    if(!u||!p){err.textContent="Bütün alanları doldur.";return;}
    if(authMode==="register"){
      var e=String(fd.get("e")||"").trim();
      if(!e){err.textContent="E-posta adresini yaz.";return;}
      if(p!==String(fd.get("p2")||"")){err.textContent="İki şifre aynı değil.";return;}
      /* e-posta onayı açıksa önce koda gider ({verify}); kapalıysa hesap hemen açılır ({token}) */
      call=rpc("farm_register_start",{p_username:u,p_email:e,p_password:p}).then(function(j){
        if(j&&j.token)return authIn(j);
        bekle={t:"kayit",u:u,e:(j&&j.email)||e,p:p};authGo("verify");
      });
    }else call=rpc("farm_login",{p_username:u,p_password:p}).then(authIn);
  }
  btn.disabled=true; err.textContent="";
  call.then(null,function(er){
    btn.disabled=false;
    err.textContent=(authMode==="forgot"&&er&&er.code==="not_found")?"Bu kullanıcı adı ya da e-postayla bir hesap yok.":msg(er);
  });
}
/* "Kodu tekrar gönder": aynı bilgilerle yeni kod istenir (15 dakikada en çok 3) */
function kodYeniden(btn){
  if(!bekle)return;
  var call=bekle.t==="sifre"?rpc("farm_password_forgot",{p_login:bekle.u}):rpc("farm_register_start",{p_username:bekle.u,p_email:bekle.e,p_password:bekle.p});
  btn.disabled=true;
  call.then(function(j){btn.disabled=false;if(j&&j.token)return authIn(j);toast("Yeni kod gönderildi");var k=$("a-k");if(k){k.value="";k.focus();}},
    function(er){btn.disabled=false;toast(msg(er));});
}
/* Kurulum programı uygulamayı "#giris=<kod>" ile açar: kod bir kere kullanılır, 15 dakika geçerlidir (şifre kurulumda yazıldı) */
function girisKodu(){
  var m=/^#giris=(g[0-9a-f]{48})$/.exec(location.hash||"");
  if(!m)return Promise.resolve();
  try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}
  return rpc("farm_login_code",{p_code:m[1]}).then(function(j){
    if(sess.token)dropSession();
    sess.token=j.token;store.set("token",j.token);
  },function(e){toast(msg(e));});
}
function doJoin(f){
  var code=String(new FormData(f).get("code")||"").trim(), err=f.querySelector(".err"), btn=f.querySelector("[type=submit]");
  if(!code){err.textContent="Grup kodunu yaz.";return;}
  btn.disabled=true; err.textContent="";
  api("farm_join",{p_code:code}).then(function(j){
    toast(j.status==="approved"?"Zaten bu grubun üyesisin":j.status==="rejected"?"Bu gruba isteğin daha önce kabul edilmedi":"İsteğin yöneticiye gitti");
    return api("farm_me").then(function(m){sess.me=m;render();});
  },function(er){btn.disabled=false;if(er.code==="auth")fail(er);else err.textContent=msg(er);});
}
document.addEventListener("submit",function(ev){
  var f=ev.target.closest("form[data-form]"); if(!f)return;
  ev.preventDefault();
  if(f.dataset.form==="auth")doAuth(f); else if(f.dataset.form==="join")doJoin(f);
});
document.addEventListener("change",function(ev){
  var t=ev.target.closest("select[data-person]"); if(!t||!cur)return;
  memberSet(t.dataset.person,{p_person:t.value},"Kaydedildi");
});
/* ---------- Slotlar: hangi slotta kim var, ne zaman bakıldı, KS kaydı (Mehmet 03.12) ----------
   Konu konu (Evil Wizard, ileride AOC ya da başka mob): state.slotTopics {id,name,camps,note}.
   state.slots: her satır bir bakış {id,topic,date,srv,camp,clans,count,cls,power,flag,hile,names,note,imgs:[resim id]}.
     Aynı slota yeni gün bakılınca yeni satır açılır, eskisi geçmişte kalır.
   state.ks: KS olayları {id,topic,date,time,srv,camp,kind:"biz"|"onlar",who,count,power,result,note}.
   Resimler belgede durmaz, ayrı tabloda (farm_image_put / farm_image_get); belgede sadece numarası. */
var slotView="", slotTopic=0, imgCache={};
var SL_POWER={guclu:["Güçlü","bad"],orta:["Orta","warn"],zayif:["Zayıf","good"],bos:["Boş","good"]};
var SL_FLAG={hedef:["Hedef slot","good"],tekrar:["Tekrar bakılacak","warn"],bakilmadi:["Bakılmadı","none"]};
var KS_KIND={biz:["Biz KS oturduk","warn"],onlar:["Bize KS geldi","bad"]};
var KS_POWER={guclu:"Bizden güçlü",denk:"Bizimle denk",zayif:"Bizden zayıf"};
var KS_RESULT=["Biz kaldık","Biz çekildik","Onlar çekildi","Paylaştık","Devam ediyor"];
function slTopics(){
  var t=(state.slotTopics||[]).filter(function(x){return x&&x.id;});
  if(!t.length)t=[{id:1,name:"Slotlar",camps:2,note:""}];
  return t;
}
function slCur(){var t=slTopics();for(var i=0;i<t.length;i++){if(t[i].id===slotTopic)return t[i];}slotTopic=t[0].id;return t[0];}
function slOf(o){return (+o.topic||1)===slCur().id;}
function slKey(o){return (+o.srv)+"-"+(+o.camp);}
function slName(o){return "C"+o.srv+" · Camp "+o.camp;}
function slSort(a,b){return (+a.srv)-(+b.srv)||(+a.camp)-(+b.camp);}
function slRows(){return state.slots.filter(slOf);}
function slLatest(){
  var m={};
  slRows().forEach(function(o){var k=slKey(o),p=m[k];if(!p||o.date>p.date||(o.date===p.date&&(o.id||0)>(p.id||0)))m[k]=o;});
  return m;
}
function slServers(){var n=10;slRows().concat(state.ks.filter(slOf)).forEach(function(o){if(+o.srv>n)n=+o.srv;});var a=[];for(var i=1;i<=n;i++)a.push(i);return a;}
function slCamps(){var n=Math.max(1,Math.min(6,+slCur().camps||2)),a=[];for(var i=1;i<=n;i++)a.push(i);return a;}
function slClans(o){return String(o.clans||"").split(/\s*(?:,|\+|\/|\bve\b)\s*/i).map(function(x){return x.trim();}).filter(function(x){return x&&!/^clans[ıi]z$/i.test(x);});}
function slPills(o){
  var p=[];
  if(o.flag&&SL_FLAG[o.flag])p.push(pill(SL_FLAG[o.flag][0],SL_FLAG[o.flag][1]));
  if(o.power&&SL_POWER[o.power])p.push(pill(SL_POWER[o.power][0],SL_POWER[o.power][1]));
  if(o.hile)p.push(pill("Hile şüphesi","bad"));
  return p.join(" ");
}
function slLine(o){
  return [o.clans?esc(o.clans):"",o.count?nf0.format(o.count)+" kişi":"",o.cls?esc(o.cls):""].filter(Boolean).join(" · ")||(o.power==="bos"?"Boş, kimse yok":'<span class="muted">Bilgi yazılmadı</span>');
}
function slImgBtn(o){var n=(o.imgs||[]).length;return n?'<button type="button" class="chip slimg" data-act="slot-img" data-id="'+o.id+'">Ekran resmi'+(n>1?' ('+n+')':'')+'</button>':'';}
function slRow(o,older,ksN){
  var h='<div class="sl'+(o.flag==="hedef"?' hedef':'')+(canEdit?' click" data-act="edit-slot" data-id="'+o.id+'"':'"')+'>'+
    '<div class="slh"><b>'+slName(o)+'</b>'+slPills(o)+'<span class="small muted sld">'+fs(o.date)+' bakıldı</span></div>'+
    '<div class="sll">'+slLine(o)+'</div>';
  if(o.note)h+='<div class="small">'+esc(o.note)+'</div>';
  if(o.hile)h+='<div class="small slbad">Hile şüphesi: '+esc(o.hile)+'</div>';
  if(o.names)h+='<div class="small muted">İsimler: '+esc(o.names)+'</div>';
  var ex=[slImgBtn(o),ksN?'<a href="#slotlar" data-act="slot-ks" class="sllink small">KS kaydı: '+ksN+'</a>':''].filter(Boolean).join("");
  if(ex)h+='<div class="slx">'+ex+'</div>';
  if(older&&older.length)h+='<div class="small muted">Önceki bakış: '+older.slice(0,3).map(function(x){return fs(x.date)+' '+slLine(x);}).join(" · ")+'</div>';
  return h+'</div>';
}
function vSlot(){
  var T=slTopics(), tp=slCur(), latest=slLatest(), dates={}, srvs=slServers(), camps=slCamps(), h='';
  slRows().forEach(function(o){if(o.date)dates[o.date]=1;});
  var ds=Object.keys(dates).sort().reverse();
  if(slotView&&!dates[slotView])slotView="";
  var ksBy={};state.ks.filter(slOf).forEach(function(k){var kk=slKey(k);ksBy[kk]=(ksBy[kk]||0)+1;});
  /* konu: Evil Wizard, AOC, başka mob */
  h+='<section class="card"><div class="hd"><h2>Konu</h2>'+(canEdit?'<button class="chip" data-act="topic-new">+ Konu</button>':'')+'</div>'+
    '<div class="chips slchips" role="group" aria-label="Konu">'+T.map(function(t){return '<button class="chip" data-act="topic-pick" data-t="'+t.id+'" aria-pressed="'+(t.id===tp.id)+'">'+esc(t.name)+'</button>';}).join("")+'</div>'+
    '<div class="body sltn">'+(tp.note?'<div class="slnote">'+esc(tp.note)+'</div>':'<span class="small muted">Bu konu için not yok.</span>')+
    (canEdit?'<div class="row"><button class="btn" data-act="topic-edit">Notları ve konuyu düzenle</button></div>':'')+'</div></section>';
  /* hedef slot */
  var hedef=Object.keys(latest).map(function(k){return latest[k];}).filter(function(o){return o.flag==="hedef";}).sort(slSort);
  if(hedef.length)h+='<section class="card slhedef"><div class="hd"><h2>Hedef slot</h2></div><div class="body">'+hedef.map(function(o){
    return '<div class="fact"><span class="big">'+slName(o)+'</span><span class="eq">'+slLine(o)+(o.note?'<br>'+esc(o.note):'')+'</span></div>';}).join("")+'</div></section>';
  /* slot listesi */
  h+='<section class="card"><div class="hd"><h2>'+esc(tp.name)+' slotları</h2><span class="small muted">Carnac 1-'+srvs.length+'</span></div>';
  if(ds.length)h+='<div class="chips slchips" role="group" aria-label="Hangi gün"><button class="chip" data-act="slot-view" data-v="" aria-pressed="'+!slotView+'">Son durum</button>'+
    ds.map(function(d){return '<button class="chip" data-act="slot-view" data-v="'+d+'" aria-pressed="'+(slotView===d)+'">'+fs(d)+' bakışı</button>';}).join("")+'</div>';
  if(!slRows().length)h+='<div class="empty">Bu konuda henüz slot bakışı yok.'+(canEdit?' "+ Slot bakışı" ile ekle.':'')+'</div>';
  else srvs.forEach(function(n){
    var rows=[];
    camps.forEach(function(c){
      var k=n+"-"+c,o;
      if(slotView){o=slRows().filter(function(x){return slKey(x)===k&&x.date===slotView;}).sort(function(a,b){return (b.id||0)-(a.id||0);})[0];}
      else o=latest[k];
      if(o){
        var older=slotView?[]:slRows().filter(function(x){return slKey(x)===k&&x!==o;}).sort(byDateDesc);
        rows.push(slRow(o,older,slotView?0:ksBy[k]));
      }else rows.push('<div class="sl empty1"><div class="slh"><b>C'+n+' · Camp '+c+'</b>'+pill(slotView?"O gün bakılmadı":"Bakılmadı","none")+'</div></div>');
    });
    var sm=camps.map(function(c){var o=slotView?null:latest[n+"-"+c];return o?(o.flag==="hedef"?"Hedef":o.power==="bos"?"Boş":(o.count?o.count+" kişi":"")):"";}).filter(Boolean).join(" · ");
    h+='<details class="grp" open><summary><b>C'+n+'</b><span class="small muted">Carnac '+n+'</span>'+(sm?'<span class="sum">'+esc(sm)+'</span>':'')+'</summary><div class="sls">'+rows.join("")+'</div></details>';
  });
  h+='<div class="ft">Her satır bir bakıştır: o gün o camp\'te kim vardı. Aynı yere başka gün tekrar bakılınca yeni bakış eklenir, eskisi "Önceki bakış" olarak kalır. Üstteki tarih düğmeleri o günkü bakışı gösterir. "Ekran resmi" o bakışta çekilen oyun ekranını açar.</div></section>';
  /* hile şüphesi */
  var hile=Object.keys(latest).map(function(k){return latest[k];}).filter(function(o){return o.hile;}).sort(slSort);
  if(hile.length)h+='<section class="card"><div class="hd"><h2>Hile şüphesi</h2><span class="small muted">KOXP, TBL vb.</span></div><div class="list">'+hile.map(function(o){
    return '<div class="item"><div class="who"><b>'+slName(o)+'</b><span>'+esc(o.hile)+'</span></div></div>';}).join("")+'</div><div class="ft">Kesin değil, gördüğümüze göre yazılır.</div></section>';
  /* clanlar: son bakışa göre nerede görüldüler */
  var cl={};
  Object.keys(latest).forEach(function(k){var o=latest[k];slClans(o).forEach(function(c){var key=c.toLocaleUpperCase("tr");if(!cl[key])cl[key]={n:c,at:[]};cl[key].at.push(o);});});
  var ck=Object.keys(cl).sort(function(a,b){return cl[b].at.length-cl[a].at.length||a.localeCompare(b,"tr");});
  if(ck.length)h+='<section class="card"><div class="hd"><h2>Clanlar</h2><span class="small muted">Son bakışa göre nerede</span></div><div class="cls">'+ck.map(function(k){
    var c=cl[k];return '<div class="clr"><b>'+esc(c.n)+'</b><span>'+c.at.sort(slSort).map(function(o){return "C"+o.srv+" Camp "+o.camp;}).join(", ")+'</span></div>';}).join("")+'</div></section>';
  /* KS kaydı */
  var ks=state.ks.filter(slOf).sort(function(a,b){var x=(a.date||"")+(a.time||""),y=(b.date||"")+(b.time||"");return x<y?1:x>y?-1:(b.id||0)-(a.id||0);});
  h+='<section class="card" id="ks-kaydi"><div class="hd"><h2>KS kaydı</h2><span class="small muted">'+(ks.length?ks.length+' kayıt':'')+'</span></div>';
  if(!ks.length)h+='<div class="empty">Henüz KS kaydı yok. Bir slota KS oturunca ya da bize KS gelince buraya yazılır; böylece kimin ne kadar güçlü olduğu belli olur.</div>';
  else h+='<div class="sls">'+ks.map(function(k){
    var kd=KS_KIND[k.kind]||["KS","none"];
    return '<div class="sl'+(canEdit?' click" data-act="edit-ks" data-id="'+k.id+'"':'"')+'><div class="slh"><b>'+slName(k)+'</b>'+pill(kd[0],kd[1])+'<span class="small muted sld">'+fs(k.date)+(k.time?' '+esc(k.time):'')+'</span></div>'+
      '<div class="sll">'+([k.who?esc(k.who):"",k.count?nf0.format(k.count)+" kişi":"",k.power&&KS_POWER[k.power]?KS_POWER[k.power]:""].filter(Boolean).join(" · ")||'<span class="muted">Kim olduğu yazılmadı</span>')+'</div>'+
      (k.result?'<div class="small">Sonuç: <b>'+esc(k.result)+'</b></div>':'')+(k.note?'<div class="small muted">'+esc(k.note)+'</div>':'')+'</div>';
  }).join("")+'</div>';
  h+='<div class="ft">"Biz KS oturduk": bizim gidip oturduğumuz slot. "Bize KS geldi": başkası bizim slotumuza geldi. Güçleri ve sonuç yazılır, sonraki seçimde işe yarar.</div></section>';
  return h;
}
function slSrvOpts(v){return slServers().map(function(n){return opt(n,v,"C"+n+" (Carnac "+n+")");}).join("");}
function slCampOpts(v){return slCamps().map(function(c){return opt(c,v,"Camp "+c);}).join("");}
/* Ekran resmi: telefonda küçültülür (en uzun kenar 1600), JPEG olarak yüklenir */
function imgShrink(file){
  return new Promise(function(ok,no){
    var u=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      var w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,1600/Math.max(w,h)),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
      c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      var d=c.toDataURL("image/jpeg",0.82);ok(d.slice(d.indexOf(",")+1));
    };
    im.onerror=function(){URL.revokeObjectURL(u);no(new Error("img"));};
    im.src=u;
  });
}
function imgLoad(id){
  if(imgCache[id])return Promise.resolve(imgCache[id]);
  return api("farm_image_get",{p_group:cur.id,p_id:id}).then(function(j){imgCache[id]="data:"+j.mime+";base64,"+j.b64;return imgCache[id];});
}
function imgShow(o){
  var d=document.createElement("dialog");d.className="imgdlg";document.body.appendChild(d);
  d.innerHTML='<div class="nkbar"><b>'+slName(o)+' · '+fs(o.date)+'</b><button type="button" class="btn" data-act="nk-close">Kapat</button></div><p class="small imghint">Yazıları okumak için resme dokun, büyür; sağa sola kaydır. Tekrar dokununca küçülür.</p><div class="imgs">'+
    (o.imgs||[]).map(function(id,i){return '<div class="imgw" id="iw-'+i+'"><span class="small muted">Resim yükleniyor…</span></div>';}).join("")+'</div>';
  d.addEventListener("close",function(){d.remove();});
  d.showModal();
  (o.imgs||[]).forEach(function(id,i){
    imgLoad(id).then(function(src){var w=d.querySelector("#iw-"+i);if(w){w.innerHTML="";var im=new Image();im.alt=slName(o)+" ekran resmi";im.src=src;im.title="Büyütmek için dokun";im.addEventListener("click",function(){w.classList.toggle("big");});w.appendChild(im);}},
      function(e){var w=d.querySelector("#iw-"+i);if(w)w.innerHTML='<span class="small slbad">Resim açılamadı. '+esc(msg(e))+'</span>';});
  });
}
function slotForm(o){
  var isNew=!o, tp=slCur(); o=o||{topic:tp.id,date:today(),srv:"",camp:1,clans:"",count:"",cls:"",power:"",flag:"",hile:"",names:"",note:"",imgs:[]};
  var imgs=(o.imgs||[]).slice(), busy=0;
  openForm(isNew?"Slot bakışı ekle ("+tp.name+")":"Slot bakışını düzenle",
    (isNew?'<p class="full small muted">Aynı yere başka gün tekrar baktıysan yeni bakış ekle; eskisi geçmişte kalır. Server ve camp seçince son bakıştaki bilgiler gelir, değişeni düzelt.</p>':'')+
    '<label>Tarih<input type="date" name="date" id="sl-date" required value="'+esc(o.date)+'"></label>'+
    '<label>Server<select name="srv" id="sl-srv" required>'+(isNew?'<option value="">Seç</option>':'')+slSrvOpts(o.srv)+'</select></label>'+
    '<label>Camp<select name="camp" id="sl-camp">'+slCampOpts(o.camp)+'</select></label>'+
    '<label>Kaç kişi<input type="number" inputmode="numeric" name="count" id="sl-count" min="0" step="1" value="'+esc(o.count||"")+'"></label>'+
    '<label class="full">Clan (birden fazlaysa virgülle)<input name="clans" id="sl-clans" placeholder="BEBEK, Permanent" value="'+esc(o.clans)+'"></label>'+
    '<label class="full">Sınıflar<input name="cls" id="sl-cls" placeholder="7 ICE mage, 1 priest" value="'+esc(o.cls)+'"></label>'+
    '<label>Güç<select name="power" id="sl-power">'+opt("",o.power,"Yazılmadı")+opt("guclu",o.power,"Güçlü")+opt("orta",o.power,"Orta")+opt("zayif",o.power,"Zayıf")+opt("bos",o.power,"Boş")+'</select></label>'+
    '<label>İşaret<select name="flag" id="sl-flag">'+opt("",o.flag,"Yok")+opt("hedef",o.flag,"Hedef slot")+opt("tekrar",o.flag,"Tekrar bakılacak")+opt("bakilmadi",o.flag,"Bakılmadı")+'</select></label>'+
    '<label class="full">Hile şüphesi (KOXP, TBL)<input name="hile" id="sl-hile" placeholder="Boş bırakılırsa yok" value="'+esc(o.hile)+'"></label>'+
    '<label class="full">İsimler<input name="names" id="sl-names" value="'+esc(o.names)+'"></label>'+
    '<label class="full">Açıklama<input name="note" id="sl-note" value="'+esc(o.note)+'"></label>'+
    '<div class="full slimgs"><span class="lab">Ekran resimleri</span><div class="chips" id="sl-imgs"></div>'+
    '<label class="btn slup">Resim ekle<input type="file" accept="image/*" multiple id="sl-file" hidden></label><span class="small muted" id="sl-imgst" role="status" aria-live="polite"></span></div>',
    function(f){
      var n={id:isNew?nextId(state.slots):o.id,topic:+o.topic||tp.id,date:f.get("date"),srv:+f.get("srv")||1,camp:+f.get("camp")||1,clans:f.get("clans").trim(),count:Math.max(0,Math.round(Number(f.get("count"))||0)),
        cls:f.get("cls").trim(),power:f.get("power"),flag:f.get("flag"),hile:f.get("hile").trim(),names:f.get("names").trim(),note:f.get("note").trim(),imgs:imgs.slice()};
      if(n.flag==="hedef")state.slots.forEach(function(x){if(x!==o&&x.flag==="hedef"&&(+x.topic||1)===n.topic&&slKey(x)!==slKey(n))x.flag="";});
      if(isNew)state.slots.push(n);else state.slots[state.slots.indexOf(o)]=n;
    }, isNew?null:function(){state.slots.splice(state.slots.indexOf(o),1);});
  function paint(){
    $("sl-imgs").innerHTML=imgs.map(function(id,i){return '<button type="button" class="chip" data-i="'+i+'" aria-label="Resim '+(i+1)+' kaldır">Resim '+(i+1)+' ✕</button>';}).join("")||'<span class="small muted">Resim yok</span>';
    $("f-save").disabled=busy>0;
  }
  $("sl-imgs").addEventListener("click",function(ev){var b=ev.target.closest("[data-i]");if(!b)return;imgs.splice(+b.dataset.i,1);paint();});
  $("sl-file").addEventListener("change",function(ev){
    var files=[].slice.call(ev.target.files||[]);ev.target.value="";
    files.forEach(function(file){
      busy++;paint();$("sl-imgst").textContent="Resim yükleniyor…";
      imgShrink(file).then(function(b64){return api("farm_image_put",{p_group:cur.id,p_mime:"image/jpeg",p_b64:b64}).then(function(j){imgCache[j.id]="data:image/jpeg;base64,"+b64;imgs.push(j.id);});})
        .then(function(){busy--;paint();$("sl-imgst").textContent=busy?"Resim yükleniyor…":"Resim eklendi. Kaydet'e bas.";},
              function(e){busy--;paint();$("sl-imgst").textContent="Resim yüklenemedi. "+(e&&e.code?msg(e):"Başka resim dene.");});
    });
  });
  paint();
  if(isNew){
    /* server/camp seçilince o slotun son bakışı gelir; elle değiştirilen kutuya dokunulmaz */
    var auto={};
    var fill=function(){
      var k=$("sl-srv").value+"-"+$("sl-camp").value,p=slLatest()[k]||{};
      [["clans","sl-clans"],["count","sl-count"],["cls","sl-cls"],["power","sl-power"],["hile","sl-hile"],["names","sl-names"]].forEach(function(a){
        var el=$(a[1]);if(!el)return;
        if(el.value===""||el.value===auto[a[0]]){var v=p[a[0]];el.value=(v==null||v===0)?"":String(v);auto[a[0]]=el.value;}
      });
      /* hedef işareti yeni bakışa geçer; "tekrar bakılacak/bakılmadı" yeni bakışla düşer */
      var fl=$("sl-flag");if(fl&&(fl.value===""||fl.value===auto.flag)){fl.value=p.flag==="hedef"?"hedef":"";auto.flag=fl.value;}
    };
    $("sl-srv").addEventListener("change",fill);$("sl-camp").addEventListener("change",fill);
  }
}
function ksForm(k){
  var isNew=!k, tp=slCur(), last=slLatest(), hd=Object.keys(last).map(function(x){return last[x];}).filter(function(x){return x.flag==="hedef";})[0];
  k=k||{topic:tp.id,date:today(),time:"",srv:hd?hd.srv:"",camp:hd?hd.camp:1,kind:"biz",who:"",count:"",power:"",result:"",note:""};
  openForm(isNew?"KS kaydı ekle ("+tp.name+")":"KS kaydını düzenle",
    '<label>Tarih<input type="date" name="date" id="ks-date" required value="'+esc(k.date)+'"></label>'+
    '<label>Saat<input type="time" name="time" id="ks-time" value="'+esc(k.time)+'"></label>'+
    '<label>Server<select name="srv" id="ks-srv" required>'+(k.srv?'':'<option value="">Seç</option>')+slSrvOpts(k.srv)+'</select></label>'+
    '<label>Camp<select name="camp" id="ks-camp">'+slCampOpts(k.camp)+'</select></label>'+
    '<label class="full">Ne oldu<select name="kind" id="ks-kind">'+opt("biz",k.kind,KS_KIND.biz[0])+opt("onlar",k.kind,KS_KIND.onlar[0])+'</select></label>'+
    '<label class="full">Kim (clan ya da isim)<input name="who" id="ks-who" value="'+esc(k.who)+'"></label>'+
    '<label>Kaç kişi<input type="number" inputmode="numeric" name="count" id="ks-count" min="0" step="1" value="'+esc(k.count||"")+'"></label>'+
    '<label>Güçleri<select name="power" id="ks-power">'+opt("",k.power,"Yazılmadı")+opt("guclu",k.power,KS_POWER.guclu)+opt("denk",k.power,KS_POWER.denk)+opt("zayif",k.power,KS_POWER.zayif)+'</select></label>'+
    '<label class="full">Sonuç<select name="result" id="ks-result">'+opt("",k.result,"Yazılmadı")+KS_RESULT.map(function(r){return opt(r,k.result);}).join("")+'</select></label>'+
    '<label class="full">Açıklama<input name="note" id="ks-note" value="'+esc(k.note)+'"></label>',
    function(f){
      var n={id:isNew?nextId(state.ks):k.id,topic:+k.topic||tp.id,date:f.get("date"),time:f.get("time")||"",srv:+f.get("srv")||1,camp:+f.get("camp")||1,kind:f.get("kind"),who:f.get("who").trim(),
        count:Math.max(0,Math.round(Number(f.get("count"))||0)),power:f.get("power"),result:f.get("result"),note:f.get("note").trim()};
      if(isNew)state.ks.push(n);else state.ks[state.ks.indexOf(k)]=n;
    }, isNew?null:function(){state.ks.splice(state.ks.indexOf(k),1);});
}
function topicForm(t){
  var isNew=!t, real=(state.slotTopics||[]).filter(function(x){return x&&x.id;});
  if(!isNew&&!real.length){state.slotTopics=[t={id:t.id,name:t.name,camps:t.camps,note:t.note||""}];}
  t=t||{name:"",camps:2,note:""};
  var used=!isNew&&(state.slots.some(function(x){return (+x.topic||1)===t.id;})||state.ks.some(function(x){return (+x.topic||1)===t.id;}));
  openForm(isNew?"Yeni konu":"Konuyu düzenle",
    (isNew?'<p class="full small muted">Her konunun kendi slot listesi, notları ve KS kaydı olur. Örnek: Evil Wizard, AOC, başka bir mob.</p>':'')+
    '<label class="full">Konu adı<input name="name" id="tp-name" required maxlength="40" placeholder="AOC" value="'+esc(t.name)+'"></label>'+
    '<label>Her serverda kaç camp/yer<select name="camps" id="tp-camps">'+[1,2,3,4,5,6].map(function(n){return opt(n,t.camps||2);}).join("")+'</select></label>'+
    '<label class="full">Notlar<textarea name="note" id="tp-note" rows="6" placeholder="Bu konuyla ilgili notlar: nereye oturulur, ne zaman boş olur, dikkat edilecekler">'+esc(t.note||"")+'</textarea></label>',
    function(f){
      var n={id:isNew?nextId(state.slotTopics||[]):t.id,name:f.get("name").trim()||"Konu",camps:+f.get("camps")||2,note:f.get("note").trim()};
      if(!Array.isArray(state.slotTopics))state.slotTopics=[];
      if(isNew){state.slotTopics.push(n);slotTopic=n.id;slotView="";}
      else state.slotTopics[state.slotTopics.indexOf(t)]=n;
    }, (isNew||used||real.length<2)?null:function(){state.slotTopics.splice(state.slotTopics.indexOf(t),1);slotTopic=0;});
}

document.addEventListener("click",function(ev){
  var t=ev.target.closest("[data-act]"); if(!t)return;
  var a=t.dataset.act, d=t.dataset;
  if(a==="auth-mode"){if(d.m==="login"||d.m==="register")bekle=null;authGo(d.m);return;}
  if(a==="kod-yeniden"){kodYeniden(t);return;}
  if(a==="pay"){payOpen();return;}
  if(a==="pay-ok"){payDecide(d.id,d.n,d.g,true);return;}
  if(a==="pay-red"){payDecide(d.id,d.n,0,false);return;}
  if(a==="pay-paket"){payPaketForm();return;}
  if(a==="pay-kopya"){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(d.k).then(function(){toast("Kod kopyalandı");},function(){toast("Kopyalanamadı, elle seç");});else toast("Kopyalanamadı, elle seç");return;}
  if(a==="ia-gizle"){store.set("ia."+cur.id,"1");render();return;}
  if(a==="ia-goster"){store.set("ia."+cur.id,"");location.hash="#ozet";render();return;}
  if(a==="ia-item"){store.set("ia3."+cur.id,"1");location.hash="#gozcu";return;}
  if(a==="nk"){nkOpen();return;}
  if(a==="nk-close"){var nd=t.closest("dialog");if(nd)nd.close();return;}
  if(a==="logout"){doLogout();return;}
  if(a==="logout-ask"){
    if(d.sure){doLogout();return;}
    d.sure="1";t.textContent="Emin misin?";t.classList.add("sure");
    setTimeout(function(){if(t.isConnected){delete t.dataset.sure;t.textContent="Çıkış";t.classList.remove("sure");}},4000);
    return;
  }
  if(a==="reload"){start().then(function(){toast("Yenilendi");});return;}
  if(!sess.me)return;
  if(a==="pw"){pwSelfForm();return;}
  if(a==="install"){if(installEvt){installEvt.prompt();installEvt=null;render();}return;}
  if(a==="g-open"){location.hash="#ozet";openGroup(d.id).catch(fail);window.scrollTo(0,0);return;}
  if(a==="g-new"){groupNewForm();return;}
  if(a==="g-time"){groupTimeForm(d.id,d.n);return;}
  if(a==="u-pw"){pwGiveForm(d.n,function(p){return api("farm_admin_password",{p_username:d.n,p_new:p});});return;}
  if(!cur||!state)return;
  if(a==="filter"){dropFilter=d.f;render();return;}
  if(a==="slot-view"){slotView=d.v||"";render();return;}
  if(a==="topic-pick"){slotTopic=+d.t||0;slotView="";render();return;}
  if(a==="slot-img"){ev.stopPropagation();var so=state.slots.filter(function(x){return x.id===+d.id;})[0];if(so)imgShow(so);return;}
  if(a==="slot-ks"){ev.preventDefault();var ke=$("ks-kaydi");if(ke)ke.scrollIntoView({behavior:"smooth",block:"start"});return;}
  if(a==="ek-ask"){ekAsk();return;}
  if(a==="save-retry"){save();return;}
  if(a==="panel-link"){if(isAdmin())panelForm();return;}
  if(a==="al-ack"){
    t.disabled=true;
    api("farm_alert_ack",{p_group:cur.id,p_id:+d.id}).then(function(j){uySet(j);uyPaint();toast("Tamam, bildirim susturuldu");},function(e){t.disabled=false;fail(e);});
    return;
  }
  if(a==="push-on"){psEnable(t);return;}
  if(a==="push-test"){
    t.disabled=true;
    api("farm_push_test").then(function(j){toast(j&&j.sent?"Gönderildi, birkaç saniyede gelir":"Gönderilemedi. Çıkış yapıp yeniden gir, bildirimleri tekrar aç.");setTimeout(function(){if(t.isConnected)t.disabled=false;},5000);},
      function(e){t.disabled=false;if(e&&e.code==="too_many")toast("Az önce gönderildi, biraz bekle");else fail(e);});
    return;
  }
  if(a==="al-mute"){
    if(!isAdmin())return;
    t.disabled=true;
    api("farm_alert_mute",{p_group:cur.id,p_mute:d.m==="1"}).then(function(j){uySet(j);uyPaint();toast(uy.muted?"Grup uyarıları sana gelmeyecek":"Grup uyarıları sana da gelecek");},function(e){t.disabled=false;fail(e);});
    return;
  }
  if(a==="copy-code"){
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(cur.join_code).then(function(){toast("Kod kopyalandı");},function(){toast("Kopyalanamadı, kodu elle yaz");});
    else toast("Kopyalanamadı, kodu elle yaz");
    return;
  }
  if(!canEdit)return;
  if(a==="m-approve")memberSet(d.u,{p_status:"approved"},"Onaylandı");
  else if(a==="m-reject"){if(sure(t))memberSet(d.u,{p_status:"rejected"},"Reddedildi");}
  else if(a==="m-remove"){if(sure(t))memberSet(d.u,{p_status:"removed"},"Çıkarıldı");}
  else if(a==="m-role"){if(sure(t))memberSet(d.u,{p_role:d.r},d.r==="admin"?"Yönetici yapıldı":"Üye yapıldı");}
  else if(a==="m-pw")pwGiveForm(d.n,function(p){return api("farm_member_password",{p_group:cur.id,p_user:d.u,p_new:p});});
  else if(a==="group-settings")groupForm();
  else if(a==="feed-toggle"){
    t.disabled=true;
    api("farm_feed_set",{p_group:cur.id,p_enabled:!(cur.feed&&cur.feed.enabled)}).then(function(j){cur.feed=j;cur.feedAt=Date.now();render();toast(j.enabled?"Uygulamaya yazma açıldı":"Uygulamaya yazma durduruldu");},function(e){t.disabled=false;fail(e);});
  }
  else if(a==="feed-key"){
    if(cur.feed&&cur.feed.exists&&!sure(t,"Eski anahtar çalışmaz. Emin misin?"))return;
    api("farm_feed_set",{p_group:cur.id,p_new_key:true}).then(function(j){var k=j.key;delete j.key;cur.feed=j;cur.feedAt=Date.now();render();keyDialog(k);},fail);
  }
  else if(a==="new-char"){if(!state.people.length&&!state.group.mgrName){toast("Önce Hesap sayfasındaki Grup ayarlarından kişileri yaz");return;}charForm({id:nextId(state.chars),nick:"",cls:"",owner:state.people[0]||state.group.mgrName,share:1,role:"Farm",entryCash:0,note:""});}
  else if(a==="new-drop")dropForm(null);
  else if(a==="ms-count")msForm();
  else if(a==="new-slot")slotForm(null);
  else if(a==="edit-slot")slotForm(state.slots.filter(function(x){return x.id===+d.id;})[0]);
  else if(a==="new-ks")ksForm(null);
  else if(a==="topic-new")topicForm(null);
  else if(a==="topic-edit")topicForm(slCur());
  else if(a==="edit-ks")ksForm(state.ks.filter(function(x){return x.id===+d.id;})[0]);
  else if(a==="new-exp")expForm(null);
  else if(a==="new-day")dayForm(null);
  else if(a==="edit-drop"){var dr=state.drops.filter(function(x){return x.id===+d.id;})[0];if(dr&&dr.status!=="Satıldı")sellForm(dr);else dropForm(dr);}
  else if(a==="edit-exp")expForm(state.expenses.filter(function(x){return x.id===+d.id;})[0]);
  else if(a==="edit-day")dayForm(state.days.filter(function(x){return x.date===d.date;})[0]);
  else if(a==="edit-char")charForm(charById(+d.id));
  else if(a==="toggle-paid"){toggle(state.paid,d.w);commit();}
  else if(a==="toggle-month"){toggle(state.months,d.m);commit();}
});
window.addEventListener("hashchange",function(){render();window.scrollTo(0,0);});
/* Gömülü gözcü panelinin mesajları (aynı adresten, sadece o çerçeveden): uygulamanın kendi kutusunda gösterilir */
window.addEventListener("message",function(e){
  var fr=$("gz-frame");
  if(!fr||e.origin!==location.origin||e.source!==fr.contentWindow||!e.data||typeof e.data.gozcuToast!=="string")return;
  toast(e.data.gozcuToast.slice(0,200));
  if(/^Gönderildi/.test(e.data.gozcuToast)){setTimeout(gzPull,14000);setTimeout(gzPull,30000);}
});
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();installEvt=e;if(sess.me&&cur&&state&&route()==="hesap")render();});
document.addEventListener("visibilitychange",function(){
  if(!document.hidden&&sess.token&&cur&&state)uyPull();
  if(document.hidden||!sess.token||Date.now()-lastLoad<60000)return;
  if(saving||unsaved||(dlg&&dlg.open))return;
  if(cur&&state)openGroup(cur.id).catch(function(e){if(e.code==="auth")fail(e);}); else start();
});
setInterval(function(){
  if(document.hidden||!sess.token||!cur||!state||saving||unsaved||(dlg&&dlg.open)||Date.now()-lastLoad<85000)return;
  api("farm_tick",{p_group:cur.id}).then(function(j){
    lastLoad=Date.now();
    if(j&&j.version!==cur.version&&!saving&&!unsaved&&!(dlg&&dlg.open))return openGroup(cur.id);
  }).catch(function(e){if(e&&e.code==="auth")fail(e);});
},90000);
setInterval(function(){if(!document.hidden&&sess.token&&cur&&state)uyPull();},30000);
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",function(e){
  if(!e.data||typeof e.data.farmGo!=="string")return;
  if(/^#[a-z]{2,12}$/.test(e.data.farmGo)&&sess.token&&!(dlg&&dlg.open))location.hash=e.data.farmGo;
  uyPull();
});
if(!CFG.url){$("app").innerHTML='<div class="wrap" style="padding-block:40px"><p class="muted">Uygulama henüz kurulmadı.</p></div>';}
else{
  girisKodu().then(function(){render(); start();});
  if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(function(){});}
}
})();
