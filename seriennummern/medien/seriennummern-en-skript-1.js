
var BF_IBANEZ = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var MONATE = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'Scheme and factory are documented.'},
    wahrscheinlich: {punkte:'●●○', text:'Dating probable', erkl:'The scheme is documented; factory or details are not certain.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain classification', erkl:'The reading itself is not certain.'}
  };

  /* ---------- Hilfsfunktionen ---------- */
  function jahr1(d, fenster){ // eine Jahresziffer -> passende Jahre in den Zeitfenstern
    var z = parseInt(d,10), out = [];
    [1970,1980,1990,2000,2010,2020].forEach(function(dek){
      var j = dek + z;
      if (j > HEUTE) return;
      fenster.forEach(function(f){ if (j >= f[0] && j <= f[1] && out.indexOf(j) < 0) out.push(j); });
    });
    return out.sort();
  }
  function jahr2(yy, von, bis){
    var z = parseInt(yy,10), out = [];
    [1900+z, 2000+z].forEach(function(j){ if (j >= von && j <= Math.min(bis, HEUTE)) out.push(j); });
    return out;
  }
  function mm(s){ var m = parseInt(s,10); return (m >= 1 && m <= 12) ? m-1 : -1; }
  function mBuchst(c){ return 'ABCDEFGHIJKL'.indexOf(c); }
  function mZeichen(c){ return '123456789XYZ'.indexOf(c); }
  function heute(n){ return n === undefined ? HEUTE : n; }

  /* ---------- Regelwerk ----------
     Jede Regel: re mit Gruppen über die ganze Nummer, labels je Gruppe,
     deute(g) liefert eine Lesart oder null. */
  var REGELN = [
  // ===== Japan =====
  { id:'jp-monat', region:'Japan', aufbau:'Month letter A–L + 2 digits year + 4 digits', beispiel:'G770544',
    fabrik:'FujiGen (meist)', zeitraum:'1975–1988', status:'belegt',
    re:/^([A-L])(\d{2})(\d{4})$/, labels:['Month','Year','Serial number'],
    deute:function(g){ var j = jahr2(g[1],1974,1988); if(!j.length) return null;
      return {jahre:j, monat:mBuchst(g[0]), fabrik:'FujiGen Gakki', land:'Japan', nummer:g[2],
        notiz:'Exceptions: Blazer models come from Dyna Gakki, the Axstar models AX40 to AX75 and AXB50 to AXB65 from Chushin Gakki.'}; }},
  { id:'jp-werk', region:'Japan', aufbau:'F, H or I + 1 digit year + 5 digits', beispiel:'F204157',
    fabrik:'FujiGen (F), Terada (H), Iida Gakki (I)', zeitraum:'1986–1996', status:'belegt',
    re:/^([FHI])(\d)(\d{5})$/, labels:['Factory','Year','Serial number'],
    deute:function(g){
      var n = parseInt(g[2],10);
      if (g[0]==='F'){ var j = jahr1(g[1],[[1987,1996]]); if(!j.length) return null;
        var idx = Math.floor((n-1)/3600), r = {jahre:j, fabrik:'FujiGen Gakki', land:'Japan (Nagano)', nummer:g[2]};
        if (idx >= 0 && idx < 12){ r.monat = idx; r.monatGeschaetzt = true; }
        if (g[1]==='7') r.notiz = 'F7 stickers were still being used up until 1988. Production numbers above 43200 point more to 1988, but the rule doesn’t always hold.';
        return r; }
      if (g[0]==='H'){ var jh = jahr1(g[1],[[1986,1991]]); if(!jh.length) return null;
        return {jahre:jh, fabrik:'Terada', land:'Japan (near Nagano)', nummer:g[2], notiz:'At Terada the number has run on since 1986 and doesn’t restart each year. Typical of Artstar hollowbodies.'}; }
      var ji = jahr1(g[1],[[1988,1992]]); if(!ji.length) return null;
      return {jahre:ji, fabrik:'Iida Gakki', land:'Japan (Nagoya)', nummer:g[2]}; }},
  { id:'jp-h9x', region:'Japan', aufbau:'H + 2 digits year + 4 digits', beispiel:'H960003',
    fabrik:'unknown, evtl. FujiGen', zeitraum:'1994–1998', status:'wahrscheinlich',
    re:/^(H)(9[4-8])(\d{4})$/, labels:['Code','Year','Serial number'],
    deute:function(g){ return {jahre:[1900+parseInt(g[1],10)], fabrik:'unbekannt', land:'Japan', nummer:g[2],
      notiz:'Typical of the “80’s Custom Legends” models. What the H stands for is unclear.'}; }},
  { id:'jp-terada', region:'Japan', aufbau:'T + 2 digits year + 4 digits', beispiel:'T990544',
    fabrik:'Terada', zeitraum:'1998–2022', status:'wahrscheinlich',
    re:/^(T)(\d{2})(\d{4})$/, labels:['Factory','Year','Serial number'],
    deute:function(g){ var j = jahr2(g[1],1998,2022); if(!j.length) return null;
      return {jahre:j, fabrik:'Terada', land:'Japan (Nagoya)', nummer:g[2]}; }},
  { id:'jp-fuji97', region:'Japan', aufbau:'F + 2 digits year + 5 digits', beispiel:'F9914244',
    fabrik:'FujiGen', zeitraum:'1997–Oct. 2004', status:'belegt',
    re:/^(F)(\d{2})(\d{5})$/, labels:['Factory','Year','Serial number'],
    deute:function(g){ var j = jahr2(g[1],1997,2004); if(!j.length) return null;
      var n = parseInt(g[2],10), idx = Math.floor((n-1)/5000), r = {jahre:j, fabrik:'FujiGen Gakki', land:'Japan (Nagano)', nummer:g[2]};
      if (idx >= 0 && idx < 12){ r.monat = idx; r.monatGeschaetzt = true; }
      return r; }},
  { id:'jp-fuji05', region:'Japan', aufbau:'F + 2 digits model year + 5 digits', beispiel:'F1627642',
    fabrik:'FujiGen', zeitraum:'from Nov. 2004', status:'belegt',
    re:/^(F)(\d{2})(\d{5})$/, labels:['Factory','Model year','Serial number'],
    deute:function(g){ var mj = 2000 + parseInt(g[1],10); if (mj < 2005 || mj > HEUTE+1) return null;
      var n = parseInt(g[2],10), idx = Math.min(Math.floor(n/3000), 11);
      var monat = (idx + 10) % 12, bauJahr = idx < 2 ? mj-1 : mj;
      return {jahre:[bauJahr], modelljahr:mj, monat:monat, monatGeschaetzt:true, fabrik:'FujiGen Gakki', land:'Japan (Nagano)', nummer:g[2],
        notiz:'Since November 2004 the number contains the model year. Production for a model year starts in November of the previous year.'}; }},
  { id:'jp-sugi', region:'Japan', aufbau:'Month letter + 2 digits year + 1 digit model + 2 digits', beispiel:'C06256',
    fabrik:'Sugi', zeitraum:'from 2005', status:'wahrscheinlich',
    re:/^([A-L])(\d{2})(\d)(\d{2})$/, labels:['Month','Year','Model','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2005,HEUTE); if(!j.length) return null;
      var mod = {'0':'AR5000RE','2':'PGMFRM1','5':'UV77RE'}[g[2]];
      return {jahre:j, monat:mBuchst(g[0]), fabrik:'Sugi Musical Instruments', land:'Japan', nummer:g[3],
        extra: mod ? [['Model', mod]] : null,
        notiz:'Sugi builds only a few high-end models for Ibanez, such as signature models and J Customs.'}; }},
  { id:'jp-igdc', region:'Japan', aufbau:'IG + 2 digits year + 2 digits month + 2 digits', beispiel:'IG161102',
    fabrik:'Ibanez Guitar Development Center', zeitraum:'from 2016', status:'belegt',
    re:/^(IG)(\d{2})(\d{2})(\d{2})$/, labels:['Workshop','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2016,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'Ibanez Guitar Development Center', land:'Japan', nummer:g[3], notiz:'These numbers are handwritten on the back of the headstock.'}; }},
  { id:'jp-fc', region:'Japan/Korea', aufbau:'FC + 1 digit year + 2 digits month + 4 digits', beispiel:'FC5111062',
    fabrik:'FujiGen (neck) and Cort (body)', zeitraum:'1995–1996', status:'belegt',
    re:/^(FC)(\d)(\d{2})(\d{4})$/, labels:['Fabriken','Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[1995,1996]]), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'FujiGen and Cort', land:'Japan and South Korea', nummer:g[3],
        notiz:'Necks probably by FujiGen in Japan, bodies by Cort in Korea. Often with a “Made in Japan” sticker.'}; }},
  { id:'jp-jcustom', region:'Japan', aufbau:'5 digits: year, month, 3 digits', beispiel:'21015',
    fabrik:'FujiGen (J Custom)', zeitraum:'2001–2004', status:'unbestaetigt',
    re:/^(\d)(\d)(\d{3})$/, labels:['Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[0],[[2001,2004]]), m = parseInt(g[1],10); if(!j.length || m<1) return null;
      return {jahre:j, monat:m-1, fabrik:'FujiGen Gakki (J Custom)', land:'Japan', nummer:g[2],
        notiz:'Only for J Custom models with a stamped number. This reading is an informed assumption, not confirmed.'}; }},

  // ===== Korea =====
  { id:'kr-87', region:'Korea', aufbau:'C, P, Y or A + 1 digit year + 5 digits', beispiel:'C422807',
    fabrik:'Cort, Peerless, Yoojin, Saein', zeitraum:'1987–1995', status:'belegt',
    re:/^([CPYA])(\d)(\d{5})$/, labels:['Factory','Year','Serial number'],
    deute:function(g){
      var f = {C:['Cort','South Korea (Incheon or Daejeon)',[1991,1995]], P:['Peerless Korea','South Korea (Busan)',[1987,1991]],
               Y:['Yoojin Industrial','South Korea',[1987,1995]], A:['Saein Musical Instrument','South Korea (Incheon)',[1987,1995]]}[g[0]];
      var j = jahr1(g[1],[f[2]]); if(!j.length) return null;
      return {jahre:j, fabrik:f[0], land:f[1], nummer:g[2]}; }},
  { id:'kr-95', region:'Korea', aufbau:'C, SQ, Y or A + 1 digit year + 2 digits month + 4 digits', beispiel:'C8094519',
    fabrik:'Cort, Saehan, Yoojin, Saein', zeitraum:'1995–1999', status:'belegt',
    re:/^(C|SQ|Y|A)(\d)(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[1995,1999]]), m = mm(g[2]); if(!j.length || m<0) return null;
      var f = {C:['Cort','South Korea (Incheon or Daejeon)'], SQ:['Saehan Guitar Technology (acoustic)','South Korea'],
               Y:['Yoojin Industrial','South Korea'], A:['Saein Musical Instrument','South Korea (Incheon)']}[g[0]];
      return {jahre:j, monat:m, fabrik:f[0], land:f[1], nummer:g[3]}; }},
  { id:'kr-s7', region:'Korea', aufbau:'S + 1 digit year + 2 digits month + 4 digits', beispiel:'S4081012',
    fabrik:'Samick (until 1995), Saehan (from 1996)', zeitraum:'1990–1999', status:'belegt',
    re:/^(S)(\d)(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[1990,1999]]), m = mm(g[2]); if(!j.length || m<0) return null;
      var samick = j[0] <= 1995;
      return {jahre:j, monat:m, fabrik: samick ? 'Samick Musical Instruments' : 'Saehan Guitar Technology', land:'South Korea', nummer:g[3]}; }},
  { id:'kr-e', region:'Korea', aufbau:'E + 1 digit year + 2 digits month + 4 digits', beispiel:'E9052345',
    fabrik:'Sung-Eum', zeitraum:'approx. 1987–1999', status:'wahrscheinlich',
    re:/^(E)(\d)(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[1987,1999]]), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'Sung-Eum Music', land:'South Korea (Yangju)', nummer:g[3],
        notiz: j.length > 1 ? 'The decade can’t be determined from the number alone.' : null}; }},
  { id:'kr-00', region:'Korea', aufbau:'C, CP, S, SQ, Y or A + 2 digits year + 2 digits month + 4 digits', beispiel:'C02074108',
    fabrik:'Cort, Saehan, Yoojin, Saein etc.', zeitraum:'2000–2008', status:'belegt',
    re:/^(CP|C|SQ|S|Y|A)(\d{2})(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2000,2008), m = mm(g[2]); if(!j.length || m<0) return null;
      var f = {C:['Cort','South Korea (Incheon or Daejeon)'], CP:['unknown (CP)','South Korea'], S:['Saehan Guitar Technology','South Korea'],
               SQ:['Saehan Guitar Technology (acoustic)','South Korea'], Y:['Yoojin Industrial','South Korea'], A:['Saein Musical Instrument','South Korea (Incheon)']}[g[0]];
      return {jahre:j, monat:m, fabrik:f[0], land:f[1], nummer:g[3], status: g[0]==='CP' ? 'wahrscheinlich' : null,
        notiz: g[0]==='CP' ? 'What CP stands for is unclear. The instruments are marked “Made in Korea”.' : null}; }},
  { id:'kr-kr', region:'Korea', aufbau:'KR + 2 digits year + 2 digits month + 5 digits', beispiel:'KR050602345',
    fabrik:'unbekannt', zeitraum:'2004–2006', status:'wahrscheinlich',
    re:/^(KR)(\d{2})(\d{2})(\d{5})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2004,2006), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'South Korea', nummer:g[3]}; }},
  { id:'kr-w', region:'Korea', aufbau:'W + month character 1–9, X, Y, Z + 1 digit year + 4 digits', beispiel:'W842827',
    fabrik:'World Musical Instrument', zeitraum:'1999–2008', status:'belegt',
    re:/^(W)([1-9XYZ])(\d)(\d{4})$/, labels:['Factory','Month','Year','Serial number'],
    deute:function(g){ var j = jahr1(g[2],[[1999,2008]]); if(!j.length) return null;
      return {jahre:j, monat:mZeichen(g[1]), fabrik:'World Musical Instrument', land:'South Korea (Incheon)', nummer:g[3]}; }},
  { id:'kr-n6', region:'Korea', aufbau:'6 digits: year, month, 3 digits', beispiel:'508123',
    fabrik:'Cort', zeitraum:'1995–1996', status:'wahrscheinlich',
    re:/^(\d)(\d{2})(\d{3})$/, labels:['Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[0],[[1995,1996]]), m = mm(g[1]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'Cort', land:'South Korea', nummer:g[2], notiz:'Handwritten on the inside label, for example on the AS80 and AS120.'}; }},
  { id:'kr-n7', region:'Korea', aufbau:'7 digits: year, month, 4 digits', beispiel:'8071234',
    fabrik:'Cort', zeitraum:'1996–2003', status:'wahrscheinlich',
    re:/^(\d)(\d{2})(\d{4})$/, labels:['Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[0],[[1996,2003]]), m = mm(g[1]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'Cort', land:'South Korea', nummer:g[2], notiz:'Often handwritten, for example on Artstar models made by Cort.'}; }},
  { id:'kr-n8', region:'Korea', aufbau:'8 digits: 2 digits year + 6 digits', beispiel:'99004321',
    fabrik:'unbekannt', zeitraum:'1997–2008', status:'wahrscheinlich',
    re:/^(\d{2})(\d{6})$/, labels:['Year','Serial number'],
    deute:function(g){ var j = jahr2(g[0],1997,2008); if(!j.length) return null;
      return {jahre:j, fabrik:'unbekannt', land:'South Korea', nummer:g[1]}; }},
  { id:'kr-n10', region:'Korea', aufbau:'10 digits: year, month, 6 digits', beispiel:'0112004524',
    fabrik:'unknown, meist acoustic', zeitraum:'1990er–2008', status:'wahrscheinlich',
    re:/^(\d{2})(\d{2})(\d{6})$/, labels:['Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[0],1990,2008), m = mm(g[1]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'South Korea', nummer:g[2]}; }},

  // ===== Indonesien =====
  { id:'id-10', region:'Indonesia', aufbau:'I, K or J + 2 digits year + 2 digits month + 5 digits', beispiel:'I120426682',
    fabrik:'Cort Indonesia, Kwo Hsiao, Sejung', zeitraum:'from 2001', status:'belegt',
    re:/^([IKJ])(\d{2})(\d{2})(\d{5})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2001,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      if (g[0]==='J') return {jahre:j, monat:m, fabrik:'Sejung', land:'Indonesia or China (Qingdao)', nummer:g[3], status:'wahrscheinlich',
        notiz:'The J format exists in Indonesia and, from 2004 to 2012, also in China. The country stated on the instrument decides.'};
      var f = {I:['Cort Indonesia (Cor-Tek)'], K:['Kwo Hsiao']}[g[0]];
      return {jahre:j, monat:m, fabrik:f[0], land:'Indonesia', nummer:g[3]}; }},
  { id:'id-i7', region:'Indonesia', aufbau:'I + 1 digit year + 2 digits month + 4 digits', beispiel:'I7100262',
    fabrik:'Cort Indonesia', zeitraum:'1997–2000, 2007–2009', status:'belegt',
    re:/^(I)(\d)(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[1997,2000],[2007,2009]]), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'Cort Indonesia (Cor-Tek)', land:'Indonesia', nummer:g[3],
        notiz: j.length > 1 ? 'The format was used in two periods. Model and features show which decade fits.' : null}; }},
  { id:'id-pr', region:'Indonesia', aufbau:'PR + 2 digits year + 2 digits month + 5 digits', beispiel:'PR051112345',
    fabrik:'unbekannt', zeitraum:'2004–2007', status:'wahrscheinlich',
    re:/^(PR)(\d{2})(\d{2})(\d{5})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2004,2007), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'Indonesia', nummer:g[3]}; }},
  { id:'id-pw', region:'Indonesia', aufbau:'PW + 2 digits year + 2 digits month + 4 digits', beispiel:'PW23050123',
    fabrik:'PT Woonan Music', zeitraum:'from 2019', status:'belegt',
    re:/^(PW)(\d{2})(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2019,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'PT Woonan Music', land:'Indonesia (Ngoro, East Java)', nummer:g[3]}; }},
  { id:'id-premium', region:'Indonesia', aufbau:'Month letter + 4 digits + year letter B–F', beispiel:'H0089E',
    fabrik:'Premium production', zeitraum:'Nov. 2011–2015', status:'belegt',
    re:/^([A-L])(\d{4})([B-F])$/, labels:['Month','Serial number','Year'],
    deute:function(g){ var j = 2010 + 'ABCDEF'.indexOf(g[2]);
      return {jahre:[j], monat: j >= 2012 ? mBuchst(g[0]) : null, fabrik:'Ibanez Premium', land:'Indonesia', nummer:g[1],
        notiz: j < 2012 ? 'On instruments built in 2011 the first letter doesn’t yet indicate the month.' : null}; }},
  { id:'id-premium0', region:'Indonesia', aufbau:'5 digits + year letter A or B', beispiel:'03701B',
    fabrik:'Premium production', zeitraum:'2010–Nov. 2011', status:'belegt',
    re:/^(\d{5})([AB])$/, labels:['Serial number','Year'],
    deute:function(g){ return {jahre:[g[1]==='A' ? 2010 : 2011], fabrik:'Ibanez Premium', land:'Indonesia', nummer:g[0]}; }},

  // ===== China =====
  { id:'cn-sa', region:'China', aufbau:'S or A + 2 digits year + 2 digits month + 4 digits', beispiel:'S13120602',
    fabrik:'unbekannt', zeitraum:'S from 2002, A from 2005', status:'wahrscheinlich',
    re:/^([SA])(\d{2})(\d{2})(\d{4})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1], g[0]==='S' ? 2002 : 2005, HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'China', nummer:g[3]}; }},
  { id:'cn-gs', region:'China', aufbau:'GS + 2 digits year + 2 digits month + 5 digits', beispiel:'GS140406094',
    fabrik:'unbekannt', zeitraum:'from 2007', status:'wahrscheinlich',
    re:/^(GS)(\d{2})(\d{2})(\d{5})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2007,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'China', nummer:g[3], notiz:'GS is assumed to stand for the GIO series.'}; }},
  { id:'cn-gsu', region:'China', aufbau:'GS + 2 digits year + U + 6 digits', beispiel:'GS09U085810',
    fabrik:'unbekannt', zeitraum:'2008–2009', status:'wahrscheinlich',
    re:/^(GS)(\d{2})(U)(\d{6})$/, labels:['Code','Year','Zusatz','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2008,2009); if(!j.length) return null;
      return {jahre:j, fabrik:'unbekannt', land:'China', nummer:g[3]}; }},
  { id:'cn-ss', region:'China', aufbau:'SS + 2 digits year + 2 digits month + 4 digits', beispiel:'SS11020221',
    fabrik:'unbekannt', zeitraum:'from approx. 2010', status:'wahrscheinlich',
    re:/^(SS)(\d{2})(\d{2})(\d{4})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2010,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'China', nummer:g[3]}; }},
  { id:'cn-4l', region:'China', aufbau:'4L + 2 digits year + 2 digits month + 5 digits', beispiel:'4L141000813',
    fabrik:'unbekannt', zeitraum:'2000er–2010er', status:'wahrscheinlich',
    re:/^(4L)(\d{2})(\d{2})(\d{5})$/, labels:['Code','Year','Month','Serial number'],
    deute:function(g){ var j = jahr2(g[1],2000,HEUTE), m = mm(g[2]); if(!j.length || m<0) return null;
      return {jahre:j, monat:m, fabrik:'unbekannt', land:'China', nummer:g[3]}; }},
  { id:'cn-z', region:'China', aufbau:'Z + month character 1–9, X, Y, Z + 1 digit year + 4 digits', beispiel:'Z190234',
    fabrik:'Yeou Chern', zeitraum:'1999–2008', status:'belegt',
    re:/^(Z)([1-9XYZ])(\d)(\d{4})$/, labels:['Factory','Month','Year','Serial number'],
    deute:function(g){ var j = jahr1(g[2],[[1999,2008]]); if(!j.length) return null;
      return {jahre:j, monat:mZeichen(g[1]), fabrik:'Yeou Chern', land:'China (Guangdong)', nummer:g[3]}; }},
  { id:'cn-m', region:'China', aufbau:'M + 1 digit year + 5 digits', beispiel:'M812345',
    fabrik:'unbekannt', zeitraum:'approx. 2006–2011', status:'unbestaetigt',
    re:/^(M)(\d)(\d{5})$/, labels:['Code','Year','Serial number'],
    deute:function(g){ var j = jahr1(g[1],[[2006,2011]]); if(!j.length) return null;
      return {jahre:j, fabrik:'unbekannt', land:'China', nummer:g[2]}; }},
  { id:'cn-n9', region:'China', aufbau:'9 digits without letters', beispiel:'123456789',
    fabrik:'unbekannt', zeitraum:'from 2005', status:'unbestaetigt',
    re:/^(\d{9})$/, labels:['Serial number'],
    deute:function(g){ return {jahre:[], fabrik:'unbekannt', land:'China', nummer:g[0],
      notiz:'No date can be read from this number.'}; }},

  // ===== Sonderfälle (nur bei bestimmten Modellen) =====
  { id:'sig-lr10', region:'Special cases', aufbau:'L + year split + 4 digits', beispiel:'L808472',
    fabrik:'FujiGen (Lee Ritenour LR10)', zeitraum:'1982–1986', status:'belegt', sonder:'Only on the Lee Ritenour LR10',
    re:/^(L)(8)(\d{4})(\d)$/, labels:['Model','Year (1st part)','Serial number','Year (2nd part)'],
    deute:function(g){ var j = 1900 + parseInt(g[1]+g[3],10); if (j < 1982 || j > 1986) return null;
      return {jahre:[j], fabrik:'FujiGen Gakki', land:'Japan', nummer:g[2]}; }},
  { id:'sig-jp20', region:'Special cases', aufbau:'J + year split + 4 digits', beispiel:'J800493',
    fabrik:'FujiGen (Joe Pass JP20)', zeitraum:'1982–1986', status:'belegt', sonder:'Only on the Joe Pass JP20',
    re:/^(J)(8)(\d{4})(\d)$/, labels:['Model','Year (1st part)','Serial number','Year (2nd part)'],
    deute:function(g){ var j = 1900 + parseInt(g[1]+g[3],10); if (j < 1982 || j > 1986) return null;
      return {jahre:[j], fabrik:'FujiGen Gakki', land:'Japan', nummer:g[2]}; }},
  { id:'sig-jem', region:'Special cases', aufbau:'F + 2 digits year + 4 digits (neck plate)', beispiel:'F901234',
    fabrik:'FujiGen (JEM/Universe)', zeitraum:'from 1987', status:'belegt', sonder:'Only on Steve Vai JEM and Universe models with a neck plate',
    re:/^(F)(\d{2})(\d{4})$/, labels:['Factory','Year','Running JEM/UV number'],
    deute:function(g){ var j = jahr2(g[1],1987,HEUTE); if(!j.length) return null;
      return {jahre:j, fabrik:'FujiGen Gakki', land:'Japan', nummer:g[2], notiz:'If there is also a number on the headstock, that one applies.'}; }}
  ];

  /* ---------- Deutung ---------- */
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/]/g,''); }
  var RANG = {belegt:0, wahrscheinlich:1, unbestaetigt:2};

  function deuten(s){
    var out = [];
    REGELN.forEach(function(r){
      var m = s.match(r.re); if (!m) return;
      var g = m.slice(1), d = r.deute(g); if (!d) return;
      d.regel = r; d.status = d.status || r.status; d.sonder = r.sonder || null;
      d.segmente = g.map(function(t,i){ return [t, r.labels[i]]; });
      out.push(d);
    });
    out.sort(function(a,b){ return (a.sonder?1:0)-(b.sonder?1:0) || RANG[a.status]-RANG[b.status]; });
    return out;
  }

  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function jahrText(d){ return d.jahre.length ? d.jahre.join(' or ') : 'not readable'; }
  function zeitText(d){
    if (!d.jahre.length) return 'without a readable date';
    var mo = (d.monat != null && d.monat >= 0 && d.jahre.length === 1) ? MONATE[d.monat]+' ' : '';
    return (d.monatGeschaetzt && mo ? 'etwa ' : '') + mo + jahrText(d);
  }

  function karte(d, mehrere){
    var st = STATUS[d.status];
    var seg = d.segmente.map(function(sg){
      return '<div class="seg"><span class="zeichen">'+esc(sg[0])+'</span><span class="was">'+esc(sg[1])+'</span></div>';
    }).join('');
    var reihen = [];
    if (d.modelljahr) reihen.push(['Model year', d.modelljahr]);
    reihen.push([d.modelljahr ? 'Built (estimated)' : 'Year', d.modelljahr ? zeitText(d) : jahrText(d)]);
    if (!d.modelljahr && d.monat != null && d.monat >= 0) reihen.push([d.monatGeschaetzt ? 'Month (estimated)' : 'Month', MONATE[d.monat]]);
    reihen.push(['Factory', d.fabrik], ['Land', d.land]);
    (d.extra || []).forEach(function(e){ reihen.push(e); });
    reihen.push(['Serial number', d.nummer, true]);
    var dl = '<dl class="daten">' + reihen.map(function(r){
      return '<div><dt>'+esc(r[0])+'</dt><dd'+(r[2]?' class="mono"':'')+'>'+esc(r[1])+'</dd></div>'; }).join('') + '</dl>';
    var titel = d.sonder ? d.regel.fabrik : (mehrere ? 'Possible: ' : '') + d.fabrik + ', ' + (d.modelljahr ? 'Model year '+d.modelljahr : jahrText(d));
    return '<article class="deutung'+(d.sonder?' sonder':'')+'">'
      + '<h3>'+esc(titel)+'</h3>'
      + '<p class="format">Format: '+esc(d.regel.aufbau)+' ('+esc(d.regel.zeitraum)+')</p>'
      + (d.sonder ? '<p class="bedingung">'+esc(d.sonder)+'</p>' : '')
      + '<div class="anatomie" aria-hidden="true">'+seg+'</div>'
      + dl
      + (d.notiz ? '<p class="notiz">'+esc(d.notiz)+'</p>' : '')
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.punkte+'</span><span><b>'+st.text+'.</b> '+st.erkl+'</span></p>'
      + '</article>';
  }

  function zeigen(roh){
    var s = normal(roh);
    if (!s) return '';
    var alle = deuten(s), gelesenAls = '';
    if (!alle.length && s.length > 2){
      var alt = s.replace(/^([A-Z]{1,2})(.*)$/, function(_, p, r){ return p + r.replace(/O/g,'0').replace(/[IL]/g,'1'); });
      if (alt !== s){ alle = deuten(alt); if (alle.length) gelesenAls = alt; }
    }
    var normalL = alle.filter(function(d){ return !d.sonder; }), sonder = alle.filter(function(d){ return d.sonder; });
    var html;
    if (!alle.length){
      html = '<p class="meldung">“'+esc(s)+'” doesn’t match any of the stored formats.</p>'
        + '<div class="merk">Check whether the number is complete and whether you have mixed up <b>0 and O</b> or <b>1 and I</b>. '
        + 'If the number is only on the neck plate, it may be a plain plate number without a date. Instruments from before 1975 usually carry no serial number at all.</div>';
    } else {
      var kopf;
      if (normalL.length === 1 && normalL[0].jahre.length) kopf = 'Your Ibanez was probably built '+(normalL[0].monat!=null && normalL[0].monat>=0 && normalL[0].jahre.length===1 && !normalL[0].monatGeschaetzt ? 'in ' : '')+zeitText(normalL[0])+'.';
      else if (normalL.length > 1) kopf = '“'+esc(gelesenAls||s)+'” matches '+normalL.length+' Formate.';
      else if (normalL.length === 1) kopf = 'The format is known, but no date can be read from it.';
      else kopf = '“'+esc(gelesenAls||s)+'” only matches a special format.';
      html = '<p class="meldung">'+kopf+'</p>'
        + (gelesenAls ? '<p class="gelesen">Read as '+esc(gelesenAls)+' (letter O als digit 0 bzw. I/L als 1).</p>' : '')
        + normalL.map(function(d){ return karte(d, normalL.length > 1); }).join('')
        + (normalL.length > 1 ? '<div class="merk"><b>Several readings, one instrument.</b> The country of origin on the headstock or neck plate often narrows it down. After that, model, colour and hardware help, as many models were only made in certain years.</div>' : '')
        + (sonder.length ? '<p class="sonder-titel">Special formats</p><p>These readings only apply to certain models.</p>' + sonder.map(function(d){ return karte(d, false); }).join('') : '');
    }
    return html;
  }

  // Formattabelle aus dem Regelwerk, nach Region gruppiert
  var letzte = '', zeilen = [];
  REGELN.forEach(function(r){
    if (r.region !== letzte){ zeilen.push('<tr class="region"><td colspan="5">'+esc(r.region)+'</td></tr>'); letzte = r.region; }
    var st = STATUS[r.status];
    zeilen.push('<tr><td>'+esc(r.aufbau)+(r.sonder ? '<br><span style="color:var(--muted)">'+esc(r.sonder)+'</span>' : '')+'</td><td class="mono">'+esc(r.beispiel)+'</td><td>'+esc(r.fabrik)+'</td><td>'+esc(r.zeitraum)+'</td><td><span class="punkte" aria-hidden="true">'+st.punkte+'</span> '+st.text+'</td></tr>');
  });
  var TABELLE = '<thead><tr><th>Structure</th><th>Example</th><th>factory</th><th>Period</th><th>Certainty</th></tr></thead><tbody>'+zeilen.join('')+'</tbody>';

  return {ergebnis:function(roh){ return zeigen(roh); }, tabelle:TABELLE, formate:REGELN.length, deuten:function(x){ return deuten(normal(x)); }};
})();


var BF_GUILD = (function(){
'use strict';
  /* ===== Modelllisten =====
     Quelle: guitarinsite.nl „Guild Serial Number“ (Stand Sept. 2026), dort aus
     Produktionslisten zusammengestellt. Übernommen wie veröffentlicht, mit zwei
     Bereinigungen: D-40C 1986–1991 entfernt (Kopie der D-40-Zeilen), F-30R
     „GG1-174“ entfernt (unlesbar). Gruppen: dr=Dreadnought, ft=Flat-Top,
     ju=Jumbo, zw=Zwölfsaiter, ar=Archtop/Hollowbody, sf=Starfire/Semi,
     kl=Klassik (Mark), so=Solidbody, ba=Bass.
     Abschnitt 65: „Präfix von-bis:Jahr“, Abschnitt 79: „letzte Nummer:Jahr“,
     Abschnitt 95: „erste-letzte:Jahr“. */
  var DATEN_65 = [
'D-25|dr|OG 101-192:1968 203-233:1969',
'D-35|dr|OJ 101-1003:1968 1004-1592:1969',
'D-40|dr|AJ 101-333:1965 334-1136:1966 1137-2244:1967 2245-2825:1968 2826-3218:1969',
'D-44|dr|AC 101-166:1965 167-318:1966 319-435:1967 436-488:1968 489-570:1969',
'D-50|dr|AL 101-192:1965 193-301:1966 302-513:1967 514-584:1968 585-698:1969',
'D-55|dr|OI 101-105:1968 106-113:1969',
'F-20|ft|AG 101-316:1965 317-1534:1966 1535-2499:1967 2500-2793:1968 2794-2822:1969',
'F-30|ft|AI 101-341:1965 352-1142:1966 1143-1855:1967 1856-2270:1968 2271-2554:1969',
'F-47|ft|AK 101-128:1965 129-218:1966 219-418:1967 419-488:1968 489-583:1969',
'F-50|ft|AD 101-119:1965 120-190:1966 191-291:1967 292-355:1968 356-418:1969',
'M-20|ft|OE 101-102:1969',
'F-112|zw|OA 101-511:1968 512-695:1969',
'F-212|zw|AN 101-228:1965 229-810:1966 811-1558:1967 1559-2009:1968 2010-2271:1969',
'F-312|zw|AS 101-136:1965 142-230:1966 231-335:1967 336-376:1968 377-497:1969',
'F-412|zw|OB 101-110:1968 111-114:1969',
'F-512|zw|OC 201-206:1968 207-223:1969',
'A-50|ar|AB 101-136:1965 137-162:1966 163-203:1967 204-240:1968',
'A-150|ar|AI 101-108:1968 109-113:1969',
'A-350|ar|OD 101-109:1968 110-112:1969',
'A-500|ar|AF 101-102:1966 103-115:1968',
'Artist Award|ar|AA 101-101:1965 102-113:1966 114-139:1967 140-157:1968 158-167:1969',
'George Barnes Acoustic-Electric|ar|OF 101-104:1969',
'CA-100|ar|OH 101-113:1968 114-114:1969',
'CE-100|ar|EF 101-211:1965 212-396:1966 397-549:1967 550-719:1968 720-760:1969',
'DE-400|ar|EH 101-126:1965 127-233:1966 234-276:1967 277-301:1968',
'DE-500|ar|EI 101-107:1965 108-116:1966 117-136:1967 137-141:1969',
'M-65 3/4|ar|EC 101-182:1965 183-267:1966 268-322:1967 323-334:1968',
'M-65|ar|ED 101-160:1965 161-194:1966 195-270:1967 271-335:1968 336-414:1969',
'M-75|ar|DD 101-138:1968 139-237:1969',
'M-85|ar|BB 101-109:1968 110-194:1969',
'T-50|ar|EB 101-196:1965 197-391:1966 392-558:1967 559-607:1968 608-652:1969',
'T-100|ar|EE 101-601:1965 602-1939:1966 1940-2794:1967 2795-3003:1968 3004-3109:1969',
'X-50|ar|EA 101-202:1965 203-326:1966 327-491:1967 492-502:1968 503-506:1969',
'X-175|ar|EG 101-107:1965 108-160:1966 161-239:1967 240-322:1968 323-346:1969',
'X-500|ar|DA 101-106:1965 107-138:1966 139-180:1967 181-235:1968 236-244:1969',
'Mark I|kl|CA 101-110:1965 317-996:1966 997-1973:1967 1974-2156:1968',
'Mark II|kl|CB 101-247:1965 248-967:1966 968-1773:1967 1774-2018:1968',
'Mark III|kl|CC 101-252:1965 253-666:1966 667-992:1967 993-1203:1968',
'Mark IV|kl|CD 101-128:1965 129-292:1966 293-491:1967 492-541:1968',
'Mark V|kl|CE 101-120:1965 121-137:1966 138-195:1967',
'Mark VI|kl|CF 101-128:1967 129-175:1968 176-197:1969',
'S-50|so|SA 101-201:1965 202-490:1966 491-584:1967',
'S-100|so|SB 101-169:1965 170-220:1966 221-251:1967 252-269:1968',
'S-200 Thunderbird|so|SC 101-101:1965 102-153:1966 154-166:1967 167-191:1968',
'ST-100|sf|ES 101-275:1968 276-318:1969',
'Starfire II / III|sf|EK 101-387:1965 388-2098:1966 2099-2819:1967 2820-3028:1968 3029-3098:1969',
'Starfire IV|sf|EL 101-276:1965 277-1167:1966 1168-1840:1967 1841-2223:1968 2224-2272:1969',
'Starfire V|sf|EN 101-194:1965 195-927:1966 928-1807:1967 1808-2141:1968 2142-2272:1969',
'Starfire VI|sf|DB 101-174:1965 175-274:1966 275-329:1967 330-339:1968',
'Starfire XII|sf|DC 101-586:1966 587-896:1967 897-897:1968 899-910:1969',
'Jet Star Bass|ba|SD 101-108:1965 109-327:1966 328-343:1967',
'Starfire Bass|ba|BA 101-177:1965 178-654:1966 655-1696:1967 1697-1946:1968 1947-2043:1969'
  ];

  var DATEN_79 = [
'D-15|dr|AH100617:1983 AH100924:1984 AH101371:1985 AH101815:1986 D1500642:1987 D151898:1988 D151898:1989 D152418:1990 D152700:1991 D153183:1992 D153484:1993 D153520:1994',
'D-16|dr|AH100924:1984 AH101371:1985 AH101815:1986',
'D-15/12|dr|EL100064:1983 EL100144:1984 EL100211:1985',
'D-17|dr|AL100092:1984 AL100402:1985 AL100575:1986 AL100886:1987 AL100888:1988',
'D-17/12|dr|GC100026:1984',
'D-25|dr|DA100914:1979 DA105752:1980 DA109433:1981 DA111910:1982 DA112936:1983 DA113675:1984 DA114523:1985 DA115528:1986 DA001232:1987 DA252265:1988 D252986:1989 D253561:1990 D253790:1991 D254482:1992 D254666:1993',
'D-25/12|dr|D2512467:1987 D251005:1989 D251271:1990 D2251372:1991 D2251570:1992 D2251630:1993',
'D-25C|dr|EH100098:1983 EH100101:1984',
'D-30|dr|D3000367:1987 D300719:1988 D300921:1989 D301140:1990 D301259:1991 D301458:1992 D301709:1993 AD300184:1994',
'D-35|dr|DB100503:1979 DB102097:1980 DB103268:1981 DB103743:1982 DB104078:1983 DB104288:1984 DB104477:1985 DB104697:1986 DB104754:1987 DB104754:1988',
'D-40|dr|DC100247:1979 DC101105:1980 DC101638:1981 DC101782:1982 DC101889:1983 DC101972:1984 DC102066:1985 DC102190:1986 D0400233:1987 DC400482:1988 D400640:1989 D400824:1990 D400857:1991 D400884:1992',
'D-40C|dr|DG100542:1980 DG100818:1981 DG100959:1982 DG101002:1983 DG101032:1984 DG101068:1985',
'D-46|dr|DL100131:1980 DL100622:1981 DL100784:1983 DL100839:1984 DL100870:1985',
'D-47CE|dr|GE100026:1983 GE100047:1984 GE100049:1985',
'DS-48CE|dr|GF100024:1983 GF100026:1984',
'D-50|dr|DD100212:1979 DD100944:1980 DD101382:1981 DD101588:1982 DD101737:1983 DD101789:1984 DD101878:1985 DD101928:1986 DD101210:1987 D500447:1988 D500478:1989 D500703:1990 D500782:1991 D500964:1992 D501104:1993 D501106:1994',
'D-50/12|dr|D5012014:1984',
'D-52|dr|EK100034:1983 EK100054:1984',
'D-55|dr|DE100236:1979 DE100661:1980 DE101058:1981 DE101186:1982 DE101247:1983 DE101298:1984 DE101374:1985 DE101406:1986 DE101407:1987 DE101376:1989 DE101476:1990 DE101527:1991 DE101688:1992 DE101833:1993 AD550114:1994',
'D-60|dr|D0600113:1987 D600234:1988 D600306:1989 D600308:1990 AD600028:1994',
'D-62|dr|KB100046:1984 KB100060:1985',
'D-64|dr|KC100031:1984 KC100051:1985 KC100193:1986',
'D-65|dr|D0650012:1987 GC000020:1994',
'D-66|dr|KD100110:1984 KD100162:1985 KD100208:1986',
'D-70|dr|EF100151:1981 EF100208:1982 EF100250:1983 EF100263:1984 EF100280:1985',
'D-80|dr|EG100014:1983 EG100017:1984 EG100019:1985 EG100024:1987',
'D-100 / D-100C|dr|EG100073:1990 EG100085:1991 EG100105:1992 EG100148:1993 AD100014:1994',
'D-212|dr|AA101085:1981 AA101529:1982 AA101895:1983 AA102114:1984 AA102395:1985 AA102792:1986',
'D-225|dr|D225768:1988',
'D-312|dr|DJ100299:1986 DJ100300:1987',
'D-4|dr|CF000323:1991 CF003381:1992 CF006541:1993 AD042116:1994',
'D-4/12|dr|CH000631:1992 CH001045:1993 AD420368:1994',
'D-6 / D-7|dr|KL001210:1993 AD060701:1994',
'DC-1|dr|AD110841:1994',
'DCE-1|dr|LH000003:1993',
'DV-52 / DV-62|dr|EK100611:1993',
'DV-52|dr|AD520445:1994',
'DV-62|dr|AD620145:1994',
'DV-72|dr|AD720197:1994',
'DV-73|dr|AD730014:1994',
'DV-76|dr|AD760010:1994',
'DV-82|dr|FK000001:1994',
'Crossroads CR-01|ft|FA000097:1994',
'F-4CE|ft|CK000003:1992 AF040801:1994',
'F-5 / F-5CE|ft|LE000122:1993 AF050200:1994',
'F-15|ft|F150054:1990 F150167:1991 F150254:1992',
'F-20|ft|FA100051:1979 FA100244:1980 FA100394:1981 FA100490:1982 FA100524:1983 FA100545:1984 FA100595:1985 FA100663:1986 FA100818:1990 FA100874:1991 FA100890:1992 AF200049:1994',
'F-25E / F-4|ft|CJ000597:1992 CJ002255:1993',
'F-30|ft|FB100073:1979 FB100235:1980 FB100382:1981 FB100440:1982 FB100472:1983 FB100509:1984 FB100527:1985 AF300151:1994',
'F-30CE|ft|F3000130:1992 F3000242:1993',
'F-30R|ft|GG100123:1980 GG100203:1982 GG100207:1983 GG100118:1993',
'F-35|ft|F350029:1990 F350038:1991 F350049:1992',
'F-40|ft|FC100015:1979 FC100197:1980 FC100381:1981 FC100393:1982',
'F-42|ft|KG100036:1984 KG100065:1985',
'F-44|ft|KH100078:1984 KH100186:1985 KH100249:1986 F0440017:1987',
'F-45|ft|F0450311:1987 F450535:1988 F450664:1989 F450816:1990 F450860:1991 F450918:1992',
'F-45CE|ft|GG100006:1982 GG100409:1983 GB100533:1984 GB100683:1985 GB100839:1986',
'F-45/12|ft|GJ100030:1984 GJ100157:1986',
'F-46|ft|KJ100029:1984 KJ100089:1985 KJ100121:1986',
'FS-46CE|ft|EJ100205:1983 EJ100306:1984 EJ100370:1985 EJ100401:1986',
'FS-46CE/12|ft|GH100005:1983',
'F-48|ft|F480006:1992',
'F-50|ft|FD100018:1979 FD100286:1980 FD100424:1981 FD100484:1982 FD100535:1983 FD100600:1984 FD100650:1985 FD100693:1986 AF500012:1994',
'F-50R|ft|FE100025:1979 FE100261:1980 FE100340:1981 FE100426:1982 FE100431:1983 FE100462:1984 FE100479:1985 FE100505:1986 FE100515:1987',
'F-65CE|ft|F650062:1992 F650120:1993 AF650118:1994',
'F-112|zw|FF100199:1979 FF100277:1980 FF100286:1981 FF100294:1982',
'F-212|zw|FG100014:1979 FG100194:1980 FG100308:1981 FG100324:1982 FG100342:1983 FG100358:1984 FG100382:1985',
'F-212C|zw|FH100001:1979 FH100056:1980 FH100424:1981',
'F-212XL|zw|FJ100233:1980 FJ100401:1981 FJ100486:1982 FJ100525:1983 FJ100545:1984 FJ100567:1985',
'F-412|zw|FK100045:1979 FK100221:1980 FK100342:1981 FK100385:1982 FK100405:1983 FK100445:1984 FK100476:1985 FK100506:1986 FK100578:1987',
'F-512|zw|FL100040:1979 FL100225:1980 FL100362:1981 FL100440:1982 FL100477:1983 FL100519:1984 FL100543:1985 FL100569:1986 FL100603:1990',
'FF-5 / FF-5CE|ft|LF000046:1993 AF150119:1994',
'G-37|ju|DF100052:1979 DF100814:1980 DF101339:1981 DF101579:1982 DF101774:1983 DF101890:1984 DF101990:1985 DF102135:1986',
'G-45|ju|GD100002:1982 GD100050:1983 GD100053:1984 GD100080:1985 GD100089:1987',
'G-45 Hank Williams|ju|FG000067:1994 FG450005:1994',
'G-212|zw|DH100035:1979 DH100248:1980 DH100398:1981 DH100419:1982 DH100436:1983',
'G-312|zw|DJ100014:1979 DJ100164:1980 DJ100235:1981 DJ100263:1982 DJ100281:1983 DJ100287:1984',
'GF-25|ju|GF250409:1987 GF250715:1988 GF250845:1989 GF250935:1990 GF250946:1991 GF250948:1992 GF250999:1993',
'GF-30|ju|GF300269:1987 GF300498:1988 GF300604:1989 GF300699:1990 GF300766:1991 GF300836:1992 GF300845:1993',
'GF-40|ju|GF400082:1987 GF400086:1988',
'GF-50|ju|GF500212:1987 GF500290:1988 GF500322:1989 GF500337:1990',
'GF-50R|ju|FE100512:1987',
'GF-50/12|ju|GF50120043:1987',
'GF-55|ju|GF100002:1989 GF100069:1990 GF100103:1991 GF100126:1992 GF100166:1993',
'GF-60M|ju|GF600048:1987 GF600082:1988',
'GF-60R|ju|GF60R0087:1987 GF600206:1988 GF600275:1989 GF60277:1990',
'GV-52|ju|FE000225:1994',
'GV-70|ju|FJ000059:1994',
'JF-4|ju|CG000746:1992 CG001572:1993 AJ040387:1994',
'JF-4/12|ju|LA000166:1993 AJ420064:1994',
'JF-30|ju|JF300234:1987 JF300618:1988 JF300663:1989 JF301099:1990 JF301224:1991 JF301528:1992 JF301880:1993 AJ300329:1994',
'JF-30/12|ju|JF30120198:1987 J230398:1988 J230561:1989 JF230820:1990 JF230970:1991 JF231262:1992 JF231502:1993 AJ320240:1994',
'JF-50|ju|JF500050:1987 JF500112:1988',
'JF-50/12|ju|JF501250007:1987',
'JF-55|ju|FE100562:1989 FE100658:1990 FE100707:1991 FE100869:1992 FE101037:1993 AJ550129:1994',
'JF-55/12|ju|FL100621:1991 FL100660:1992 FL100708:1993 AJ520062:1994',
'JF-65M|ju|JF650031:1987',
'JF-65R|ju|JF65R0019:1987 FE100516:1989',
'JF-65/12|ju|JF65120064:1987 J265153:1988 JF265227:1989 JF265352:1990 JF265427:1991 JF265544:1992 JF265635:1993 AJ620090:1994',
'JF-65R/12|ju|JF65R0018:1987',
'JF-100|ju|JF000002:1992 JF100008:1993 AJ110121:1994',
'JF-100/12|ju|JF200003:1993',
'JF-200|ju|AJ120005:1994',
'JA-100/12C|ju|AJ120005:1994',
'JF-212XL|ju|FJ100612:1989',
'JV-52|ju|FJ520028:1994',
'JV-72|ju|FJ720018:1994',
'Artist Award|ar|JA100012:1979 JA100043:1980 JA100067:1981 JA100097:1982 JA100107:1983 JA100122:1984 JA100127:1985 JA100133:1986 JA100147:1987 JA100203:1988 JA100227:1989 JA100274:1990 JA100280:1991 JA100328:1992 JA100379:1993 AA000039:1994',
'CE-100|ar|KA100015:1979 KA100077:1980 KA100136:1981 KA100159:1982 KA100169:1983 KA100175:1984 LB000069:1993 AC100023:1994',
'T-250|ar|HK100123:1986 HK100211:1987',
'X-500|ar|JB100165:1979 JB100178:1980 JB100194:1981 JB100214:1982 JB100312:1988 JB100341:1989 JB100373:1990 JB100389:1991 JB100421:1992 JB100173:1993 AK500008:1994',
'X-700|ar|AK700028:1994',
'X-701 / X-702|ar|JD100235:1979',
'Starfire IV / SF-4|sf|GA100898:1979 GA100911:1980 GA100982:1981 GA100982:1982 GA101002:1990 GA101072:1991 GA101115:1992 GA101147:1993 AG000014:1994',
'Bluesbird|so|BJ100060:1985 BJ100215:1986 BJ100216:1987',
'Brian May|so|BHM150:1984 BHM286:1985 BMH316:1986 BM20022:1993 BM00415:1994',
'Brian May Signature|so|ME00316:1994',
'Brian May Special|so|BHM30114:1994',
'Brian May Standard|so|BHD00039:1994',
'Detonator|so|JH000341:1984 JH100580:1985 JH000605:1990',
'Liberator|so|JK000085:1979 JK000206:1980',
'Mark II|kl|CA100657:1979 CA100689:1980 CA100733:1981 CA100743:1982',
'Mark III|kl|CB100406:1979 CB100425:1980 CB100461:1981 CB100463:1982',
'Mark IV|kl|CC100253:1979 CC100270:1980',
'Mark V|kl|CD100156:1979 CD100176:1980 CD100184:1981 CD100185:1982',
'Nightbird|so|BL100104:1985 BL100324:1986',
'Nightbird I|so|BE100083:1987 BC100103:1988',
'Nightbird II|so|BL100426:1987 BL100489:1988 BL100530:1989',
'Nightbird CU|so|BL100597:1990 BL100626:1991 BL100634:1992',
'Nightbird DX|so|LC000015:1990 LC000020:1991',
'Nightbird ST|so|LB000015:1990 LB000020:1991',
'Nightingale|so|JL000040:1979 JL000082:1980',
'Prestige CL|so|JK000025:1990 JK000038:1991 JK000044:1992',
'Prestige EX|so|JL000011:1990 JL000016:1991 JL000037:1992',
'Prestige ST|so|JH000089:1990 JH000120:1991 JH000172:1992',
'Pro 4|so|AL040139:1994',
'Pro 5|so|AL050078:1994',
'Prototypes|so|FF000015:1990 FF000019:1991 FF000036:1992 FF000057:1993 FB000004:1994',
'S-280 / S-281 Flyer|so|HC100481:1984 HC101039:1985 HC101493:1986',
'S-282|so|HE100047:1984',
'S-284 Aviator|so|HG100101:1984 HG100435:1985 HG100637:1986 HG100638:1987',
'S-285|so|GK100011:1986',
'S-4CE|so|KE000042:1992 AE040103:1994',
'S-100|so|FB000132:1994',
'Songbird|so|KK001267:1990 KK001352:1991 KK001847:1992 KK002243:1993 FB000132:1994',
'Studio 24|so|GL100030:1986',
'X-79 Skyhawk|so|AD101705:1979 AD101790:1980',
'X-80|so|HD100129:1979 HD100172:1980',
'X-82|so|JF100460:1979',
'X-88|so|HF100285:1979 HF100457:1980',
'X-92|so|HH129:1979',
'X-100|so|HJ100004:1979 HJ100095:1980',
'X-160 / X-161|so|HJ000005:1988 HJ000126:1989 HJ000154:1990 HJ000176:1991 HJ000261:1992 HJ000302:1993 AK160031:1994',
'X-170|ar|HL100014:1980 HL100076:1981 HL100230:1982 HL100471:1988 HL100558:1989 HL100636:1990 HL100660:1991 HL100717:1992 HL100765:1993 AK170059:1994',
'X-2000 / X-4000|so|CL000053:1992 CL000054:1993',
'B-30 / B-30E|ba|B300100:1987 B300230:1988 B300310:1989 B300373:1990 B300425:1991 B300590:1992 B300727:1993 AB300132:1994',
'B-50|ba|BA100002:1979 BA100012:1980 BA100168:1981 BA100212:1982 BA100249:1983 BA100269:1984 BA100306:1985 BA100326:1986 BA100212:1987 BA100249:1988 BA300310:1989',
'B-301 / B-302|ba|BB100400:1979 BB100846:1980',
'B-301A / B-302A|ba|BC100061:1979 BC100196:1980 BB100235:1981',
'B-401 / B-402|ba|BD100212:1980 BD100335:1981',
'B-4E|ba|LD000271:1993 AB040487:1994',
'B-500CE|ba|KF000018:1992 KF000061:1993',
'Ashbory|ba|AJ23:1986 AJ1109:1987 AJ1235:1988',
'FS-46 Bass|ba|BF100008:1983',
'SB-600 / SB-602 / SB-603|ba|BE100050:1983 BE100446:1984 BE101135:1985 BE101726:1986 BE102702:1987 BE103519:1988 BE103826:1989',
'SB-604|ba|BH100266:1983 BH100616:1984 BH100725:1987 BH100744:1988',
'SB-605 / Pilot|ba|BK100177:1986 BK100290:1987 BK100435:1988 BK100524:1989 BK100569:1990 BK100594:1991 BK100748:1992 BK100783:1993',
'SB-608|ba|BG100068:1984 BG100116:1985',
'SB-902 / Pilot|ba|JE1000153:1988 JE000186:1989 JE000195:1990 JE000230:1991 JE000374:1992 JE000404:1993',
'SB-905|ba|JF000009:1989',
'Pilot SB-602|ba|BE103981:1990 BE104111:1991 BE104420:1992 BE104434:1993'
  ];

  var DATEN_95 = [
'D-4|dr|AD042117-AD044518:1995 AD044518-AD048099:1996 AD048100-AD401129:1997',
'D-4E|dr|AD042117-AD044518:1995',
'D-4/12|dr|AD420369-AD420802:1995 AD421508-AD421738:1997',
'D-6E / D-6HG / DV-6|dr|AD060702-AD061343:1995',
'D-6 / D-7|dr|AD060702-AD061343:1995',
'D-15|dr|D153520-D153520:1995',
'D-25|dr|AD042117-AD044518:1995 AD044518-AD048099:1996 AD048100-AD401129:1997',
'D-25/12|dr|AD420369-AD420802:1995 AD421508-AD421738:1997',
'D-26|dr|AD260001-AD260458:1995',
'D-30|dr|AD300185-AD300301:1995',
'D-30BLD|dr|AD300302-AD300348:1996 AD300349-AD300784:1997',
'D-50|dr|D501107-D501107:1995',
'D-55|dr|AD550115-AD550220:1995 AD550221-AD550412:1996 AD550413-AD550691:1997',
'D-60|dr|AD600029-AD600043:1995',
'D-100 / D-100C|dr|AD100015-AD100022:1995 AD100023-AD100039:1996 AD100040-AD100049:1997',
'DC-1|dr|AD110842-AD111713:1995',
'DCE-1|dr|AD110842-AD111713:1995 AD111714-AD113572:1996 AD113573-AD114800:1997',
'DCE-1HG|dr|AD113573-AD114800:1997',
'DC-5|dr|FC050299-FC050578:1995 FC050579-FC050964:1996',
'DCE-5|dr|FC050965-FC051258:1997',
'DC-130|dr|FD000020-FD000022:1995',
'DV-6HR|dr|AD061343-AD062106:1996 AD062107-AD062419:1997',
'DV-6HG|dr|AD062107-AD062419:1997',
'DV-52|dr|AD520446-AD520945:1995 AD520946-AD521850:1996 AD521850-AD522272:1997',
'DV-52HG|dr|AD520446-AD520945:1995 AD520946-AD521850:1996 AD521850-AD522272:1997',
'DV-62|dr|AD620146-AD620146:1995',
'DV-72|dr|AD720197-AD720197:1995',
'DV-73|dr|AD730015-AD730052:1995',
'DV-74|dr|AD740008-AD740022:1996',
'DV-76|dr|AD760010-AD760010:1995',
'DV-82|dr|FK000001-FK000001:1995',
'F-4CE|ft|AF040802-AF041355:1995 AF041356-AF042131:1996 AF042131-AF042598:1997',
'F-5 / F-5CE|ft|AF050201-AF050353:1995 AF050354-AF050614:1996 AF050615-AF050660:1997',
'F-20|ft|AF200050-AF200131:1995',
'F-30|ft|AF300153-AF300153:1995',
'F-50|ft|AF500013-AF500015:1995',
'F-65CE|ft|AF650119-AF650237:1995 AF650238-AF650398:1996 AF650398-AF650556:1997',
'FF-5 / FF-5CE|ft|AF150120-AF150143:1995',
'JA-100/12C|ju|AJ120005-AJ120012:1996',
'JF-4|ju|AJ040388-AJ040424:1995',
'JF-4/12|ju|AJ420064-AJ420064:1995',
'JF-30|ju|AJ300330-AJ300779:1995 AJ300780-AJ301720:1996 AJ301720-AJ302129:1997',
'JF-30/12|ju|AJ320241-AJ320592:1995 AJ320593-AJ321101:1996 AJ321102-AJ321291:1997',
'JF-55|ju|AJ550130-AJ550293:1995 AJ550294-AJ550483:1996 AJ550484-AJ550613:1997',
'JF-55/12|ju|AJ520063-AJ520175:1995 AJ520176-AJ520253:1996 AJ520254-AJ520300:1997',
'JF-65/12|ju|AJ620091-AJ620188:1995 AJ620188-AJ620304:1996 AJ620305-AJ620369:1997',
'JF-100|ju|AJ100028-AJ100041:1996 AJ100042-AJ100046:1997',
'JF-200|ju|AJ120006-AJ120007:1995',
'JV-72|ju|FJ720019-FJ720023:1995',
'Artist Award|ar|AA000040-AA000089:1995 AA000089-AA000105:1996 AA000106-AA000158:1997',
'A-25|ar|AF250272-AF250893:1996 AF250894-AF250896:1997',
'A-50|ar|AF500079-AF500194:1996 AF500195-AF500209:1997',
'Starfire IV / SF-4|sf|AG000015-AG000023:1995 AG000024-AG000219:1996 AG000220-AG000937:1997',
'Starfire II / III|sf|AG300001-AG301083:1997',
'X-500|ar|AK500009-AK500010:1995',
'X-700|ar|AK700029-AK700069:1995 AK700070-AK700118:1996 AK700119-AK700213:1997',
'Brian May BM01|so|BHP00004-BHP00057:1995',
'Pro 5|so|AL050079-AL050096:1995',
'Prototypes|so|JJ000001-JJ000009:1995',
'S-100|so|FB000133-FB000194:1995 FB000195-FB000378:1996 FB000379-FB000770:1997',
'S-4CE / Songbird|so|AE040104-AE040343:1995 AE040541-AE040672:1997',
'X-150|so|AK150001-AK150004:1997',
'X-170|ar|AK170060-AK170138:1995 AK170139-AK170401:1996 AK170401-AK170799:1997',
'B-4E|ba|AB040488-AB040714:1995 AB040714-AB041044:1996 AB041045-AB041257:1997',
'B-30 / B-30E|ba|AB300133-AB300207:1995 AB300208-AB300286:1996 AB300287-AB301349:1997'
  ];
  var HEUTE = new Date().getFullYear();
  var MONATE = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'The numbering scheme is documented.'},
    wahrscheinlich: {punkte:'●●○', text:'Dating probable', erkl:'The year boundaries come from incomplete production lists.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain classification', erkl:'The reading is not certain.'}
  };
  var GRUPPEN = {dr:'Dreadnought', ft:'Flat-Top', ju:'Jumbo', zw:'Twelve-string', ar:'Archtop and hollowbody', sf:'Starfire and semi', kl:'Classic (Mark)', so:'Solidbody', ba:'Bass'};
  var NOTIZEN = {
    'X-79 Skyhawk':'According to dealer documentation the X-79 was built from 1981 to 1986; the list gives 1979 and 1980. The year is uncertain for this model.'
  };
  /* Sonderfälle aus Foren und Händlerangeboten (Stand Okt. 2026): Präfixnummern über das
     Listenende 1969 hinaus, aus der Übergangszeit Hoboken -> Westerly. Quelle je Eintrag. */
  var BELEGE = {
    'OJ':[['OJ1644','1970','Owner’s statement on the Let’s Talk Guild forum, Hoboken label, built in Westerly'],['OJ2116','Early 1970','Dealer listing'],
          ['OJ2270','1969/70','Assessment on the Let’s Talk Guild forum, probably Westerly'],['OJ2314','1969/70','Dealer listing, Hoboken label']]
  };

  /* ---------- Listen einlesen ---------- */
  function zerlege(s){ var m = String(s).match(/^(.*?[A-Z])(\d+)$/) || String(s).match(/^()(\d+)$/); return m ? {p:m[1], n:parseInt(m[2],10), l:m[2].length} : null; }
  var MODELLE = {};     // name -> {gruppe, eintraege:[{aera, art, p, l, von, bis, jahr}]}
  function modell(name, gr){ if (!MODELLE[name]) MODELLE[name] = {name:name, gruppe:gr, e:[]}; return MODELLE[name]; }
  DATEN_65.forEach(function(z){
    var t = z.split('|'), m = modell(t[0], t[1]), teile = t[2].split(' '), p = teile.shift();
    teile.forEach(function(x){ var a = x.match(/^(\d+)-(\d+):(\d{4})$/); if (!a) return;
      m.e.push({aera:'65', art:'bereich', p:p, l:0, von:+a[1], bis:+a[2], jahr:+a[3]}); });
  });
  DATEN_79.forEach(function(z){
    var t = z.split('|'), m = modell(t[0], t[1]);
    t[2].split(' ').forEach(function(x){ var a = x.split(':'), s = zerlege(a[0]); if (!s) return;
      m.e.push({aera:'79', art:'grenze', p:s.p, l:s.l, bis:s.n, roh:a[0], jahr:+a[1]}); });
  });
  DATEN_95.forEach(function(z){
    var t = z.split('|'), m = modell(t[0], t[1]);
    t[2].split(' ').forEach(function(x){ var a = x.match(/^(\w+)-(\w+):(\d{4})$/); if (!a) return;
      var v = zerlege(a[1]), b = zerlege(a[2]); if (!v || !b || v.p !== b.p) return;
      m.e.push({aera:'95', art:'bereich', p:v.p, l:v.l, von:v.n, bis:b.n, jahr:+a[3], roh:a[1]+' to '+a[2]}); });
  });

  /* ---------- Suche in Modelllisten ---------- */
  function inListe(name, s, nurSicher){
    var m = MODELLE[name], z = zerlege(s); if (!z) return [];
    var out = [];
    // Bereiche (1965–69 ohne feste Stellenzahl, 1995–97 mit)
    m.e.filter(function(e){ return e.art==='bereich' && e.p===z.p && (e.l===0 ? z.l<=4 : e.l===z.l); }).forEach(function(e){
      if (z.n >= e.von && z.n <= e.bis) out.push({modell:name, jahr:e.jahr, aera:e.aera, beleg:(e.roh || e.p+e.von+' to '+e.p+e.bis)});
    });
    // Übergang 1969/70: Präfixnummern jenseits des letzten Listeneintrags von 1969
    var e65 = m.e.filter(function(e){ return e.aera==='65' && e.p===z.p && z.l<=4; });
    if (e65.length && !out.length){
      var ende = e65.reduce(function(a,b){ return b.bis > a.bis ? b : a; });
      if (z.n > ende.bis && ende.jahr === 1969 && z.n <= ende.bis * 2 + 500){
        var bl = (BELEGE[z.p] || []).map(function(b){ return b[0]+' '+b[1]+' ('+b[2]+')'; });
        out.push({modell:name, jahr:'late 1969 or 1970', aera:'65', uebergang:true,
          beleg:'The lists end in 1969 at '+z.p+ende.bis+'. Higher numbers with this prefix were issued during the transition, when Guild moved from Hoboken to Westerly and switched to consecutive numbers in 1970.'+(bl.length ? ' Comparable cases: '+bl.join('; ')+'.' : '')});
      }
    }
    // Jahresgrenzen 1979–94: erste Jahresgrenze, die die Nummer einschließt
    var g = m.e.filter(function(e){ return e.art==='grenze' && e.p===z.p && e.l===z.l; }).sort(function(a,b){ return a.jahr-b.jahr; });
    // Gleicher Nummernblock: führende Ziffern müssen zur Grenze passen
    // (ab 1994 steckt die Modellnummer in den ersten Ziffern, z. B. AD55… = D-55)
    function block(nr){ var t = String(nr), k = Math.max(1, z.l - 4); while (t.length < z.l) t = '0'+t; return t.slice(0, k); }
    var meinBlock = String(s).slice(z.p.length, z.p.length + Math.max(1, z.l - 4));
    g = g.filter(function(e){ return block(e.bis) === meinBlock; });
    if (g.length){
      var max = Math.max.apply(null, g.map(function(e){ return e.bis; })), treffer = false;
      for (var i = 0; i < g.length && z.n <= max; i++){
        if (g[i].bis >= z.n){
          var vor = i > 0 ? g[i-1] : null;
          out.push({modell:name, jahr:g[i].jahr, aera:'79', spaetestens:!vor,
            beleg: (vor ? 'Last known number '+vor.jahr+': '+vor.roh+'. ' : '') + 'Last known number '+g[i].jahr+': '+g[i].roh+'.'});
          treffer = true; break;
        }
      }
      if (!treffer && z.n > max && !nurSicher){
        var letzte = g.filter(function(e){ return e.bis === max; }).pop();
        out.push({modell:name, jahr:letzte.jahr, aera:'79', danach:true,
          beleg:'The number is above the last known number '+letzte.jahr+' ('+letzte.roh+'). List entries are missing for later years.'});
      }
    }
    return out;
  }

  /* ---------- Formate mit eigener Logik ---------- */
  function tagDatum(jahr, tag){ var d = new Date(Date.UTC(jahr,0,1)); d.setUTCDate(tag); return d.getUTCFullYear()===jahr ? d.getUTCDate()+' '+MONATE[d.getUTCMonth()]+' '+jahr : null; }
  var FORMATE = [
    { id:'seq60', aufbau:'Digits only, 12036 to 38636', zeitraum:'1960–1964', werk:'New York and Hoboken', status:'belegt',
      re:/^(\d{5})$/, labels:['Serial number'],
      deute:function(g){ var n = +g[0], T = [[12036,14713,1960],[14714,18419,1961],[18420,22722,1962],[22723,28943,1963],[28944,38636,1964]];
        for (var i=0;i<T.length;i++) if (n>=T[i][0] && n<=T[i][1]) return {jahr:T[i][2], ort:'USA', text:'Consecutive number across all models'};
        return null; }},
    { id:'seq70', aufbau:'Digits only, 46696 to 211877', zeitraum:'1970–Sept. 1979', werk:'Westerly, Rhode Island', status:'belegt',
      re:/^(\d{5,6})$/, labels:['Serial number'],
      deute:function(g){ var n = +g[0], T = [[46696,50978,1970],[50979,61463,1971],[61464,75602,1972],[75603,95496,1973],[95497,112803,1974],[112804,130304,1975],[130305,149625,1976],[149626,169867,1977],[169868,195067,1978],[195068,211877,1979]];
        for (var i=0;i<T.length;i++) if (n>=T[i][0] && n<=T[i][1]) return {jahr:T[i][2], ort:'USA (Westerly)', text:'Consecutive number across all models'};
        return null; }},
    { id:'tacoma', aufbau:'T + year letter + 3 digits day + 3 digits', zeitraum:'2005–2008', werk:'Tacoma, Washington', status:'belegt',
      re:/^(T)([IJKL])(\d{3})(\d{3})$/, labels:['Factory','Year','Day of the year','Number of the day'],
      deute:function(g){ var j = 2005 + 'IJKL'.indexOf(g[1]), d = tagDatum(j, +g[2]); if (!d || +g[2] < 1) return null;
        return {jahr:j, datum:d, ort:'USA (Tacoma)', nummer:g[3]}; }},
    { id:'newhartford', aufbau:'N + year letter + 3 digits day + 3 digits', zeitraum:'Dec. 2008–2014', werk:'New Hartford, Connecticut', status:'belegt',
      re:/^(N)([L-R])(\d{3})(\d{3})$/, labels:['Factory','Year','Day of the year','Number of the day'],
      deute:function(g){ var j = 2008 + 'LMNOPQR'.indexOf(g[1]), d = tagDatum(j, +g[2]); if (!d || +g[2] < 1) return null;
        return {jahr:j, datum:d, ort:'USA (New Hartford)', nummer:g[3]}; }},
    { id:'oxnard', aufbau:'C + 2 digits year + serial number', zeitraum:'from 2015', werk:'Oxnard, California', status:'belegt',
      re:/^(C)(\d{2})(\d{3,6})$/, labels:['Factory','Year','Serial number'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2015 || j > HEUTE) return null; return {jahr:j, ort:'USA (Oxnard)', nummer:g[2]}; }},
    { id:'corona', aufbau:'C + model code + digits', zeitraum:'2001–2004', werk:'Corona, California', status:'unbestaetigt',
      re:/^(C[A-Z]{1,3})(\d{3,6})$/, labels:['Model code','Serial number'],
      deute:function(g){ var bek = {CUP:'F-512', CUB:'F-412', CPM:'D-25', CB:'X-160 Rockabilly'}[g[0]];
        return {jahr:null, zeitraumText:'2001 to 2004', ort:'USA (Corona)', nummer:g[1], text: bek ? 'Known code for '+bek : 'Code not reliably assigned to a model',
          notiz:'Corona numbers run per model and contain no year. The Corona period follows from the C prefix.'}; }},
    { id:'gad', aufbau:'10 digits: year, month, factory number', zeitraum:'2004–2015', werk:'China (GAD-series)', status:'wahrscheinlich',
      re:/^(\d{2})(\d{2})(\d{6})$/, labels:['Year','Month','Werksnummer'],
      deute:function(g){ var j = 2000 + +g[0], m = +g[1]; if (j < 2004 || j > 2015 || m < 1 || m > 12) return null;
        return {jahr:j, monat:m-1, ort:'China', nummer:g[2], notiz:'Applies to the factory number inside on the neck block. The round GAD number on the label contains no date.'}; }},
    { id:'newark', aufbau:'KSG, KWM, KC or I + 2 digits year + number', zeitraum:'from 2013', werk:'Newark St. Collection', status:'wahrscheinlich',
      re:/^(KSG|KWM|KC|I)(\d{2})(\d{3,8})$/, labels:['Factory','Year','Serial number'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2013 || j > HEUTE) return null;
        var f = {KSG:'SPG, South Korea', KWM:'World Musical, South Korea', KC:'Cort, South Korea', I:'Indonesia'}[g[0]];
        return {jahr:j, ort:f, nummer:g[2]}; }},
    { id:'westerlyc', aufbau:'G, G1 or G2 + 2 digits year + number', zeitraum:'from 2015', werk:'Westerly Collection, China', status:'wahrscheinlich',
      re:/^(G1|G2|G)(\d{2})(\d{3,8})$/, labels:['Code','Year','Serial number'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2015 || j > HEUTE) return null; return {jahr:j, ort:'China', nummer:g[2]}; }}
  ];

  function deuteFormate(s){
    var out = [];
    FORMATE.forEach(function(f){ var m = s.match(f.re); if (!m) return; var g = m.slice(1), d = f.deute(g); if (!d) return;
      d.f = f; d.segmente = g.map(function(t,i){ return [t, f.labels[i]]; }); out.push(d); });
    return out;
  }
  function alleListen(s){
    var out = [];
    Object.keys(MODELLE).forEach(function(n){ out = out.concat(inListe(n, s, true)); });
    return out;
  }
  /* ---------- Darstellung ---------- */
  var AERA = {'65':'Model numbers 1965–1969', '79':'Model numbers Oct. 1979–1994', '95':'Model numbers 1995–1997'};
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/]/g,''); }
  function sicher(st){ var x = STATUS[st]; return '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+x.punkte+'</span><span><b>'+x.text+'.</b> '+x.erkl+'</span></p>'; }
  function anatomie(seg){ return '<div class="anatomie" aria-hidden="true">'+seg.map(function(sg){ return '<div class="seg"><span class="zeichen">'+esc(sg[0])+'</span><span class="was">'+esc(sg[1])+'</span></div>'; }).join('')+'</div>'; }
  function daten(r){ return '<dl class="daten">'+r.map(function(x){ return '<div><dt>'+esc(x[0])+'</dt><dd'+(x[2]?' class="mono"':'')+'>'+esc(x[1])+'</dd></div>'; }).join('')+'</dl>'; }

  function karteListe(t, s){
    var z = zerlege(s), st = t.aera==='65' ? 'belegt' : 'wahrscheinlich';
    var jahr = t.danach ? 'after '+t.jahr : (t.spaetestens ? 'by ' : '') + t.jahr;
    return '<article class="deutung"><h3>Guild '+esc(t.modell)+', '+jahr+'</h3>'
      + '<p class="format">'+AERA[t.aera]+'</p>'
      + anatomie([[z.p,'Model code'],[String(s).slice(z.p.length),'Serial number']])
      + daten([['Year', jahr],['Model', t.modell],['Factory', t.aera==='65' ? 'Hoboken or Westerly' : 'Westerly, Rhode Island']])
      + '<p class="notiz">'+esc(t.beleg)+(t.spaetestens ? ' No boundary is known for earlier years.' : '')+'</p>'
      + (NOTIZEN[t.modell] ? '<p class="notiz"><b>Achtung:</b> '+esc(NOTIZEN[t.modell])+'</p>' : '')
      + sicher(NOTIZEN[t.modell] || t.danach || t.uebergang ? 'unbestaetigt' : st) + '</article>';
  }
  function karteFormat(d){
    var r = [];
    if (d.datum) r.push(['Build date', d.datum]);
    else if (d.jahr) r.push(['Year', d.jahr]);
    else if (d.zeitraumText) r.push(['Period', d.zeitraumText]);
    if (d.monat != null) r.push(['Month', MONATE[d.monat]]);
    r.push(['Origin', d.ort]);
    if (d.text) r.push(['Hinweis', d.text]);
    var titel = 'Guild, ' + (d.datum || d.jahr || d.zeitraumText);
    return '<article class="deutung"><h3>'+esc(titel)+'</h3><p class="format">'+esc(d.f.werk)+', '+esc(d.f.zeitraum)+'</p>'
      + anatomie(d.segmente) + daten(r) + (d.notiz ? '<p class="notiz">'+esc(d.notiz)+'</p>' : '') + sicher(d.f.status) + '</article>';
  }

  function zeigen(roh, name){
    var s = normal(roh); name = name || '';
    if (!s) return '';
    var formate = deuteFormate(s);
    var eigene = name ? inListe(name, s) : [];
    var andere = alleListen(s).filter(function(t){ return t.modell !== name; });
    var html = '', anz = formate.length + eigene.length;

    if (anz === 1){
      var e = eigene[0] || formate[0];
      html += '<p class="meldung">Your Guild was built '+(e.datum ? 'on '+e.datum : (e.jahr ? (e.danach ? 'after ' : e.spaetestens ? 'by ' : 'in about ')+e.jahr : 'between 2001 and 2004'))+'.</p>';
    } else if (anz > 1){
      html += '<p class="meldung">“'+esc(s)+'” matches '+anz+' readings.</p>';
    } else if (name && andere.length){
      html += '<p class="meldung">In the lists for the '+esc(name)+', “'+esc(s)+'” doesn’t appear.</p>';
    } else if (!name && andere.length){
      html += '<p class="meldung">“'+esc(s)+'” is a model number. The year depends on which model you have.</p>';
    } else {
      html += '<p class="meldung">“'+esc(s)+'” doesn’t match any of the stored schemes.</p>'
        + '<div class="merk">Check that the number is complete and look out for mix-ups such as <b>0 and O</b>. No lists are stored for the years before 1960 or for 1998 to 2000.</div>';
    }
    html += eigene.map(function(t){ return karteListe(t, s); }).join('');
    html += formate.map(karteFormat).join('');

    if (andere.length){
      var k = andere.slice(0, 24);
      html += '<p class="sonder-titel">'+(name ? 'Also matches other models' : 'Possible models')+'</p>'
        + '<p>'+(name ? 'If the model has a different name than you thought, these lists may apply.' : 'Choose your model above to get a clear reading. These model lists contain your number:')+'</p>'
        + '<div class="kandidaten">' + k.map(function(t){
            return '<button type="button" class="kand" data-modell="'+esc(t.modell)+'"><span>'+esc(t.modell)+'</span><span class="kj">'+(t.spaetestens?'to ':'')+t.jahr+'</span></button>'; }).join('') + '</div>'
        + (andere.length > k.length ? '<p class="notiz">and '+(andere.length-k.length)+' weitere.</p>' : '');
    }
    return html;
  }

  var OPTIONEN = Object.keys(GRUPPEN).map(function(gk){
    var namen = Object.keys(MODELLE).filter(function(n){ return MODELLE[n].gruppe === gk; }).sort(function(a,b){ return a.localeCompare(b,'de',{numeric:true}); });
    if (!namen.length) return '';
    return '<optgroup label="'+esc(GRUPPEN[gk])+'">'+namen.map(function(n){ return '<option value="'+esc(n)+'">'+esc(n)+'</option>'; }).join('')+'</optgroup>';
  }).join('');
  var Z = [
    ['Only digits','1960–1964','consecutive across all models','belegt'],
    ['Two letters + 3–4 digits','1965–1969','own series per Model','belegt'],
    ['Only digits','1970–Sept. 1979','consecutive across all models','belegt'],
    ['Model code + 6 digits','Oct. 1979–1994','own series per Model, year boundaries','wahrscheinlich'],
    ['Model code + 6 digits','1995–1997','own series per Model','wahrscheinlich'],
    ['C + model code + digits','2001–2004','Corona, no year','unbestaetigt'],
    ['T + year + day + number','2005–2008','Tacoma, to the day','belegt'],
    ['N + year + day + number','Dec. 2008–2014','New Hartford, to the day','belegt'],
    ['C + year + number','from 2015','Oxnard','belegt'],
    ['Import lines (GAD, Newark St., Westerly Collection)','from 2004','Year usually in the number','wahrscheinlich']
  ];
  var TABELLE = '<thead><tr><th>Structure</th><th>Period</th><th>Principle</th><th>Certainty</th></tr></thead><tbody>' + Z.map(function(z){ var st = STATUS[z[3]];
    return '<tr><td>'+esc(z[0])+'</td><td>'+esc(z[1])+'</td><td>'+esc(z[2])+'</td><td><span class="punkte" aria-hidden="true">'+st.punkte+'</span> '+st.text+'</td></tr>'; }).join('') + '</tbody>';
  function findeModell(txt){ // Modell vom Foto grob zuordnen
    if (!txt) return '';
    var k = function(x){ return String(x).toUpperCase().replace(/[^A-Z0-9]/g,''); }, t = k(txt), best = '';
    Object.keys(MODELLE).forEach(function(n){ n.split(' / ').forEach(function(teil){ var kt = k(teil); if (kt && (t === kt || t.indexOf(kt) === 0) && kt.length > k(best).length) best = n; }); });
    return best;
  }
  return {ergebnis:zeigen, tabelle:TABELLE, optionen:OPTIONEN, modelle:Object.keys(MODELLE).length, findeModell:findeModell,
    kurz:function(roh){ var s = normal(roh); if (!s) return [];
      var out = deuteFormate(s).map(function(d){ return {text:d.f.werk+': '+(d.datum || d.jahr || d.zeitraumText), status:d.f.status}; });
      var n = alleListen(s).length; if (n) out.push({text:'Model number, fits '+n+' Modellliste'+(n > 1 ? 'n' : ''), status:'wahrscheinlich'});
      return out; }};
})();


var BF_PRS = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'Prefix and serial number match according to the PRS table.'},
    wahrscheinlich: {punkte:'●●○', text:'Dating probable', erkl:'The number is at a year boundary, or the scheme has been extrapolated.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain classification', erkl:'Prefix and number don’t match cleanly.'}
  };

  /* ===== Tabellen nach PRS Support „Year Identification“ (Stand Feb. 2025) =====
     Korrektur: Set-Neck 2023 beginnt in der Quelle mit „035906“, gemeint ist 354906. */
  var SETNECK = [[1,400,1985],[401,1700,1986],[1701,3500,1987],[3501,5400,1988],[5401,7600,1989],[7601,10100,1990],
    [10101,12600,1991],[12601,15000,1992],[15001,17900,1993],[17901,20900,1994],[20901,24600,1995],[24601,29500,1996],
    [29501,34600,1997],[34601,39100,1998],[39101,44499,1999],[44500,52199,2000],[52200,62199,2001],[62200,72353,2002],
    [72354,82254,2003],[82255,92555,2004],[92556,103103,2005],[103104,114940,2006],[114941,132401,2007],[132402,146419,2008],
    [146420,159132,2009],[159133,170591,2010],[170592,183862,2011],[183863,196410,2012],[196411,206059,2013],[206060,215491,2014],
    [215492,224954,2015],[224955,236147,2016],[236148,248633,2017],[248634,271078,2018],[271079,298384,2019],[298385,315748,2020],
    [315749,340165,2021],[340166,354905,2022],[354906,363798,2023],[375043,397950,2024]];
  var CE = [[1,270,1988],[271,1830,1989],[1831,3200,1990],[3201,4540,1991],[4541,7090,1992],[7091,8820,1993],[8821,10700,1994],
    [10701,13000,1995],[13001,14680,1996],[14681,17130,1997],[17131,19580,1998],[19581,20749,1999],[20750,21599,2000],
    [21600,23199,2001],[23200,25389,2002],[25390,26399,2003],[26400,27900,2004],[27901,29377,2005],[29378,31800,2006],
    [31801,32783,2007],[32784,33881,2008]];
  var EG = [[1,920,1990],[921,1290,1991],[1291,2070,1992],[2071,2870,1993],[2871,3190,1994],[3191,3300,1995]];
  var SA = [[1,410,1997],[411,760,1998],[761,969,1999],[970,1179,2000],[1180,1399,2001],[1400,1899,2002],[1900,2099,2003],
    [2100,2287,2004],[2288,2700,2005],[2701,2800,2006],[2801,3055,2007],[3056,3256,2008],[3257,3312,2009]];
  var BASS_BOLT = [[1,30,1989],[31,140,1990],[141,200,1991]];
  var BASS_SET = [[1,230,1986],[1,230,1987],[231,350,1988],[351,680,1989],[681,730,1990],[731,800,1991]];
  var EB = [[7,72,2000],[73,199,2001],[200,422,2002],[423,501,2003],[502,650,2004]];
  var S2 = [[1,3820,2013],[3821,10529,2014],[10530,17390,2015],[17391,23214,2016],[23215,27902,2017],[27903,36779,2018],
    [36780,43719,2019],[43719,49421,2020],[49422,59387,2021],[59388,65338,2022],[65339,67488,2023],[71820,78569,2024]];

  function jahreIn(tab, n){ return tab.filter(function(r){ return n >= r[0] && n <= r[1]; }).map(function(r){ return r[2]; }); }
  function nachbarn(tab, n){ // nächstliegende Jahre, wenn die Nummer in einer Lücke liegt
    var vor = null, nach = null;
    tab.forEach(function(r){ if (r[1] < n && (!vor || r[1] > vor[1])) vor = r; if (r[0] > n && (!nach || r[0] < nach[0])) nach = r; });
    return [vor && vor[2], nach && nach[2]].filter(Boolean);
  }

  /* Deutung „Jahresziffer + Code + laufende Nummer“ mit Gegenprobe */
  function gegenprobe(tab, praefix, n){
    var min = Math.min.apply(null, tab.map(function(r){ return r[0]; })), max = Math.max.apply(null, tab.map(function(r){ return r[1]; }));
    if (n < min || n > max) return null; // außerhalb der Tabelle keine Deutung
    var direkt = jahreIn(tab, n), lueck = direkt.length ? [] : nachbarn(tab, n);
    var passt = direkt.filter(function(j){ return j % 10 === praefix; });
    if (passt.length) return {jahre:passt, status:'belegt'};
    var nah = direkt.concat(lueck).map(function(j){ return [j-1, j, j+1]; }).reduce(function(a,b){ return a.concat(b); }, [])
      .filter(function(j, i, a){ return j % 10 === praefix && a.indexOf(j) === i; });
    if (nah.length) return {jahre:nah, status:'wahrscheinlich', grenz:true};
    return null;
  }

  var REGELN = [
    { id:'setneck', name:'Set-Neck (USA)', ort:'Back of headstock', aufbau:'Year digit + 4–6 digits', zeitraum:'1985–2007', beispiel:'7 31234',
      re:/^(\d)(\d{4,6})$/, labels:['Year','Serial number (all set-necks)'],
      deute:function(g){ var r = gegenprobe(SETNECK, +g[0], +g[1]); if (!r) return null; r.jahre = r.jahre.filter(function(j){ return j <= 2007; }); return r.jahre.length ? r : null; }},
    { id:'setneck08', name:'USA models from 2008', ort:'Back of headstock', aufbau:'2 digits year + 6 digits', zeitraum:'from 2008', beispiel:'12 190000',
      re:/^(\d{2})(\d{6})$/, labels:['Year','Serial number'],
      deute:function(g){ var j = 2000 + +g[0]; if (j < 2008 || j > HEUTE) return null;
        var n = +g[1], tab = jahreIn(SETNECK, n), nb = tab.length ? tab : nachbarn(SETNECK, n);
        var setneck = nb.some(function(x){ return Math.abs(x - j) <= 1; });
        return {jahre:[j], status:'belegt', serie: setneck ? 'Set-Neck (Core)' : 'USA-Model',
          notiz: setneck ? 'The serial number fits this year’s set-neck series.' :
            'The year follows reliably from the prefix. The serial number doesn’t belong to the set-neck series, so probably another US model, for example from the bolt-on series.'}; }},
    { id:'hangtag', name:'Serial number without year', ort:'Hang tag, box or invoice', aufbau:'6 digits', zeitraum:'from 2005', beispiel:'242432',
      re:/^(\d{6})$/, labels:['Serial number (set-neck)'],
      deute:function(g){ var n = +g[0], max = SETNECK[SETNECK.length-1][1], letztes = SETNECK[SETNECK.length-1][2]; if (n < 100000) return null;
        var tip = ' Applies to Core models with a glued-in neck. S2, bolt-on and SE have their own number ranges; if in doubt, the full number on the headstock shows the year.';
        var d = jahreIn(SETNECK, n);
        if (d.length) return {jahre:d, status:'belegt', serie:'Set-Neck (Core)',
          notiz:'With set-neck models the number keeps counting over the years, and PRS publishes the range for each year. The headstock carries the same number with the year in front'+(d[0] >= 2008 ? ', hier also '+String(d[0]).slice(2)+' '+g[0] : '')+'.'+tip};
        if (n > max){ var j = []; for (var y = letztes + 1; y <= HEUTE; y++) j.push(y);
          return {jahre:j, status:'wahrscheinlich', serie:'Set-Neck (Core)', notiz:'The number is beyond the last published range (up to '+max+' for '+letztes+'). So it is from a later year.'+tip}; }
        var nb = nachbarn(SETNECK, n);
        return nb.length ? {jahre:nb, status:'wahrscheinlich', serie:'Set-Neck (Core)', notiz:'The number falls in a gap in the PRS table between two years.'+tip} : null; }},
    { id:'ce', name:'CE (neck plate)', ort:'Neck plate', aufbau:'Year digit + 7 or CE + 4–5 digits', zeitraum:'1988–2008', beispiel:'2 7 5000',
      re:/^(\d)(7|CE)(\d{4,5})$/, labels:['Year','Model code CE','Serial number (CE)'],
      deute:function(g){ return gegenprobe(CE, +g[0], +g[2]); }},
    { id:'eg', name:'EG (neck plate)', ort:'Neck plate', aufbau:'Year digit + 5 or EG + 4 digits', zeitraum:'1990–1995', beispiel:'2 5 1500',
      re:/^(\d)(5|EG)(\d{4})$/, labels:['Year','Model code EG','Serial number (EG)'],
      deute:function(g){ return gegenprobe(EG, +g[0], +g[2]); }},
    { id:'sa', name:'Swamp Ash Special (neck plate)', ort:'Neck plate', aufbau:'Year digit + 8 or SA + 5 digits', zeitraum:'1997–2009', beispiel:'3 SA 02000',
      re:/^(\d)(8|SA)(\d{5,6})$/, labels:['Year','Model code SA','Serial number (SA)'],
      deute:function(g){ var r = gegenprobe(SA, +g[0], +g[2]); if (r) r.notiz = 'The first 200 or so Swamp Ash Specials carry a CE number.'; return r; }},
    { id:'bassbolt', name:'Bolt-on-Bass', ort:'Neck plate', aufbau:'Year digit + 4 + 4 digits', zeitraum:'1989–1991', beispiel:'0 4 0100',
      re:/^(\d)(4)(\d{4})$/, labels:['Year','Code Bolt-on-Bass','Serial number'],
      deute:function(g){ return gegenprobe(BASS_BOLT, +g[0], +g[2]); }},
    { id:'bassset', name:'Set-Neck-Bass', ort:'Back of headstock', aufbau:'Year digit + 9 + 4 digits', zeitraum:'1986–1991', beispiel:'9 9 0500',
      re:/^(\d)(9)(\d{4})$/, labels:['Year','Code Set-Neck-Bass','Serial number'],
      deute:function(g){ return gegenprobe(BASS_SET, +g[0], +g[2]); }},
    { id:'eb', name:'Electric Bass', ort:'Back of headstock', aufbau:'Year digit + EB + 5 digits', zeitraum:'2000–2004', beispiel:'2 EB 00300',
      re:/^(\d)(EB)(\d{5})$/, labels:['Year','Code Electric Bass','Serial number'],
      deute:function(g){ return gegenprobe(EB, +g[0], +g[2]); }},
    { id:'s2', name:'S2-series', ort:'Back of headstock', aufbau:'S2 + 6 digits', zeitraum:'from 2013', beispiel:'S2036000',
      re:/^(S2)(\d{6})$/, labels:['Series','Serial number (S2)'],
      deute:function(g){ var n = +g[1], j = jahreIn(S2, n);
        if (j.length) return {jahre:j, status: j.length > 1 ? 'wahrscheinlich' : 'belegt'};
        var nb = nachbarn(S2, n); if (!nb.length) return null;
        if (nb.length === 1) return {jahre:nb, status:'wahrscheinlich', notiz:'The number is beyond the published table.'};
        return {jahre:nb, status:'wahrscheinlich', notiz:'The number falls in a gap in the PRS table between two years.'}; }},
    { id:'se-kr', name:'SE (Korea)', ort:'Back of headstock', aufbau:'Year letter A–U + digits', zeitraum:'2000–2020', beispiel:'F12345',
      re:/^([A-U])(\d{4,8})$/, labels:['Year','Serial number'],
      deute:function(g){ return {jahre:[2000 + 'ABCDEFGHIJKLMNOPQRSTU'.indexOf(g[0])], status:'belegt'}; }},
    { id:'se-id', name:'SE (Indonesia)', ort:'Back of headstock', aufbau:'IA–IE + digits', zeitraum:'2014–2018', beispiel:'IC123456',
      re:/^(I[A-E])(\d{4,8})$/, labels:['Year','Serial number'],
      deute:function(g){ return {jahre:[2014 + 'ABCDE'.indexOf(g[0][1])], status:'belegt'}; }},
    { id:'se-cti', name:'SE (Cor-Tek Indonesia)', ort:'Back of headstock', aufbau:'CTI + year letter + digits', zeitraum:'from 2018', beispiel:'CTIE012345',
      re:/^(CTI)([A-Z])(\d{4,8})$/, labels:['Factory','Year','Serial number'],
      deute:function(g){ var j = 2018 + g[1].charCodeAt(0) - 65; if (j > HEUTE) return null;
        return {jahre:[j], status: j <= 2024 ? 'belegt' : 'wahrscheinlich', notiz: j > 2024 ? 'The PRS table goes up to 2024; the year has been extrapolated from the letter scheme.' : null}; }},
    { id:'se-ctc', name:'SE-acoustic (China)', ort:'Label in the soundhole', aufbau:'CTC + year letter + digits', zeitraum:'from 2017', beispiel:'CTCC01234',
      re:/^(CTC)([A-Z])(\d{4,8})$/, labels:['Factory','Year','Serial number'],
      deute:function(g){ var j = 2017 + g[1].charCodeAt(0) - 65; if (j > HEUTE) return null;
        return {jahre:[j], status: j <= 2023 ? 'belegt' : 'wahrscheinlich', notiz: j > 2023 ? 'The PRS table goes up to 2023; the year has been extrapolated from the letter scheme.' : null}; }},
    { id:'akustik', name:'Acoustic (USA)', ort:'Label in the soundhole', aufbau:'A + 2 digits year + digits', zeitraum:'from 2009', beispiel:'A100300',
      re:/^(A)(\d{2})(\d{3,5})$/, labels:['Acoustic','Year','Serial number'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2009 || j > HEUTE) return null; return {jahre:[j], status:'belegt'}; }},
    { id:'amp', name:'Amplifier', ort:'Back, top right, or sticker', aufbau:'AMP + 2 digits year + digits', zeitraum:'from 2008', beispiel:'AMP090500',
      re:/^(AMP)(\d{2})(\d{3,5})$/, labels:['Unit','Year','Number within the year'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2008 || j > HEUTE) return null; return {jahre:[j], status:'belegt'}; }},
    { id:'spk', name:'Lautsprecherbox', ort:'Back, top right', aufbau:'SPK + 2 digits year + digits', zeitraum:'from 2009', beispiel:'SPK100200',
      re:/^(SPK)(\d{2})(\d{3,5})$/, labels:['Unit','Year','Number within the year'],
      deute:function(g){ var j = 2000 + +g[1]; if (j < 2009 || j > HEUTE) return null; return {jahre:[j], status:'belegt'}; }}
  ];

  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/#]/g,''); }
  var RANG = {belegt:0, wahrscheinlich:1, unbestaetigt:2};
  function deuten(s){
    var out = [];
    REGELN.forEach(function(r){ var m = s.match(r.re); if (!m) return; var g = m.slice(1), d = r.deute(g); if (!d) return;
      d.regel = r; d.segmente = g.map(function(t,i){ return [t, r.labels[i]]; }); out.push(d); });
    out.sort(function(a,b){ return RANG[a.status] - RANG[b.status]; });
    return out;
  }

  /* ===== Darstellung ===== */
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function jahrText(d){ return d.jahre.join(' or '); }
  function karte(d, mehrere){
    var st = STATUS[d.status];
    var seg = d.segmente.map(function(sg){ return '<div class="seg"><span class="zeichen">'+esc(sg[0])+'</span><span class="was">'+esc(sg[1])+'</span></div>'; }).join('');
    var reihen = [['Year', jahrText(d)], ['Series', d.serie || d.regel.name], ['Number is on', d.regel.ort]];
    var dl = '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>';
    var notiz = d.notiz || (d.grenz ? 'The serial number is just outside the year of the year digit. The PRS tables are approximations; this is normal at year boundaries.' : null);
    return '<article class="deutung"><h3>'+(mehrere ? 'Possible: ' : '')+'PRS '+esc(d.serie || d.regel.name)+', '+esc(jahrText(d))+'</h3>'
      + '<p class="format">Format: '+esc(d.regel.aufbau)+' ('+esc(d.regel.zeitraum)+')</p>'
      + '<div class="anatomie" aria-hidden="true">'+seg+'</div>' + dl
      + (notiz ? '<p class="notiz">'+esc(notiz)+'</p>' : '')
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.punkte+'</span><span><b>'+st.text+'.</b> '+st.erkl+'</span></p></article>';
  }

  function zeigen(roh){
    var s = normal(roh);
    if (!s) return '';
    var t = deuten(s), html;
    if (!t.length){
      var praefix = s.match(/^(\d)/);
      html = '<p class="meldung">“'+esc(s)+'” doesn’t match any of the PRS schemes.</p>'
        + '<div class="merk">On the USA models the first digit has to match the year of the serial number. Check that you have the full number and whether it is from the headstock or the neck plate.'
        + (praefix ? ' Die erste digit <b>'+praefix[1]+'</b> stands for a year ending in '+praefix[1]+'.' : '')
        + ' Private Stock instruments also carry their own Private Stock number, which contains no year.</div>';
    } else {
      var mehrere = t.length > 1;
      html = '<p class="meldung">'+(mehrere ? '“'+esc(s)+'” matches '+t.length+' schemes.' : 'Your PRS was built '+(t[0].jahre.length > 1 ? '' : 'in about ')+jahrText(t[0])+'.')+'</p>'
        + t.map(function(d){ return karte(d, mehrere); }).join('')
        + (mehrere ? '<div class="merk"><b>Several readings.</b> What matters is where the number is: back of the headstock or neck plate. Each card names the location for its scheme.</div>' : '');
    }
    return html;
  }

  var TABELLE = '<thead><tr><th>Series</th><th>Structure</th><th>Example</th><th>Period</th><th>Number is on</th></tr></thead><tbody>' + REGELN.map(function(r){
    return '<tr><td>'+esc(r.name)+'</td><td>'+esc(r.aufbau)+'</td><td class="mono">'+esc(r.beispiel)+'</td><td>'+esc(r.zeitraum)+'</td><td>'+esc(r.ort)+'</td></tr>'; }).join('') + '</tbody>';
  return {ergebnis:function(roh){ return zeigen(roh); }, tabelle:TABELLE, formate:REGELN.length, deuten:function(x){ return deuten(normal(x)); }};
})();

/* Gemeinsamer Baukasten für regelbasierte Marken (Fender, Gibson, weitere) */
var BF_REGELMARKE = function(cfg){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'According to the manufacturer’s published tables.'},
    wahrscheinlich: {punkte:'●●○', text:'Dating probable', erkl:'The scheme is documented, but the years overlap or the format is ambiguous.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain classification', erkl:'Only a rough classification is possible.'},
    praefix: {punkte:'●●○', text:'Prefix documented, year not certain', erkl:'The series is identified reliably, but the year can’t be read from the number.'}
  };
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/#]/g,''); }
  function aufzaehlung(t){ var a = String(t).split(' or '); return a.length > 2 ? a.slice(0, -1).join(', ')+' or '+a[a.length-1] : t; }
  function jahresListe(t){ return !!t && /^\d{4}( oder \d{4})*$/.test(t); }
  function zeit(d){ if (d.datum) return d.datum; if (d.anzeige) return d.anzeige; if (d.jahre) return d.jahre; if (d.zeitText) return d.zeitText; if (jahresListe(d.text)) return aufzaehlung(d.text); if (d.von == null) return 'without a year'; return d.von === d.bis ? String(d.von) : d.von+' to '+d.bis; }
  var RANG = {belegt:0, wahrscheinlich:1, praefix:1, unbestaetigt:2};
  if (cfg.art) cfg.regeln.forEach(function(r){ if (!r.art) r.art = cfg.art(r); });

  function deuten(s, wahl, typ){
    var out = [];
    cfg.regeln.forEach(function(r){
      if (wahl && r.art && r.art.indexOf(wahl) < 0) return;
      if (typ && r.typ && r.typ.indexOf(typ) < 0) return;
      var m = s.match(r.re); if (!m) return;
      var g = m.slice(1), d = r.deute(g, s, wahl, typ); if (!d) return;
      [].concat(d).forEach(function(x){
        if (x.von != null && x.von > HEUTE) return;
        if (x.bis != null && x.bis > HEUTE) x.bis = HEUTE;
        x.regel = r; x.status = x.status || r.status;
        x.segmente = x.segmente || g.map(function(t,i){ return [t, r.labels[i]]; });
        out.push(x);
      });
    });
    out.sort(function(a,b){ return RANG[a.status] - RANG[b.status]; });
    return out;
  }
  function karte(d, mehrere){
    var st = STATUS[d.status];
    var reihen = [[d.datum ? (cfg.datumLabel || 'Build date') : (cfg.jahrLabel || 'Year'), zeit(d)]].concat(d.extra || []);
    reihen.push(['Origin', d.ort || d.regel.ort], ['Series', d.serie || d.regel.name]);
    return '<article class="deutung"><h3>'+(mehrere ? 'Possible: ' : '')+esc(cfg.name+' '+(d.serie || d.regel.name)+', '+zeit(d))+'</h3>'
      + '<p class="format">Format: '+esc(d.regel.aufbau)+' ('+esc(d.regel.zeitraum)+')</p>'
      + (d.bedingung || d.regel.bedingung ? '<p class="bedingung">'+esc(d.bedingung || d.regel.bedingung)+'</p>' : '')
      + '<div class="anatomie" aria-hidden="true">'+d.segmente.map(function(sg){ return '<div class="seg"><span class="zeichen">'+esc(sg[0])+'</span><span class="was">'+esc(sg[1])+'</span></div>'; }).join('')+'</div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + (d.notiz || d.regel.notiz ? '<p class="notiz">'+esc(d.notiz || d.regel.notiz)+'</p>' : '')
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.punkte+'</span><span><b>'+st.text+'.</b> '+st.erkl+'</span></p></article>';
  }
  function ergebnis(roh, wahl, typ){
    var s = normal(roh); if (!s) return '';
    var t = deuten(s, wahl, typ);
    if (!t.length && typ && deuten(s, wahl).length) return '<p class="meldung">“'+esc(s)+'” doesn’t match any '+esc(cfg.name)+' scheme for this type of instrument.</p><div class="merk">Without the instrument type there is '+(deuten(s, wahl).length === 1 ? 'one possible reading' : deuten(s, wahl).length+' possible readings')+'. Set the instrument type to “unknown” if you’re not sure.</div>';
    if (!t.length && wahl && deuten(s).length) return '<p class="meldung">“'+esc(s)+'” doesn’t match any '+esc(cfg.name)+' scheme with this type of number.</p><div class="merk">Without the selection there is '+(deuten(s).length === 1 ? 'one possible reading' : deuten(s).length+' possible readings')+'. Check whether the number really is applied this way, or set the selection to “unknown”.</div>';
    if (!t.length) return '<p class="meldung">“'+esc(s)+'” doesn’t match any of the stored '+esc(cfg.name)+'-Schemata.</p><div class="merk">'+cfg.keinTreffer+'</div>';
    var mehrere = t.length > 1;
    return '<p class="meldung">'+(mehrere ? '“'+esc(s)+'” matches '+t.length+' schemes.' : cfg.meldung ? cfg.meldung(t[0], zeit(t[0])) : (t[0].datum && cfg.datumSatz ? cfg.datumSatz(t[0].datum) : (t[0].von == null && !t[0].datum && !jahresListe(t[0].text)) ? 'The year can’t be read from this number.' : 'Your '+esc(cfg.name)+' was built '+(t[0].datum ? 'on '+t[0].datum : jahresListe(t[0].text) ? aufzaehlung(t[0].text) : (t[0].von === t[0].bis ? 'in about '+t[0].von : (t[0].von != null ? 'between '+t[0].von+' and '+t[0].bis : 'in an unknown year')))+'.'))+'</p>'
      + t.map(function(d){ return karte(d, mehrere); }).join('')
      + (mehrere ? '<div class="merk">'+cfg.mehrdeutig+'</div>' : '')
      + (cfg.schluss ? '<div class="merk">'+cfg.schluss+'</div>' : '');
  }
  var letzte = '', zeilen = [];
  cfg.regeln.forEach(function(r){
    if (r.gruppe !== letzte){ zeilen.push('<tr class="region"><td colspan="4">'+esc(r.gruppe)+'</td></tr>'); letzte = r.gruppe; }
    zeilen.push('<tr><td>'+esc(r.aufbau)+'</td><td class="mono">'+esc(r.beispiel)+'</td><td>'+esc(r.zeitraum)+'</td><td>'+esc(r.name)+'</td></tr>');
  });
  return {ergebnis:ergebnis, deuten:function(x, w, t){ return deuten(normal(x), w, t); }, formate:cfg.regeln.length,
    typfrage:cfg.typfrage || null,
    typRelevant:function(x, w){ var n = normal(x), d = deuten(n, w); if (!d.some(function(e){ return !!e.regel.typ; })) return false;
      if (d.length > 1) return true;
      // auch eine einzelne Lesart: relevant, wenn eine Instrumentenart das Ergebnis ändern würde
      var werte = ((cfg.typfrage && cfg.typfrage.optionen) || '').match(/value="([^"]+)"/g) || [];
      return werte.some(function(v){ var t = v.slice(7, -1), e = deuten(n, w, t); return e.length !== d.length || (e[0] && e[0].regel !== d[0].regel); }); },
    tabelle:'<thead><tr><th>Structure</th><th>Example</th><th>Period</th><th>Series</th></tr></thead><tbody>'+zeilen.join('')+'</tbody>'};
};

/* ===================== Fender Custom Shop =====================
   BF_FENDERCS · v1 (17.10.2026) · eine Engine für den zentralen Decoder und
   die Markenseite /seriennummern/fender-custom-shop/.
   Fender veröffentlicht für CZ, R, CN und XN keine Jahrestabelle. Datiert wird
   deshalb empirisch: lokale, robuste Interpolation zwischen dokumentierten
   Vergleichsinstrumenten desselben Nummernkreises, immer mit Zeitraum.
   Grundsätze aus der Recherche: keine harten Jahresgrenzen, Nummernkreise
   strikt getrennt (CZ sechs- und fünfstellig, R auf Brückenblech und R auf
   Halsplatte, CN fünf- und sechsstellig), Nummernort bei R entscheidend.
   Zusatzauswahl (wahl): '' unbekannt · 'hals' Halsplatte · 'bruecke' Brückenblech,
   sonst keine Nummer · 'bruecke2' Brückenblech, dazu eine andere Nummer. */
var BF_FENDERCS = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  /* ===== Vergleichsinstrumente =====
     Format: 'Nummer|Jahr|Klasse|Beleg|Quelle'
     Klasse A: Nummer und Datum auf COA, Floor Traveler oder durch Fender-Auskunft belegt
     Klasse B: vollständige Nummer mit Jahr laut Händler oder Bigfoot-Bestand
     Klasse K: Arbeitskorpus der Bigfoot-Recherche (beobachtete Bereichsgrenze, Beleg im Recherchearchiv)
     Klasse C: historischer Sekundärbeleg, wird angezeigt, aber nicht zur Schätzung genutzt
     Stand: Recherche 17.10.2026 (Handoff + Lückenprüfung). Ausgeschlossen: CN93428 (Halsplatte
     ersetzt), R2166 (Tippfehler, richtig R6122), CZ582686 (Tippfehler, richtig CZ582866),
     R22039 (falsches COA), CZ512882 (Ersatzhals), R4257, R14205, R8816, R16658, R3850, CZ503409 (offen). */
  var DATEN = {
    cz6: [
      'CZ505328|2006|K||', 'CZ505684|2006|K||', 'CZ505390|2007|K||', 'CZ506829|2007|K||', 'CZ506532|2007|B|neck date 26.03.2007|',
      'CZ509829|2008|K||', 'CZ511849|2008|A|COA 05.06.2008|', 'CZ512023|2009|K||', 'CZ513366|2009|K||',
      'CZ509354|2010|K||', 'CZ515771|2010|K||', 'CZ517807|2010|A|Fender information and Floor Traveler, 20.10.2010|',
      'CZ519234|2011|K||', 'CZ520785|2012|K||', 'CZ520937|2012|K||', 'CZ522363|2013|K||', 'CZ522694|2013|K||',
      'CZ522961|2014|K||', 'CZ524472|2014|K||', 'CZ521915|2015|K||', 'CZ525863|2015|K||', 'CZ526517|2016|K||', 'CZ528504|2016|K||',
      'CZ531306|2017|K||', 'CZ532030|2017|K||', 'CZ533743|2018|K||', 'CZ536415|2018|K||', 'CZ537978|2018|K||',
      'CZ541004|2019|K||', 'CZ541485|2019|K||', 'CZ543239|2019|K||', 'CZ545972|2020|K||',
      'CZ547376|2020|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2020-fender-custom-shop-64-stratocaster-journeyman-relic-sonic-blue/',
      'CZ548068|2020|K||', 'CZ550614|2021|K||', 'CZ552641|2021|A|COA 04.12.2021|', 'CZ555830|2021|K||',
      'CZ560087|2022|A|COA 10.06.2022|', 'CZ562950|2022|A|COA and Floor Traveler, 17.08.2022|',
      'CZ564118|2023|K||', 'CZ568547|2023|A|COA 13.04.2023|', 'CZ571817|2023|K||',
      'CZ573233|2024|K||', 'CZ574920|2024|A|COA 09.02.2024|', 'CZ566254|2024|B|Dealer listing, Neckplate photographed|https://briansguitars.com/products/used-fender-custom-shop-60s-tele-relic-super-aged-candy-tangerine-masterbuilt-by-levi-perry-1',
      'CZ582866|2024|A|COA 12.09.2024|https://righteousguitars.com/products/fender-custom-shop-time-machine-1958-stratocaster-relic-fadedaged-candy-apple-red',
      'CZ582987|2024|K||', 'CZ582194|2025|K||', 'CZ584949|2025|A|03.04.2025|', 'CZ585865|2025|A|COA 14.04.2025|', 'CZ587380|2025|K||',
      'CZ590961|2026|A|COA 26.03.2026|https://www.lkg-guitars.de/produkt/fender-cs-1965-stratocaster-journeyman-relic-graffiti-yellow/'
    ],
    cz5: [
      'CZ51372|2006|A|COA 08.08.2006|https://octoguitars.jimdofree.com/meine-aktuellen-gitarren/fender-stratocaster-blackie-eric-clapton-custom-shop-von-2006/',
      'CZ52697|2005|B|Dealer listing, without papers|https://www.chicagomusicexchange.com/products/fender-custom-shop-1956-stratocaster-relic-taos-turquoise-1283122'
    ],
    rbr: [
      'R0001|1999|C|reported statement by Vince Cunetto|',
      'R2061|2000|K||', 'R2076|2000|K||', 'R2181|2000|A|Fender information 17.08.2000|https://www.thefretboard.co.uk/discussion/227721/sold-fender-custom-shop-51-nocaster-time-machine-relic-honey-blonde-2250',
      'R3497|2001|A|COA 26.10.2001|https://reverb.com/item/13311561-fender-1951-nocaster-nos-custom-shop-2001-blonde',
      'R3279|2002|B|Dealer listing with COA|https://guitarpoint.de/product/2002-fender-custom-shop-1951-nocaster-telecaster-reissue-relic-butterscotch/',
      'R3676|2003|A|COA 06.05.2003|https://www.davesguitar.com/collections/fender/products/used-51-relic-nocaster-03',
      'R3884|2004|B|Dealer listing, bridge plate photographed|https://briansguitars.com/products/used-fender-custom-shop-c-w-fleming-1951-nocaster-thinline-butterscotch-blonde',
      'R5061|2004|A|COA 02.12.2004, neck 08.11.2004|https://www.creamcitymusic.com/2004-fender-custom-shop-51-nocaster-relic-electric-guitar-butterscotch-blonde/',
      'R4962|2005|B|Dealer listing with original papers|https://briansguitars.com/collections/electric-guitars/products/used-fender-custom-shop-51-nocaster-nos-blonde',
      'R5593|2005|B|Dealer listing|https://www.gbase.com/gear/fender-telecaster-custom-shop-51-nocaster-fender-telecaster-fender-custom-shop-telecast-2005-yellow-butterscotch-blonde',
      'R5719|2006|B|Dealer listing|https://intl.ishibashi.co.jp/products/04-2800005693003',
      'R5839|2007|K||', 'R6580|2007|K||', 'R6122|2007|A|COA 2007|https://reverb.com/item/14616321-fender-custom-shop-51-relic-nocaster-blonde-2007',
      'R7590|2008|K||', 'R7983|2008|K||', 'R8021|2008|K||', 'R8071|2008|K||',
      'R8940|2009|B|Bigfoot stock, bridge plate photographed|https://www.bigfoot-guitars.de/portfolio-items/2009-fender-custom-shop-51-nocaster-thinline-closet-classic/',
      'R7192|2009|B|Dealer listing, bridge plate photographed|https://www.hybridguitars.com/info/guitar/fender-usa-serial-number/',
      'R9448|2010|K||', 'R10720|2011|K||', 'R10788|2011|K||', 'R11309|2012|K||', 'R11760|2012|K||', 'R12414|2013|K||',
      'R13555|2014|A|COA 21.05.2014|https://www.bigfoot-guitars.de/portfolio-items/2014-fender-custom-shop-50s-telecaster-nos-masterbuilt-dale-wilson-lefthand/',
      'R14753|2015|B|Dealer listing|https://reverb.com/item/82775757-2015-fender-custom-shop-20th-anniversary-nocaster-relic-r14753',
      'R15175|2015|K||', 'R15429|2016|K||', 'R15771|2016|K||',
      'R15785|2017|A|COA 2017|https://www.chicagomusicexchange.com/en-ca/products/fender-custom-shop-51-telecaster-reissue-relic-butterscotch-1737040',
      'R16610|2017|B|Dealer listing|https://www.soundpure.com/p/fender-custom-shop-51-nocaster-guitar-r16610-used/30506',
      'R16724|2017|B|Bigfoot stock with COA|https://www.bigfoot-guitars.de/portfolio-items/2017-fender-custom-shop-51-nocaster-heavy-relic-namm-ltd-edition/',
      'R16935|2017|B|Dealer listing with COA and Floor Traveler|https://reverb.com/item/6561582-fender-custom-shop-2017-ltd-namm-1951-nocaster-relic-faded-nocaster-blonde',
      'R17006|2018|K||', 'R17600|2018|K||', 'R18111|2018|B|Dealer listing with COA and Spec Sheet|https://store.ishibashi.co.jp/view/item/000000172218',
      'R18208|2018|K||', 'R18560|2018|K||', 'R18140|2019|B|Bigfoot stock, Masterbuilt Dale Wilson|'
    ],
    rh: [
      'R5804|2000|B|Dealer listing|https://www.themusiczoo.com/products/used-2000-fender-custom-shop-56-relic-stratocaster-electric-guitar-2-tone-sunburst',
      'R8166|2000|B|Dealer listing|https://www.themusiczoo.com/products/used-2000-fender-custom-shop-56-stratocaster-relic-electric-guitar-black',
      'R3651|2001|B|Dealer listing, neck plate photographed|https://www.twangcentral.com.au/products/2001-fender-custom-shop-mary-kaye',
      'R08949|2002|A|COA 19.03.2002|https://www.chicagomusicexchange.com/products/fender-cs-1969-stratocaster-closet-classic-black-2002-916697',
      'R17339|2002|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2002-fender-custom-shop-60s-stratocaster-relic/',
      'R09024|2003|B|Dealer listing with COA|',
      'R18971|2003|B|Dealer listing with COA|https://reverb.com/item/91268534-fender-custom-shop-2003-masterbuilt-dennis-galuszka-stratocaster-relic-electric-guitar-used-seafoam-green',
      'R19053|2003|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2003-fender-custom-shop-60s-stratocaster-relic/',
      'R16104|2004|B|Bigfoot stock with certificate|https://www.bigfoot-guitars.de/portfolio-items/2004-fender-custom-shop-65-lipstick-stratocaster-nos/',
      'R16764|2004|B|Dealer listing|https://www.twangcentral.com.au/products/2004-cs-daphne-blue-stratocaster',
      'R18603|2004|K||',
      'R20516|2004|B|Dealer listing with COA|https://www.ricardo.ch/de/a/2004-fender-custom-shop-stratocaster-faded-daphne-blue-1320790426/',
      'R21728|2004|B|Dealer listing with COA|https://www.gbase.com/gear/fender-custom-shop-56-nos-strat-2004-black-1',
      'R22374|2004|B|Dealer listing with COA|https://www.gbase.com/gear/fender-custom-shop-65-nos-stratocaster-2004-surf-green',
      'R23844|2004|K||',
      'R19503|2005|B|neck January 2005|https://intl.ishibashi.co.jp/products/04-2800005635171',
      'R22384|2005|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2005-fender-custom-shop-60s-stratocaster-relic/',
      'R25201|2005|B|Dealer listing with COA|https://www.chicagomusicexchange.com/en-gb/products/fender-custom-shop-1956-stratocaster-relic-sunburst-1032412',
      'R27758|2006|B|neck 2005, COA January 2006|https://bluenotemusic.com/products/1956-relic-custom-shop-fender-stratocaster',
      'R31055|2006|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2006-fender-custom-shop-56-stratocaster-relic/',
      'R31799|2006|A|COA 10.10.2006|',
      'R24788|2007|A|COA 07.11.2007|https://diabloguitars.com/collections/all/products/fender-custom-shop-50-s-stratocaster-closet-classic-relic-dakota-red-2007-w-ohsc-1',
      'R60433|2011|K||', 'R71595|2012|K||', 'R75057|2013|K||', 'R78189|2014|K||',
      'R86094|2016|A|14.04.2016, with COA|https://reverb.com/item/102532194-fender-custom-shop-1960-stratocaster-relic-white-paisley-2016-w-coa-ohsc',
      'R89223|2017|K||', 'R95417|2019|K||', 'R97369|2019|K||', 'R97371|2019|K||', 'R98191|2019|K||', 'R99143|2019|K||',
      'R100292|2019|K||', 'R100474|2019|K||', 'R100822|2019|K||', 'R102584|2019|K||',
      'R101089|2020|K||', 'R102728|2020|K||', 'R108997|2020|K||', 'R109101|2021|K||',
      'R115314|2021|B|Dealer listing|https://store.ishibashi.co.jp/view/item/000000134601',
      'R112422|2022|A|COA 25.05.2022, number on the bridge plate|https://reverb.com/item/59853038-2022-fender-custom-shop-51-telecaster-nos-body-bridge-tele-1951-ash-nocaster-blonde-with-coa',
      'R123119|2022|K||', 'R123867|2022|K||', 'R135293|2024|K||', 'R137420|2024|K||',
      'R141519|2025|B|Dealer listing, new|https://reverb.com/item/92770787-fender-custom-shop-w25-custom-deluxe-relic-hb-s1-stratocaster-aged-surf-green-2025-w-ohsc',
      'R142945|2025|B|Dealer listing, new|https://metronomemusic.com/products/fender-custom-shop-1951-nocaster-nos-nocaster-blonde-2025',
      'R143820|2025|B|Dealer listing, new|https://reverb.com/item/92807429-fender-custom-shop-w25-custom-deluxe-relic-hb-s1-stratocaster-candy-tangerine-2025-w-ohsc',
      'R132822|2026|A|COA 07.07.2026, Masterbuilt|https://reverb.com/item/102005442-2026-fender-custom-shop-masterbuilt-yuriy-shishkov-1960-telecaster-relic-blue-sparkle-w-brazilian-rosewood-7-lbs-9-2-oz'
    ],
    cn5: [
      'CN94848|2001|B|Dealer listing with COA|',
      'CN94561|2002|A|COA 2002|https://www.chicagomusicexchange.com/products/fender-custom-shop-eric-clapton-stratocaster-mark-kendrick-1248769',
      'CN96167|2002|B|Dealer listing, neck plate photographed|https://fatbottomguitars.co.uk/products/2002-fender-custom-shop-classic-player-stratocaster-in-midnight-wine',
      'CN95599|2003|B|Dealer listing|https://eddiesguitars.com/product/used/used-electric-guitars/used-fender-custom-shop-classic-player-stratocaster-trans-blue/',
      'CN96098|2004|B|Bigfoot stock|https://www.bigfoot-guitars.de/portfolio-items/2004-fender-custom-shop-eric-clapton-stratocaster-masterbuilt-mark-kendrick-goldleaf-limited/',
      'CN98950|2005|C|Auction listing, secondary source|https://commons.wikimedia.org/wiki/Category:2005_Fender_Stratocaster_Eric_Clapton_Signature_Model_(S/N_CN98950)_(Bonhams_auction_19226,_lot_136)'
    ],
    cn6: [
      'CN702894|1997|B|Dealer listing with COA|',
      'CN800754|1998|B|internal date stamps December 1998|'
    ],
    xn: [
      'XN19151|2025|B|Dealer listing, new|https://www.chicagomusicexchange.com/products/fender-custom-shop-2025-strat-pro-relic-black-serial-2436731'
    ]
  };
  var KLASSE = {A:'Original document (COA, floor traveler or Fender information)', B:'Dealer or Bigfoot listing with the full number', K:'Working dataset of Bigfoot’s research', C:'historical secondary source, not included in the estimate'};
  var STATUS = {
    belegt: {punkte:'●●●', text:'Number documented', erkl:'This exact number is recorded with a dated original document.'},
    wahrscheinlich: {punkte:'●●○', text:'Estimate from comparison data', erkl:'Estimated from documented neighbouring numbers of the same range.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain estimate from comparison data', erkl:'Few or widely scattered comparison data. A certificate or floor traveler gives certainty.'},
    offen: {punkte:'●○○', text:'Uncertain classification', erkl:'The format is known, but there isn’t enough comparison data for a year estimate.'}
  };

  /* ===== Nummernkreise ===== */
  var KREISE = {
    cz6: {name:'CZ-main series', aufbau:'CZ + 6 digits', ort:'meist neck plate', ab:2005, halb:function(){ return 1; }, schaetzen:true,
      text:'The most common Custom Shop code. The number runs consecutively and contains no year, but clearly follows time.'},
    cz5: {name:'CZ five-digit', aufbau:'CZ + 5 digits', ort:'Neck plate', ab:null, schaetzen:false,
      text:'A separate, older form. It is deliberately not combined with the six-digit sequence.'},
    rbr: {name:'R sequence on the bridge plate', aufbau:'R + 4–5 digits on the bridge plate', ort:'Bridge plate', ab:1999, halb:function(){ return 1; }, schaetzen:true,
      text:'Low R sequence, mainly on replicas of early Telecasters, Nocasters and Esquires. It runs separately from the large R series.'},
    rh: {name:'R-main series', aufbau:'R + 4–6 digits, usually on the neck plate', ort:'usually neck plate, newer Telecasters also bridge plate', ab:1996,
      halb:function(j){ return j <= 2005 ? 2 : 1; }, schaetzen:true,
      text:'Large R series, used among others on Time Machine models. Until about 2005 the years overlap heavily.'},
    cn5: {name:'CN five-digit', aufbau:'CN + 5 digits', ort:'Neck plate', ab:null, schaetzen:false,
      text:'Custom Shop code, found among others on signature models. Similar numbers can be years apart.'},
    cn6: {name:'CN six digits', aufbau:'CN + 6 digits', ort:'Neck plate', ab:null, schaetzen:false,
      text:'Older Custom Shop code. Only isolated dated cases so far.'},
    xn: {name:'XN-series', aufbau:'XN + 4–5 digits', ort:'Neck plate', ab:null, schaetzen:false,
      text:'Newer Custom Shop code. Only isolated dated cases so far.'}
  };
  var REIHE = ['cz6','rh','rbr','cz5','cn5','cn6','xn'];

  /* ===== Daten einlesen ===== */
  var P = {};
  Object.keys(DATEN).forEach(function(k){
    P[k] = DATEN[k].map(function(z){ var a = z.split('|'), m = a[0].match(/^([A-Z]+)(\d+)$/);
      return {nr:a[0], n:+m[2], j:+a[1], kl:a[2], beleg:a[3] || '', url:a[4] || ''}; })
      .sort(function(a,b){ return a.n - b.n; });
  });
  function nutzbar(k){ return (P[k] || []).filter(function(p){ return p.kl !== 'C'; }); }

  /* ===== Schätzung ===== */
  function median(a){ var s = a.slice().sort(function(x,y){ return x-y; }), m = Math.floor(s.length/2); return s.length % 2 ? s[m] : (s[m-1]+s[m])/2; }
  function quant(a, q){ var s = a.slice().sort(function(x,y){ return x-y; }), i = (s.length-1)*q, u = Math.floor(i), o = Math.ceil(i); return s[u] + (s[o]-s[u])*(i-u); }
  function schaetze(k, n, ohne){
    var K = KREISE[k], pts = nutzbar(k).filter(function(p){ return p !== ohne; });
    if (!K.schaetzen || pts.length < 3) return null;
    var genau = pts.filter(function(p){ return p.n === n; })[0] || null;
    var L = null, U = null; pts.forEach(function(p){ if (p.n <= n) L = p; if (p.n >= n && !U) U = p; });
    var abst = []; for (var i = 1; i < pts.length; i++) abst.push(pts[i].n - pts[i-1].n);
    var typisch = median(abst) || 1;
    var nah = pts.slice().sort(function(a,b){ return Math.abs(a.n-n) - Math.abs(b.n-n); }).slice(0, 6);
    var Y = nah.map(function(p){ return p.j; });
    if (!L){ var v0 = pts.slice(0, 3).map(function(p){ return p.j; });
      return {art:'davor', best:null, von:K.ab, bis:Math.max.apply(null, v0), nachbarn:pts.slice(0, 3), weit:(U.n - n) > typisch * 6}; }
    if (!U){ var v1 = pts.slice(-3).map(function(p){ return p.j; });
      return {art:'danach', best:null, von:Math.min.apply(null, v1), bis:HEUTE, nachbarn:pts.slice(-3), weit:(n - L.n) > typisch * 6}; }
    var lin = L === U ? L.j : L.j + (U.j - L.j) * (n - L.n) / (U.n - L.n);
    var best = Math.round(median(Y.slice(0, 4).concat([lin, lin])));
    var von = Math.floor(Math.min(lin, quant(Y, .25))), bis = Math.ceil(Math.max(lin, quant(Y, .75)));
    var h = K.halb(best); von = Math.min(von, best - h); bis = Math.max(bis, best + h);
    var luecke = (U.n - L.n) > typisch * 5;
    if (luecke){ von = Math.min(von, Math.min(L.j, U.j)); bis = Math.max(bis, Math.max(L.j, U.j)); }
    if (K.ab) von = Math.max(von, K.ab); bis = Math.min(bis, HEUTE);
    best = Math.min(bis, Math.max(von, best));
    return {art:'zwischen', best:best, von:von, bis:bis, nachbarn:nah.sort(function(a,b){ return a.n - b.n; }), genau:genau, luecke:luecke};
  }

  /* ===== Lesarten: welcher Nummernkreis passt? ===== */
  function normal(s){ return String(s || '').toUpperCase().replace(/[\s\-\.\/#]/g, ''); }
  function zerlege(s){ var m = s.match(/^(CZ|CN|XN|R)(\d+)$/); return m ? {p:m[1], z:m[2], n:+m[2]} : null; }
  var R_GRENZE = 21000; // oberhalb liegen bisher nur Nummern der R-Hauptserie
  function lesarten(roh, wahl){
    var s = normal(roh), z = zerlege(s), w = wahl || ''; if (!z) return [];
    var l = z.z.length, out = [];
    function lese(k, extra){ var o = {kreis:k, s:s, z:z}; for (var x in extra) o[x] = extra[x]; out.push(o); }
    if (z.p === 'CZ'){ if (l === 6) lese('cz6'); else if (l === 5) lese('cz5'); }
    else if (z.p === 'CN'){ if (l === 5) lese('cn5'); else if (l === 6) lese('cn6', {korea:/^[0-6]/.test(z.z)}); }
    else if (z.p === 'XN'){ if (l === 4 || l === 5) lese('xn'); }
    else if (z.p === 'R' && l >= 4 && l <= 6){
      var niedrig = z.n <= R_GRENZE && l <= 5;
      if (w === 'bruecke2') lese('rbr', {zusatz:true});
      else if (w === 'hals') lese('rh');
      else if (w === 'bruecke') { if (niedrig) lese('rbr', {modern:true}); else lese('rh', {bruecke:true}); }
      else { if (niedrig) { lese('rbr', {mehrdeutig:true}); lese('rh', {mehrdeutig:true}); } else lese('rh'); }
    }
    out.forEach(function(o){
      var K = KREISE[o.kreis];
      if (o.zusatz){ o.e = null; o.status = 'offen'; o.von = null; o.bis = null; return; }
      var e = schaetze(o.kreis, z.n); o.e = e;
      if (!e){ var pts = P[o.kreis] || []; o.status = 'offen'; o.von = null; o.bis = null;
        o.genau = pts.filter(function(p){ return p.n === z.n; })[0] || null; return; }
      o.von = e.von; o.bis = e.bis;
      if (e.genau && e.genau.kl === 'A') o.status = 'belegt';
      else if (e.art === 'zwischen' && !e.luecke && e.bis - e.von <= 2 && !o.mehrdeutig) o.status = 'wahrscheinlich';
      else o.status = 'unbestaetigt';
    });
    return out;
  }

  /* ===== Darstellung ===== */
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function spanne(v, b){ if (v == null && b == null) return 'without a year'; if (v == null) return 'to '+b; if (b == null || b >= HEUTE && v < HEUTE - 1) return 'from '+v; return v === b ? String(v) : v+' to '+b; }
  function sicher(st){ var x = STATUS[st]; return '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+x.punkte+'</span><span><b>'+x.text+'.</b> '+x.erkl+'</span></p>'; }
  function refZeile(p){
    var t = '<span class="mono">'+esc(p.nr)+'</span> · '+p.j+(p.beleg ? ', '+esc(p.beleg) : '')+' <span class="ref-kl" title="'+esc(KLASSE[p.kl])+'">'+p.kl+'</span>';
    return '<li>'+(p.url ? '<a href="'+esc(p.url)+'" target="_blank" rel="noopener nofollow">'+t+'</a>' : t)+'</li>';
  }
  function refListe(titel, pts, offen){
    if (!pts || !pts.length) return '';
    return '<details class="refs"'+(offen ? ' open' : '')+'><summary>'+esc(titel)+'</summary><ul>'+pts.map(refZeile).join('')+'</ul>'
      + '<p class="notiz">A: '+KLASSE.A+'. B: '+KLASSE.B+'. K: '+KLASSE.K+'. C: '+KLASSE.C+'.</p></details>';
  }
  function titel(o){
    var K = KREISE[o.kreis], e = o.e;
    if (o.zusatz) return 'Fender Custom Shop, R-Zusatzkennung';
    if (o.status === 'belegt') return 'Fender Custom Shop '+K.name+', '+(o.e.genau.beleg || o.e.genau.j);
    if (e && e.art === 'zwischen') return 'Fender Custom Shop '+K.name+', around '+e.best;
    if (e) return 'Fender Custom Shop '+K.name+', '+spanne(e.von, e.bis);
    return 'Fender Custom Shop '+K.name;
  }
  function karte(o, mehrere){
    var K = KREISE[o.kreis], e = o.e, z = o.z, reihen = [], notiz = [];
    var seg = [[z.p, z.p === 'R' ? 'Prefix R' : 'Custom Shop prefix'], [z.z, 'Serial number']];
    if (o.zusatz){
      reihen.push(['Year', 'via the other number'], ['Nummernort', 'Bridge plate'], ['Number range', 'Zusatzkennung']);
      notiz.push('If the instrument has another number on the neck plate, certificate or floor traveler, that is usually the actual serial number. Enter it above. An R number on the bridge plate may then be a historical additional code and is not dated here.');
      notiz.push('An instrument with a readable number pair and a matching certificate is not yet documented in our comparison data. On a modern Masterbuilt the R number on the bridge plate may also be the actual serial number.');
    } else if (o.status === 'belegt'){
      reihen.push(['Documented', e.genau.beleg || String(e.genau.j)], ['Probable year', 'ca. '+e.genau.j]);
      notiz.push('A certificate date is the date the certificate was issued, not necessarily the day of final assembly.');
    } else if (e && e.art === 'zwischen'){
      reihen.push(['Probable year', 'ca. '+e.best], ['Empirical period', spanne(e.von, e.bis)]);
      if (e.luecke) notiz.push('There is a gap in the comparison data between the nearest known numbers. The period is therefore wide.');
      if (e.genau) notiz.push('This number itself is recorded as a comparison instrument: '+e.genau.j+(e.genau.beleg ? ', '+e.genau.beleg : '')+'.');
    } else if (e){
      reihen.push(['Empirical period', spanne(e.von, e.bis)]);
      notiz.push('The number lies '+(e.art === 'danach' ? 'hinter' : 'vor')+' allen bekannten comparison numbers dieses Kreises'+(e.weit ? ', and clearly so' : '')+'. Only a one-sided limit is possible.');
    } else {
      reihen.push(['Year', 'can’t be estimated from the number']);
      var pts = P[o.kreis] || [];
      if (pts.length) notiz.push('Known dated cases of this range lie between '+Math.min.apply(null, pts.map(function(p){ return p.j; }))+' and '+Math.max.apply(null, pts.map(function(p){ return p.j; }))+'. That isn’t enough for an estimate, because similar numbers can be years apart.');
      if (o.genau) notiz.push('This number is recorded as a comparison instrument: '+o.genau.j+(o.genau.beleg ? ', '+o.genau.beleg : '')+'.');
    }
    if (!o.zusatz) reihen.push(['Number range', K.name], ['Nummernort', o.bruecke ? 'Bridge plate' : K.ort]);
    if (e && e.nachbarn) reihen.push(['Comparison instruments', nutzbar(o.kreis).length]);
    if (o.kreis === 'rbr' && o.modern) notiz.push('Applies to instruments without another serial number. If a modern Masterbuilt also has a CZ number on the neck plate, date it by that.');
    if (o.kreis === 'rh' && o.bruecke) notiz.push('According to the comparison data, six-digit R numbers on the bridge plate of newer Telecasters come from the large main R series, for example R112422 with a certificate dated 25.05.2022.');
    if (o.kreis === 'cz6') notiz.push('Basis: documented Fender Custom Shop instruments with similar serial numbers. For exact dating, check the certificate or floor traveler.');
    if (o.kreis === 'rh' && !o.zusatz && e && e.best && e.best <= 2005) notiz.push('Until about 2005 a single calendar year can cover around 10,000 R numbers. A lower number may have been finished later than a higher one.');
    if (o.kreis === 'cn6' && o.korea) notiz.push('Without a Custom Shop logo and with a “Made in Korea” sticker it is a Korean Fender instrument from the nineties with its own scheme. Then the reading in the main Fender decoder applies.');
    if (o.kreis === 'cz5') notiz.push('Five-digit CZ numbers must not be combined with the six-digit main series.');
    var refs = '';
    if (e && e.nachbarn) refs = refListe('Nearest comparison instruments', e.nachbarn, false);
    else if (!o.zusatz) refs = refListe('Known cases of this range', P[o.kreis], false);
    return '<article class="deutung"><h3>'+(mehrere ? 'Possible: ' : '')+esc(titel(o))+'</h3>'
      + '<p class="format">Format: '+esc(K.aufbau)+'. '+esc(K.text)+'</p>'
      + (o.mehrdeutig ? '<p class="bedingung">Only if the number '+(o.kreis === 'rbr' ? 'is on the bridge plate and there is no other serial number' : 'is on the neck plate')+'.</p>' : '')
      + '<div class="anatomie" aria-hidden="true">'+seg.map(function(g){ return '<div class="seg"><span class="zeichen">'+esc(g[0])+'</span><span class="was">'+esc(g[1])+'</span></div>'; }).join('')+'</div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + notiz.map(function(n){ return '<p class="notiz">'+esc(n)+'</p>'; }).join('')
      + refs + sicher(o.status) + '</article>';
  }
  function kopfzeile(t, s){
    if (t.length > 1) return '“'+esc(s)+'” matches '+t.length+' R number ranges. What matters is where the number is.';
    var o = t[0], e = o.e;
    if (o.zusatz) return 'You’re better off dating this R number via the other serial number.';
    if (o.status === 'belegt') return 'This exact number is documented: '+esc(e.genau.beleg || e.genau.j)+'.';
    if (e && e.art === 'zwischen') return 'Probably built around '+e.best+', empirically '+(e.von === e.bis ? 'in '+e.von : 'between '+e.von+' and '+e.bis)+'.';
    if (e) return 'Roughly narrowed down: '+spanne(e.von, e.bis)+'.';
    return 'Custom Shop number recognised. A reliable year estimate isn’t currently possible.';
  }
  function ergebnis(roh, wahl){
    var s = normal(roh); if (!s) return '';
    var t = lesarten(s, wahl);
    if (!t.length) return '<p class="meldung">“'+esc(s)+'” doesn’t match any known Custom Shop number range.</p>'
      + '<div class="merk">Custom Shop numbers begin with CZ, R, CN or XN. Check the neck plate, bridge plate and certificate, and look out for mix-ups such as <b>0 and O</b>. Other Fender numbers are read by the general Fender decoder.</div>';
    var mehrere = t.length > 1;
    return '<p class="meldung">'+kopfzeile(t, s)+'</p>'
      + t.map(function(o){ return karte(o, mehrere); }).join('')
      + (mehrere ? '<div class="merk"><b>Two R sequences.</b> Besides the large R series there is a low R sequence on the bridge plate, so low R numbers occur twice. Choose above where the number is.</div>' : '')
      + '<div class="merk">Fender doesn’t publish a year table for Custom Shop numbers. All years are estimates from comparison instruments. Exact dates come from the certificate, floor traveler and the date on the neck heel.</div>';
  }

  /* ===== Tabelle (auch statischer Fallback der Markenseite) ===== */
  function bereich(k){ var p = P[k] || []; if (!p.length) return ''; var j = p.map(function(x){ return x.j; }); var a = Math.min.apply(null, j), b = Math.max.apply(null, j); return a === b ? String(a) : a+'–'+b; }
  var ZEILEN = [
    ['Datable with comparison data'],
    ['CZ + 6 digits', 'CZ547376', 'Comparison data '+bereich('cz6'), 'CZ-main series, neck plate'],
    ['R + 4–6 digits, neck plate', 'R86094', 'Comparison data '+bereich('rh'), 'R-main series'],
    ['R + 4–5 digits, bridge plate', 'R8940', 'Comparison data '+bereich('rbr'), 'R sequence on the bridge plate'],
    ['Format known, dating open'],
    ['CZ + 5 digits', 'CZ51372', 'Isolated cases '+bereich('cz5'), 'CZ five-digit'],
    ['CN + 5 digits', 'CN94561', 'Isolated cases '+bereich('cn5'), 'CN five-digit'],
    ['CN + 6 digits', 'CN702894', 'Isolated cases '+bereich('cn6'), 'CN six digits'],
    ['XN + 4–5 digits', 'XN19151', 'Einzelfall '+bereich('xn'), 'XN-series']
  ];
  var TABELLE = '<thead><tr><th scope="col">Structure</th><th scope="col">Example</th><th scope="col">Period</th><th scope="col">Series</th></tr></thead><tbody>'
    + ZEILEN.map(function(r){ return r.length === 1 ? '<tr class="region"><td colspan="4">'+esc(r[0])+'</td></tr>'
      : '<tr><td>'+esc(r[0])+'</td><td class="mono">'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td>'+esc(r[3])+'</td></tr>'; }).join('') + '</tbody>';
  var anzahl = 0; Object.keys(P).forEach(function(k){ anzahl += P[k].length; });
  var OPTIONEN = '<option value="hals">On the neck plate</option><option value="bruecke">On the bridge plate, no other number</option><option value="bruecke2">On the bridge plate, plus another number</option>';

  return {
    ergebnis:ergebnis, tabelle:TABELLE, formate:REIHE.length, vergleich:anzahl, optionen:OPTIONEN,
    /* für datenbankHinweis der Markenseite und für BF_FENDER */
    deuten:function(roh, wahl){ return lesarten(roh, wahl).map(function(o){ return {von:o.von, bis:o.bis, status:o.status === 'offen' ? 'unbestaetigt' : o.status,
      serie:'Custom Shop, '+KREISE[o.kreis].name, best:o.e && o.e.best != null ? o.e.best : null, kreis:o.kreis}; }); },
    /* für die Markensuche des zentralen Decoders */
    kurz:function(roh, wahl){ return lesarten(roh, wahl).map(function(o){ var e = o.e;
      return {text:KREISE[o.kreis].name+': '+(o.status === 'belegt' ? o.e.genau.j : e && e.art === 'zwischen' ? 'around '+e.best+' ('+(e.von === e.bis ? e.von : e.von+'–'+e.bis)+')' : e ? spanne(e.von, e.bis) : 'without a year'),
        status:o.status === 'offen' ? 'unbestaetigt' : o.status}; }); },
    schaetze:function(k, n){ return schaetze(k, n); }
  };
})();


/* ===================== Fender =====================
   Grundlage: Fender Support „Product Dating“ (USA, Mexiko, Japan, Korea,
   Indonesien, Stand Okt. 2026). Fender betont selbst die Überlappung der
   Jahre; Datierung immer als Spanne. */
var BF_FENDER = (function(){
  var H = new Date().getFullYear();
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  function yy(s){ return 2000 + +s; }
  /* Custom Shop: dieselbe empirische Schätzung wie BF_FENDERCS (eine Engine) */
  function cs(s){ var d = BF_FENDERCS.deuten(s); if (!d.length) return null;
    return d.map(function(x){ return sp(x.von, x.bis, {serie:x.serie, status:x.status === 'belegt' ? 'wahrscheinlich' : x.status,
      text:x.von == null ? 'Year can’t be read from the number' : null,
      notiz:(x.best != null ? 'Probably built around '+x.best+'. ' : '')+'Fender doesn’t publish a year table for Custom Shop numbers; the period is an estimate from documented comparison instruments. With the brand “Fender Custom Shop” you can see the comparison numbers and state where the number is.'}); }); }
  var E_USA = {'0':[1979,1981],'1':[1980,1983],'2':[1982,1983],'3':[1982,1985],'4':[1984,1988],'8':[1988,1989],'9':[1989,1990]};
  var S_USA = {'6':[1976,1976],'7':[1977,1978],'8':[1977,1978],'9':[1978,1981]};
  var JP_ALT = {A:[1985,1986],B:[1985,1986],C:[1985,1986],E:[1984,1987],F:[1986,1987],G:[1987,1988],H:[1988,1989],I:[1989,1990],J:[1989,1990],
    K:[1990,1991],L:[1991,1992],M:[1992,1993],N:[1993,1994],O:[1993,1994],P:[1993,1994],Q:[1993,1994],S:[1994,1995],T:[1994,1995],U:[1995,1996],V:[1996,1997]};
  var JP_CIJ = {A:[1997,1998],O:[1997,2000],P:[1999,2002],Q:[2002,2004],R:[2004,2005],S:[2006,2008],T:[2007,2008]};
  var JP_MIJ2 = {T:[2007,2010],U:[2010,2012]};
  var UNGERADE = {CA:['Gold Stratocaster',1981,1983],CB:['Precision Bass Special or Gold Jazz Bass',1981,1982],CC:['Walnut Stratocaster',1981,1983],
    CD:['Precision Bass Special (Walnut)',1982,1982],CO:['Precision Bass Special (Walnut)',1982,1982],GO:['Precision Bass Special or Gold Stratocaster',1982,1983],
    CE:['Precision Bass Special or Black and Gold Telecaster',1981,1982]};
  return BF_REGELMARKE({
    name:'Fender',
    keinTreffer:'Check where the number is: neck plate, front or back of the headstock, or at the neck heel (Japan). Squier instruments have their own schemes and aren’t stored here yet. The neck date at the neck heel gives the most accurate dating.',
    mehrdeutig:'<b>Several readings.</b> What matters is the origin print next to the number: Made in USA, Mexico, Japan, Crafted in Japan, Korea or Indonesia. That rules out most readings.',
    art:function(r){ if (r.gruppe === 'Japan') return /Crafted/.test(r.name) ? ['cij'] : ['mij'];
      return {'USA':['usa'], 'Custom Shop':['usa'], 'USA/Mexico':['usa','mex'], 'Mexico':['mex'], 'Korea':['kor'], 'Indonesia':['ind']}[r.gruppe] || null; },
    schluss:'Fender itself dates only with overlap, because necks were made in advance and fitted later. The date on the neck heel usually pins down the year, but the neck has to be removed for that.',
    regeln:[
      // ---------- USA ----------
      {gruppe:'USA', name:'early Fender', aufbau:'3 to 5 digits, also with a leading zero', beispiel:'34521', zeitraum:'1950–1963', ort:'USA (Fullerton)', status:'wahrscheinlich',
        re:/^0?(\d{3,5})$/, labels:['Serial number'], bedingung:'Number on the neck plate or tremolo cover, on early Telecasters also on the bridge plate. A leading zero is ignored',
        deute:function(g){ var n = +g[0], T = [[0,5999,1950,1954],[6000,9999,1954,1956],[10000,19999,1955,1957],[20000,29999,1957,1958],[30000,39999,1958,1959],
          [40000,49999,1959,1960],[50000,59999,1960,1961],[60000,79999,1961,1962],[80000,99999,1962,1963]];
          for (var i=0;i<T.length;i++) if (n>=T[i][0] && n<=T[i][1]) return sp(T[i][2], T[i][3]); return null; }},
      {gruppe:'USA', name:'L-series', aufbau:'L + 5 digits', beispiel:'L23456', zeitraum:'1963–1965', ort:'USA (Fullerton)', status:'wahrscheinlich',
        re:/^(L)(\d{5})$/, labels:['L-series','Serial number'],
        notiz:'Fender’s table assigns L10000 to L20000 to 1963, L20000 to L50000 to 1964 and higher numbers to 1965. Dated instruments show that the ranges overlap in both directions.',
        deute:function(g){ var n = +g[1]; return n < 20000 ? sp(1963,1964) : n < 50000 ? sp(1963,1965) : sp(1964,1965); }},
      {gruppe:'USA', name:'\'52 Telecaster (Reissue)', aufbau:'4 or 5 digits on the bridge plate', beispiel:'10477', zeitraum:'from 1982', ort:'USA', status:'belegt',
        re:/^(\d{4,5})$/, labels:['Serial number'], bedingung:'Only if the number is stamped into the bridge plate of a ’52 Telecaster',
        notiz:'According to Fender, the US reissues of the ’52 Telecaster carry their number on the bridge plate: four digits from 1982 to 1988, five digits from 1988. The neck date shows the exact year.',
        deute:function(g){ return g[0].length === 4 ? sp(1982, 1988, {serie:'\'52 Telecaster Reissue'}) : sp(1988, H, {serie:'\'52 Telecaster Reissue'}); }},
      {gruppe:'USA', name:'35th Anniversary Stratocaster', aufbau:'3 digits up to 500', beispiel:'123', zeitraum:'1989–1990', ort:'USA', status:'belegt',
        re:/^(\d{3})$/, labels:['Edition number'], bedingung:'Only on the 35th Anniversary Stratocaster',
        deute:function(g){ return +g[0] < 1 || +g[0] > 500 ? null : sp(1989, 1990, {serie:'35th Anniversary Stratocaster'}); }},
      {gruppe:'USA', name:'CBS era', aufbau:'6 digits 100000–799999', beispiel:'312345', zeitraum:'1965–1976', ort:'USA (Fullerton)', status:'wahrscheinlich',
        re:/^([1-7])(\d{5})$/, labels:['Bereich','Serial number'], bedingung:'Number on the neck plate, Made in USA',
        deute:function(g){ var T = {'1':[1965,1967],'2':[1966,1970],'3':[1969,1973],'4':[1973,1975],'5':[1973,1976],'6':[1976,1976],'7':[1976,1976]}[g[0]]; return sp(T[0],T[1]); }},
      {gruppe:'USA', name:'25th Anniversary Stratocaster', aufbau:'25 + 4 digits', beispiel:'251806', zeitraum:'1979–1980', ort:'USA (Fullerton)', status:'wahrscheinlich',
        re:/^(25)(\d{4})$/, labels:['Anniversary','Serial number'], bedingung:'Only on the 25th Anniversary Stratocaster with anniversary neck plate',
        notiz:'Not in Fender’s tables. Several independently dated anniversary Stratocasters with numbers 25xxxx are from 1979.',
        deute:function(){ return sp(1979, 1980, {serie:'25th Anniversary Stratocaster'}); }},
      {gruppe:'USA', name:'1976 (76 prefix)', aufbau:'76 + 5 digits', beispiel:'7612345', zeitraum:'1976', ort:'USA (Fullerton)', status:'belegt',
        re:/^(76)(\d{5})$/, labels:['Year','Serial number'], deute:function(){ return sp(1976,1976); }},
      {gruppe:'USA', name:'S-series', aufbau:'S + digit + 5 digits', beispiel:'S812345', zeitraum:'1976–1981', ort:'USA (Fullerton)', status:'wahrscheinlich',
        re:/^(S)([6-9])(\d{5})$/, labels:['Seventies','Year digit','Serial number'], deute:function(g){ var t = S_USA[g[1]]; return sp(t[0],t[1]); }},
      {gruppe:'USA', name:'E-series', aufbau:'E + digit + 5 digits', beispiel:'E312345', zeitraum:'1979–1990', ort:'USA (Fullerton, from 1985 Corona)', status:'wahrscheinlich',
        re:/^(E)([0-489])(\d{5})$/, labels:['Eighties','Year digit','Serial number'], deute:function(g){ var t = E_USA[g[1]]; return sp(t[0],t[1]); }},
      {gruppe:'USA', name:'Vintage-series', aufbau:'V + 4–6 digits', beispiel:'V123456', zeitraum:'from 1982', ort:'USA', status:'praefix',
        re:/^(V)(\d{4,6})$/, labels:['Vintage-series','Serial number'], notiz:'Fender gives no year for the Vintage series. It can only be dated by the neck date.',
        deute:function(){ return sp(null, null, {zeitText:'can’t be read from the number, series from 1982'}); }},
      {gruppe:'USA', name:'Modern V series', aufbau:'V + 2 digits year + 5 digits', beispiel:'V2312345', zeitraum:'from about 2017', ort:'USA (Corona)', status:'unbestaetigt',
        re:/^(V)(\d{2})(\d{5})$/, labels:['V prefix','Year','ID number'],
        notiz:'Not in Fender’s tables. Dated instruments show the year in the two digits after the V, among others on American Original, American Vintage II, signature and special models. The model can’t be read from the number.',
        deute:function(g){ var j = 2000 + +g[1]; return j < 2017 ? null : sp(j, j+1, {serie:'V series (Vintage, Original or special model)'}); }},
      {gruppe:'USA', name:'N-series', aufbau:'N + digit + 5–6 digits', beispiel:'N512345', zeitraum:'1990–2000', ort:'USA (Corona)', status:'belegt',
        re:/^(N)(\d)(\d{5,6})$/, labels:['Nineties','Year digit','Serial number'],
        deute:function(g){ var j = 1990 + +g[1]; if (g[1] !== '9') return sp(j, j+1);
          return [sp(1999, 2000), sp(1990, 1990, {status:'belegt', notiz:'Fender names this special case explicitly: N9 stickers were printed in advance and some were mistakenly used as early as 1990.'})]; }},
      {gruppe:'USA', name:'American Deluxe (DN)', aufbau:'DN + 6 digits', beispiel:'DN123456', zeitraum:'1998–1999', ort:'USA (Corona)', status:'belegt',
        re:/^(DN)(\d{6})$/, labels:['American Deluxe','Serial number'], deute:function(){ return sp(1998,1999); }},
      {gruppe:'USA', name:'Z-series', aufbau:'Z or DZ + digit + 5–6 digits', beispiel:'Z5123456', zeitraum:'2000–2010', ort:'USA (Corona)', status:'belegt',
        re:/^(DZ|Z)(\d)(\d{5,6})$/, labels:['Nuller','Year digit','Serial number'],
        deute:function(g){ var j = 2000 + +g[1]; return sp(j, j+1, {serie: g[0]==='DZ' ? 'American Deluxe' : 'Z-series'}); }},
      {gruppe:'USA', name:'Transition 2009/2010', aufbau:'10 + 7 digits (USA) or 8 digits (Mexico)', beispiel:'101234567', zeitraum:'late 2009–March 2010', ort:'USA or Mexico (sticker)', status:'belegt',
        re:/^(10)(\d{7,8})$/, labels:['Prefix','Serial number'], notiz:'The country of origin is only on the sticker next to the number.', deute:function(){ return sp(2009,2010); }},
      {gruppe:'USA', name:'US-series', aufbau:'US + 2 digits year + 6 digits', beispiel:'US16123456', zeitraum:'from 2010', ort:'USA (Corona)', status:'belegt',
        re:/^(US)(\d{2})(\d{6})$/, labels:['USA','Year','ID number'], deute:function(g){ var j = yy(g[1]); return j < 2010 ? null : sp(j, j); }},
      {gruppe:'USA', name:'Signature-series', aufbau:'SE8 or SE9 + 5 digits; SN or SZ + digit + 5 or 6 digits', beispiel:'SN212345', zeitraum:'from 1988', ort:'USA', status:'belegt',
        re:/^(SE|SN|SZ)(\d)(\d{5,6})$/, labels:['Signature','Year digit','Serial number'],
        deute:function(g){ if (g[0]==='SE' && g[1] !== '8' && g[1] !== '9') return null;
          if (g[2].length === 6 && g[0] === 'SE') return null;
          if (g[2].length === 6) { var z = g[0]==='SN' && g[1]==='1' ? 1990 : (g[0]==='SZ' ? 2000 : 1990) + +g[1];
            return sp(z, z+1, {status:'wahrscheinlich', notiz:'For '+g[0]+', Fender states five digits after the year digit. Signature models with six digits are documented in the trade and in dated instruments. The year digit applies here with one year of overlap.'}); }
          if (g[0]==='SE') return sp(null, null, {status:'praefix', segmente:[[g[0],'Signature'],[g[1],'Prefix digit, not the year'],[g[2],'Serial number']], zeitText:'not certain, prefix from '+(1980 + +g[1]),
            notiz:'Fender ordnet SE'+g[1]+' officially to the year '+(1980 + +g[1])+'. In fact, the SE8 and SE9 decals printed in the late 1980s were used up for years and, in our experience, appear on signature models into the mid-1990s. The instrument can be dated by the neck date, model and other part codes.'});
          var j = g[0]==='SN' && g[1]==='1' ? 1990 : {SE:1980, SN:1990, SZ:2000}[g[0]] + +g[1];
          return sp(j, j, {notiz: g[0]==='SN' && g[1]==='1' ? 'According to Fender, SN0 and SN1 both stand for 1990.' : null}); }},
      {gruppe:'USA', name:'LE-series', aufbau:'LE + 6 digits', beispiel:'LE123456', zeitraum:'1994 and from the 2000s', ort:'USA', status:'praefix',
        re:/^(LE)(\d{6})$/, labels:['Limited Edition','Serial number'],
        notiz:'Fender used LE in 1994 for blonde Jazzmasters and Jaguars with gold hardware, sold as a set with a Deluxe Reverb, and from the 2000s also for many special runs (FSR). The year can’t be determined from the number alone.',
        deute:function(){ return sp(null, null, {serie:'Limited edition or special run', zeitText:'not certain: 1994 or from the 2000s'}); }},
      {gruppe:'USA', name:'FN-Export series', aufbau:'FN + 6 digits', beispiel:'FN123456', zeitraum:'can’t be dated', ort:'USA', status:'praefix',
        re:/^(FN)(\d{6})$/, labels:['Export','Serial number'],
        notiz:'Fender lists FN for US instruments for export built to standard Stratocaster spec, and explicitly calls the dating unclear.',
        deute:function(){ return sp(null, null, {serie:'Export series', zeitText:'can’t be read from the number'}); }},
      {gruppe:'USA', name:'Collectors Series', aufbau:'C + 6 digits', beispiel:'C123456', zeitraum:'can’t be dated', ort:'USA', status:'praefix',
        re:/^(C)(\d{6})$/, labels:['Collectors Series','Serial number'],
        deute:function(){ return sp(null, null, {serie:'Collectors Series', zeitText:'can’t be read from the number'}); }},
      {gruppe:'USA', name:'Tribute-series', aufbau:'T + 6 digits', beispiel:'T123456', zeitraum:'can’t be dated', ort:'USA (Custom Shop)', status:'praefix',
        re:/^(T)(\d{6})$/, labels:['Tribute','Serial number'], bedingung:'Custom Shop logo and Tribute certificate. With Made in Japan or Crafted in Japan the Japan reading applies',
        notiz:'Fender’s special numbers page gives T + 6 digits for the Tribute series, the US dating page TN + 6 digits. The year is on the certificate.',
        deute:function(){ return sp(null, null, {serie:'Tribute-series', zeitText:'can’t be read from the number'}); }},
      {gruppe:'USA', name:'Tribute-series (TN)', aufbau:'TN + 6 digits', beispiel:'TN123456', zeitraum:'can’t be dated', ort:'USA (Custom Shop)', status:'praefix',
        re:/^(TN)(\d{6})$/, labels:['Tribute','Serial number'],
        notiz:'Fender lists TN + 6 digits for the Tribute series. The year is on the certificate.',
        deute:function(){ return sp(null, null, {serie:'Tribute-series', zeitText:'can’t be read from the number'}); }},
      {gruppe:'USA', name:'Eric Johnson Signature', aufbau:'EJ + 5 digits', beispiel:'EJ12345', zeitraum:'can’t be dated', ort:'USA', status:'praefix',
        re:/^(EJ)(\d{5})$/, labels:['Eric Johnson','Serial number'],
        notiz:'Fender lists EJ + 5 digits for the Eric Johnson Signature Stratocaster. The number contains no year.',
        deute:function(){ return sp(null, null, {serie:'Eric Johnson Signature', zeitText:'can’t be read from the number'}); }},
      {gruppe:'USA', name:'Europe export (EE)', aufbau:'EE + 6 digits', beispiel:'EE123456', zeitraum:'mid to late 1980s', ort:'USA', status:'praefix',
        re:/^(EE)(\d{6})$/, labels:['Export Europe','Serial number'],
        notiz:'According to Fender, some US instruments for export to Europe from the mid to late 1980s carry the prefix EE. An exact year can’t be read.',
        deute:function(){ return sp(null, null, {serie:'Europe export', zeitText:'mid to late 1980s, no exact year'}); }},
      // ---------- Custom Shop (Corona): kein Jahr in der Nummer, empirische Schätzung über BF_FENDERCS ----------
      {gruppe:'Custom Shop', name:'Custom Shop (CZ)', aufbau:'CZ + 5–6 digits', beispiel:'CZ547376', zeitraum:'from about 2005', ort:'USA (Custom Shop, Corona)', status:'unbestaetigt',
        re:/^(CZ)(\d{5,6})$/, labels:['Custom Shop','Serial number'], bedingung:'Custom Shop logo, number usually on the neck plate',
        deute:function(g, s){ return cs(s); }},
      {gruppe:'Custom Shop', name:'Custom Shop (R)', aufbau:'R + 4–6 digits', beispiel:'R86094', zeitraum:'from the late nineties', ort:'USA (Custom Shop, Corona)', status:'unbestaetigt',
        re:/^(R)(\d{4,6})$/, labels:['Prefix R','Serial number'], bedingung:'Custom Shop logo. There are two R sequences: neck plate and bridge plate',
        deute:function(g, s){ return cs(s); }},
      {gruppe:'Custom Shop', name:'Custom Shop (CN)', aufbau:'CN + 5–6 digits', beispiel:'CN94561', zeitraum:'1990s and 2000s', ort:'USA (Custom Shop, Corona)', status:'unbestaetigt',
        re:/^(CN)(\d{5,6})$/, labels:['Custom Shop','Serial number'], bedingung:'Custom Shop logo. With a “Made in Korea” sticker the Korea reading applies instead',
        deute:function(g, s){ return cs(s); }},
      {gruppe:'Custom Shop', name:'Custom Shop (XN)', aufbau:'XN + 4–5 digits', beispiel:'XN19151', zeitraum:'neuere Instrumente', ort:'USA (Custom Shop, Corona)', status:'unbestaetigt',
        re:/^(XN)(\d{4,5})$/, labels:['Custom Shop','Serial number'], bedingung:'Custom-Shop-Logo',
        deute:function(g, s){ return cs(s); }},
      {gruppe:'USA', name:'XN-series (FSR, \'52 Telecaster)', aufbau:'XN + digit 4–9 + 4 digits', beispiel:'XN41234', zeitraum:'2004–2009', ort:'USA (Corona)', status:'belegt',
        re:/^(XN)([4-9])(\d{4})$/, labels:['XN prefix','Year digit','Serial number'],
        notiz:'Fender lists XN for special runs (FSR) and ’52 Telecasters. The prefix is usually not on the instrument, only in Fender’s database.',
        deute:function(g){ var j = 2000 + +g[1]; return sp(j, j); }},
      {gruppe:'USA', name:'Special runs in the early eighties', aufbau:'CA, CB, CC, CD, CE, CO, GO + 5 digits', beispiel:'CA12345', zeitraum:'1981–1983', ort:'USA (Fullerton)', status:'belegt',
        re:/^(CA|CB|CC|CD|CE|CO|GO)(\d{5})$/, labels:['Model code','Serial number'],
        deute:function(g){ var T = UNGERADE[g[0]]; return sp(T[1], T[2], {serie:T[0]}); }},
      {gruppe:'USA', name:'Export series I', aufbau:'I + 7 digits', beispiel:'I1234567', zeitraum:'1989–1990', ort:'USA', status:'belegt',
        re:/^(I)(\d{7})$/, labels:['Export series','Serial number'], bedingung:'“Made in USA” stamped on the neck heel',
        notiz:'According to Fender, a small export series from 1989 and 1990.',
        deute:function(){ return sp(1989, 1990, {serie:'Export series I'}); }},
      {gruppe:'USA', name:'Export and special models', aufbau:'D, G, H, K + 6 digits', beispiel:'G123456', zeitraum:'1980–1990', ort:'USA', status:'wahrscheinlich',
        re:/^([DGHK])(\d{6})$/, labels:['Code','Serial number'], bedingung:'Only with Made in USA. With Made in Japan the Japan reading applies.',
        deute:function(g){ var T = {D:['Jazz Bass',1982,1982], G:['Strat with gold hardware',1980,1980], H:['Exportmodell',1989,1990], K:['Exportmodell',1989,1990]}[g[0]];
          return sp(T[1], T[2], {serie:T[0]}); }},
      {gruppe:'USA/Mexico', name:'California Series', aufbau:'AMXN + 6 digits', beispiel:'AMXN123456', zeitraum:'1997–1998', ort:'USA and Mexico', status:'belegt',
        re:/^(AMXN)(\d{6})$/, labels:['California Series','Serial number'], deute:function(){ return sp(1997,1998); }},
      // ---------- Mexiko ----------
      {gruppe:'Mexico', name:'MN/MZ-series', aufbau:'MN or MZ + digit + 5–6 digits', beispiel:'MZ4123456', zeitraum:'1990–2010', ort:'Mexico (Ensenada)', status:'belegt',
        re:/^(MN|MZ)(\d)(\d{5,6})$/, labels:['Mexico + decade','Year digit','Serial number'],
        deute:function(g){ var j = (g[0]==='MN' ? 1990 : 2000) + +g[1]; return sp(j, j+1); }},
      {gruppe:'Mexico', name:'Artist-Modelle', aufbau:'MSN or MSZ + digits', beispiel:'MSN123456', zeitraum:'1990er–2000er', ort:'Mexico (Ensenada)', status:'unbestaetigt',
        re:/^(MSN|MSZ)(\d)(\d{4,6})$/, labels:['Artist-Model','Year digit','Serial number'],
        deute:function(g){ var j = (g[0]==='MSN' ? 1990 : 2000) + +g[1]; return sp(j, j+1, {notiz:'Fender confirms MSN and MSZ for certain artist models but publishes no year table. The year digit is read here following the MN/MZ scheme, which is an assumption.'}); }},
      {gruppe:'Mexico', name:'MX-series', aufbau:'MX + 2 digits year + 6 digits', beispiel:'MX17123456', zeitraum:'from 2010', ort:'Mexico (Ensenada)', status:'belegt',
        re:/^(MX)(\d{2})(\d{6})$/, labels:['Mexico','Year','ID number'], deute:function(g){ var j = yy(g[1]); return j < 2010 ? null : sp(j, j+1); }},
      // ---------- Japan ----------
      {gruppe:'Japan', name:'JV/SQ-series', aufbau:'JV or SQ + 5 digits', beispiel:'JV12345', zeitraum:'1982–1984', ort:'Japan (FujiGen)', status:'belegt',
        re:/^(JV|SQ)(\d{5})$/, labels:['Series','Serial number'], deute:function(g){ return g[0]==='JV' ? sp(1982,1984) : sp(1983,1984); }},
      {gruppe:'Japan', name:'Made in Japan', aufbau:'Letter + 6 digits', beispiel:'G123456', zeitraum:'1984–1997', ort:'Japan', status:'belegt',
        re:/^([A-CE-Q]|[STUV])(\d{6})$/, labels:['Year letter','Serial number'], bedingung:'“Made in Japan” sticker (until 1997)',
        deute:function(g){ var t = JP_ALT[g[0]]; return t ? sp(t[0], t[1]) : null; }},
      {gruppe:'Japan', name:'Made in Japan', aufbau:'N + 5 digits', beispiel:'N12345', zeitraum:'1995–1996', ort:'Japan', status:'belegt',
        re:/^(N)(\d{5})$/, labels:['Year letter','Serial number'], bedingung:'“Made in Japan” sticker', deute:function(){ return sp(1995,1996); }},
      {gruppe:'Japan', name:'Crafted in Japan', aufbau:'Letter + 6 digits', beispiel:'P123456', zeitraum:'1997–2008', ort:'Japan', status:'belegt',
        re:/^([AOPQRST])(\d{6})$/, labels:['Year letter','Serial number'], bedingung:'“Crafted in Japan” sticker',
        deute:function(g){ var t = JP_CIJ[g[0]]; return sp(t[0], t[1]); }},
      {gruppe:'Japan', name:'Made in Japan (from 2007)', aufbau:'T or U + 6 digits', beispiel:'U123456', zeitraum:'2007–2012', ort:'Japan', status:'belegt',
        re:/^([TU])(\d{6})$/, labels:['Year letter','Serial number'], bedingung:'“Made in Japan” sticker (from 2007)',
        deute:function(g){ var t = JP_MIJ2[g[0]]; return sp(t[0], t[1]); }},
      {gruppe:'Japan', name:'JD-series', aufbau:'JD + 2 digits year + 6 digits', beispiel:'JD18123456', zeitraum:'from 2012', ort:'Japan', status:'belegt',
        re:/^(JD)(\d{2})(\d{6})$/, labels:['Japan','Year','ID number'], deute:function(g){ var j = yy(g[1]); return j < 2012 ? null : sp(j, j); }},
      // ---------- Korea, Indonesien ----------
      {gruppe:'Korea', name:'CN/VN-series', aufbau:'CN or VN + digit + 5 digits', beispiel:'CN312345', zeitraum:'1990–1997', ort:'South Korea', status:'belegt',
        re:/^(CN|VN)([0-6])(\d{5})$/, labels:['Code','Year digit','Serial number'], deute:function(g){ var j = 1990 + +g[1];
          return +g[1] <= 2 ? sp(j, j+1, {status:'unbestaetigt', notiz:'Fender’s digital records for Korea only begin in mid-1993. Fender explicitly calls earlier dating very uncertain.'}) : sp(j, j+1); }},
      {gruppe:'Korea', name:'Korea without prefix', aufbau:'6–8 digits, year first', beispiel:'6123456', zeitraum:'1988–1998', ort:'South Korea', status:'unbestaetigt',
        re:/^(\d{6,8})$/, labels:['Number'], bedingung:'Only with a “Made in Korea” sticker',
        deute:function(g, s){ if (s.length === 8){ var j = 1900 + +s.slice(0,2); if (j < 1988 || j > 1998) return null;
            return sp(j, j, {segmente:[[s.slice(0,2),'Year'],[s.slice(2),'Serial number']]}); }
          var j1 = 1990 + +s.charAt(0); if (s.charAt(0) >= '8') j1 = 1980 + +s.charAt(0); if (j1 < 1988 || j1 > 1997) return null;
          return sp(j1, j1, {segmente:[[s.charAt(0),'Year'],[s.slice(1),'Serial number']], notiz:'Fender has hardly any records for Korea before 1993; the reading is uncertain.'}); }},
      {gruppe:'Korea', name:'KC-series (Cort)', aufbau:'KC + 2 digits year + 6 digits', beispiel:'KC03123456', zeitraum:'1997–2012', ort:'South Korea (Cort)', status:'belegt',
        re:/^(KC)(\d{2})(\d{6})$/, labels:['Korea Cort','Year','ID number'],
        deute:function(g){ var y = +g[1], j = y >= 97 ? 1900 + y : 2000 + y; if (j > 2012) return null; return sp(j, Math.min(j+1, 2012)); }},
      {gruppe:'Indonesia', name:'IC/ICF-series (Cort)', aufbau:'IC or ICF + 2 digits year + 6 digits', beispiel:'ICF10123456', zeitraum:'from 2008', ort:'Indonesia (Cort)', status:'belegt',
        re:/^(ICF|IC)(\d{2})(\d{6})$/, labels:['Indonesia Cort','Year','ID number'], deute:function(g){ var j = yy(g[1]); return j < 2008 ? null : sp(j, j+1); }}
    ]
  });
})();

/* ===================== Gibson =====================
   Grundlage: Gibson Help Center „Gibson Serial Numbers“
   (gibson.com/pages/serial-number-search, geprüft 17.10.2026; 1975 bis heute,
   inkl. Custom/Historic), dazu das bekannte Inkstempel-Schema 1953–1961.
   1961–1975: seit v10.5 nach Bereichstabellen (Mahar's, Gegenprobe KC),
   mehrdeutige Bereiche als Jahresmenge (Feld jahre), Lücken als unsicher. */
var BF_GIBSON = (function(){
  var H = new Date().getFullYear();
  var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  function tag(j, d){ if (d < 1 || d > 366) return null; var t = new Date(Date.UTC(j,0,1)); t.setUTCDate(d); return t.getUTCFullYear() === j ? t.getUTCDate()+' '+MON[t.getUTCMonth()]+' '+j : null; }
  function jahrJJ(a, b){ var y = +(a + b); return y >= 70 ? 1900 + y : 2000 + y; }
  function kandidaten(z, von, bis){ var out = []; for (var j = von; j <= Math.min(bis, H); j++) if (j % 10 === +z) out.push(j); return out; }
  var REISSUE = {'4':'1954 Les Paul Standard or Custom','5':'1955 Les Paul Standard','6':'1956 Les Paul Standard','7':'1957 Les Paul Standard, Custom, Junior or Special',
    '8':'1958 Les Paul Standard, Junior, Korina Flying V or Explorer','9':'1959 Les Paul Standard','0':'1960 Les Paul Standard or Special'};
  var REISSUE_SG = {'1':'1961 SG Standard','2':'1962 SG Standard or Custom','3':'1963 SG Custom, Special, Junior or Firebird','4':'1964 SG Standard',
    '5':'1965 Non-Reverse Firebird','7':'1967 Flying V','8':'1968 Les Paul Custom or Standard'};
  return BF_REGELMARKE({
    name:'Gibson',
    keinTreffer:'On a Gibson the number is almost always on the back of the headstock, on hollowbodies also on the label in the f-hole. Vintage instruments from before 1961 often only have a factory order number (FON) inside.',
    mehrdeutig:'<b>Several readings.</b> Check whether the number is impressed with “MADE IN USA” below it, or stamped on in ink. Stamped numbers without “MADE IN USA” belong to reissues, Les Paul Classics or instruments from the fifties.',
    schluss:'The dating only applies if the number originally belongs to this instrument. An exact date is the day the number was issued, not necessarily the day of completion.',
    datumLabel:'Date according to number', jahrLabel:'Year according to number',
    typfrage:{label:'Roughly what kind of instrument is it?', leer:'Unbekannt',
      optionen:'<option value="vintage">Original from before 1975</option><option value="classic">Les Paul Classic</option><option value="custom">Gibson Custom, Historic or Reissue</option><option value="es">ES model or other hollowbody</option>'},
    meldung:function(d, z){ var j = d.von == null ? null : (d.datum ? 'to '+z : (d.von === d.bis || / or /.test(z) ? 'to '+z : 'to the period '+z));
      if (d.anzeige) return 'Gibson format recognised'+(d.serie ? ' ('+d.serie+')' : '')+'. '+d.anzeige+'.';
      if (d.status === 'unbestaetigt') return 'The number formally matches a Gibson scheme but can’t be classified with certainty'+(j ? ' (possible: '+z+')' : '')+'.';
      return j ? 'The number matches a Gibson scheme and dates '+j+'.' : 'The number matches a Gibson scheme but contains no readable year.'; },
    regeln:[
      {art:['praeg_usa'], gruppe:'Gibson USA', name:'Serial number, eight digits', aufbau:'8 digits YDDDYRRR', beispiel:'82765432', zeitraum:'1977–today (Gibson USA until July 2005)', ort:'USA', status:'belegt',
        re:/^(\d)(\d{3})(\d)(\d{3})$/, labels:['Year (1st part)','Day of the year','Year (2nd part)','Factory and rank'], bedingung:'Impressed, “MADE IN USA” below',
        deute:function(g){ var j = jahrJJ(g[0], g[2]); if (j < 1977) return null; var tn = +g[1], d = tag(j, tn); if (!d) return null;
          var r = +g[3];
          // Gibson USA wechselt Anfang Juli 2005 (Tag 182) auf neun Stellen; Gibson Acoustic und Memphis führen das Schema laut Gibson als „1977–Present“
          if (j > 2005 || (j === 2005 && tn >= 182)) return sp(j, j, {datum:d, ort:j <= 2019 ? 'USA (Gibson Acoustic in Bozeman or Gibson Memphis)' : 'USA (Gibson Acoustic, Bozeman)', status:'wahrscheinlich',
            bedingung:'Eight digits after July 2005: typical for acoustic guitars',
            notiz:'Gibson USA switched to nine digits in July 2005. Gibson continues the eight-digit scheme for Gibson Acoustic and Gibson Memphis under “1977 to present”. On an electric guitar from Nashville this number would be unusual. Memphis only applies until production moved to Nashville in 2019.'});
          if (j === 1984 && r <= 499) return sp(j, j, {datum:d, ort:'USA (Kalamazoo or Nashville)', notiz:'Gibson gives rank 001 to 499 for Kalamazoo as “before 1984”. Kalamazoo closed in 1984; the year is a transition year.'});
          if (j <= 1984) return sp(j, j, {datum:d, ort:'USA ('+(r <= 499 ? 'Kalamazoo' : 'Nashville')+')'});
          if (j <= 1988 && r < 500) return sp(j, j, {datum:d, ort:'USA (factory can’t be read)', status:'wahrscheinlich',
            notiz:'After Kalamazoo closed, Gibson lists only rank numbers 500 to 999 (Nashville) until 1989. A lower rank number isn’t documented for these years. Check the number and the features of the instrument.'});
          if (j <= 1988) return sp(j, j, {datum:d, ort:'USA (Nashville)'});
          return sp(j, j, {datum:d, ort:'USA (Nashville, Memphis or Bozeman for acoustics)'}); }},
      {art:['praeg_usa'], gruppe:'Gibson USA', name:'Serial number with batch', aufbau:'9 digits YDDDYCRRR', beispiel:'020050123', zeitraum:'July 2005–2014, from mid-2019', ort:'USA', status:'belegt',
        re:/^(\d)(\d{3})(\d)(\d)(\d{3})$/, labels:['Year (1st part)','Day of the year','Year (2nd part)','Charge','Rank of the day'], bedingung:'Impressed, “MADE IN USA” below',
        deute:function(g){ var j = jahrJJ(g[0], g[2]); if (j < 2005 || (j > 2014 && j < 2019)) return null; var tn = +g[1], d = tag(j, tn); if (!d) return null;
          if (j === 2005 && tn < 182) return null; // Einführung Anfang Juli 2005
          if (j === 2019 && tn < 182) return sp(j, j, {datum:d, ort:'USA (Nashville)', status:'unbestaetigt',
            notiz:'For the return to this scheme Gibson only says “mid-2019”, no exact date. For numbers from the first half of 2019 it is unclear which scheme applied, so the reading is marked as uncertain here.'});
          var b = +g[3], ort9 = j >= 2019 ? 'USA (Nashville)' : 'USA (Nashville or Memphis)';
          if (b > 1 && j <= 2014) return sp(j, j, {datum:d, ort:ort9, status:'unbestaetigt',
            notiz:'As the sixth digit Gibson only documents batch 0 and the switch to 1 after rank 699. A batch '+b+' isn’t described. Check the number.'});
          if (b > 1) return sp(j, j, {datum:d, ort:ort9, status:'wahrscheinlich',
            notiz:'Gibson describes this scheme inconsistently: the English table calls the sixth digit a batch (0, from rank 700 then 1); the older version on the country pages reads the last four digits as the daily rank from 0001. According to the older version, a '+b+' is possible at this position.'});
          return sp(j, j, {datum:d, ort:ort9}); }},
      {art:['praeg_usa'], gruppe:'Gibson USA', name:'Model-year number', aufbau:'9 digits YYRRRRRRR', beispiel:'160012345', zeitraum:'2014–mid 2019', ort:'USA (Nashville)', status:'belegt',
        re:/^(1[4-9])(\d{7})$/, labels:['Model year','Production number'], notiz:'Not a production day. Models of a new model year were often built the autumn before.',
        deute:function(g){ var j = 2000 + +g[0]; return sp(j === 2014 ? j : j-1, j, {serie:'Model year '+j}); }},
      {art:['praeg_usa','praeg_ohne'], gruppe:'Gibson USA', name:'Centennial 1994', aufbau:'94 + 6 digits', beispiel:'94012345', zeitraum:'1994', ort:'USA', status:'belegt',
        re:/^(94)(\d{6})$/, labels:['Year','Production number'], deute:function(){ return sp(1994, 1994, {serie:'Centennial number'}); }},
      {art:['aufkleber'], gruppe:'Gibson USA', name:'Decal number', aufbau:'8 digits, starting with 99, 00 or 06', beispiel:'00123456', zeitraum:'1975–1977', ort:'USA', status:'belegt',
        re:/^(99|00|06)(\d{6})$/, labels:['Year','Serial number'], bedingung:'Sticker on the back of the headstock',
        deute:function(g){ return sp({'99':1975,'00':1976,'06':1977}[g[0]], {'99':1975,'00':1976,'06':1977}[g[0]]); }},
      {typ:['classic'], art:['tinte'], gruppe:'Gibson USA', name:'Les Paul Classic', aufbau:'9 + 3 digits (1989), J + 4 digits, JJ + 4 digits', beispiel:'91234', zeitraum:'1989–2014', ort:'USA', status:'wahrscheinlich',
        re:/^(\d{4,6})$/, labels:['Number'], bedingung:'Only Les Paul Classic, ink-stamped',
        deute:function(g, s){
          if (s.length === 6){ var j6 = 2000 + +s.slice(0,2); if (j6 > 2014) return null; return sp(j6, j6, {segmente:[[s.slice(0,2),'Year'],[s.slice(2),'Rank within the year']]}); }
          if (s.length === 4) return s.charAt(0) === '9' ? sp(1989, 1989, {segmente:[[s.charAt(0),'Year'],[s.slice(1),'Rank within the year']], notiz:'According to its own table, Gibson only used four-digit numbers starting with 9 in 1989.'}) : null;
          var j5 = 1990 + +s.charAt(0);
          return sp(j5, j5, {segmente:[[s.charAt(0),'Year'],[s.slice(1),'Rank within the year']]}); }},
      // ---------- Gibson Custom ----------
      {typ:['custom'], gruppe:'Gibson Custom', name:'Custom Shop', aufbau:'CS + year digit + 3–4 digits', beispiel:'CS71234', zeitraum:'from the 1990s', ort:'USA (Custom Shop)', status:'wahrscheinlich',
        re:/^(CS)(\d)(\d{3,4})$/, labels:['Custom Shop','Year digit','Rank within the year'], notiz:'The year digit leaves the decade open. Features and certificate narrow it down.',
        deute:function(g){ var k = kandidaten(g[1], 1993, H); return k.length ? sp(k[0], k[k.length-1], {text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}) : null; }},
      {typ:['custom'], gruppe:'Gibson Custom', name:'Custom Shop, six or seven digits', aufbau:'CS + 6–7 digits', beispiel:'CS302815', zeitraum:'2000s to today', ort:'USA (Custom Shop)', status:'unbestaetigt',
        re:/^(CS)(\d{6,7})$/, labels:['Custom Shop','Number'],
        notiz:'Six-digit CS numbers are documented on real Custom Shop instruments, but Gibson’s public table doesn’t describe their internal structure. Real examples don’t fit a simple year formula, so the decoder doesn’t derive a year. The certificate or Gibson documentation decides.',
        deute:function(g){ return sp(null, null, {serie:'Custom Shop, '+(g[1].length === 7 ? 'siebenstellig' : 'sechsstellig'), anzeige:'Production year can’t be reliably derived from this number'}); }},
      {typ:['custom'], art:['tinte'], gruppe:'Gibson Custom', name:'Historic Reissue (Les Paul)', aufbau:'Model year + year digit + 3–4 digits', beispiel:'75123', zeitraum:'from late 1992', ort:'USA (Custom Shop)', status:'wahrscheinlich',
        re:/^([4-90])(\d)(\d{3,4})$/, labels:['Reissue-Model','Year (digit)','Rank within the year'], bedingung:'Gibson Custom, ink-stamped',
        deute:function(g){ var k = kandidaten(g[1], 1992, H); if (!k.length) return null;
          return sp(k[0], k[k.length-1], {serie:'Reissue '+REISSUE[g[0]], text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}); }},
      {typ:['custom'], art:['praeg_ohne','praeg_usa'], gruppe:'Gibson Custom', name:'Reissue SG, Firebird etc. (YYRRRM, older Gibson table)', aufbau:'2 digits year + 3–4 digits + model code', beispiel:'050102', zeitraum:'1997–2018', ort:'USA (Custom Shop)', status:'wahrscheinlich',
        re:/^(\d{2})(\d{3,4})([123458])$/, labels:['Year','Rank within the year','Reissue-Model'], bedingung:'Gibson Custom, impressed',
        notiz:'This scheme now only appears in the older version of Gibson’s table (on the country pages); the current English version describes YRRRRM with other model codes. Gibson gives no cut-off date. Based on real instruments it ends by 2018 at the latest; from 2019 the first two digits no longer give a year.',
        deute:function(g){ var y = +g[0], j = y >= 97 ? 1900 + y : 2000 + y; if (j < 1997 || j > 2018) return null;
          var M = {'1':'SG Custom or Special','2':'SG Standard','3':'1963 Firebird I','4':'1964 Firebird III','5':'1965 Firebird V or VII','8':'1968 Les Paul Custom'};
          return sp(j, j, {serie:'Reissue '+M[g[2]]}); }},
      {typ:['custom'], art:['praeg_ohne','praeg_usa'], gruppe:'Gibson Custom', name:'Reissue SG, Firebird etc. (YRRRRM, aktuelle Gibson-Table)', aufbau:'Year digit + 4 digits + model year', beispiel:'206354', zeitraum:'from 2022 (based on real instruments)', ort:'USA (Custom Shop)', status:'wahrscheinlich',
        re:/^(\d)(\d{4})([1-578])$/, labels:['Year (digit)','Rank within the year','Reissue-Model'], bedingung:'Gibson Custom, impressed',
        notiz:'This is how Gibson describes the scheme in the current English table, without a start year. Real instruments follow it from 2022, so the decoder only applies it from 2022. The older version on the country pages gives YYRRRM for the same reissues.',
        deute:function(g){ var k = kandidaten(g[0], 2022, H); if (!k.length) return null;
          return sp(k[0], k[k.length-1], {serie:'Reissue '+REISSUE_SG[g[2]], text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}); }},
      {typ:['custom'], art:['praeg_ohne','praeg_usa'], gruppe:'Gibson Custom', name:'SG Standard Reissue (transition 2019–2021)', aufbau:'5 digits + 2', beispiel:'001102', zeitraum:'about 2019–2021', ort:'USA (Custom Shop)', status:'unbestaetigt',
        re:/^(\d{5})(2)$/, labels:['Serial number','Reissue model (older codes)'], bedingung:'Gibson Custom, impressed',
        notiz:'Not in Gibson’s tables. SG Standard reissues from 2019 to 2021 from the Bigfoot archive and from dealer listings carry six-digit numbers ending in 2, whose first digits don’t give a year. This transitional system isn’t documented for other models so far. Certificate and features decide.',
        deute:function(){ return sp(2019, 2021, {serie:'SG Standard Reissue, transitional system'}); }},
      {typ:['custom','es'], art:['etikett'], gruppe:'Gibson Custom', name:'Historic ES (A/B-MYRRR, older Gibson table)', aufbau:'A or B + model code + year digit + 3 digits', beispiel:'A38005', zeitraum:'from 1995', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^([AB])([23459])(\d)(\d{3})$/, labels:['Prefix','Reissue-Model','Year (digit)','Rank within the year'], bedingung:'Stamp on the label in the f-hole',
        notiz:'This scheme only appears in the older version of Gibson’s table; the current English version gives A8YRRRR and A9YRRRR. Note: original ES models from 1958 to 1961 also carry A and five digits on the label. The decoder doesn’t know these vintage numbers yet; features and label decide.',
        deute:function(g){ var M = {'2':'ES-295','3':'1963 ES-335','4':'ES-330','5':'ES-345','9':g[0] === 'A' ? '1959 ES-335' : 'ES-355'};
          var k = kandidaten(g[2], 1995, H); if (!k.length) return null;
          return sp(k[0], k[k.length-1], {serie:'Reissue '+M[g[1]], text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}); }},
      {typ:['custom','es'], art:['etikett'], gruppe:'Gibson Custom', name:'Historic ES (A8/A9, aktuelle Gibson-Table)', aufbau:'A8 or A9 + year digit + 4 digits', beispiel:'A951234', zeitraum:'from the 1990s', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(A[89])(\d)(\d{4})$/, labels:['Reissue-Model','Year (digit)','Rank within the year'], bedingung:'Stamp on the label in the f-hole',
        deute:function(g){ var k = kandidaten(g[1], 1995, H); if (!k.length) return null;
          return sp(k[0], k[k.length-1], {serie:g[0]==='A8' ? 'Reissue 1958 ES-335' : 'Reissue 1959 ES', text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}); }},
      {typ:['custom','es'], art:['praeg_etikett'], gruppe:'Gibson Custom', name:'Historic ES 1961/1964', aufbau:'1 + year digit + 4 digits', beispiel:'171234', zeitraum:'from the 1990s', ort:'USA (Custom Shop)', status:'wahrscheinlich',
        re:/^(1)(\d)(\d{4})$/, labels:['ES 1961/1964','Year (digit)','Rank within the year'], bedingung:'Gibson Custom, same number impressed and on the label in the f-hole',
        deute:function(g){ var k = kandidaten(g[1], 1995, H); if (!k.length) return null;
          return sp(k[0], k[k.length-1], {serie:'Reissue 1961 or 1964 ES', text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}); }},
      {typ:['custom'], art:['etikett'], gruppe:'Gibson Custom', name:'Carved Top', aufbau:'8 digits YDDDYRRR, from 2000 with a leading 2', beispiel:'20045002', zeitraum:'1990er–2009', ort:'USA (Custom Shop)', status:'belegt',
        re:/^(\d)(\d{3})(\d)(\d{3})$/, labels:['Year (1st part)','Day of the year','Year (2nd part)','Rang'],
        deute:function(g, s, wahl){
          if (g[0] === '2'){ var j = 2000 + +g[2], d = tag(j, +g[1]); return d ? sp(j, j, {datum:d, segmente:[[g[0],'2000er'],[g[1],'Day of the year'],[g[2],'Year digit'],[g[3],'Rang']]}) : null; }
          if (wahl !== 'etikett' || g[0] !== '9') return null; // Neunziger nur bei Nummer auf dem Etikett, sonst identisch mit der Gibson-USA-Lesart
          var j9 = jahrJJ(g[0], g[2]), d9 = tag(j9, +g[1]); if (!d9 || j9 < 1990) return null;
          return sp(j9, j9, {datum:d9, status:'wahrscheinlich', notiz:'Gibson describes carved-top numbers before 2000 with the same structure as Gibson USA numbers. Gibson doesn’t say when this scheme began.'}); }},
      {typ:['custom'], art:['tinte'], gruppe:'Gibson Custom', name:'Pre-Historic Les Paul Reissue', aufbau:'Year digit + 4 digits', beispiel:'80358', zeitraum:'late 1970s–early 1993', ort:'USA', status:'unbestaetigt',
        re:/^(\d)(\d{4})$/, labels:['Year (digit)','Serial number'], bedingung:'Eighties Les Paul reissue, ink-stamped, without long neck tenon',
        notiz:'Not in Gibson’s table. According to collector and dealer sources, the first digit on these early reissues stands for the year of manufacture, not the model year being recreated. The format looks like a later Historic number and like a Les Paul Classic. Features, pot codes and Gibson documentation decide.',
        deute:function(g){ var k = kandidaten(g[0], 1978, 1993); return k.length ? sp(k[0], k[k.length-1], {text:k.join(' or '), serie:'Les Paul Reissue (Pre-Historic)'}) : null; }},
      {gruppe:'Signature', name:'Signature special number', aufbau:'Artist prefix + digits', beispiel:'JPP123', zeitraum:'various', ort:'USA (Gibson Custom)', status:'belegt',
        re:/^(GIBBONS|ACE|AS|B2B|DBR|DB|GR|PAGE|JPP|JP|JS|BONE|JA|PETE|PF|SL|TI|ZPW|ZW|MN|RR|ER)(\d{1,5})$/, labels:['Signature prefix','Serial number'],
        notiz:'Prefix from Gibson’s list of signature models (older version of the table). The number counts the instruments of one model and contains no readable year. The current English version only says that signature models often deviate from the standard.',
        deute:function(g){ var T = {ACE:'Ace Frehley Les Paul (1997)',AS:'Andy Summers ES-335',DB:'Dickey Betts ’57 Goldtop Les Paul',DBR:'Dickey Betts ’57 Redtop Les Paul',GR:'Gary Rossington Les Paul',
            PAGE:'Jimmy Page Les Paul, aged small series',JPP:'Jimmy Page Les Paul Custom Authentic',JP:'Joe Perry Les Paul (1996)',BONE:'Joe Perry Boneyard Les Paul',JA:'Johnny A.',PETE:'Pete Townshend Les Paul Deluxe',
            PF:'Peter Frampton Les Paul',SL:'Slash Les Paul',TI:'Tony Iommi SG',ZW:'Zakk Wylde Les Paul',ZPW:'Zakk Wylde Les Paul Camo'};
          // Präfixe außerhalb von Gibsons Liste, belegt an realen Instrumenten (Benchmarks Okt. 2026)
          var X = {MN:['Mike Ness 1976 Les Paul Deluxe','2021'], RR:['Randy Rhoads','2010'], B2B:['Dickey Betts “From One Brother To Another” SG','2011'],
            JS:['John Sykes','2008'], ER:['Zakk Wylde Moderne of Doom','2013'], GIBBONS:['Billy Gibbons, Pearly-Gates-series','different years']}[g[0]];
          if (X) return sp(null, null, {serie:X[0]+', no. '+g[1], text:'Year can’t be read from the number', anzeige:'Production year can’t be read from the number', status:'wahrscheinlich',
            notiz:'The prefix '+g[0]+' isn’t in Gibson’s list. It is documented on real Gibson Custom instruments from '+X[1]+'. The digits count the instruments and aren’t a year.'});
          var soll = g[0] === 'AS' ? 4 : 3;
          if (g[0] === 'PF' && g[1].length === 4) return null; // PFYxxx, eigene Regel
          if (g[1].length !== soll) return sp(null, null, {serie:T[g[0]], text:'Year can’t be read from the number', status:'wahrscheinlich',
            notiz:'For this prefix Gibson specifies '+soll+' digits. Other lengths are conceivable for longer runs but aren’t documented.'});
          return sp(null, null, {serie:T[g[0]], text:'Year can’t be read from the number'}); }},
      {typ:['custom'], gruppe:'Signature', name:'Jimi Hendrix 1969 Flying V', aufbau:'69 + 3 digits', beispiel:'69004', zeitraum:'2020', ort:'USA (Gibson Custom)', status:'unbestaetigt',
        re:/^(69)(\d{3})$/, labels:['Model year 1969','No.'],
        notiz:'Not in Gibson’s tables. Documented on a Gibson Custom Jimi Hendrix 1969 Flying V from 2020 (no. 004 of 125). Because the format coincides with many other five-digit numbers, the decoder only shows this reading for the instrument type “Gibson Custom”.',
        deute:function(g, s, wahl, typ){ return typ === 'custom' ? sp(null, null, {serie:'Jimi Hendrix 1969 Flying V, no. '+g[1], anzeige:'Production year can’t be read from the number'}) : null; }},
      {typ:['custom','es'], gruppe:'Gibson Custom', name:'Citation', aufbau:'Year (4 digits) + 3 digits', beispiel:'2016003', zeitraum:'from the 1990s', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(19[9]\d|20[0-2]\d)(\d{3})$/, labels:['Year','Instrument within the year'], bedingung:'Gibson Citation and related custom archtops',
        notiz:'Not in Gibson’s tables. Documented on Citation archtops: 1995003 is the third Citation of 1995, 2016003 the third of 2016. This scheme doesn’t apply to other models.',
        deute:function(g){ var j = +g[0]; return j > H ? null : sp(j, j, {serie:'Citation'}); }},
      {typ:['custom'], gruppe:'Gibson Custom', name:'Dealer special run CME', aufbau:'CME + digits', beispiel:'CME01493', zeitraum:'Gibson Custom', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(CME)(\d{3,6})$/, labels:['Dealer prefix Chicago Music Exchange','Number'],
        notiz:'Not in Gibson’s tables. Dealer-specific numbering for Gibson Custom special runs at Chicago Music Exchange (“CME Spec”). The number contains no year.',
        deute:function(){ return sp(null, null, {serie:'Gibson Custom, dealer special run Chicago Music Exchange', anzeige:'Production year can’t be read from the number'}); }},
      {typ:['custom'], gruppe:'Signature', name:'Gary Rossington SG', aufbau:'13 + 3 digits', beispiel:'13045', zeitraum:'various', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(13)(\d{3})$/, labels:['Gary Rossington SG','Serial number'],
        notiz:'According to Gibson’s older table, the Gary Rossington SG, limited to 250 pieces, carries numbers in the format 13xxx. Because the format coincides with many other numbers, the decoder only shows this reading for the instrument type “Gibson Custom”.',
        deute:function(g, s, wahl, typ){ return typ === 'custom' ? sp(null, null, {serie:'Gary Rossington SG', text:'Year can’t be read from the number'}) : null; }},
      {gruppe:'Signature', name:'Peter Frampton Les Paul Special', aufbau:'PF + year digit + 3 digits', beispiel:'PF2123', zeitraum:'various', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(PF)(\d)(\d{3})$/, labels:['Signature prefix','Year (digit)','Serial number'],
        notiz:'According to Gibson’s older table, the digit after PF stands for the production year. Gibson doesn’t give the decade; certificate and features decide.',
        deute:function(g){ var k = kandidaten(g[1], 1999, H); return k.length ? sp(k[0], k[k.length-1], {serie:'Peter Frampton Les Paul Special', text:k.join(' or '), extra:[['Possible years', k.join(', ')]]}) : null; }},
      // ---------- Vintage ----------
      {typ:['custom','es'], art:['etikett'], gruppe:'Gibson Custom', name:'1958 ES-335 Reissue, A0-series', aufbau:'A0 + 4 digits', beispiel:'A07817', zeitraum:'modern Custom and Memphis production', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(A0)(\d{4})$/, labels:['A0-series','Serial number'], bedingung:'Label in the f-hole',
        notiz:'Not in Gibson’s tables. The format is documented on modern ’58 ES-335s, for example A07817 (2016) and A09804 (2018). The digits aren’t read as a year. Without an instrument type, the decoder also shows the reading as an original fifties A number.',
        deute:function(){ return sp(null, null, {serie:'1958 ES-335 Reissue, A0-series', anzeige:'Production year can’t be reliably derived from the number'}); }},
      {typ:['custom','es'], art:['praeg_etikett'], gruppe:'Gibson Custom', name:'Memphis Historic ES, five digits', aufbau:'5 digits', beispiel:'42399', zeitraum:'Memphis era', ort:'USA (Memphis)', status:'unbestaetigt',
        re:/^(\d{5})$/, labels:['Memphis-serial number'], bedingung:'Impressed and on the label in the f-hole',
        notiz:'Not in Gibson’s tables. Five-digit numbers are documented on Historic ES models from Memphis (for example ’63 ES-335s from 2013 to 2016), but follow no recognisable year formula. The year comes from the certificate, model features or Gibson documentation.',
        deute:function(){ return sp(null, null, {serie:'Memphis Historic ES', anzeige:'Production year can’t be reliably derived from this number'}); }},
      {typ:['custom'], gruppe:'Gibson Custom', name:'Collector’s Choice', aufbau:'CC + model number + A + 3 digits', beispiel:'CC17A071', zeitraum:'Collector’s-Choice-series', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(CC)(\d{1,2})(A)(\d{3})$/, labels:['Collector’s Choice','Model number','Series','No.'],
        notiz:'Not in Gibson’s tables; based on dealer and collector sources. The number gives the model and instrument of the Collector’s Choice series, not the production year: CC17A071, for example, is from 2014. The certificate or Gibson documentation decides.',
        deute:function(g){ return sp(null, null, {serie:'Collector’s Choice #'+(+g[1])+', no. '+g[3], anzeige:'Production year can’t be read from the number'}); }},
      {typ:['custom'], art:['praeg_ohne','praeg_usa'], gruppe:'Gibson Custom', name:'1967 Flying V Reissue, 0YRRR7', aufbau:'0 + year digit + 3 digits + 7', beispiel:'060157', zeitraum:'2010er', ort:'USA (Gibson Custom)', status:'wahrscheinlich',
        re:/^(0)(\d)(\d{3})(7)$/, labels:['Series prefix','Year (digit)','Rang','1967 Flying V'], bedingung:'Gibson Custom, impressed',
        notiz:'Documented on real Custom Shop instruments from the 2010s (for example 060157 from 2016, 080787 from 2018). Gibson documents the final digit 7 for the 1967 Flying V, but not the leading 0.',
        deute:function(g){ var j = 2010 + +g[1]; return j > H ? null : sp(j, j, {serie:'1967 Flying V Reissue'}); }},
      {typ:['vintage','es'], art:['etikett'], gruppe:'Vintage', name:'A number on the label', aufbau:'A + 3–5 digits', beispiel:'A28732', zeitraum:'1947–1961', ort:'USA (Kalamazoo)', status:'wahrscheinlich',
        re:/^(A)(\d{3,5})$/, labels:['A-series','Serial number'], bedingung:'Label inside, hollowbody or acoustic',
        notiz:'Not in Gibson’s current table. Ranges based on established vintage references with dated example numbers (including Guitar HQ, quoted by KC Vintage Guitars).',
        deute:function(g){ var n = +g[1]; if (n < 100 || n > 36147) return null;
          if (n >= 18751 && n <= 20000) return sp(null, null, {status:'unbestaetigt', text:'Number range not issued', anzeige:'Number range not regularly issued', notiz:'The last number on a white label was A-18750 on 12 January 1955, the first on an orange label A-20001 on 13 January 1955. The references consider the numbers in between not issued. Check the number; it may be misread or added later.'});
          // Jahresbeginn nach datierten Beispielnummern; Grauzonen dort, wo die Jahresschlusstabelle derselben Referenz abweicht
          var B = [[100,1947],[1305,1948],[2666,1949],[4414,1950],[6598,1951],[9420,1952],[12463,1953],[16102,1954],[18668,1955],[21910,1956],[24756,1957],[26820,1958],[28881,1959],[32285,1960],[35646,1961]];
          var GRAU = [[1305,1305,1947],[4411,4413,1949],[6596,6597,1950],[9420,9420,1951],[12461,12462,1952],[16102,17435,1953],[18666,18667,1954],[21910,21910,1955],[26820,26820,1957],[32285,32285,1959]];
          var j = 1947; for (var i = 0; i < B.length; i++) if (n >= B[i][0]) j = B[i][1];
          for (var q = 0; q < GRAU.length; q++) if (n >= GRAU[q][0] && n <= GRAU[q][1]) return sp(GRAU[q][2], GRAU[q][2] + 1, {notiz:'The references differ at this year boundary, so the decoder gives both years.'});
          return sp(j, j); }},
      {typ:['vintage'], art:['tinte'], gruppe:'Vintage', name:'Solidbody, ink-stamped', aufbau:'Year digit + 4–5 digits', beispiel:'614562', zeitraum:'1953–1961', ort:'USA (Kalamazoo)', status:'wahrscheinlich',
        re:/^([3-9]|[01])(\d{4,5})$/, labels:['Year digit','Serial number'], bedingung:'Les Paul, Junior, Special and other fifties solidbodies, ink-stamped',
        deute:function(g){ var z = +g[0], j = z >= 3 ? 1950 + z : 1960 + z;
          if (g[1].length === 5){ // nach Mahar's nur 1955, 1956, 1959, 1960; 1955/56 zweite Ziffer nur 1, 1959 zweite Ziffer 1 bis 3
            if (j === 1955 || j === 1956) return g[1].charAt(0) === '1' ? sp(j, j) : null;
            if (j === 1959) return /[123]/.test(g[1].charAt(0)) ? sp(j, j) : null;
            if (j === 1960) return /[123]/.test(g[1].charAt(0)) ? sp(j, j, {status:'unbestaetigt', notiz:'Six-digit ink stamps occur in 1960, but the reference gives no upper limit for the second digit for that year.'}) : null;
            return null; }
          return sp(j, j); }},
      {typ:['vintage'], art:['tinte'], gruppe:'Vintage', name:'Four-digit ink stamp without year digit', aufbau:'4 digits, 6xxx or 7xxx', beispiel:'6264', zeitraum:'1958', ort:'USA (Kalamazoo)', status:'unbestaetigt',
        re:/^([67]\d{3})$/, labels:['Serial number'], bedingung:'Les Paul Junior or Special, ink-stamped',
        notiz:'Not in Gibson’s table. According to vintage references, some Juniors and Specials from late 1958 carry a four-digit number without a year digit. Known examples are in the 6xxx to 7xxx range; only there does the decoder show this reading. Model features decide.',
        deute:function(){ return sp(1958, 1958, {serie:'Les Paul Junior or Special (special case)'}); }},
      {typ:['vintage','es'], art:['praeg_ohne','praeg_etikett'], gruppe:'Vintage', name:'Impressed number without “MADE IN USA”', aufbau:'3–6 digits', beispiel:'362053', zeitraum:'1961–1970', ort:'USA (Kalamazoo)', status:'wahrscheinlich',
        re:/^(\d{3,6})$/, labels:['Serial number'], bedingung:'Impressed, without “MADE IN USA”',
        deute:function(g, s, wahl){
          // Bereichstabellen: M = Mahar's Vintage Guitars (Hauptquelle), K = KC Vintage Guitars (Gegenprobe). Sechsstellige Nummern mit 0 vorn zählen als sechsstellig.
          var n = +g[0], sechs = g[0].length === 6;
          var M5 = [[100,42440,[1961]],[42441,61180,[1962]],[61450,64222,[1963]],[64240,71040,[1964]],[71041,96600,[1962,1963,1964]],[96601,99999,[1963]]];
          var K5 = [[100,42440,[1961]],[42441,61180,[1962]],[61450,64220,[1963]],[64240,70500,[1964]],[71180,96600,[1962]],[96601,99999,[1963]]];
          var M6 = [[1,99999,[1967]],[100000,106099,[1963,1967]],[106100,106899,[1963]],[109000,109999,[1963,1967]],[110000,111549,[1963]],[111550,115799,[1963,1967]],[115800,118299,[1963]],[118300,120999,[1963,1967]],[121000,139999,[1963]],[140000,140100,[1963,1967]],[140101,144304,[1963]],[144305,144380,[1964]],[144381,149864,[1963]],[149865,149891,[1964]],[149892,152989,[1963]],[152990,174222,[1964]],[174223,176643,[1964,1965]],[176644,250335,[1964]],[250336,305983,[1965]],[306000,310999,[1965,1967]],[311000,320149,[1965]],[320150,320699,[1967]],[320700,329179,[1965]],[329180,330199,[1965,1967]],[330200,332240,[1965,1967,1968]],[332241,348092,[1965]],[348093,349100,[1966]],[349121,368638,[1965]],[368640,369890,[1966]],[370000,370999,[1967]],[380000,385309,[1966]],[390000,390998,[1967]],[400001,406666,[1966]],[406667,409670,[1966,1967,1968]],[409671,410900,[1966]],[420000,429193,[1966]],[500000,500999,[1965,1966,1968,1969]],[501009,501600,[1965]],[501601,501702,[1968]],[501703,502706,[1965,1968]],[503010,503109,[1968]],[503405,520955,[1965,1968]],[520956,530056,[1968]],[530061,530850,[1966,1968,1969]],[530851,530993,[1968,1969]],[530994,539999,[1969]],[540000,540795,[1966,1969]],[540796,545009,[1969]],[555000,557999,[1966]],[558000,567400,[1969]],[570087,570643,[1966]],[570645,570755,[1966,1967]],[570857,570964,[1966]],[580000,580080,[1969]],[580086,580999,[1966,1967,1969]],[600000,600998,[1966,1967,1968]],[600000,606090,[1969]],[700000,700799,[1966,1967,1969]],[750000,750999,[1968,1969]],[800000,800999,[1966,1967,1968,1969]],[801000,812838,[1966,1969]],[812900,819999,[1969]],[820000,820087,[1966,1969]],[820088,823830,[1966]],[824000,824999,[1969]],[828002,847488,[1966,1969]],[847499,858999,[1966,1969]],[859001,895038,[1967]],[895039,896999,[1968]],[897000,898999,[1967,1969]],[899000,899999,[1968]],[900000,909999,[1970]],[910000,999999,[1968]]];
          var K6 = [[1,8010,[1967]],[10000,42900,[1967]],[44000,44100,[1967]],[50000,54400,[1967]],[55000,63999,[1967]],[64000,66010,[1967]],[67000,70910,[1967]],[90000,99999,[1967]],[100000,106099,[1963,1967]],[106100,108900,[1963]],[109000,109999,[1963,1967]],[110000,111549,[1963]],[111550,115799,[1963,1967]],[115800,118299,[1963]],[118300,120999,[1963,1967]],[121000,139999,[1963]],[140000,140100,[1963,1967]],[140101,144304,[1963]],[144305,144380,[1964]],[144381,145000,[1963]],[147009,149864,[1963]],[149865,149891,[1964]],[149892,152989,[1963]],[152990,174222,[1964]],[174223,176643,[1964,1965]],[176644,250335,[1964]],[250336,291000,[1965]],[301755,302100,[1965]],[302754,305983,[1965]],[306000,306100,[1965,1967]],[307000,307985,[1965,1967]],[309848,310999,[1965,1967]],[311000,320149,[1965]],[320150,320699,[1967]],[320700,321100,[1965]],[322000,326600,[1965]],[328000,328500,[1965]],[328700,329179,[1965]],[329180,330199,[1965,1967]],[330200,332240,[1965,1967,1968]],[348000,348092,[1965]],[348093,349100,[1966]],[349121,368638,[1965]],[368640,369890,[1966]],[370000,370999,[1967]],[380000,385309,[1966]],[390000,390998,[1967]],[400001,400999,[1965,1966,1967,1968]],[401000,407985,[1966]],[408000,408690,[1966]],[408800,409250,[1966]],[420000,426090,[1966]],[427000,429180,[1966]],[430005,438530,[1966]],[438800,438925,[1966]],[500000,500999,[1965,1966,1968,1969]],[501010,501600,[1965]],[501601,501702,[1968]],[501703,502706,[1965,1968]],[503010,503110,[1968]],[503405,520955,[1965,1968]],[520956,530056,[1968]],[530061,530850,[1966,1968,1969]],[530851,530993,[1968,1969]],[530994,539999,[1969]],[540000,540795,[1966,1969]],[540796,545009,[1969]],[550000,556910,[1966]],[558012,567400,[1969]],[570099,570755,[1966]],[580000,580999,[1969]],[600000,600999,[1966,1967,1968,1969]],[601000,601090,[1969]],[605901,606090,[1969]],[700000,700799,[1966,1967]],[750000,750999,[1968,1969]],[800000,800999,[1966,1967,1968,1969]],[801000,812838,[1966,1969]],[812900,814999,[1969]],[817000,819999,[1969]],[820000,820087,[1966,1969]],[820088,823830,[1966]],[824000,824999,[1969]],[828002,847488,[1966,1969]],[847499,858999,[1966]],[859001,880089,[1967]],[893401,895038,[1967]],[895039,896999,[1968]],[897000,898999,[1967]],[899000,899999,[1968]],[900000,902250,[1968]],[903000,920899,[1968]],[940000,941009,[1968]],[942001,943000,[1968]],[945000,945450,[1968]],[947415,956000,[1968]],[959000,960909,[1968]],[970000,972864,[1968]]];
          function such(T){ var j = []; T.forEach(function(r){ if (n >= r[0] && n <= r[1]) r[2].forEach(function(y){ if (j.indexOf(y) < 0) j.push(y); }); }); return j.sort(); }
          var jm = such(sechs ? M6 : M5), jk = such(sechs ? K6 : K5);
          var alle = jm.slice(); jk.forEach(function(y){ if (alle.indexOf(y) < 0) alle.push(y); }); alle.sort();
          var etik = wahl === 'praeg_etikett' ? ' On ES models and other sixties hollowbodies the same number also appears on the orange label. Gibson later used the same combination for Historic ES reissues; label design, model and part codes decide.' : '';
          var kopf = 'Gibson issued sixties numbers more than once. Ranges based on vintage references (Mahar’s Vintage Guitars, cross-checked with KC Vintage Guitars); logo, headstock angle, neck heel and pot codes narrow it down further.';
          if (!alle.length) return sp(1961, 1970, {status:'unbestaetigt', notiz:'This number is in no documented range. Mahar’s, for example, explicitly lists 410901 to 419999 as “unknown”. Check the number; it may be misread or restamped.'+etik});
          var t = alle.length === 1 ? String(alle[0]) : alle.slice(0, -1).join(', ')+' or '+alle[alle.length-1];
          var abw = jm.join() !== jk.join() ? ' The two references differ here; all years from both are given.' : '';
          return sp(alle[0], alle[alle.length-1], {text:t, jahre:t, notiz:kopf+abw+etik}); }},
      {typ:['vintage'], art:['praeg_usa'], gruppe:'Vintage', name:'Six digits with “MADE IN USA”', aufbau:'6 digits, also with a letter before or A after', beispiel:'812345', zeitraum:'1970–1975', ort:'USA (Kalamazoo or Nashville)', status:'wahrscheinlich',
        re:/^([A-F]?)(\d)(\d{5})(A?)$/, labels:['Letter before','First digit','Serial number','Letter after'], bedingung:'Impressed, “MADE IN USA” below',
        notiz:'In these years Gibson issued number blocks in parallel. Ranges based on vintage references (Mahar’s Vintage Guitars, KC Vintage Guitars). Features and part codes narrow it down. Exception: according to the Blue Book of Guitar Values, the Kalamazoo factory probably still used six-digit numbers on high-end archtops such as the L-5, Super 400 and Super V BJB in 1978 and 1979.',
        deute:function(g){
          if (g[0] && g[3]) return null;
          if (g[3]) return sp(1970, 1970, {serie:'Six digits followed by A'});
          if (g[0] === 'A') return sp(1973, 1975, {serie:'A with six digits'});
          if (g[0]) return sp(1974, 1975, {serie:g[0]+' with six digits'});
          var B = {'0':[1973],'1':[1970,1971,1972,1973,1974,1975],'2':[1973,1974,1975],'3':[1974,1975],'4':[1974,1975],'5':[1974,1975],'6':[1970,1971,1972,1974,1975],'7':[1970,1971,1972],'8':[1973,1974,1975],'9':[1970,1971,1972]}[g[1]];
          var t = B.length === 1 ? String(B[0]) : (B.join() === '1970,1971,1972,1974,1975' ? '1970 to 1972 or 1974 to 1975' : B[0]+' to '+B[B.length-1]);
          return sp(B[0], B[B.length-1], {text:t, jahre:t}); }},
      {typ:['vintage','es'], art:['fon','etikett'], gruppe:'Vintage', name:'Factory order number (FON) with year letter', aufbau:'Letter Q–Z + 3–6 digits', beispiel:'Y223021', zeitraum:'1952–1961', ort:'USA (Kalamazoo)', status:'wahrscheinlich',
        re:/^([Q-Z])(\d{3,6})$/, labels:['Year letter','Batch and, where applicable, number within the batch'], bedingung:'Stamped inside the body (archtops in the f-hole, flat-tops on the neck block)',
        notiz:'Not a serial number but Gibson’s internal factory order number. According to vintage references, the letter stands for the year: Z = 1952 to Q = 1961. The number within the batch isn’t always visible; the letter is enough for the year. On simpler models it is often the only number.',
        deute:function(g, s, wahl){ var j = {Z:1952,Y:1953,X:1954,W:1955,V:1956,U:1957,T:1958,S:1959,R:1960,Q:1961}[g[0]];
          if (!wahl) return sp(j, j, {status:'unbestaetigt', notiz:'This reading only applies if the number is stamped inside the body (archtops in the f-hole, flat-tops on the neck block). If it is on the headstock, the instrument has a Gibson Custom certificate or was built after 1961, it doesn’t apply. Choose above how the number is applied.'});
          return sp(j, j, {notiz:'Not a serial number but Gibson’s internal factory order number. According to vintage references, the letter stands for the year: Z = 1952 to Q = 1961. If the instrument has a Gibson Custom certificate or is recognisably newer, this reading doesn’t apply. In that case choose the instrument type “Gibson Custom”.'}); }},
      {typ:['vintage'], art:['etikett'], gruppe:'Vintage', name:'Serial number on the label before 1947', aufbau:'4–5 digits, without letters or hyphen', beispiel:'92500', zeitraum:'1903–1947', ort:'USA (Kalamazoo)', status:'wahrscheinlich',
        re:/^(\d{4,5})$/, labels:['Serial number'], bedingung:'Label inside, acoustic or archtop before 1947',
        notiz:'Not in Gibson’s current table. Year boundaries based on the last numbers per year (Mahar’s Vintage Guitars). The sources give slightly different boundaries; features decide.',
        deute:function(g){ var n = +g[0]; if (n < 1000) return null;
          var L = [[1500,1903],[2500,1904],[3500,1905],[5500,1906],[8300,1907],[9700,1908],[10100,1909],[10600,1910],[10850,1911],[13350,1912],[16100,1913],[20150,1914],[25150,1915],[32000,1916],[39500,1917],[47900,1918],[53800,1919],[63650,1920],[69300,1921],[71400,1922],[74900,1923],[81200,1924],[82700,1925],[83600,1926],[85400,1927],[87300,1928],[89750,1929],[90200,1930],[90450,1931],[90700,1932],[91400,1933],[92300,1934],[92800,1935],[94100,1936],[95200,1937],[95750,1938],[96050,1939],[96600,1940],[97400,1941],[97700,1942],[97850,1943],[98250,1944],[98650,1945],[99300,1946],[99999,1947]];
          // zweite Tabelle (KC-Schnellübersicht ab 1904; Grenze 1903 = 1150 aus der Blue-Book-Tabelle laut Prüfbericht, nicht selbst eingesehen)
          var L2 = [[1150,1903],[1850,1904],[2550,1905],[3350,1906],[4250,1907],[5450,1908],[6950,1909],[8750,1910],[10850,1911],[13350,1912],[16100,1913],[20150,1914],[25150,1915],[32000,1916],[39500,1917],[47900,1918],[53800,1919],[62200,1920],[69300,1921],[71400,1922],[74900,1923],[80300,1924],[82700,1925],[83600,1926],[85400,1927],[87300,1928],[89750,1929],[90200,1930],[90450,1931],[90700,1932],[91400,1933],[92300,1934],[92800,1935],[94100,1936],[95200,1937],[95750,1938],[96050,1939],[96600,1940],[97400,1941],[97700,1942],[97850,1943],[98250,1944],[98650,1945],[99300,1946],[99999,1947]];
          function jahr(T){ for (var i = 0; i < T.length; i++) if (n <= T[i][0]) return T[i][1]; return null; }
          var a = jahr(L), b = jahr(L2); if (a == null) return null;
          if (b == null || a === b) return sp(a, a);
          var v = Math.min(a, b), w = Math.max(a, b), t = v+' or '+w;
          return sp(v, w, {text:t, jahre:t, notiz:'The two year tables (Mahar’s Vintage Guitars and the quick reference at KC Vintage Guitars) assign this number to different years. Features decide.'}); }}
    ]
  });
})();

/* ===================== Lowden =====================
   Grundlage: Lowdens frühere offizielle Ära-Tabelle „Dating your Lowden“
   (Etikettenform und -farbe, Nummernkreise, grobe Jahrestabelle 1989–1993,
   2001–2003), zitiert u. a. auf jedistar.com und guitarchopshop.com, dazu
   Händlerangaben mit Baujahr. Ab 2004 (Nr. 15001+) keine Tabelle: Lowden
   datiert auf Anfrage. Rückmeldungen: Sammlungen lowMeldungen / lowReferenz. */
/* ===================== Martin =====================
   Grundlage: C. F. Martin & Co. „Dating Your Martin: A Quick Reference“
   (martinguitar.com, Stand Okt. 2026): letzte Seriennummer je Jahr für
   Gitarren, Little Martin, Backpacker, Mandolinen und Ukulelen.
   Sigma-Martin 900001–902908 (1981–82) laut Fußnote der Tabelle. */
/* ===================== Gretsch =====================
   Grundlage: Gretsch Support „Product Dating“ (gretschguitars.com, Stand
   Okt. 2026) für 1939–1981 und ab 2003; Japan 1989–2002 nach Händler- und
   Sammlerquellen (guitarinsite.nl, Reverb). Ein Bindestrich in der Eingabe
   wird ausgewertet: Er kennzeichnet die Datumscodes ab 1973. */
var BF_GRETSCH = (function(){
  var H = new Date().getFullYear();
  var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var bindestrich = false;
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  // Offizielle Tabelle 1939–1965: Jahr -> Tausenderblöcke
  var SEQ = {1939:[0,1],1940:[0,1],1941:[0,1],1942:[0,1],1943:[0,1],1944:[0,1],1945:[0,1],1946:[0,1,2],1947:[2],1948:[2],1949:[2],1950:[4,5],1952:[5,6],
    1953:[6,7,8],1954:[9,10,11,12],1955:[13,14,15,16],1956:[17,18,19,20,21],1957:[21,22,23,24,25,26],1958:[26,27,28,29,30],1959:[30,31,32,33,34],
    1960:[35,36,37,38,39],1961:[40,41,42,43,44,45],1962:[46,47,48,49,50,51,52],1963:[53,54,55,56,57,58,59,60,61,62,63],
    1964:[63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78],1965:[78,79,80,81,82,83,84,85]};
  function seqJahre(n){ var k = Math.floor(n/1000), out = []; Object.keys(SEQ).forEach(function(j){ if (SEQ[j].indexOf(k) >= 0) out.push(+j); }); return out; }
  // Datumscode lesen: Monat (1–2 Ziffern) + Jahresziffer + laufende Nummer
  function datumscode(s, jahr){
    var out = [];
    [1, 2].forEach(function(ml){
      if (s.length < ml + 2 || s.length > ml + 4) return;
      var m = +s.slice(0, ml), z = s.charAt(ml), rest = s.slice(ml + 1);
      if (m < 1 || m > 12 || (ml === 2 && m < 10) || (ml === 1 && s.charAt(0) === '0')) return;
      var j = jahr(+z); if (!j) return;
      out.push(sp(j, j, {extra:[['Month', MON[m-1]], ['Serial number', rest]], segmente:[[s.slice(0, ml),'Month'],[z,'Year'],[rest,'Serial number']]}));
    });
    return out.length ? out : null;
  }
  var FABRIK = {JT:'Japan, Terada', JD:'Japan, Dyna Gakki', JF:'Japan, FujiGen Gakki', CY:'China, Yako', KP:'Korea, Peerless', KS:'Korea, Samick/SPG', CS:'USA, Custom Shop'};

  var inner = BF_REGELMARKE({
    name:'Gretsch',
    keinTreffer:'On hollowbodies the number is usually on the label in the f-hole, on solidbodies in the control cavity, on later models on the back of the headstock. From 1973 there is often a hyphen after the month; please include it.',
    mehrdeutig:'<b>Several readings.</b> What matters is where the number is: label inside or top edge of the headstock (consecutive until 1965), back of the headstock with “Made in USA” (date code from 1965) or black-and-white label with hyphen (from 1973). Label shape and features also narrow down the decade.',
    schluss:null,
    regeln:[
      {gruppe:'USA, Brooklyn', name:'consecutive number', aufbau:'up to 5 digits', beispiel:'34521', zeitraum:'1939–1965', ort:'USA (Brooklyn)', status:'belegt',
        re:/^(\d{1,5})$/, labels:['Serial number'], bedingung:'Label inside, pencil in the body, top edge of the headstock or name plate',
        deute:function(g){ if (bindestrich) return null; var j = seqJahre(+g[0]); if (!j.length) return null; var r = sp(j[0], j[j.length-1]);
          if (j.length > 1) r.status = 'wahrscheinlich';
          if (+g[0] < 2000) r.notiz = 'According to Gretsch, low numbers also occur again in 1951.';
          if (+g[0] >= 3000 && +g[0] < 4000) return null;
          return r; }},
      {gruppe:'USA, Baldwin-Zeit', name:'Datumscode', aufbau:'Month + year digit + number', beispiel:'68409', zeitraum:'1965–1972', ort:'USA (Brooklyn, from 1970 Booneville)', status:'belegt',
        re:/^(\d{3,6})$/, labels:['Number'], bedingung:'Back of the headstock, from 1967 usually with “Made in USA”',
        deute:function(g, s){ if (bindestrich) return null; return datumscode(s, function(z){ return z >= 5 ? 1960 + z : (z <= 2 ? 1970 + z : null); }); }},
      {gruppe:'USA, Baldwin-Zeit', name:'Date code with hyphen', aufbau:'Month - year digit + number', beispiel:'2-365', zeitraum:'1973–1981', ort:'USA (Booneville)', status:'belegt',
        re:/^(\d{3,6})$/, labels:['Number'], bedingung:'Black-and-white “Gretsch Guitars” label, often with a hyphen after the month',
        deute:function(g, s){ return datumscode(s, function(z){ return z >= 3 ? 1970 + z : (z <= 1 ? 1980 + z : null); }); }},
      {gruppe:'USA, Baldwin-Zeit', name:'f-hole label', aufbau:'5 digits, starting with 1 or 2', beispiel:'21345', zeitraum:'1969–1981', ort:'USA', status:'unbestaetigt',
        re:/^([12])(\d{4})$/, labels:['Series','Serial number'], bedingung:'Orange-and-grey “That Great Gretsch Sound” or Electrotone label',
        notiz:'According to Gretsch, consecutive and not date-coded. The year can only be narrowed down by features and label.',
        deute:function(){ return bindestrich ? null : sp(1969, 1981); }},
      {gruppe:'Japan', name:'Japan (Terada)', aufbau:'Year + month + model code - number', beispiel:'998120-345', zeitraum:'1989–2002', ort:'Japan (Terada)', status:'wahrscheinlich',
        re:/^(\d{9,10})$/, labels:['Number'], notiz:'Gretsch doesn’t describe this scheme itself. The reading follows dealer and collector sources.',
        deute:function(g, s){ var vorn = s.slice(0, -3), num = s.slice(-3), y = +vorn.slice(0,2), j = y >= 89 ? 1900 + y : 2000 + y;
          if (j > 2002) return null; var ml = vorn.length - 5, m = +vorn.slice(2, 2 + ml), mod = vorn.slice(2 + ml);
          if (m < 1 || m > 12 || (ml === 2 && m < 10)) return null;
          return sp(j, j, {extra:[['Month', MON[m-1]], ['Model code', mod+' (e.g. 6'+mod+')']],
            segmente:[[vorn.slice(0,2),'Year'],[vorn.slice(2,2+ml),'Month'],[mod,'Model code'],[num,'Number']]}); }},
      {gruppe:'from 2003', name:'Factory + year + month', aufbau:'2 letters + 2 digits year + 2 digits month + 4 digits', beispiel:'JT07115922', zeitraum:'from 2003', ort:'depending on factory', status:'belegt',
        re:/^([A-Z]{2})(\d{2})(\d{2})(\d{4})$/, labels:['Factory','Year','Month','Number within the year'],
        deute:function(g){ var j = 2000 + +g[1], m = +g[2]; if (j < 2003 || j > H || m < 1 || m > 12) return null;
          var n = +g[3];
          return sp(j, j, {ort: FABRIK[g[0]] || 'unknown factory ('+g[0]+')', status: FABRIK[g[0]] ? 'belegt' : 'wahrscheinlich',
            extra:[['Month', MON[m-1]]], notiz: n <= 100 ? 'Numbers 0001 to 0100 are reserved for prototypes, samples and one-offs.' : null}); }}
    ]
  });
  return {ergebnis:function(roh){ bindestrich = /\d\s*-\s*\d/.test(String(roh || '')) && !/^\s*\d{6,7}\s*-\s*\d{3}\s*$/.test(String(roh || '')); return inner.ergebnis(roh); },
    deuten:inner.deuten, tabelle:inner.tabelle, formate:inner.formate};
})();

/* ===================== Rickenbacker =====================
   Grundlage: übereinstimmende Darstellungen bei guitarinsite.nl, Reverb
   und Vintage-Guitar-Sammlerseiten (Rickenbacker selbst veröffentlicht
   keine Tabelle). Monate 1997/98 laut guitarinsite: M–Y ohne O und Q;
   für Dezember ist kein Buchstabe belegt. Ab 1999: Jahr zweistellig,
   bei siebenstelligen Nummern danach die Kalenderwoche. */
var BF_RICKENBACKER = (function(){
  var H = new Date().getFullYear();
  var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var M97 = 'MNPRSTUVWXY';
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  function kwMonat(j, w){ var d = new Date(Date.UTC(j, 0, 1 + (w - 1) * 7 + 3)); return MON[d.getUTCMonth()]; }
  var SERIE = {'4':'400 or 425','6':'600','65':'650','8':'800'};
  var TYP = {C:'Guitar (Combo)', B:'Bass', M:'Mandolin', V:'3/4-Gitarre'};
  return BF_REGELMARKE({
    name:'Rickenbacker',
    keinTreffer:'From 1960 the number is on the jack plate, split by the output jack: letters and first digit above, the remaining digits below. Read both parts together, letters first. Before 1954 a Rickenbacker can’t be dated by its number.',
    mehrdeutig:'<b>Several readings.</b> With Rickenbacker the construction usually decides: the fifties formats begin with the model series (such as 4, 6, 65 or 8), from 1960 letters come first. Hardware and pickups also narrow down the decade quickly.',
    schluss:'A replaced jack plate only carries the original number if the old plate went back to Rickenbacker. If the number doesn’t fit the features, check the pot codes and neck heel.',
    regeln:[
      {gruppe:'1954–1960', name:'Solidbody with model series', aufbau:'Series + type letter + year digit + number', beispiel:'6C8456', zeitraum:'1954–Sept. 1959', ort:'USA (Los Angeles)', status:'wahrscheinlich',
        re:/^(65|[468])([CBMV])([4-9])(\d{2,4})(A?)$/, labels:['Modellserie','Typ','Year','Number','Zusatz'],
        deute:function(g){ var j = 1950 + +g[2]; return sp(j, j, {serie:(g[4] && g[1]==='C' ? 'Model 450' : SERIE[g[0]]+'er-Serie')+', '+TYP[g[1]],
          segmente:[[g[0],'Modellserie'],[g[1],'Typ'],[g[2],'Year'],[g[3],'Number']].concat(g[4] ? [[g[4],'Model 450']] : [])}); }},
      {gruppe:'1954–1960', name:'Bass or mandolin', aufbau:'B or M + year digit + number', beispiel:'B7123', zeitraum:'1954–Sept. 1959', ort:'USA (Los Angeles)', status:'wahrscheinlich',
        re:/^([BM])([4-9])(\d{2,4})$/, labels:['Typ','Year','Number'],
        deute:function(g){ var j = 1950 + +g[1]; return sp(j, j, {serie:TYP[g[0]]}); }},
      {gruppe:'1954–1960', name:'3/4-Gitarre', aufbau:'V + year digit + number or number + A', beispiel:'V8123', zeitraum:'1954–Oct. 1960', ort:'USA (Los Angeles)', status:'wahrscheinlich',
        re:/^(V)([04-9])(\d{2,3})$/, labels:['3/4','Year','Number'],
        deute:function(g){ var z = +g[1], j = z === 0 ? 1960 : 1950 + z; return sp(j, j, {serie:'3/4-Gitarre'}); }},
      {gruppe:'1954–1960', name:'Capri and hollowbody', aufbau:'Number of pickups + T, V or R + number', beispiel:'2T412', zeitraum:'1958–Oct. 1960', ort:'USA (Santa Ana)', status:'wahrscheinlich',
        re:/^([23])([TVR])(\d{2,4})$/, labels:['Pickups','Saitenhalter','Number'],
        deute:function(g){ return sp(1958, 1960, {serie:'Capri/Hollowbody, '+g[0]+' Pickups, '+({T:'Standard-Saitenhalter',V:'Vibrato',R:'Deluxe'})[g[1]]}); }},
      {gruppe:'1954–1960', name:'Transitional format', aufbau:'Series + A + year digit + number', beispiel:'4A9234', zeitraum:'Sept. 1959–Oct. 1960', ort:'USA', status:'wahrscheinlich',
        re:/^(65|[468])(A)([90])(\d{2,4})$/, labels:['Modellserie','Transition','Year','Number'],
        deute:function(g){ var j = g[2] === '9' ? 1959 : 1960; return sp(j, j, {serie:SERIE[g[0]]+'er-Serie'}); }},
      {gruppe:'1960–1986', name:'Two letters', aufbau:'Year letter + month letter + number', beispiel:'CE245', zeitraum:'Oct. 1960–1986', ort:'USA (Santa Ana)', status:'belegt',
        re:/^([A-Z])([A-L])(\d{2,5})$/, labels:['Year','Month','Number'],
        deute:function(g){ var j = 1961 + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(g[0]), m = MON['ABCDEFGHIJKL'.indexOf(g[1])];
          return sp(j, j, {extra:[['Month', m]], notiz: g[0] === 'J' ? 'The letter J stands for 1970 but was already used in late 1960.' : null}); }},
      {gruppe:'1987–1998', name:'Month letter + year digit', aufbau:'Month A–L + digit + number', beispiel:'F21254', zeitraum:'1987–1996', ort:'USA (Santa Ana)', status:'belegt',
        re:/^([A-L])(\d)(\d{2,5})$/, labels:['Month','Year','Number'],
        deute:function(g){ var j = 1987 + +g[1]; return sp(j, j, {extra:[['Month', MON['ABCDEFGHIJKL'.indexOf(g[0])]]]}); }},
      {gruppe:'1987–1998', name:'New month letter', aufbau:'Month M–Y + 0 or 1 + number', beispiel:'M0345', zeitraum:'1997–1998', ort:'USA (Santa Ana)', status:'wahrscheinlich',
        re:/^([MNPRSTUVWXYZ])([01])(\d{2,5})$/, labels:['Month','Year','Number'],
        deute:function(g){ var j = 1997 + +g[1], i = M97.indexOf(g[0]);
          return sp(j, j, {extra:[['Month', i >= 0 ? MON[i] : 'probably December']], notiz: i < 0 ? 'No letter for December is documented for this period.' : null}); }},
      {gruppe:'from 1999', name:'Year + calendar week', aufbau:'2 digits year + 2 digits week + 3 digits', beispiel:'1718017', zeitraum:'from 1999', ort:'USA (Santa Ana)', status:'wahrscheinlich',
        re:/^(\d{2})(\d{2})(\d{3})$/, labels:['Year','Kalenderwoche','Number'],
        deute:function(g){ var y = +g[0], j = y >= 90 ? 1900 + y : 2000 + y, w = +g[1]; if (j < 1999 || j > H || w < 1 || w > 53) return null;
          return sp(j, j, {extra:[['Kalenderwoche', w+' (etwa '+kwMonat(j, w)+')']]}); }},
      {gruppe:'from 1999', name:'Year + number', aufbau:'2 digits year + 4 digits', beispiel:'241158', zeitraum:'from 1999', ort:'USA (Santa Ana)', status:'wahrscheinlich',
        re:/^(\d{2})(\d{4})$/, labels:['Year','Number'],
        deute:function(g){ var y = +g[0], j = y >= 90 ? 1900 + y : 2000 + y; return (j < 1999 || j > H) ? null : sp(j, j); }}
    ]
  });
})();

/* ===================== Taylor =====================
   Grundlage: Taylor Guitars, „Decoding a Taylor Guitar's Serial #“
   (taylorguitars.com/support, Stand Okt. 2026). Das Datum ist laut Taylor
   der Tag, an dem die Arbeit an der Gitarre begann. */
var BF_TAYLOR = (function(){
  var H = new Date(), HJ = H.getFullYear();
  var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var SERIE = {'0':'300 or 400 series','1':'500 series up to Presentation Series','2':'200 series','3':'Baby or Big Baby (until 2002)','4':'Big Baby (2004–2009)',
    '5':'T5','6':'T3','7':'Nylon-series','8':'100 series','9':'SolidBody'};
  var FABRIK = {'1':'El Cajon, California (USA)', '2':'Tecate, Baja California (Mexico)'};
  var FOLGE = [[316,450,1977],[451,900,1978],[901,1300,1979],[1301,1400,1980],[1401,1670,1981],[1671,1951,1982],[1952,2445,1983],[2446,3206,1984],
    [3207,3888,1985],[3889,4778,1986],[4779,5981,1987],[5982,7831,1988],[7832,10070,1989],[10071,12497,1990],[12498,15249,1991],[15250,17947,1992]];
  function serieText(c, j){
    if (c === '3') return j > 2002 ? 'Baby' : 'Baby or Big Baby';
    if (c === '4') return j >= 2004 ? 'Big Baby' : 'Series code 4, according to Taylor Big Baby from 2004, doesn’t really fit the year';
    if (c === '6' && j < 2000) return 'Series code 6, according to Taylor T3, which only occurs in the 11-digit system';
    return SERIE[c] || 'Seriencode '+c;
  }
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  function gueltig(j, m, t){ var d = new Date(Date.UTC(j, m-1, t)); return m >= 1 && m <= 12 && d.getUTCMonth() === m-1 && d.getUTCDate() === t && d <= H; }
  function datum(j, m, t){ return t+' '+MON[m-1]+' '+j; }
  var BAUBEGINN = 'According to Taylor, the date is the day work on the guitar began. It was usually finished a few weeks later.';
  return BF_REGELMARKE({
    name:'Taylor',
    datumSatz:function(d){ return 'Work on your Taylor began on '+d+'.'; },
    keinTreffer:'The number is on the label inside, visible through the soundhole, on older guitars also on the neck block. Taylor numbers consist only of digits. Since 1993 they have had 9, 10 or 11 digits.',
    mehrdeutig:'<b>Several readings.</b> The early numbers from the seventies overlap with the running count around 1990. Label, model and features decide quickly.',
    schluss:null,
    regeln:[
      {gruppe:'from Nov. 2009', name:'10 digits: factory, year, month, day', aufbau:'Factory + year (tens) + month + day + year (units) + 3 digits', beispiel:'1107064001', zeitraum:'from November 2009', ort:'depending on factory', status:'belegt',
        re:/^([12])(\d)(\d{2})(\d{2})(\d)(\d{3})$/, labels:['Factory','Year, tens','Month','Day','Year, units','Number of the day'],
        notiz:BAUBEGINN,
        deute:function(g){ var j = 2000 + 10 * +g[1] + +g[4], m = +g[2], t = +g[3];
          if (j < 2009 || (j === 2009 && m < 11) || !gueltig(j, m, t)) return null;
          return sp(j, j, {datum:datum(j, m, t), ort:FABRIK[g[0]], extra:[['Factory', FABRIK[g[0]]], ['Number of the day', String(+g[5])]],
            segmente:[[g[0],'Factory'],[g[1],'Year'],[g[2],'Month'],[g[3],'Day'],[g[4],'Year'],[g[5],'Number']]}); }},
      {gruppe:'1993–Oct. 2009', name:'11 digits: year, month, day, series', aufbau:'4 digits year + month + day + series code + 2 digits', beispiel:'20070311301', zeitraum:'2000–Oct. 2009', ort:'El Cajon, California (USA)', status:'belegt',
        re:/^(20\d{2})(\d{2})(\d{2})(\d)(\d{2})$/, labels:['Year','Month','Day','Series','Number of the day'],
        notiz:BAUBEGINN,
        deute:function(g){ var j = +g[0], m = +g[1], t = +g[2]; if (j > 2009 || (j === 2009 && m > 10) || !gueltig(j, m, t)) return null;
          return sp(j, j, {datum:datum(j, m, t), serie:serieText(g[3], j), extra:[['Series', serieText(g[3], j)], ['Number of the day', String(+g[4])]]}); }},
      {gruppe:'1993–Oct. 2009', name:'9 digits: year, month, day, series', aufbau:'2 digits year + month + day + series code + 2 digits', beispiel:'980311301', zeitraum:'1993–1999', ort:'El Cajon, California (USA)', status:'belegt',
        re:/^(9[3-9])(\d{2})(\d{2})(\d)(\d{2})$/, labels:['Year','Month','Day','Series','Number of the day'],
        notiz:BAUBEGINN,
        deute:function(g){ var j = 1900 + +g[0], m = +g[1], t = +g[2]; if (!gueltig(j, m, t)) return null;
          return sp(j, j, {datum:datum(j, m, t), serie:serieText(g[3], j), extra:[['Series', serieText(g[3], j)], ['Number of the day', String(+g[4])]]}); }},
      {gruppe:'1975–1992', name:'Model 410', aufbau:'4- + 3 or 4 digits', beispiel:'4-1068', zeitraum:'1991–1992', ort:'El Cajon, California (USA)', status:'belegt',
        re:/^(4)(\d{3,4})$/, labels:['Model 410','Serial number'], bedingung:'Only on the model 410, number preceded by “4-”',
        deute:function(g){ var n = +g[1]; if (n < 1 || n > 3152) return null; var j = n <= 1121 ? 1991 : 1992; return sp(j, j, {serie:'Model 410'}); }},
      {gruppe:'1975–1992', name:'early five-digit number', aufbau:'Year digit + 4 digits', beispiel:'20147', zeitraum:'1975–1977', ort:'California (USA)', status:'belegt',
        re:/^([0-3])(\d{4})$/, labels:['Year','Serial number'],
        deute:function(g){ var z = +g[0], n = +g[1], j = null;
          if ((z === 0 && n === 108) || (z === 1 && n >= 109 && n <= 146)) j = 1975; else if (z === 2 && n >= 147 && n <= 315) j = 1976; else if (z === 3 && n >= 316 && n <= 450) j = 1977;
          return j ? sp(j, j, {notiz: j === 1975 ? 'According to Taylor, numbers 00109 and 10109 belong to the two oldest documented Taylor guitars.' : null}) : null; }},
      {gruppe:'1975–1992', name:'consecutive number', aufbau:'3 to 5 digits', beispiel:'5500', zeitraum:'1977–1992', ort:'California (USA)', status:'belegt',
        re:/^(\d{3,5})$/, labels:['Serial number'],
        deute:function(g){ var n = +g[0]; for (var i = 0; i < FOLGE.length; i++) if (n >= FOLGE[i][0] && n <= FOLGE[i][1]) return sp(FOLGE[i][2], FOLGE[i][2], {notiz: FOLGE[i][2] === 1977 ? 'In mid-1977 Taylor switched from five-digit to three-digit numbers.' : null}); return null; }}
    ]
  });
})();

/* ===================== Baukasten: Tabellenmarke =====================
   Für Marken mit fortlaufenden Nummern je Modellfamilie und Jahrestabelle
   (Collings, Santa Cruz, später z. B. Larrivée, Reverend). Konfiguration:
   {name, familien:[{id, name, tab:[[von,bis,jahr],...], vorher, nachher,
   anker:[[nummer,jahr,quelle]], notiz, praefix:/re/}], erkennen(s)->
   {familie, nummer, extra} | null, jahrArt:'Baubeginn'|'Completion'} */
function BF_TABELLENMARKE(cfg){
  var H = new Date().getFullYear();
  var STATUS = {belegt:{p:'●●●',t:'Scheme documented',e:'According to the manufacturer’s year table.'},
    wahrscheinlich:{p:'●●○',t:'Dating probable',e:'The number is at a year boundary or between two table rows.'},
    unbestaetigt:{p:'●○○',t:'Uncertain classification',e:'No published table exists for this range.'}};
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function fam(id){ for (var i = 0; i < cfg.familien.length; i++) if (cfg.familien[i].id === id) return cfg.familien[i]; return null; }
  function jahreText(j){ return j.length === 1 ? String(j[0]) : j.length === 2 && j[1] === j[0] + 1 ? j[0]+' or '+j[1] : j[0]+' to '+j[j.length-1]; }
  function nachschlagen(f, n){
    var anker0 = (f.anker || []).filter(function(a){ return a[0] === n; })[0];
    if (!f.tab.length){ if (anker0) return {jahre:[anker0[1]], status:'wahrscheinlich', text:'Individually documented: '+anker0[2]+'.', erkl:'A single record for this exact number, no manufacturer table.'}; return f.ohneTabelle ? f.ohneTabelle(n) : null; }
    var t = f.tab, treffer = t.filter(function(r){ return n >= r[0] && n <= r[1]; }).map(function(r){ return r[2]; });
    if (f.zweifel) f.zweifel.forEach(function(z){ if (n >= z[0] && n <= z[1] && treffer.indexOf(z[2]) < 0) treffer.push(z[2]); });
    if (treffer.length) return {jahre:treffer.sort(), status: treffer.length > 1 ? 'wahrscheinlich' : 'belegt'};
    var min = Math.min.apply(null, t.map(function(r){ return r[0]; })), max = Math.max.apply(null, t.map(function(r){ return r[1]; }));
    var anker = (f.anker || []).filter(function(a){ return a[0] === n; })[0];
    if (anker) return {jahre:[anker[1]], status:'wahrscheinlich', text:'Individually documented: '+anker[2]+'.', erkl:'A single record for this exact number, no manufacturer table.'};
    if (n < min) return f.vorher ? f.vorher(n) : null;
    if (n > max) return f.nachher ? f.nachher(n) : null;
    var vor = null, nach = null; t.forEach(function(r){ if (r[1] < n && (!vor || r[1] > vor[1])) vor = r; if (r[0] > n && (!nach || r[0] < nach[0])) nach = r; });
    return {jahre:[vor[2], nach[2]].filter(function(x,i,a){ return a.indexOf(x) === i; }), status:'wahrscheinlich', text:'The number falls in a gap in the table between two years.'};
  }
  function deuten(roh, famWahl){
    var e = cfg.erkennen(String(roh || ''), famWahl); if (!e) return [];
    if (e.fertig) return [e.fertig];
    var kandidaten = famWahl ? [fam(famWahl)] : e.familie ? [fam(e.familie)] : e.familien ? e.familien.map(fam) : cfg.familien.filter(function(f){ return !f.nurMitWahl; });
    var out = kandidaten.filter(Boolean).map(function(f){ var r = nachschlagen(f, e.nummer); if (!r) return null; r.familie = f; r.nummer = e.nummer; r.roh = e.roh || String(e.nummer); r.eindeutig = !!(e.familie || famWahl); if (e.extra) r.extra = e.extra; return r; }).filter(Boolean);
    // Ohne bekannte Familie: Lesarten außerhalb jeder Tabelle nur zeigen, wenn es keine besseren gibt
    if (out.length > 1 && !(e.familie || famWahl)){ var gut = out.filter(function(r){ return r.status !== 'unbestaetigt'; }); if (gut.length) out = gut; }
    return out;
  }
  function karte(d, mehrere){
    var st = STATUS[d.status], f = d.familie, jt = d.jahre.length ? jahreText(d.jahre) : 'unbekannt';
    var reihen = [[cfg.jahrArt || 'Year', jt], ['Model family', f.name]].concat(d.extra || []);
    var anker = (f.anker || []).filter(function(a){ return a[0] !== d.nummer && Math.abs(a[0] - d.nummer) < Math.max(200, d.nummer * 0.1); }).slice(0, 4);
    return '<article class="deutung"><h3>'+(mehrere ? 'Possible: ' : '')+esc(cfg.name+' '+f.name+', '+jt)+'</h3>'
      + '<div class="anatomie" aria-hidden="true"><div class="seg"><span class="zeichen">'+esc(d.roh)+'</span><span class="was">'+esc(d.segment || cfg.segment || 'Running number of the family')+'</span></div></div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + (d.text ? '<p class="notiz">'+esc(d.text)+'</p>' : '') + (f.notiz ? '<p class="notiz">'+esc(f.notiz)+'</p>' : '')
      + (anker.length ? '<p class="notiz">Individually documented cases nearby: '+anker.map(function(a){ return '<span class="mono">'+a[0]+'</span> '+a[1]+' ('+esc(a[2])+')'; }).join(', ')+'.</p>' : '')
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.p+'</span><span><b>'+st.t+'.</b> '+(d.erkl || st.e)+'</span></p></article>';
  }
  function ergebnis(roh, famWahl){
    var s = String(roh || '').trim(); if (!s) return '';
    var t = deuten(s, famWahl);
    if (!t.length) return '<p class="meldung">“'+esc(s)+'” doesn’t fit any '+esc(cfg.name)+'-Tabelle'+(famWahl ? ' of this model family' : '')+'.</p><div class="merk">'+cfg.keinTreffer+'</div>';
    var mehrere = t.length > 1;
    var kopf = mehrere ? 'Number '+esc(s)+' fits '+t.length+' number ranges. The selection above narrows this down.'
      : (cfg.satz ? cfg.satz(t[0].jahre.length ? jahreText(t[0].jahre) : 'unbekannt') : 'Your '+esc(cfg.name)+': '+(t[0].jahre.length ? jahreText(t[0].jahre) : 'Year unknown')+'.');
    return '<p class="meldung">'+kopf+'</p>' + t.map(function(d){ return karte(d, mehrere); }).join('')
      + (mehrere ? '<div class="merk">'+cfg.mehrdeutig+'</div>' : '') + (cfg.schluss ? '<div class="merk">'+cfg.schluss+'</div>' : '');
  }
  function kurz(roh){ return deuten(roh).map(function(d){ return {text:d.familie.name+': '+(d.jahre.length ? jahreText(d.jahre) : 'unbekannt'), status:d.status}; }); }
  var tabelle = '<thead><tr><th>model family</th><th>Table</th><th>numbers</th></tr></thead><tbody>' + cfg.familien.map(function(f){
    var t = f.tab; if (!t.length) return '<tr><td>'+esc(f.name)+'</td><td>none</td><td>–</td></tr>';
    return '<tr><td>'+esc(f.name)+'</td><td>'+t[0][2]+'–'+t[t.length-1][2]+'</td><td class="mono">'+t[0][0]+'–'+t[t.length-1][1]+'</td></tr>'; }).join('') + '</tbody>';
  var optionen = cfg.familien.map(function(f){ return '<option value="'+f.id+'">'+esc(f.name)+'</option>'; }).join('');
  return {ergebnis:ergebnis, kurz:kurz, deuten:deuten, tabelle:tabelle, formate:cfg.familien.length, optionen:optionen};
}

/* ===================== Collings =====================
   Akustik-Tabelle: letzte Werksfassung (ca. 2019–2023 auf collingsguitars.com,
   archiviert), dazu die abweichenden Grenzen der älteren Fassung (2016).
   Mandolinen A/F, Ukulelen nach Werkstabellen (archiviert). E-Gitarren nach der
   aktuellen Collings-FAQ (Serie + Jahr + Zähler), vor 2010 einstellige Jahresziffer
   laut Händlerbelegen. Zusammengestellt nach guitarserialnumbers.com/collings
   (Quellen dort einzeln belegt), Stand Okt. 2026. Jahr = Baubeginn. */
var BF_COLLINGS = (function(){
  var H = new Date().getFullYear();
  function bis(a){ return a.map(function(r){ return [r[1], r[2], r[0]]; }); }
  function spanne(v, b){ var j = []; for (var y = v; y <= b; y++) j.push(y); return j; }
  var SERIEN = ['SOCOLC','I35LC','I30LC','290DC','ESCL','ESLC','SOCO','CLJ','I35','I30','290','360','470','CL','ES'];
  var SERIE_NAME = {SOCOLC:'SoCo LC', I35LC:'I-35 LC', I30LC:'I-30 LC', '290DC':'290 DC', ESCL:'Eastside CL', ESLC:'Eastside LC', SOCO:'SoCo', CLJ:'City Limits Jazz',
    I35:'I-35', I30:'I-30', '290':'290', '360':'360', '470':'470', CL:'City Limits', ES:'Eastside'};
  var NACH = 'Collings assigns the number when building starts. Delivery was usually a few months later, occasionally only the following year. Dealers therefore often give a year later.';
  var MAIL = 'Collings gives the delivery date on request by email to customer service.';
  function elektro(serie, rest, mitPraefix){
    var yy = +rest.slice(0, 2), n2 = rest.slice(2), j, st = 'belegt', zaehler;
    if (rest.length >= 3 && yy >= 10 && yy <= H % 100 && +n2 > 0){ j = 2000 + yy; zaehler = +n2; }
    else if (/^[6-9]/.test(rest) && rest.length >= 2){ j = 2000 + +rest[0]; zaehler = +rest.slice(1); st = 'wahrscheinlich'; }
    else return null;
    return {jahre:[j], status:st, nummer:zaehler, roh:(serie || '')+rest, segment:(serie ? serie+' | ' : '')+String(j).slice(st === 'belegt' ? 2 : 3)+' | '+zaehler,
      familie:{name:'Electric guitar'+(serie ? ' '+(SERIE_NAME[serie] || serie) : ''), notiz: st === 'belegt'
        ? 'According to Collings: series code, two digits for the year building started, then the number of instruments of this series started up to that point.'
        : 'Before 2010 the year was a single digit in the number. Collings never published this form; it follows from dealer records.'},
      extra:[['Series', serie ? (SERIE_NAME[serie] || serie) : 'without code'], ['Started as no.', String(zaehler)]], text: mitPraefix ? null : 'Read without series code because the electric guitar family is selected.'};
  }
  var cfg = {
    name:'Collings', jahrArt:'Baubeginn',
    satz:function(jt){ return 'Der Bau deiner Collings begann laut factory table '+jt+'.'; },
    keinTreffer:'On acoustic guitars the number is stamped into the neck block, visible through the soundhole. Guitars from 1975 to 1987 usually have no number but a handwritten date under the top. On electric guitars the number begins with the series, for example 290 or I35LC.',
    mehrdeutig:'<b>Choose the model family.</b> Acoustic guitars, mandolins, ukuleles and Waterloo have their own number ranges. On mandolins the label lacks the A or F that the table uses.',
    schluss:null,
    erkennen:function(roh, wahl){
      var s = roh.toUpperCase().replace(/[\s\-\.\/#]/g,''); if (!s) return null;
      if (wahl === 'elektro' && /^\d+$/.test(s)){ var ew = elektro('', s, false); return ew ? {fertig:ew} : null; }
      for (var i = 0; i < SERIEN.length; i++){ var p = SERIEN[i];
        if (s.indexOf(p) === 0 && /^\d{3,}$/.test(s.slice(p.length)) && (s.length >= 7 || /^[A-Z]/.test(p))){ var e = elektro(p, s.slice(p.length), true); if (e) return {fertig:e}; } }
      var m;
      if ((m = s.match(/^U(\d{1,4})P?$/))) return {familien:['ukeK','ukeT'], nummer:+m[1], roh:s};
      if ((m = s.match(/^WL(\d{1,5})$/))) return {familie:'waterloo', nummer:+m[1], roh:s};
      if ((m = s.match(/^([AF])(\d{1,4})$/))) return {familie: m[1] === 'A' ? 'mandoA' : 'mandoF', nummer:+m[2], roh:s};
      if ((m = s.match(/^(\d{1,5})$/))) return {nummer:+m[1], roh:s};
      if ((m = s.match(/^(\d{6,9})$/))) { var e2 = elektro('', s, false); if (e2) e2.text = 'The number is too long for an acoustic, so it is read as an electric guitar without a series code.'; return e2 ? {fertig:e2} : null; }
      return null;
    },
    familien:[
      {id:'akustik', name:'Acoustic (Flattop)', notiz:NACH,
        tab:bis([[1992,332,554],[1993,555,1196],[1994,1197,1678],[1995,1679,2351],[1996,2352,3030],[1997,3031,3903],[1998,3904,4765],[1999,4766,5643],
          [2000,5644,6529],[2001,6530,7560],[2002,7561,8388],[2003,8389,9446],[2004,9447,10625],[2005,10626,11729],[2006,11730,13001],[2007,13002,14248],
          [2008,14249,15809],[2009,15810,16783],[2010,16784,18053],[2011,18054,19436],[2012,19437,21053],[2013,21054,22475],[2014,22476,24069],
          [2015,24070,25552],[2016,25553,26771],[2017,26772,28261],[2018,28262,29629]]),
        zweifel:[[1197,1203,1993],[3904,3940,1997],[15809,15809,2009],[21053,21053,2013],[22291,22475,2014],[23863,24069,2015],[25303,25552,2016]],
        anker:[[313,1990,'Owner’s statement, October 1990'],[306,1990,'Dealer listing'],[30881,2022,'Dealer listing'],[33868,2023,'Dealer listing']],
        vorher:function(n){ return {jahre:spanne(1988,1991), status:'unbestaetigt', text:'The factory table groups everything up to no. 331 as “1991 or earlier”. According to most sources, the consecutive count began in 1988 at no. 175.'+(n < 175 ? ' Numbers below 175 are therefore unusual and should be checked.' : '')}; },
        nachher:function(){ return {jahre:spanne(2019,H), status:'unbestaetigt', text:'The factory table ends in 2019 at no. 29630. '+MAIL}; }},
      {id:'elektro', name:'Electric guitar', tab:[], nurMitWahl:true},
      {id:'mandoA', name:'Mandolin A-Form (MT, MT2)', nurMitWahl:true,
        tab:bis([[1999,1,39],[2000,40,65],[2001,66,129],[2002,130,235],[2003,236,343],[2004,344,737],[2005,738,1036],[2006,1037,1332],[2007,1333,1567],
          [2008,1568,1864],[2009,1865,2001],[2010,2002,2215],[2011,2216,2486],[2012,2487,2730],[2013,2731,2977],[2014,2978,3277],[2015,3278,3514],
          [2016,3515,3753],[2017,3754,4012],[2018,4013,4202]]),
        nachher:function(){ return {jahre:spanne(2019,H), status:'unbestaetigt', text:'The table ends in 2019 at A4203. '+MAIL}; }},
      {id:'mandoF', name:'Mandolin F-Form (MF, MF5)', nurMitWahl:true,
        tab:bis([[2002,1,79],[2003,80,230],[2004,231,445],[2005,446,629],[2006,630,778],[2007,779,923],[2008,924,1053],[2009,1054,1136],[2010,1137,1222],
          [2011,1223,1323],[2012,1324,1431],[2013,1432,1544],[2014,1545,1699],[2015,1700,1821],[2016,1822,1929],[2017,1930,2036],[2018,2037,2131]]),
        nachher:function(){ return {jahre:spanne(2019,H), status:'unbestaetigt', text:'The table ends in 2019 at F2132. '+MAIL}; }},
      {id:'ukeK', name:'Ukulele concert', nurMitWahl:true, tab:bis([[2009,4,265],[2010,266,520],[2011,523,804],[2012,806,1011]]),
        nachher:function(){ return {jahre:spanne(2013,H), status:'unbestaetigt', text:'There is no table after U1020. '+MAIL}; }},
      {id:'ukeT', name:'Ukulele Tenor', nurMitWahl:true, tab:bis([[2009,130,232],[2010,241,525],[2011,527,803],[2012,805,1020]]),
        nachher:function(){ return {jahre:spanne(2013,H), status:'unbestaetigt', text:'There is no table after U1020. '+MAIL}; }},
      {id:'waterloo', name:'Waterloo', nurMitWahl:true, tab:[], anker:[[123,2015,'Dealer listing'],[1662,2017,'Year documented']],
        ohneTabelle:function(n){ return {jahre:spanne(2014,H), status:'unbestaetigt', text:'Collings never published a table for Waterloo. The series started in late 2014. '+MAIL}; }}
    ]
  };
  var M = BF_TABELLENMARKE(cfg), basisKurz = M.kurz;
  // Reine Ziffern ohne Serienkennung nur lesen, wenn Collings gewählt ist, nicht in der Markensuche
  M.kurz = function(roh){ return /^\d{6,9}$/.test(String(roh || '').replace(/[\s\-\.\/#]/g,'')) ? [] : basisKurz(roh); };
  return M;
})();

/* ===================== Santa Cruz Guitar Company =====================
   Werkstabelle 1990–2012 je Modellfamilie (santacruzguitar.com, archiviert
   2016 und 2023, abgeglichen mit der Seite 2026), Einzelbelege vor 1990 und
   nach 2012. Zusammengestellt nach guitarserialnumbers.com/santa-cruz
   (Quellen dort belegt), Stand Okt. 2026. Jahr = Fertigstellung. */
var BF_SANTACRUZ = (function(){
  var H = new Date().getFullYear();
  function spanne(v, b){ var j = []; for (var y = v; y <= b; y++) j.push(y); return j; }
  function T(start, paare){ return paare.map(function(p, i){ return [p[0], p[1], start + i]; }); }
  var DIENST = 'Santa Cruz dates every guitar free of charge from its workshop records, with model and number via santacruzguitar.com.';
  function vor90(n){ return {jahre:spanne(1976,1989), status:'unbestaetigt', text:'There are no year boundaries before 1990. '+DIENST}; }
  function nach12(n){ return {jahre:spanne(2013,H), status:'unbestaetigt', text:'Die factory table endet 2012. '+DIENST}; }
  var PRAEFIX = {TR:'tr', DBB:'dbb', BB:'dbb', VA:'dread', VS:'dread', VJ:'dread', RS:'dread', NB:'dread', D:'dread', OM:'om', OOO:'om', OO:'oo',
    H:'h', HS:'h', OT:'ot', F:'f', FS:'f', FTC:'f', PJ:'ji', JI:'ji', FF:'ff', RJ:'ff', AR:'ar'};
  var cfg = {
    name:'Santa Cruz', jahrArt:'Completion',
    satz:function(jt){ return 'According to the factory table, your Santa Cruz was built '+jt+' fertiggestellt.'; },
    keinTreffer:'The number is on the label in the soundhole. A model code such as TR- or VA- in front of it isn’t part of the number but helps with the classification. Each model family counts separately.',
    mehrdeutig:'<b>Choose the model family.</b> At Santa Cruz each body shape counts separately, usually from 1. The same number therefore exists as OM, OO, H and F from completely different years. The model code on the label or in the documents decides.',
    schluss:null,
    erkennen:function(roh){
      var s = roh.toUpperCase().replace(/[\s\.\/#]/g,''), m = s.match(/^([A-Z]{1,4})?-?(\d{1,5})$/); if (!m) return null;
      var f = m[1] ? PRAEFIX[m[1]] : null; if (m[1] && !f) return null;
      return {familie:f, nummer:+m[2], roh:m[2], extra: m[1] ? [['Model code', m[1]]] : null};
    },
    familien:[
      {id:'dread', name:'Dreadnought (D, VA, VJ, RS, Norman Blake etc.)', vorher:vor90, nachher:nach12,
        anker:[[3661,2002,'Vintage Jumbo, documented'],[4852,2005,'D Mandocello, documented']],
        tab:T(1990,[[458,559],[573,709],[712,892],[895,1091],[1093,1315],[1318,1545],[1548,1823],[1826,2150],[2151,2445],[2446,2738],[2739,3114],[3123,3532],
          [3533,3977],[3978,4290],[4291,4649],[4650,5010],[5011,5313],[5318,5632],[5633,5883],[5896,6086],[6087,6278],[6279,6433],[6434,6596]])},
      {id:'tr', name:'Tony Rice', nurMitWahl:true, vorher:vor90, nachher:nach12, notiz:'Shares the number range with the dreadnoughts; the year boundaries differ slightly.',
        tab:T(1990,[[465,581],[584,713],[718,887],[889,1097],[1101,1358],[1360,1546],[1550,1825],[1827,2149],[2154,2455],[2456,2762],[2764,3071],[3084,3519],
          [3521,3979],[3981,4286],[4287,4629],[4648,4999],[5006,5316],[5319,5624],[5637,5898],[5899,6078],[6079,6274],[6280,6431],[6432,6587]])},
      {id:'dbb', name:'Bob Brozman / DBB baritone', nurMitWahl:true, nachher:nach12, notiz:'Shares the number range with the dreadnoughts.',
        tab:[[1896,1896,1997]].concat(T(1998,[[2133,2411],[2421,2727],[2731,2901],[3107,3505],[3599,3892],[3983,4221],[4280,4495],[4635,4954],[5021,5308],[5522,5622],
          [5666,5767],[5875,6068],[6071,6257],[6279,6378],[6426,6552]]))},
      {id:'om', name:'OM, OM/PW, OOO, 1929 OOO', vorher:vor90, nachher:nach12, anker:[[1495,1999,'OM/E, confirmed by the factory'],[5010,2015,'OM, documented']],
        tab:T(1990,[[73,131],[132,180],[181,271],[272,380],[381,529],[530,688],[689,882],[883,1070],[1071,1255],[1256,1539],[1540,1837],[1838,2121],
          [2122,2379],[2380,2567],[2568,2830],[2831,3102],[3105,3353],[3354,3577],[3579,3804],[3805,3995],[3996,4187],[4188,4380],[4381,4570]])},
      {id:'ar', name:'Arlen Roth (OM/AR)', nurMitWahl:true, tab:[[3662,3801,2008],[3811,3986,2009]], notiz:'Sub-column in the OM number range, only listed for 2008 and 2009.'},
      {id:'oo', name:'OO, 1929 OO', nachher:nach12, anker:[[482,2011,'1929 OO Cutaway']],
        tab:T(1996,[[1,45],[46,62],[63,88],[90,107],[108,125],[126,147],[148,167],[168,182],[183,195],[197,217],[218,241],[242,257],[261,292],[293,378],[379,460],[461,556],[557,645]])},
      {id:'h', name:'H, H Studio, Sonia, Otis Taylor', vorher:vor90, nachher:nach12,
        tab:T(1990,[[79,98],[99,134],[135,190],[191,255],[256,327],[328,392],[393,443],[444,482],[483,515],[516,539],[540,569],[570,598],[599,645],[646,751],
          [752,816],[817,888],[889,985],[986,1094],[1095,1184],[1185,1236],[1237,1296],[1297,1354],[1355,1416]])},
      {id:'ot', name:'Otis Taylor', nurMitWahl:true, tab:[[1115,1162,2008],[1171,1208,2009]], notiz:'Sub-column in the H number range, only listed for 2008 and 2009.'},
      {id:'f', name:'F, FS, FTC, F Mandocello', nachher:nach12,
        anker:[[18,1980,'FTC, August 1980'],[28,1981,'FTC, March 1981'],[30,1981,'FTC, September 1981'],[59,1985,'F, October 1985'],[73,1987,'F, May 1987'],[110,1989,'F, April 1989'],[635,1998,'FS, documented']],
        vorher:function(n){ return {jahre:spanne(1976,1989), status:'unbestaetigt', text:'There is no table before no. 124, only individual records from factory letters. '+DIENST}; },
        tab:T(1990,[[124,161],[162,193],[194,254],[257,314],[316,395],[396,450],[451,530],[531,576],[577,642],[643,693],[695,730],[731,772],[773,824],[826,849],
          [850,899],[900,942],[943,991],[992,1030],[1032,1064],[1066,1095],[1096,1112],[1113,1148],[1149,1166]])},
      {id:'ji', name:'Janis Ian, PJ', nachher:nach12,
        tab:[[2,3,1993],[4,6,1994],[7,7,1995],[8,9,1996],[9,31,1997],[32,56,1998],[57,70,1999],[71,80,2000],[81,94,2001],[95,99,2002],[100,102,2003],[103,104,2004],
          [105,112,2005],[113,119,2006],[120,124,2007],[125,131,2008],[134,140,2009],[141,143,2010],[144,147,2011],[148,152,2012]]},
      {id:'s1alt', name:'Style 1 / O (older count)', nurMitWahl:true, tab:[[185,211,2004],[223,239,2005],[256,257,2007],[258,287,2008],[291,299,2009]],
        notiz:'The table row for 2006 is empty. Numbers between 240 and 255 can only be narrowed down to 2005 to 2007.'},
      {id:'s1neu', name:'Style 1 / O (new count)', nurMitWahl:true, nachher:nach12, tab:[[20,29,2009],[30,40,2010],[41,52,2011],[53,64,2012]]},
      {id:'ff', name:'FireFly, RJ', nachher:nach12, anker:[[280,2020,'FireFly, documented']],
        tab:[[1,18,2007],[19,85,2008],[86,121,2009],[122,131,2010],[132,147,2011],[148,166,2012]]}
    ]
  };
  return BF_TABELLENMARKE(cfg);
})();

/* ===================== Larrivée =====================
   Grundlage: larrivee.com „Manufacture Date Lookup“ (offizielle Abfrage mit
   Tagesdatum, Lesehinweise), eigene Stichproben über diese Abfrage, dazu
   Sammlerangaben zu den Nummernkreisen. Mehrere Kreise teilen sich niedrige
   Nummern: Hauptserie (in der Datenbank ab Nr. 6100, März 1987), frühe
   Gitarren 1977–1987, Satin-Serie 03/02 (vierstellig in Tinte, ab Ende 1996),
   E-Gitarren und Auftragsfertigungen 1987–1989. Stand Okt. 2026. */
var BF_LARRIVEE = (function(){
  var H = new Date().getFullYear(), ABFRAGE = 'https://www.larrivee.com/manufacture-date-lookup', BODEN = 6100;
  function spanne(v, b){ var j = []; for (var y = v; y <= b; y++) j.push(y); return j; }
  function zerlege(roh){
    var t = String(roh || '').trim().split(/[\s\/]+/).filter(Boolean); if (!t.length) return null;
    var roh2 = t[t.length-1].replace(/[^0-9]/g,''), modell = t.length > 1 ? t.slice(0, -1).join(' ') : null; if (!roh2) return null;
    var nr = roh2.replace(/^0+/,''); if (!nr) return null;
    return {nummer:nr, modell:modell, nullWeg:/^0/.test(roh2), stellen:roh2.length};
  }
  // Welcher Nummernkreis? 'standard' | 'satin' | 'elektro' | 'frueh' | null (offen)
  function reiheVon(roh, wahl){
    if (wahl === 'standard') return +((zerlege(roh) || {}).nummer || 0) >= BODEN ? 'standard' : 'frueh';
    if (wahl === 'satin' || wahl === 'elektro' || wahl === 'frueh') return wahl;
    var z = zerlege(roh); if (!z) return null; var n = +z.nummer;
    if (n >= 10000) return 'standard';
    if (z.modell && /^0?[23]$/.test(z.modell.replace(/\D/g,'')) && z.stellen <= 4) return 'satin';
    return null;
  }
  var FAMILIEN = [
    {id:'standard', name:'Main series (stamped or lasered)', tab:[],
      notiz:'Larrivée issued numbers in blocks. Consecutive numbers can therefore be months apart, for example 16065 from November 1994 and 16066 from February 1995.',
      anker:[[28463,1999,'D-03-12, dealer listing'],[141694,2024,'J-03R, dealer listing']],
      ohneTabelle:function(n){ var j = n < 28463 ? spanne(1987, 1999) : n <= 141694 ? spanne(1999, 2024) : spanne(2024, H);
        return {jahre:j, status:'unbestaetigt', text:'According to collectors, the main series in Larrivée’s database begins in March 1987 at no. 6100. The classification is based on verified cases and gets more accurate with each one.'}; }},
    {id:'frueh', name:'Early Larrivée (Victoria, North Vancouver)', tab:[],
      ohneTabelle:function(n){ return n >= BODEN ? null : {jahre:spanne(1977, 1987), status:'unbestaetigt',
        text:'Numbers below 6100 from before 1987 predate the start of Larrivée’s database. Parts of the records from the early eighties are considered lost; there is no year table.'}; }},
    {id:'satin', name:'Satin series 03 or 02 (four digits in ink)', tab:[],
      ohneTabelle:function(n){ return n > 9999 ? null : {jahre:spanne(1996, 1999), status:'unbestaetigt',
        text:'From late 1996 the satin models of the 03 and 02 series got their own four-digit number range, stamped in ink with leading zeros. Larrivée’s lookup knows these numbers, for example 2000 as a D-03 from July 1997.'}; }},
    {id:'elektro', name:'Electric guitar or commissioned build (LS-4, Schon, Tobias)', tab:[],
      ohneTabelle:function(n){ return n > 9999 ? null : {jahre:spanne(1987, 1989), status:'unbestaetigt',
        text:'According to collectors, electric guitars and commissioned builds from 1987 to 1989 carried their own numbers with leading zeros.'}; }}
  ];
  var M = BF_TABELLENMARKE({
    name:'Larrivée', jahrArt:'Year (rough)', segment:'Serial number (untere Zeile)',
    satz:function(jt){ return 'Roughly classified: '+jt+'. Das genaue build date nennt Larrivée.'; },
    keinTreffer:'The number is inside on the neck block, visible through the soundhole, usually on two lines: model series on top, serial number below. Enter the lower line, optionally with the upper one in front, for example “03 28463”.',
    mehrdeutig:'<b>Several number ranges.</b> Larrivée issued low numbers more than once: for early guitars before 1987, for the satin series 03 and 02 from late 1996 and for electric guitars of the late eighties. If the number has four digits with zeros stamped in ink, it is almost always the satin series. Choose the serial number type above.',
    schluss:'<b>Look it up to the day at Larrivée.</b> Larrivée has an official lookup that gives the model and build date for every number. Enter only the lower line there and leave out a leading zero. If several dates appear, the number was issued twice; then the model line decides. <a href="'+ABFRAGE+'" target="_blank" rel="noopener">To the Larrivée lookup</a><br><br>Before 1977 Larrivées had no serial number. The label then shows the last two digits of the year.',
    erkennen:function(roh, wahl){
      var z = zerlege(roh); if (!z || z.nummer.length > 7) return null;
      var extra = []; if (z.modell) extra.push(['Modellzeile', z.modell]); if (z.nullWeg) extra.push(['Hinweis', 'leading zero dropped, as Larrivée requires']);
      var n = +z.nummer, r = reiheVon(roh, wahl), fam;
      if (r) fam = [r === 'standard' && n < BODEN ? 'frueh' : r];
      else if (n >= BODEN) fam = ['standard', 'satin'];
      else if (z.nullWeg) fam = ['satin', 'elektro'];
      else fam = ['frueh', 'satin', 'elektro'];
      return {familien:fam, nummer:n, roh:z.nummer, extra:extra.length ? extra : null};
    },
    familien:FAMILIEN
  });
  var basisKurz = M.kurz;
  M.kurz = function(roh){ return /^\s*\S{1,4}\s+\d{3,7}\s*$/.test(String(roh || '')) ? basisKurz(roh) : []; };
  M.kurzAlle = basisKurz;
  M.zerlege = zerlege;
  M.reiheVon = reiheVon;
  M.boden = BODEN;
  return M;
})();

/* ===================== Epiphone =====================
   Formate: Gibson Help Center „Gibson Serial Numbers“, Abschnitt Epiphone
   (gibson.com/pages/serial-number-search, geprüft 17.10.2026): ca. 1993–2008
   F(F)YYMMRRRR (90er auch einstellige Jahreszahl), FYYMRRRR mit Monatsbuchstabe,
   Elite/Elitist FYSSSS, ab ca. 2008 rein numerisch YYMMRRRRRR.
   Fabrikkürzel (Buchstaben und Ziffern 5–6 der numerischen Nummern) nach der
   Sammlertabelle von guitarinsite.nl (Stand Sept. 2026), dort selbst teils unsicher.
   Samick-Korea ohne Fabrikkürzel (YMMRRRR, 1984–1995) nach derselben Quelle. */
var BF_EPIPHONE = (function(){
  var H = new Date().getFullYear(), HY = H % 100;
  var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var FABRIK = {B:'Bohêmia Musico-Delicia, Czech Republic', BW:'China, factory unknown', C:'Cort, Korea', CI:'Cort, Indonesia', DW:'DaeWon, China',
    EA:'Qingdao (acoustic), China', ED:'Dongbei, China', EE:'Qingdao (electric guitars), China', FC:'FujiGen, Japan (nineties)', G:'Korea (laut Source Qingdao-acoustic)',
    GR:'Farida, Indonesia', I:'Saein, Korea', IS:'Samick, Bogor (Indonesia)', J:'Terada, Japan', K:'Korea Ins., Korea', L:'Leader Musical Instruments, Korea',
    MC:'Muse, China', MR:'Mirr, China (until 2004 Korea)', O:'Choice, Korea', P:'Peerless, Korea', R:'Peerless, Korea', QG:'Qingdao Gibson, China',
    S:'Samick, Korea', SI:'Samick, Bogor (Indonesia)', SJ:'SaeJun, China', SM:'Samil, Korea', T:'Terada, Japan', U:'Unsung, Korea', UC:'Unsung, China', Z:'Zaozhuang Saehan, China',
    F:'Fine Guitars, Korea (Elite/Elitist: FujiGen, Japan)'};
  var UNSICHER = {H:'probably Hunan, China', GP:'probably Korea', JK:'Korea or Indonesia', SN:'probably Indonesia', WF:'probably China', X:'probably China', Y:'probably Korea'};
  var ZIFFERN = {'10':'China','11':'Qingdao, China','12':'DaeWon or Unsung, China','13':'China','14':'DaeWon, China','15':'Qingdao (electric guitars), China',
    '16':'Qingdao (acoustic), China','17':'China','18':'China','19':'Fine Guitars, China','20':'DaeWon or Unsung, China','21':'Unsung, Korea','22':'Korea','23':'Samick, Indonesia'};
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  function fabrik(f){ return FABRIK[f] || (UNSICHER[f] ? 'unsicher: '+UNSICHER[f] : null); }
  function bekannt(f){ return !!(FABRIK[f] || UNSICHER[f]); }
  function jj(y){ y = +y; return y >= 80 ? 1900 + y : 2000 + y; }
  return BF_REGELMARKE({
    name:'Epiphone',
    keinTreffer:'The number is usually on the back of the headstock, on semi-hollow guitars on the label in the f-hole, on acoustic guitars on the label in the soundhole. Common mix-ups: the letter I and the digit 1, O and 0.',
    mehrdeutig:'<b>Several readings.</b> The country of origin on the sticker (“Made in Korea”, “Made in China”, “Made in Indonesia”) usually fits only one of them. With single-digit years the features help to determine the decade.',
    schluss:'Older Epiphones from the Gibson era in Kalamazoo (until 1970) and Japanese Epiphones of the seventies and eighties aren’t stored here. Their numbers can hardly be dated reliably; label colour and features tell you more.',
    regeln:[
      {gruppe:'from approx. 2008', name:'purely numeric', aufbau:'Year + month + factory + serial number', beispiel:'11051500160', zeitraum:'from approx. 2008', ort:'China, Indonesia, Korea', status:'belegt',
        re:/^(\d{2})(\d{2})(\d{2})(\d{3,6})$/, labels:['Year','Month','Factory','Serial number'],
        deute:function(g){ var y = +g[0], m = +g[1]; if (y < 7 || y > HY || m < 1 || m > 12) return null; var j = 2000 + y, f = ZIFFERN[g[2]];
          return sp(j, j, {ort:f || 'Fabrikcode '+g[2]+' unbekannt', status:f ? 'belegt' : 'wahrscheinlich', extra:[['Month', MON[m-1]], ['Factory', f ? f+' (Code '+g[2]+')' : 'Code '+g[2]+', not assigned']],
            notiz:'Gibson itself describes year and month. The assignment of the factory codes comes from a collector’s table.'}); }},
      {gruppe:'approx. 1993–2008', name:'Factory + year + month', aufbau:'1–2 letters + 2 digits year + 2 digits month + 4–5 digits', beispiel:'SI02060234', zeitraum:'approx. 1993–2010', ort:'depending on factory', status:'belegt',
        re:/^([A-Z]{1,2})(\d{2})(\d{2})(\d{4,5})$/, labels:['Factory','Year','Month','Serial number'],
        deute:function(g){ var j = jj(g[1]), m = +g[2]; if (j < 1990 || j > 2011 || m < 1 || m > 12 || !bekannt(g[0])) return null;
          return sp(j, j, {ort:fabrik(g[0]), extra:[['Month', MON[m-1]]], status:FABRIK[g[0]] ? 'belegt' : 'wahrscheinlich'}); }},
      {gruppe:'approx. 1993–2008', name:'Factory + single-digit year + month', aufbau:'1–2 letters + year digit + 2 digits month + 4–5 digits', beispiel:'S6031234', zeitraum:'Nineties and 2000s', ort:'depending on factory', status:'wahrscheinlich',
        re:/^([A-Z]{1,2})(\d)(\d{2})(\d{4,5})$/, labels:['Factory','Year digit','Month','Serial number'],
        deute:function(g){ var m = +g[2]; if (m < 1 || m > 12 || !bekannt(g[0])) return null; var z = +g[1], k = [1990 + z, 2000 + z].filter(function(y){ return y <= 2010; });
          return sp(k[0], k[k.length-1], {ort:fabrik(g[0]), text:k.join(' or '), extra:[['Month', MON[m-1]], ['Possible years', k.join(', ')]],
            notiz:'The year is only one digit. Gibson gives this for the nineties; collectors also find the format after 2000, and at Samick as early as the eighties.'}); }},
      {gruppe:'approx. 1993–2008', name:'Month letter', aufbau:'Letter + 2 digits year + month letter A–L + 4–5 digits', beispiel:'R04G0123', zeitraum:'approx. 1993–2010', ort:'depending on factory', status:'belegt',
        re:/^([A-Z])(\d{2})([A-L])(\d{4,5})$/, labels:['Factory','Year','Month','Serial number'],
        deute:function(g){ var j = jj(g[1]); if (j < 1990 || j > 2011 || !bekannt(g[0])) return null;
          return sp(j, j, {ort:fabrik(g[0]), extra:[['Month', MON['ABCDEFGHIJKL'.indexOf(g[2])]]]}); }},
      {gruppe:'Japan', name:'Elite and Elitist', aufbau:'F or T + year digit + 4 digits', beispiel:'T32222', zeitraum:'2002–2009', ort:'Japan', status:'belegt',
        re:/^([FT])(\d)(\d{4})$/, labels:['Factory','Year','Serial number'], bedingung:'Only on Elite and Elitist models',
        deute:function(g){ var z = +g[1]; if (z < 2) return null; var j = 2000 + z; return sp(j, j, {ort: g[0] === 'F' ? 'FujiGen, Japan' : 'Terada, Japan', serie:'Elite/Elitist'}); }},
      {gruppe:'approx. 2001–2010', name:'two letters + year digit', aufbau:'2 letters + year digit + 4 digits', beispiel:'CI21234', zeitraum:'approx. 2001–2010', ort:'depending on factory', status:'wahrscheinlich',
        re:/^([A-Z]{2})(\d)(\d{4})$/, labels:['Factory','Year digit','Serial number'],
        deute:function(g){ if (!bekannt(g[0])) return null; var j = 2000 + +g[1]; if (j > 2010) return null; return sp(j, j, {ort:fabrik(g[0])}); }},
      {gruppe:'approx. 2001–2010', name:'one letter + two-digit year', aufbau:'Letter + 2 digits year + 4 digits', beispiel:'Z051234', zeitraum:'approx. 2001–2010', ort:'depending on factory', status:'wahrscheinlich',
        re:/^([A-Z])(\d{2})(\d{4})$/, labels:['Factory','Year','Serial number'],
        deute:function(g){ var y = +g[1]; if (!bekannt(g[0]) || y < 1 || y > 10) return null; var j = 2000 + y; return sp(j, j, {ort:fabrik(g[0])}); }},
      {gruppe:'Korea without factory code', name:'Samick, seven digits', aufbau:'Year digit + 2 digits month + 4 digits', beispiel:'5031234', zeitraum:'1984–1995', ort:'Samick, Korea', status:'unbestaetigt',
        re:/^(\d)(\d{2})(\d{4})$/, labels:['Year digit','Month','Serial number'], bedingung:'“Made in Korea” sticker, no letter in the number',
        deute:function(g){ var m = +g[1]; if (m < 1 || m > 12) return null; var z = +g[0], j = z >= 4 ? 1980 + z : 1990 + z; if (j > 1995) return null;
          return sp(j, j, {extra:[['Month', MON[m-1]]], notiz:'Gibson mentions that numbers from the eighties and early nineties often have no factory code. The attribution to Samick comes from collector sources.'}); }}
    ]
  });
})();

/* ===================== Tokai =====================
   Keine Herstellertabelle. Übereinstimmende Sammlerangaben (Tokai Forum Registry,
   vintagejapanguitars.com, music-trade.co.jp „History of Tokai“): Gibson-Kopien
   siebenstellig auf der Kopfplatte, erste Ziffer = Jahr (1977/78–1987), ab Ende der
   Achtziger die ersten beiden Ziffern = Jahr; Fender-Kopien 1977–1981 siebenstellig
   auf der Halsplatte, ab 1982 Nummern im Stil der kopierten Fender-Jahre, nicht datierbar. */
var BF_TOKAI = (function(){
  function sp(von, bis, x){ var o = {von:von, bis:bis}; for (var k in x) o[k] = x[k]; return o; }
  return BF_REGELMARKE({
    name:'Tokai',
    keinTreffer:'On the Les Paul and other Gibson copies the number is on the back of the headstock, on the Strat and Tele copies on the neck plate. Many Japanese Love Rocks from 1983 to 1988 have no number on the headstock at all.',
    mehrdeutig:'<b>Choose the construction.</b> Gibson copies (Love Rock, Reborn, SG, ES) and Fender copies (Springy Sound, Goldstar, Silver Star, Breezy Sound) have different systems. Choosing the construction above narrows down the readings.',
    schluss:'Tokai never published an official table. The rules come from consistent collector sources. Logo, headstock shape, tuners and the pot date codes often narrow down the year better than the number.',
    regeln:[
      {art:['gibson'], gruppe:'Gibson copies', name:'seven digits, first digit = year', aufbau:'Year digit + 6 digits', beispiel:'0012456', zeitraum:'1977–1987', ort:'Japan', status:'wahrscheinlich',
        re:/^(\d)(\d{6})$/, labels:['Year','Serial number'], bedingung:'Les Paul Reborn, Reborn Old, Love Rock and other Gibson copies, number on the headstock',
        deute:function(g){ var z = +g[0], k = z === 7 ? [1977, 1987] : z >= 8 ? [1970 + z] : [1980 + z];
          return sp(k[0], k[k.length-1], {text:k.join(' or '), notiz: z === 7 ? 'The digit 7 occurs twice: 1977 and, once the cycle had run through, 1987.' :
            (z <= 1 ? 'On Love Rocks with ink instead of impressed numbers, 00xxxxx and 01xxxxx count as 1980, 11xxxxx as 1981.' : null)}); }},
      {art:['gibson'], gruppe:'Gibson copies', name:'seven digits, two digits = year', aufbau:'2 digits year + 5 digits', beispiel:'8912345', zeitraum:'from 1988', ort:'Japan', status:'wahrscheinlich',
        re:/^(8[89]|9\d)(\d{5})$/, labels:['Year','Serial number'],
        deute:function(g){ var j = 1900 + +g[0]; return sp(j, j, {notiz:'From the late eighties the first two digits show the year, for example 89xxxxx for 1989.'}); }},
      {art:['fender'], gruppe:'Fender copies', name:'seven digits on the neck plate', aufbau:'Year digit + 6 digits', beispiel:'1004560', zeitraum:'1977–1981', ort:'Japan', status:'wahrscheinlich',
        re:/^([7-901])(\d{6})$/, labels:['Year','Serial number'], bedingung:'Springy Sound, Breezy Sound, early Silver Star, number on the neck plate',
        deute:function(g){ var z = +g[0], j = z >= 7 ? 1970 + z : 1980 + z; return sp(j, j); }},
      {art:['fender'], gruppe:'Fender copies', name:'Number in the style of the Fender original', aufbau:'4–5 digits or L + 5 digits', beispiel:'L30369', zeitraum:'from 1982', ort:'Japan', status:'unbestaetigt',
        re:/^(L?)(\d{4,5})$/, labels:['Prefix','Serial number'], bedingung:'Goldstar Sound and later Springy Sound, steel neck plate',
        deute:function(g){ return sp(1982, 1989, {notiz:'From 1982 the numbers imitate real Fender numbers. They reflect the era of the original, not the year of manufacture. A Goldstar Sound can’t be dated by its number; logo, neck profile and pot codes help.'}); }}
    ]
  });
})();

var BF_MARTIN = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'According to Martin’s own table of the last serial number per year.'},
    wahrscheinlich: {punkte:'●●○', text:'Dating probable', erkl:'The number is beyond the published table.'}
  };
  function tab(s){ return s.split(' ').map(function(x){ var a = x.split(':'); return [+a[0], +a[1]]; }); }
  var REIHEN = [
    {id:'gitarre', name:'Guitar', lang:'Guitars (also ukuleles built in Nazareth, mandolins from 1991)', ort:'Neck block inside, visible through the soundhole', laufend:true,
      t:tab('1898:8348 1899:8716 1900:9128 1901:9310 1902:9528 1903:9810 1904:9988 1905:10120 1906:10329 1907:10727 1908:10883 1909:11018 1910:11203 1911:11413 1912:11565 1913:11821 1914:12047 1915:12209 1916:12390 1917:12988 1918:13450 1919:14512 1920:15848 1921:16758 1922:17839 1923:19891 1924:22008 1925:24116 1926:28689 1927:34435 1928:37568 1929:40843 1930:45317 1931:49589 1932:52590 1933:55084 1934:58679 1935:61947 1936:65176 1937:68865 1938:71866 1939:74061 1940:76734 1941:80013 1942:83107 1943:86724 1944:90149 1945:93623 1946:98158 1947:103468 1948:108269 1949:112961 1950:117961 1951:122799 1952:128436 1953:134501 1954:141345 1955:147328 1956:153225 1957:159061 1958:165576 1959:171047 1960:175689 1961:181297 1962:187384 1963:193327 1964:199626 1965:207030 1966:217215 1967:230095 1968:241925 1969:256003 1970:271633 1971:294270 1972:313302 1973:333873 1974:353387 1975:371828 1976:388800 1977:399625 1978:407800 1979:419900 1980:430300 1981:436474 1982:439627 1983:446101 1984:453300 1985:460575 1986:468175 1987:476216 1988:483952 1989:493279 1990:503309 1991:512487 1992:522655 1993:535223 1994:551696 1995:570434 1996:592930 1997:624799 1998:668796 1999:724077 2000:780500 2001:845644 2002:916759 2003:978706 2004:1042558 2005:1115862 2006:1197799 2007:1268091 2008:1337042 2009:1406715 2010:1473461 2011:1555767 2012:1656742 2013:1755536 2014:1857399 2015:1972129 2016:2076795 2017:2161732 2018:2258889 2019:2366880 2020:2454224 2021:2576415 2022:2711440 2023:2829083 2024:2935987 2025:3043480')},
    {id:'sigma', name:'Sigma-Martin', lang:'Sigma-Martin', ort:'Label inside', laufend:false, fest:[900001,902908,1981,1982]},
    {id:'lx', name:'Little Martin (LX)', lang:'Little Martin (LX)', ort:'Label inside', laufend:true,
      t:tab('2005:41279 2006:54016 2007:69850 2008:85266 2009:98332 2010:115197 2011:129934 2012:145612 2013:172822 2014:205052 2015:236580 2016:263886 2017:284726 2018:319828 2019:344677 2020:361282 2021:388199 2022:406762 2023:417282 2024:429400 2025:438508')},
    {id:'bp', name:'Backpacker', lang:'Backpacker', ort:'Label inside', laufend:true, start:[1992,2006],
      t:tab('2006:178146 2007:188539 2008:195761 2009:203818 2010:211612 2011:220586 2012:229812 2013:239535 2014:249963 2015:260267 2016:267880 2017:274525 2018:280524 2019:288018 2020:293493 2021:298351 2022:303162 2023:307434 2024:310826 2025:311991')},
    {id:'mando', name:'Mandolin (until 1991)', lang:'Mandolin until 1991', ort:'Neck block or label inside', laufend:false,
      t:tab('1895:23 1896:112 1897:153 1898:359 1899:577 1900:800 1901:881 1902:1171 1903:1348 1904:1507 1905:1669 1906:2026 1907:2357 1908:2510 1909:2786 1910:3098 1911:3431 1912:3847 1913:4162 1914:4462 1915:4767 1916:5007 1917:5752 1918:6370 1919:7237 1920:8761 1921:9627 1922:10245 1923:11020 1924:11809 1925:12520 1926:13359 1927:13833 1928:14170 1929:14630 1930:14892 1931:15290 1932:15476 1933:15528 1934:15729 1935:15887 1936:16156 1937:16437 1938:16580 1939:16747 1940:16957 1941:17263 1942:17405 1946:17641 1947:18303 1948:19078 1949:19559 1950:20065 1951:20496 1952:20902 1953:21452 1954:21952 1955:22254 1956:22629 1957:22985 1958:23111 1959:23262 1960:23512 1961:23663 1962:23938 1963:24139 1964:24339 1965:24439 1966:24564 1967:24639 1968:24839 1969:24989 1970:25039 1971:25139 1972:25239 1973:25339 1974:25679 1975:25895 1976:26070 1977:26101 1979:26112 1980:26156 1981:26215 1982:26225 1983:26247 1984:26254 1985:26263 1986:26273 1987:26279 1988:26281 1989:26283 1990:26291 1991:26297')},
    {id:'ukemassiv', name:'Solid ukulele (Navojoa)', lang:'Solid-wood ukulele, built in Navojoa', ort:'Label inside', laufend:true,
      t:tab('2010:1282 2011:3607 2012:6702 2013:9266 2014:10829 2015:13298 2016:15594 2017:17465 2018:19924 2019:22337 2020:24189 2021:27497 2022:32393 2023:34983 2024:37638 2025:39634')},
    {id:'ukehpl', name:'Ukulele HPL (Navojoa)', lang:'HPL ukulele, built in Navojoa', ort:'Label inside', laufend:true,
      t:tab('2010:1672 2011:2403 2012:2967 2013:3382 2014:4322 2015:4833 2016:5616 2017:6207 2018:6517 2019:6682 2020:6683 2021:7874 2022:8876 2023:10793 2024:12583 2025:12840')},
    {id:'ukeso', name:'Ukulele SO', lang:'Ukulele of the SO series', ort:'Label inside', laufend:false, start:[2000,2006],
      t:tab('2006:9972 2007:10910 2008:11724 2009:12570 2010:12922')}
  ];

  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/#,]/g,'').replace(/^NO/, ''); }
  function reihe(id){ for (var i = 0; i < REIHEN.length; i++) if (REIHEN[i].id === id) return REIHEN[i]; return null; }

  // Liefert {von, bis, vorher, grenze, status, art} oder null
  function datiere(r, n){
    if (r.fest) return (n >= r.fest[0] && n <= r.fest[1]) ? {von:r.fest[2], bis:r.fest[3], status:'belegt', text:'Nummernbereich '+r.fest[0]+' to '+r.fest[1]} : null;
    var t = r.t;
    if (n < 1) return null;
    for (var i = 0; i < t.length; i++){
      if (n <= t[i][1]){
        var vor = i > 0 ? t[i-1] : null;
        if (!vor){
          if (r.start) return {von:r.start[0], bis:r.start[1], status:'belegt', text:'First table section '+r.start[0]+' to '+r.start[1]};
          return {von:t[0][0], bis:t[0][0], status:'belegt', frueh:true, text:'Last number '+t[0][0]+': '+t[0][1]};
        }
        var luecke = t[i][0] - vor[0] > 1;   // z. B. Mandolinen 1942 → 1946
        return {von: luecke ? vor[0]+1 : t[i][0], bis:t[i][0], status:'belegt',
          text:'Last number '+vor[0]+': '+vor[1]+'. Last number '+t[i][0]+': '+t[i][1]+'.'};
      }
    }
    var letzte = t[t.length-1], zuwachs = t.length > 1 ? letzte[1] - t[t.length-2][1] : 0;
    if (r.laufend && letzte[0] < HEUTE && n <= letzte[1] + Math.max(1, zuwachs) * 1.5 * (HEUTE - letzte[0])) return {von:letzte[0]+1, bis:HEUTE, status:'wahrscheinlich', text:'The table goes up to '+letzte[0]+' (last number '+letzte[1]+').'};
    return null;
  }
  function zeit(d){ return d.von === d.bis ? String(d.von) : d.von+' to '+d.bis; }

  function karte(r, n, s, d){
    var st = STATUS[d.status];
    var reihen = [['Year', (d.frueh ? zeit(d)+' or earlier' : zeit(d))], ['Series', r.name], ['Number is on', r.ort]];
    return '<article class="deutung"><h3>Martin '+esc(r.name)+', '+esc(d.frueh ? zeit(d)+' or earlier' : zeit(d))+'</h3>'
      + '<p class="format">'+esc(r.lang)+'</p>'
      + '<div class="anatomie" aria-hidden="true"><div class="seg"><span class="zeichen">'+esc(s)+'</span><span class="was">Serial number</span></div></div>'
      + '<dl class="daten">'+reihen.map(function(x){ return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>'; }).join('')+'</dl>'
      + '<p class="notiz">'+esc(d.text)+'</p>'
      + (r.id === 'gitarre' && n >= 900001 && n <= 902908 ? '<p class="notiz"><b>Note:</b> Numbers 900001 to 902908 were also used for Sigma-Martin guitars in 1981 and 1982. If “Sigma” is on the headstock, that reading applies.</p>' : '')
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.punkte+'</span><span><b>'+st.text+'.</b> '+st.erkl+'</span></p></article>';
  }

  function ergebnis(roh, auswahl){
    var s = normal(roh); if (!s) return '';
    if (!/^\d{1,7}$/.test(s)) return '<p class="meldung">“'+esc(String(roh).trim())+'” isn’t a Martin serial number.</p><div class="merk">Martin numbers purely consecutively, without letters. The number is stamped inside on the neck block, visible through the soundhole. The model designation is usually right next to it and isn’t the serial number.</div>';
    var n = +s;
    var treffer = REIHEN.map(function(r){ var d = datiere(r, n); return d ? {r:r, d:d} : null; }).filter(Boolean);
    if (auswahl) treffer = treffer.filter(function(t){ return t.r.id === auswahl; });
    if (!treffer.length) return '<p class="meldung">Number '+esc(s)+' doesn’t fit any Martin series'+(auswahl ? ' of this kind' : '')+'.</p><div class="merk">Check the number on the neck block. If in doubt, set the series to “unknown”.</div>';
    var haupt = auswahl ? treffer[0] : (treffer.filter(function(t){ return t.r.id === 'gitarre'; })[0] || treffer[0]);
    var andere = treffer.filter(function(t){ return t !== haupt; });
    var kopf = auswahl || !andere.length ? 'Your Martin was built '+(haupt.d.von === haupt.d.bis ? (haupt.d.frueh ? haupt.d.von+' or earlier' : haupt.d.von) : 'between '+haupt.d.von+' and '+haupt.d.bis)+'.'
      : 'Read as a guitar: '+zeit(haupt.d)+(haupt.d.frueh ? ' or earlier' : '')+'. The same number also exists in other Martin series.';
    return '<p class="meldung">'+kopf+'</p>' + karte(haupt.r, n, s, haupt.d)
      + (andere.length ? '<p class="sonder-titel">Other Martin series with this number</p><p>Little Martin, Backpacker, ukuleles and older mandolins have their own number ranges. Tap the matching series.</p>'
        + '<div class="kandidaten">'+andere.map(function(t){ return '<button type="button" class="kand" data-modell="'+t.r.id+'"><span>'+esc(t.r.name)+'</span><span class="kj">'+esc(zeit(t.d))+'</span></button>'; }).join('')+'</div>' : '');
  }

  var TABELLE = '<thead><tr><th>Series</th><th>Period</th><th>Numbers up to end of 2025</th></tr></thead><tbody>'
    + REIHEN.map(function(r){ return r.fest ? '<tr><td>'+esc(r.name)+'</td><td>'+r.fest[2]+'–'+r.fest[3]+'</td><td class="mono">'+r.fest[0]+'–'+r.fest[1]+'</td></tr>'
        : '<tr><td>'+esc(r.name)+'</td><td>'+(r.start ? r.start[0] : r.t[0][0])+'–'+(r.laufend ? 'heute' : r.t[r.t.length-1][0])+'</td><td class="mono">up to '+r.t[r.t.length-1][1]+'</td></tr>'; }).join('')
    + '</tbody>';
  var OPTIONEN = REIHEN.map(function(r){ return '<option value="'+r.id+'">'+esc(r.name)+'</option>'; }).join('');
  function reiheAusModell(txt){ var t = String(txt||'').toUpperCase(); if (/LX|LITTLE MARTIN/.test(t)) return 'lx'; if (/BACKPACKER/.test(t)) return 'bp'; if (/SIGMA/.test(t)) return 'sigma'; return ''; }
  return {ergebnis:ergebnis, tabelle:TABELLE, formate:REIHEN.length, optionen:OPTIONEN, reiheAusModell:reiheAusModell,
    kurz:function(roh){ var s = normal(roh); if (!/^\d{1,7}$/.test(s)) return []; var n = +s;
      return REIHEN.map(function(r){ var d = datiere(r, n); return d ? {text:r.name+': '+zeit(d)+(d.frueh ? ' or earlier' : ''), status:d.status} : null; }).filter(Boolean); }};
})();

var BF_LOWDEN = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var LOWDEN_FAQ = 'https://lowdenguitars.com/faqs';
  var STATUS = {
    belegt: {punkte:'●●●', text:'Scheme documented', erkl:'According to Lowden’s own table.'},
    wahrscheinlich: {punkte:'●●○', text:'Estimate from comparison data', erkl:'Estimated from documented neighbouring numbers of the same era.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain estimate from comparison data', erkl:'Few comparison data. Lowden dates instruments precisely on request.'}
  };
  var ETIKETTEN = [
    ['blau', 'Light blue, rectangular'], ['beige', 'Light beige, rectangular'], ['oval', 'Cream, oval with green border'], ['weiss', 'White, large rectangle with signature']
  ];
  /* Ären: Nummernbereich, Zeitraum, Etikett, Stützpunkte [Nummer, Jahr, Quelle] */
  var AEREN = [
    {id:'bangor', name:'First workshop, Bangor', von:0, bis:143, zeit:[1974,1980], etikett:'blau', ort:'High Street, Bangor (Northern Ireland)',
      text:'Built under George Lowden’s direct supervision by a team of four luthiers.', punkte:[]},
    {id:'yairi', name:'Licensed production S. Yairi, Japan', von:1, bis:5200, zeit:[1980,1985], etikett:'beige', ort:'S. Yairi, Nagoya (Japan)',
      text:'Around 1,000 guitars a year, built under licence.', punkte:[[1,1980,'n'],[4065,1984,'h'],[5200,1985,'n']]},
    {id:'balloo', name:'Balloo, numbering restarted', von:1, bis:1306, zeit:[1986,1988], etikett:'oval', ort:'Balloo Industrial Estate, Bangor',
      text:'The numbers restarted, according to Lowden at 59 as a sign of the first Lowdens built in Ireland, May 1986 to September 1988.',
      punkte:[[59,1986,'l'],[115,1986,'h'],[1306,1988,'l']]},
    {id:'lizenz', name:'Lowden Guitar Company (licence)', von:1307, bis:15000, zeit:[1989,2003], etikett:'oval', ort:'Bangor (up to no. 1846), then Newtownards',
      text:'Licensed production by the Lowden Guitar Company, George Lowden responsible for design and quality control.',
      punkte:[[1307,1989,'l'],[1899,1989,'l'],[1900,1990,'l'],[2399,1990,'l'],[2400,1991,'l'],[2999,1991,'l'],[3000,1992,'l'],[3899,1992,'l'],
        [3900,1993,'l'],[4799,1993,'l'],[4800,1994,'l'],[8934,1997,'h'],[11263,2000,'h'],[12800,2001,'h'],[13000,2002,'l'],[15000,2003,'l']]},
    {id:'downpatrick', name:'George Lowden Guitars, Downpatrick', von:15001, bis:999999, zeit:[2004,HEUTE], etikett:'weiss', ort:'Downpatrick (Northern Ireland)',
      text:'Family business under George Lowden’s direct supervision, label signed by him, plus a provenance card with the year of manufacture.', punkte:[[15001,2004,'l']]}
  ];
  var QUELLE = {l:'Lowden-Table', h:'Dealer listing', n:'Approximation', k:'Feedback'};

  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/#]/g,'').replace(/^NO/, '').replace(/^N(?=\d)/, ''); }
  function aera(id){ for (var i = 0; i < AEREN.length; i++) if (AEREN[i].id === id) return AEREN[i]; return null; }

  // Rückmeldungen ergänzen die Stützpunkte live
  var eigene = [];
  function punkteVon(a){ return a.punkte.map(function(p){ return {n:p[0], jahr:p[1], q:p[2]}; })
      .concat(eigene.filter(function(r){ return r.aera === a.id; }).map(function(r){ return {n:+r.nummer, jahr:+r.jahr, q:'k'}; }))
      .sort(function(x,y){ return x.n - y.n; }); }

  function schaetze(a, n){
    if (a.id === 'lizenz' && n >= 10001 && n <= 10101) return {von:2001, bis:2001, best:2001, status:'belegt', sonder:'25th Anniversary Limited Edition, numbered 10001 to 10101'};
    var pts = punkteVon(a), L = null, U = null;
    for (var i = 0; i < pts.length; i++){ if (pts[i].n <= n) L = pts[i]; if (pts[i].n >= n && !U) U = pts[i]; }
    if (L && U && L.n === n) return {von:L.jahr, bis:L.jahr, best:L.jahr, status: L.q === 'l' || L.q === 'k' ? 'belegt' : 'wahrscheinlich', nachbarn:[L]};
    if (L && U){
      var best = Math.round(L.jahr + (U.jahr - L.jahr) * (n - L.n) / Math.max(1, U.n - L.n));
      var amtlich = L.q === 'l' && U.q === 'l' && L.jahr === U.jahr;
      return {von:Math.min(L.jahr,U.jahr), bis:Math.max(L.jahr,U.jahr), best:best, nachbarn:[L,U],
        status: amtlich ? 'belegt' : (U.jahr - L.jahr <= 2 ? 'wahrscheinlich' : 'unbestaetigt')};
    }
    if (L) return {von:L.jahr, bis:a.zeit[1], best:null, nachbarn:[L], status:'unbestaetigt', offen:true};
    return {von:a.zeit[0], bis:a.zeit[1], best:null, status:'unbestaetigt'};
  }
  function spanne(e){ return e.von === e.bis ? String(e.von) : e.von+' to '+e.bis; }

  function karte(a, n, s, mehrere){
    var e = schaetze(a, n), st = STATUS[e.status];
    var titel = 'Lowden, '+(e.best && e.von !== e.bis && e.status !== 'unbestaetigt' ? 'in about '+e.best : spanne(e));
    var reihen = [['Year', e.best && e.von !== e.bis ? e.best+' (Spanne '+spanne(e)+')' : spanne(e)], ['Era', a.name], ['Workshop', a.ort],
      ['Label', ETIKETTEN.filter(function(x){ return x[0] === a.etikett; })[0][1]]];
    if (e.sonder) reihen.push(['Series', e.sonder]);
    var nb = e.nachbarn ? '<p class="notiz">Nearest known numbers: '+e.nachbarn.map(function(p){ return '<span class="mono">'+p.n+'</span> '+p.jahr+' ('+QUELLE[p.q]+')'; }).join(', ')+'.</p>' : '';
    var hinweis = e.offen ? '<p class="notiz">There is no published table for Lowdens from 2004.</p>' : '';
    return '<article class="deutung"><h3>'+(mehrere ? 'Possible: ' : '')+esc(titel)+'</h3><p class="format">'+esc(a.text)+'</p>'
      + '<div class="anatomie" aria-hidden="true"><div class="seg"><span class="zeichen">'+esc(s)+'</span><span class="was">Serial number</span></div></div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + nb + hinweis
      + '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+st.punkte+'</span><span><b>'+st.text+'.</b> '+st.erkl+'</span></p>'
      + pruefen(a, s, e) + '</article>';
  }
  function pruefen(a, s, e){
    return '<div class="mm-pruef" data-lager="lowden" data-aera="'+a.id+'" data-nummer="'+esc(s)+'" data-schaetzung="'+esc(e.best || '')+'">'
      + '<p><b>Exact year:</b> On Lowdens from 2004 the year of manufacture is on the enclosed provenance card. Lowden dates older instruments on request. <a href="'+LOWDEN_FAQ+'" target="_blank" rel="noopener">To Lowden</a></p>'
      + '<details class="mm-rueck"><summary>Report the result</summary>'
      + '<p class="notiz">Enter what Lowden or the provenance card says. Every confirmed report makes the estimate more accurate.</p>'
      + '<div class="mm-felder"><label>Year <input class="mm-jahr" inputmode="numeric" maxlength="4" placeholder="'+(e.best || a.zeit[0])+'"></label>'
      + '<label>Source <select class="mm-quelle"><option value="lowden">Information from Lowden</option><option value="karte">Provenance card</option><option value="beleg">Receipt or dealer</option></select></label></div>'
      + '<button type="button" class="pill mm-senden">Send report</button><p class="mm-status notiz" aria-live="polite"></p></details></div>';
  }

  function ergebnis(roh, etikett){
    var s = normal(roh); if (!s) return '';
    if (!/^\d{1,6}$/.test(s)) return '<p class="meldung">“'+esc(String(roh).trim())+'” isn’t a typical Lowden number.</p><div class="merk">Lowden numbers consecutively and without letters. The number is on the label in the soundhole. Instruments from Sheeran by Lowden and the Lowden WL series aren’t stored here yet.</div>';
    var n = +s, passend = AEREN.filter(function(a){ return n >= a.von && n <= a.bis && (!etikett || a.etikett === etikett); });
    if (!passend.length) return '<p class="meldung">For number '+esc(s)+' and this label, no Lowden era fits.</p><div class="merk">Check the number and label colour. If in doubt, set the label to “unknown”.</div>';
    var mehrere = passend.length > 1;
    var kopf = mehrere ? 'Number '+esc(s)+' existed at Lowden in '+passend.length+' eras. The label decides.'
      : (function(){ var e = schaetze(passend[0], n); return e.best && e.status !== 'unbestaetigt' ? 'Estimated: '+e.best+(e.von !== e.bis ? ', range '+spanne(e) : '')+'.' : 'Eingegrenzt: '+spanne(e)+'.'; })();
    return '<p class="meldung">'+kopf+'</p>' + passend.map(function(a){ return karte(a, n, s, mehrere); }).join('')
      + (mehrere ? '<div class="merk"><b>Check the label.</b> Light blue rectangular means the early workshop in Bangor, light beige rectangular the licensed production in Japan, cream oval with a green border the years 1985 to 2003. Choose the matching label above.</div>' : '');
  }

  /* ---------- Rückmeldungen ---------- */
  var db = null, istInhaber = false, lauscher = null;
  function verbinden(_db, _user, aufAenderung){
    db = _db; if (!db) return;
    db.collection('lowReferenz').onSnapshot(function(snap){ eigene = snap.docs.map(function(d){ return d.data(); }); if (aufAenderung) aufAenderung(); }, function(){});
    if (_user) _user.isOwner().then(function(o){ istInhaber = !!o; if (o && aufAenderung) aufAenderung('inhaber'); });
  }
  async function senden(box){
    var stat = box.querySelector('.mm-status'), jahr = +box.querySelector('.mm-jahr').value;
    if (!(jahr >= 1974 && jahr <= HEUTE)){ stat.textContent = 'Please enter a year between 1974 and '+HEUTE+' eintragen.'; return; }
    if (!db){ stat.textContent = 'Reports aren’t possible in this view.'; return; }
    try {
      await db.collection('lowMeldungen').add({nummer:box.dataset.nummer, aera:box.dataset.aera, jahr:jahr, quelle:box.querySelector('.mm-quelle').value,
        schaetzung:+box.dataset.schaetzung || null, zeit:Date.now()});
      stat.textContent = 'Thank you. The report will be checked and then included in the estimate.';
      box.querySelector('.mm-senden').disabled = true;
    } catch(e){ stat.textContent = 'Sending isn’t enabled for your account here.'; }
  }
  function nachRender(el){
    Array.prototype.forEach.call(el.querySelectorAll('.mm-pruef[data-lager="lowden"] .mm-senden'), function(b){ b.addEventListener('click', function(){ senden(b.closest('.mm-pruef')); }); });
  }
  function pruefliste(ziel){
    if (!db || !istInhaber || !ziel) return;
    if (lauscher) lauscher();
    lauscher = db.collection('lowMeldungen').orderBy('zeit','desc').limit(50).onSnapshot(function(snap){
      if (snap.empty){ ziel.innerHTML = '<p class="notiz">Keine offenen Lowden-Rückmeldungen.</p>'; return; }
      var Q = {lowden:'Information from Lowden', karte:'Provenance-Karte', beleg:'Beleg/dealer'};
      ziel.innerHTML = snap.docs.map(function(d){ var r = d.data(), a = aera(r.aera);
        return '<div class="mm-zeile" data-id="'+esc(d.id)+'"><span class="mono">'+esc(r.nummer)+'</span><span>'+esc(r.jahr)+'</span><span class="notiz">'+esc((a ? a.name+', ' : '')+(Q[r.quelle]||''))+(r.schaetzung ? ', Schätzung war '+esc(r.schaetzung) : '')+'</span>'
          + '<button type="button" class="kand mm-ok">Übernehmen</button><button type="button" class="kand mm-weg">Verwerfen</button></div>'; }).join('');
      Array.prototype.forEach.call(ziel.querySelectorAll('.mm-zeile'), function(z){
        var id = z.dataset.id, ref = db.collection('lowMeldungen').doc(id);
        z.querySelector('.mm-ok').addEventListener('click', async function(){
          var d = (await ref.get()).data(); if (!d) return;
          await db.collection('lowReferenz').doc(id).set({nummer:d.nummer, aera:d.aera, jahr:d.jahr, quelle:d.quelle, zeit:Date.now()});
          await ref.delete();
        });
        z.querySelector('.mm-weg').addEventListener('click', function(){ ref.delete(); });
      });
    }, function(){ ziel.innerHTML = '<p class="notiz">Rückmeldungen konnten nicht geladen werden.</p>'; });
  }

  var TABELLE = '<thead><tr><th>era</th><th>numbers</th><th>Period</th><th>label</th></tr></thead><tbody>'
    + AEREN.map(function(a){ return '<tr><td>'+esc(a.name)+'</td><td class="mono">'+(a.id==='downpatrick' ? 'from 15001' : a.von+'–'+a.bis)+'</td><td>'+a.zeit[0]+'–'+(a.id==='downpatrick' ? 'heute' : a.zeit[1])+'</td><td>'+esc(ETIKETTEN.filter(function(x){ return x[0]===a.etikett; })[0][1])+'</td></tr>'; }).join('')
    + '</tbody>';
  var OPTIONEN = ETIKETTEN.map(function(e){ return '<option value="'+e[0]+'">'+esc(e[1])+'</option>'; }).join('');
  var anzahl = 0; AEREN.forEach(function(a){ anzahl += a.punkte.length; });

  return {kurz:function(roh){ var s = normal(roh); if (!/^\d{1,6}$/.test(s)) return []; var n = +s;
      return AEREN.filter(function(a){ return n >= a.von && n <= a.bis; }).map(function(a){ var e = schaetze(a, n); return {text:a.name+': '+spanne(e), status:e.status}; }); },
    ergebnis:ergebnis, tabelle:TABELLE, formate:AEREN.length, optionen:OPTIONEN, stuetzpunkte:anzahl,
    nachRender:nachRender, verbinden:verbinden, pruefliste:pruefliste};
})();

/* ===================== PRS MODCAT =====================
   MODCAT = Modell-/Katalogcode von PRS (Aufkleber am Koffer, auf dem Karton,
   am Hangtag oder im Elektronikfach). Feste Stellen, 20 Zeichen.
   Code-Tabellen: von der PRS-Community zusammengetragen, Projekt
   „ModCatDecoder“ (github.com/dchandlerp/ModCatDecoder, ohne Lizenzangabe;
   übernommen als Faktenliste, Quelle genannt). Neue Codes über Rückmeldungen:
   modcatMeldungen (offen) / modcatCodes (vom Inhaber bestätigt). */
var BF_MODCAT = (function(){
  'use strict';
  var CODES = {"model":{"MX":"Modern Eagle Singlecut","18":"KL1812","35":"35th Anniversary Custom 24","38":"KL380","48":"408 Maple/Std Model","4N":"Neal Schon 14","5N":"Neal Schon 15","5M":"McCarty 594 Soapbar Limited","5S":"McCarty 594 Singlecut Soapbar Limited","AA":"Archtop Artist","AD":"Al Di Meola","AM":"Artist Model","B4":"Bass","BM":"Brent Mason","BS":"Brushstroke","CA":"Artist V","CB":"Custom Brazilian","CD":"DC245","CE":"Classic Electric","CH":"Chris Henderson","CL":"Custom Leftie","CM":"Custom with Maple Headstock Veneer","CO":"Custom Soapbar","CS":"Custom Semi-Hollow","CT":"Custom 12 String","CU":"Custom 22/24","CW":"Custom Wood Library","D3":"DC3","DG":"David Grissom","DN":"Dave Navarro","EQ":"Modern Eagle Quatro","EX":"Experience PRS Limited","F3":"NF3","FN":"509","FT":"513","G4":"Grainger Bass 4","G5":"Grainger Bass 5","H2":"Hollowbody II","HO":"Hollowbody I/Spruce","HT":"Hollowbody 12 String","J1":"Silver Sky","JA":"JA-15","JH":"Johnny Hiland","JT":"SC Jumbo Thinline","KC":"Smokeburst McCarty","M2":"McCarty 2","M3":"Studio","M5":"McCarty 594","M8":"McCarty 58","MB":"McCarty Brazilian Series","MC":"McCarty","ME":"Modern Eagle","MF":"Doublecut 22 (Musicians Friend)","MI":"Mira","ML":"McCarty Lefty","MO":"McCarty Soapbar","MS":"McCarty Standard or McCarty Soapbar","N1":"Singlecut Satin","NS":"Standard Satin","P2":"P24 Limited Edition","PG":"Paul's Guitar","PX":"Experience P22","PZ":"P22 or P24","RL":"Starla","S1":"SC Hollowbody I","S2":"SC Hollowbody II","S3":"Santana 3","S4":"Sunburst SC245","S5":"McCarty 594 Singlecut","S8":"SC 58 or Stripped 58","SA":"Santana 2","SC":"Singlecut","SH":"Singlecut Hollowbody","SL":"408 Signature Limited","SM":"Santana Maryland","SQ":"Special 22 Semi-Hollow Limited Edition","SS":"SC Hollowbody Standard","ST":"Standard","SW":"Swamp Ash","SX":"20th Anniv. Singlecut","T4":"SC245","T5":"SC250","TF":"305","TR":"Tremonti","TT":"Tremonti Trem","UD":"Studio","XM":"Mira X","XR":"Starla X"},"topWood":{"A":"Alder","H":"Mahogany","K":"Korina","M":"Maple","O":"Obeche","S":"Swamp Ash","U":"Spruce"},"frets":{"1":"21","2":"22","4":"24"},"topSpec":{"B":"Burled","F":"Figured","Q":"Quilted","_":"Non-Figured"},"topGrade":{"A":"Artist","M":"Designation only used on Silver Sky. Meaning unknown","P":"Private Stock","S":"Select","T":"Ten Top","_":"Non-Ten Top"},"neckWood":{"B":"Brazilian Rosewood (Domestic)","F":"Figured Maple","C":"Mahogany","G":"Madagascar Rosewood","H":"Mahogany","I":"East Indian Rosewood","K":"Korina","M":"Rock Maple","N":"Honduran Rosewood","O":"Cocobolo","P":"Pernambuco","R":"Indian Rosewood","S":"Sipo","Z":"Brazilian Rosewood (International)"},"neckCarve":{"4":"Grainger Bass 4","5":"Grainger Bass 5","A":"Santana","D":"Custom Soapbar","F":"Pattern (Wide Fat)","G":"Grissom","J":"Johnny Hiland","S":"Pattern Regular (Standard)","T":"Pattern Thin (Wide Thin)","V":"Pattern Vintage","W":"Twelve String","X":"Wide Fat (Mira X)"},"fingerboard":{"A":"African Blackwood","B":"Brazilian Rosewood (Domestic)","C":"Macassar Ebony","D":"Rosewood","E":"Gaboon Ebony","F":"Figured Maple","G":"Madagascar Rosewood","I":"East Indian Rosewood","K":"Katalox","M":"Rock Maple (non-figured)","N":"Honduran Rosewood","O":"Cocobolo","P":"Pau Ferro","X":"Ziricote","Z":"Brazilian Rosewood (International)"},"inlay":{"2":"20th Anniv. Birds (in flight)","4":"2011 Birds","5":"2013 Birds","6":"2014+ Birds","7":"30th Anniv. Birds","A":"Artist Package Birds","B":"Original Solid Birds (pre-2008)","D":"Dots","E":"MOP/Paua Heart Birds (ME 2)","F":"513 Birds","I":"Outline Birds (2008+)","J":"Johnny Hiland","L":"Moons (2008+)","M":"Moons (pre-2008)","N":"Ring Dots","P":"Paua Birds","X":"Brushstroke Birds and \"Pre-Factory\" Small Eagle Headstock Inlay","Q":"Shadow Birds (25th Ann.)","S":"Brush Stroke Birds","T":"Tremonti"},"bridge":{"2":"2-Piece Bridge","3":"Gen III Tremolo","4":"Grainger Bass 4","5":"Grainger Bass 5","A":"Adjustable Stoptail","B":"Bigsby/Tune-o-matic or Bass","F":"Floyd Rose","O":"Tune-o-matic","P":"Piezo Adjustable Stoptail","S":"Straight Stoptail","T":"Tremolo or 2-Piece Bridge"},"color":{"AA":"Armando's Amethyst","AB":"Abalone","AE":"Aquamarine","AF":"Faded Abalone","AK":"Amber Black","AL":"Angry Larry","AM":"Amber","AN":"Angry Larry/Natural Back","AQ":"Aquableux","AS":"Violin Amber Sunburst","AV":"Aqua Verde Fog","AW":"Antique White","BA":"Burnt Almond","BB":"Faded Blue Burst","BC":"Black Cherry","BF":"Blue Fade","BG":"Black Gold","BI":"Bitchin' Bev","BL":"Black","BM":"Blue Matteo","BN":"Black Slate/Natural Back","BP":"Bonnie Pink","BS":"Black Sunburst","BT":"Black Slate","BW":"Black Gold Burst","CB":"Charcoal Burst","CC":"Custom Color","CD":"Catalina Dream","CE":"Charcoal Blue Burst","CG":"Crab Glow","CH":"Charcoal","CO":"Copper","CR":"Cream","CS":"Cherry Sunburst","CT":"Charcoal Contour Burst","CV":"Cherry Vanilla Burst","CY":"Cranberry","DB":"Dirty Blonde","DD":"Black Gold Nitro","DS":"Dark Cherry Sunburst","DW":"Dark Cherry Wraparound","EG":"Emerald Green","EK":"Eriza Verde Sunburst","EM":"Emerald Green","EN":"Emerald Green/Natural Back","ER":"Eriza Verde","EV":"Evergreen","FB":"Faded Blue Jean","FF":"Faded Evergreen","FH":"Faded Cherry","FL":"Faded Abalone Sunburst","FM":"Faded McCarty Sunburst","FN":"Fire Red Burst/Natural Back","FR":"Fire Red Burst","FW":"Faded Whale Blue","GB":"Grey Black","GF":"Faded Grey Black","GM":"Gold Metallic","GN":"Grey Black/Natural Back","GO":"Gold Burst","GR":"Green Burst","GT":"Gold Top","IS":"Tri-Color Sunburst","JA":"Jade","JB":"Jade Burst","JW":"Jet White","KA":"Smoked Amber","KB":"Smokeburst","KC":"Charcoal Smokeburst","KG":"Black Gold Burst","KH":"Smoked Cherry Burst","KL":"Smoked Black Slate","KN":"Black/Natural Back/Middle","KO":"Smoked Orange","KP":"Sapphire Smokeburst","KR":"Red Tiger Smokeburst","KS":"Scarlet Smokeburst","KY":"Burnt Maple Leaf","LB":"Blue Crab Blue Burst","LI":"Lilac","LK":"Blue Crab Smokeburst","LL":"Livingston Lemondrop","LM":"Platinum Metallic","LN":"Blue Crab Blue Burst/Natural","LR":"Blue Crab Blue","MA":"McCarty Amber","MG":"Metallic Green","MK":"Makena Blue","ML":"Frost Blue Metallic","MM":"Matteo Mist","MR":"Metallic Red","MS":"McCarty Sunburst","MT":"McCarty Tobacco Sunburst","MW":"McCarty Tobacco Wrap","NA":"Natural","NF":"Green Fade","NP":"Bonnie Pink/Natural Back","OA":"Old Antique Vintage Natural","OB":"Autumn Sky","OE":"Solana Eclipse","OF":"Orange Fade","OI":"Orange Tiger","OR":"Orange","OS":"Obsidian","OW":"Tobacco Wraparound Burst","OY":"Boyd Burst","PB":"Powder Blue","PM":"Platinum Metallic","PN":"Purple/Natural Back","PR":"Prism (Al Di Meola)","PU":"Purple","PZ":"Purple Hazel","QN":"Antique White/Natural Back","RA":"Raspberry","RB":"Royal Blue","RD":"Cardinal Red","RI":"Red Tiger","RU":"Ruby","SB":"Smoke Burst","SC":"Sinful Cinnamon","SE":"Sunset Burst","SF":"Solar Flare","SG":"Seafoam Green","SL":"Slate Blue","SN":"Slate/Natural Back","SO":"Smoked Orange","SR":"Scarlet Red","SS":"Sandstorm","SY":"Santana Yellow","TA":"Tortoise Shell/Natural Back or Tangerine or Transparent Raspberry","TB":"Teal Black","TC":"Translucent Vintage Cherry","TE":"Tiger Eye","TG":"Tampas Green or Translucent Emerald Green","TL":"Translucent Blue","TN":"Teal Black/Natural Back","TO":"Tortoise Shell","TP":"Translucent Purple","TR":"Translucent Orange","TS":"PRS Tobacco Sunburst","TT":"Translucent Turquoise","TU":"Turquoise","TW":"Translucent Walnut","UN":"Turquoise/Natural Back","VA":"Violin Amber","VB":"Vintage Burst","VC":"Vintage Cherry","VI":"Violet","VK":"Vintage Smokeburst","VM":"Vintage Mahogony","VN":"Vintage Natural","VO":"Vintage Orange","VS":"Vintage Sunburst","VY":"Vintage Yellow","WB":"Whale Blue","WM":"Wild Mint","WN":"Whale Blue/Natural Back","WW":"White Wash","XR":"Special Run","YI":"Yellow Tiger","Y8":"Cherry Charcoal Burst"},"hardware":{"G":"Gold","H":"Hybrid (Nickel and Gold)","N":"Nickel"},"treblepu":{"1":"53/10 or 58/15 LT","2":"509 Humbucker","3":"Santana 3","4":"Mira or 245","5":"85/15 or 250","6":"58/15 or PRS 6","7":"PRS 7","8":"57/08 Uncovered","9":"59/09","A":"Dragon or Artist V","B":"408 or Paul's Guitar","C":"513 Humbucker or 305 Single Coil","D":"Dragon 2","E":"12 String","F":"HFS Zebra","G":"Grainger Bass 4/5 or Dragon Zebra","H":"HFS Treble","J":"Johnny Hiland","K":"57/08 Covered","L":"RP","M":"McCarty","N":"Santana","O":"Grissom","P":"P22","Q":"Santana Covered","R":"Archtop","S":"Soapbar","T":"Tremonti","U":"58/15 MT Treble","W":"Swamp Ash","X":"Starla","Y":"Santana Maryland","Z":"Narrowfield"},"middlepu":{"3":"509 Single Coil","C":"513 or 305 Single Coil","E":"12 String (Fralin)","H":"Henderson","R":"Vintage Rail","S":"Soapbar","Z":"Narrowfield","_":"none"},"basspu":{"1":"53/10 or 58/15 LT","2":"509 Humbucker","3":"Santana 3","4":"Mira or 245","5":"85/15 or 250","6":"58/15 or PRS 6","7":"PRS 7","8":"57/08 Uncovered","9":"59/09","A":"Dragon or Artist V","B":"408 or Paul's Guitar","C":"513 Humbucker or 305 Single Coil","D":"Dragon 2","E":"12 String","G":"Grainger Bass 4/5 or Dragon Zebra","H":"Henderson","I":"Tremonti","J":"Johnny Hiland","K":"57/08 Covered","L":"RP","M":"McCarty","N":"Santana","O":"Grissom","P":"P22","Q":"Santana Covered","R":"Archtop","S":"Soapbar","T":"Vintage Bass Zebra","U":"58/15 MT Bass","V":"Vintage Bass","X":"Starla","Y":"Santana Maryland","Z":"Narrowfield"},"elec":{"3":"3-Way Toggle or Blade","4":"408","5":"5-Way Rotary","7":"Singlecut","9":"509","A":"Selector and Two Mini Toggle Coil-Tap Switches","B":"5-Way Blade or Grainger Bass 4/5","F":"513","H":"Henderson","J":"Starla","K":"McCarty 594","M":"McCarty","N":"Santana","O":"Grissom","P":"McCarty P90","R":"JA-15 or HB 12 String or Archtop or HB or SC-J","S":"Swamp Ash or Signature Limited","T":"Santana 3","V":"5-Way Bladeswitch","X":"3-Way Toggle with Tap","Z":"Piezo (Hollowbody)"}};
  var FELDER = [
    ['model',0,2,'Model'],['topWood',2,3,'Decke'],['frets',3,4,'Frets'],['topSpec',4,5,'Deckenoptik'],['topGrade',5,6,'Top grade'],
    ['neckWood',6,7,'Halsholz'],['neckCarve',7,8,'Halsprofil'],['fingerboard',8,9,'Griffbrett'],['inlay',9,10,'Inlays'],['bridge',10,11,'Bridge'],
    ['color',11,15,'Farbe'],['hardware',15,16,'Hardware'],['treblepu',16,17,'Steg-Tonabnehmer'],['middlepu',17,18,'Middle pickup'],
    ['basspu',18,19,'Hals-Tonabnehmer'],['elec',19,20,'Switching']];
  // Deutsche Begriffe für Hölzer und allgemeine Angaben (Produktnamen bleiben englisch)
  var DE = {'Maple':'Ahorn','Mahogany':'Mahagoni','Alder':'Erle','Swamp Ash':'Sumpfesche','Spruce':'Fichte','Figured':'geriegelt','Quilted':'Quilted',
    'Burled':'Maserholz','Non-Figured':'ungeriegelt','Non-Ten Top':'Standard (not a 10 Top)','Ten Top':'10-Top','Private Stock':'Private Stock','Select':'Select','Artist':'Artist',
    'Figured Maple':'Riegelahorn','Rock Maple':'Rock Maple (hard maple)','Rock Maple (non-figured)':'Rock Maple, unfigured','East Indian Rosewood':'East Indian rosewood',
    'Indian Rosewood':'East Indian rosewood','Rosewood':'Palisander','Brazilian Rosewood (Domestic)':'Brazilian rosewood (from US stock)',
    'Brazilian Rosewood (International)':'Brazilian rosewood (for export, with CITES papers)','Madagascar Rosewood':'Madagaskar-Palisander','Honduran Rosewood':'Honduras-Palisander',
    'Gaboon Ebony':'Gabun-Ebenholz','Macassar Ebony':'Makassar-Ebenholz','African Blackwood':'Grenadill','Pau Ferro':'Pau Ferro','Ziricote':'Ziricote','Cocobolo':'Cocobolo',
    'Katalox':'Katalox','Pernambuco':'Pernambuco','Sipo':'Sipo','Korina':'Korina','Obeche':'Obeche','Dots':'Punkte','Ring Dots':'Ringpunkte','Nickel':'Nickel','Gold':'Gold',
    'Hybrid (Nickel and Gold)':'Hybrid (nickel and gold)','none':'keiner','Pattern (Wide Fat)':'Pattern (Wide Fat)','Pattern Regular (Standard)':'Pattern Regular',
    'Pattern Thin (Wide Thin)':'Pattern Thin (Wide Thin)','Pattern Vintage':'Pattern Vintage','2-Piece Bridge':'Two-piece stoptail bridge','Straight Stoptail':'Stoptail',
    'Adjustable Stoptail':'Adjustable Stoptail','Tremolo or 2-Piece Bridge':'Tremolo or two-piece bridge','Gen III Tremolo':'Gen III Tremolo','Tune-o-matic':'Tune-o-matic',
    '3-Way Toggle or Blade':'Three-way switch (toggle or blade)','5-Way Rotary':'Five-way rotary switch','5-Way Bladeswitch':'Five-way blade switch',
    '3-Way Toggle with Tap':'Three-way switch with coil split','Custom Color':'Sonderfarbe','Special Run':'Special run','Natural':'Natur','Black':'Schwarz'};
  var PALISANDER_RIO = ['B','Z'];
  var eigene = {};     // feld+code -> wert (bestätigte Rückmeldungen)
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){
    s = String(s || '').toUpperCase().replace(/^MODCAT[:\s]*/,'').replace(/\s+/g,'').replace(/[-^]/g,'_').replace(/[^A-Z0-9_]/g,'');
    if (s.length < 20 && s.length >= 11) s = s.slice(0, 11) + '_'.repeat(20 - s.length) + s.slice(11);
    return s;
  }
  function istModcat(roh){ var roh2 = String(roh || '').toUpperCase().replace(/^MODCAT[:\s]*/,'').replace(/[^A-Z0-9_\-^]/g,''); if (roh2.length < 15) return false; var s = normal(roh); return /^[A-Z0-9]{2}[A-Z0-9_]{18}$/.test(s) && /[A-Z]/.test(s.slice(2)); }
  function wert(feld, code){
    if (eigene[feld + code] != null) return {w:eigene[feld + code], q:'k'};
    var t = CODES[feld] || {};
    if (t[code] != null) return {w:t[code], q:'c'};
    return null;
  }
  function deuten(roh){
    var s = normal(roh);
    return FELDER.map(function(f){
      var code = s.slice(f[1], f[2]); if (f[0] === 'color') code = code.replace(/_/g,'');
      var leer = !code || /^_+$/.test(code);
      var w = leer && f[0] !== 'middlepu' && f[0] !== 'topSpec' && f[0] !== 'topGrade' ? null : wert(f[0], leer ? '_' : code);
      return {feld:f[0], name:f[3], code:code || '_', wert:w ? (DE[w.w] || w.w) : null, quelle:w ? w.q : null, leer:leer};
    });
  }
  function ergebnis(roh){
    var s = normal(roh); if (!s) return '';
    if (!istModcat(roh)) return '<p class="meldung">“'+esc(String(roh).trim())+'” doesn’t look like a MODCAT.</p><div class="merk">A MODCAT has around 20 characters, for example SCM2FTHFIBS_VS_N7-77. It is on the sticker on the case, on the box, on the hang tag or in the control cavity.</div>';
    var d = deuten(roh), gefunden = d.filter(function(x){ return x.wert; }).length, offen = d.filter(function(x){ return !x.wert && !x.leer; });
    var modell = d[0].wert;
    var rio = PALISANDER_RIO.indexOf(s.charAt(6)) >= 0 || PALISANDER_RIO.indexOf(s.charAt(8)) >= 0;
    var html = '<p class="sonder-titel">Features according to MODCAT</p>'
      + '<article class="deutung"><h3>'+esc(modell ? 'PRS '+modell : 'PRS, model code '+d[0].code)+'</h3>'
      + '<p class="format">MODCAT <span class="mono">'+esc(s)+'</span></p>'
      + '<div class="anatomie mc-anatomie" aria-hidden="true">'+d.map(function(x){ return '<div class="seg"><span class="zeichen">'+esc(x.feld==='color' ? s.slice(11,15) : x.code)+'</span><span class="was">'+esc(x.name)+'</span></div>'; }).join('')+'</div>'
      + '<dl class="daten">'+d.map(function(x){ return '<div><dt>'+esc(x.name)+'</dt><dd>'+(x.wert ? esc(x.wert)+(x.quelle==='k' ? ' <span class="notiz">(report)</span>' : '') : (x.leer ? 'not documented' : '<span class="notiz">Code '+esc(x.code)+' still unknown</span>'))+'</dd></div>'; }).join('')+'</dl>'
      + (rio ? '<div class="merk"><b>Brazilian rosewood.</b> According to the MODCAT, the neck or fretboard is Brazilian rosewood (Dalbergia nigra). The wood is listed in CITES Appendix I; strict documentation requirements apply to sale and export. The accompanying papers should belong to the instrument.</div>' : '')
      + '<p class="notiz">'+gefunden+' of 16 fields recognised. The code tables come from the PRS community and aren’t official PRS data. Some new models are still missing.</p>'
      + (offen.length ? lernen(s, offen) : '')
      + '</article>';
    return html;
  }
  function lernen(s, offen){
    return '<div class="mm-pruef" data-lager="modcat" data-modcat="'+esc(s)+'">'
      + '<details class="mm-rueck"><summary>Add a code</summary><div class="mm-felder">'
      + '<label>Field <select class="mc-feld">'+offen.map(function(x){ return '<option value="'+x.feld+'|'+esc(x.code)+'">'+esc(x.name)+' ('+esc(x.code)+')</option>'; }).join('')+'</select></label>'
      + '<label>Meaning <input class="mc-wert" maxlength="60" placeholder="e.g. CE 24"></label></div>'
      + '<button type="button" class="pill mm-senden">Send suggestion</button><p class="mm-status notiz" aria-live="polite"></p></details></div>';
  }

  /* ---------- Rückmeldungen ---------- */
  var db = null, istInhaber = false, lauscher = null;
  function verbinden(_db, _user, aufAenderung){
    db = _db; if (!db) return;
    db.collection('modcatCodes').onSnapshot(function(snap){ eigene = {}; snap.docs.forEach(function(d){ var r = d.data(); if (r && r.feld && r.code) eigene[r.feld + r.code] = r.wert; }); if (aufAenderung) aufAenderung(); }, function(){});
    if (_user) _user.isOwner().then(function(o){ istInhaber = !!o; if (o && aufAenderung) aufAenderung('inhaber'); });
  }
  async function senden(box){
    var stat = box.querySelector('.mm-status'), sel = box.querySelector('.mc-feld').value.split('|'), w = box.querySelector('.mc-wert').value.trim();
    if (w.length < 2){ stat.textContent = 'Please enter a meaning.'; return; }
    if (!db){ stat.textContent = 'Suggestions aren’t possible in this view.'; return; }
    try { await db.collection('modcatMeldungen').add({feld:sel[0], code:sel[1], wert:w, modcat:box.dataset.modcat, zeit:Date.now()});
      stat.textContent = 'Thank you. The suggestion will be checked.'; box.querySelector('.mm-senden').disabled = true;
    } catch(e){ stat.textContent = 'Sending isn’t enabled for your account here.'; }
  }
  function nachRender(el){ Array.prototype.forEach.call(el.querySelectorAll('.mm-pruef[data-lager="modcat"] .mm-senden'), function(b){ b.addEventListener('click', function(){ senden(b.closest('.mm-pruef')); }); }); }
  function pruefliste(ziel){
    if (!db || !istInhaber || !ziel) return;
    if (lauscher) lauscher();
    var namen = {}; FELDER.forEach(function(f){ namen[f[0]] = f[3]; });
    lauscher = db.collection('modcatMeldungen').orderBy('zeit','desc').limit(50).onSnapshot(function(snap){
      if (snap.empty){ ziel.innerHTML = '<p class="notiz">Keine offenen MODCAT-Vorschläge.</p>'; return; }
      ziel.innerHTML = snap.docs.map(function(d){ var r = d.data();
        return '<div class="mm-zeile" data-id="'+esc(d.id)+'"><span>'+esc(namen[r.feld] || r.feld)+' <span class="mono">'+esc(r.code)+'</span></span><span>'+esc(r.wert)+'</span><span class="notiz mono">'+esc(r.modcat)+'</span>'
          + '<button type="button" class="kand mm-ok">Übernehmen</button><button type="button" class="kand mm-weg">Verwerfen</button></div>'; }).join('');
      Array.prototype.forEach.call(ziel.querySelectorAll('.mm-zeile'), function(z){
        var ref = db.collection('modcatMeldungen').doc(z.dataset.id);
        z.querySelector('.mm-ok').addEventListener('click', async function(){ var d = (await ref.get()).data(); if (!d) return;
          await db.collection('modcatCodes').doc(d.feld + '_' + d.code).set({feld:d.feld, code:d.code, wert:d.wert, zeit:Date.now()}); await ref.delete(); });
        z.querySelector('.mm-weg').addEventListener('click', function(){ ref.delete(); });
      });
    }, function(){ ziel.innerHTML = '<p class="notiz">Vorschläge konnten nicht geladen werden.</p>'; });
  }
  var anzahl = 0; Object.keys(CODES).forEach(function(k){ anzahl += Object.keys(CODES[k]).length; });
  return {ergebnis:ergebnis, istModcat:istModcat, normal:normal, codes:anzahl, modelle:Object.keys(CODES.model).length,
    nachRender:nachRender, verbinden:verbinden, pruefliste:pruefliste};
})();

var BF_MUSICMAN = (function(){
  'use strict';
  var HEUTE = new Date().getFullYear();
  var EBMM_DB = 'https://www.music-man.com/serial-number-database';
  var PRE_EB = 'http://www.musicmanbass.global/serials-pre-eb-sting-ray/';
  var MONATE = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var STATUS = {
    belegt: {punkte:'●●●', text:'Production date documented', erkl:'This exact number is documented with its production date.'},
    wahrscheinlich: {punkte:'●●○', text:'Estimate from comparison data', erkl:'Estimated from documented neighbouring numbers that are close together.'},
    unbestaetigt: {punkte:'●○○', text:'Uncertain estimate from comparison data', erkl:'Few or widely scattered comparison data. The Music Man database gives certainty.'}
  };

  /* ===== Vergleichsdaten: Seriennummer:Jahr =====
     Quellen: musicmanbass.global (Pre-EB und EB StingRay 4, Fertigungsdaten
     überwiegend aus der Ernie-Ball-Datenbank), Ernie-Ball-Forum (Auskünfte
     des Kundendiensts). Bewusst ausgewählte Stichprobe, keine Vollerfassung.
     Neue bestätigte Rückmeldungen kommen live aus der Sammlung mmReferenz. */
  var DATEN = [
    // Pre-EB StingRay (B + 6 Ziffern, Halsplatte bzw. ab Ende 1978 Brücke), 1976–1979
    '@b6 B001000:1976 B001013:1976 B001099:1976 B001366:1976 B001608:1976 B001846:1976 B002003:1976 B002079:1977 B002186:1977 B002253:1977',
    'B002330:1977 B002428:1977 B002556:1977 B002689:1977 B002799:1977 B002949:1977 B003048:1977 B003231:1977 B003483:1977 B003616:1977',
    'B003895:1977 B004023:1977 B004247:1977 B004446:1977 B004806:1977 B005016:1977 B005300:1977 B005568:1977 B005802:1977 B006080:1977',
    'B006334:1977 B006632:1978 B006936:1978 B007236:1978 B007540:1978 B007897:1978 B008068:1978 B008260:1978 B008833:1978 B009219:1978',
    'B009751:1978 B010250:1978 B010763:1979 B011003:1979 B011478:1978 B011612:1979 B012021:1979 B012760:1979 B013093:1979 B013657:1979',
    'B014197:1979 B014574:1979',
    // frühe Ernie-Ball-StingRay mit B-Nummern alter Bauart, 1984–1989
    'B022437:1984 B022355:1985 B022835:1985 B022981:1985 B023153:1985 B023355:1985 B023716:1985 B023789:1986',
    'B027003:1988 B027054:1988 B027211:1988 B027302:1988 B027472:1988 B027600:1988 B027806:1988 B027867:1989 B027914:1989 B027590:1989',
    // StingRay 4, fünfstellig ohne Präfix, 1986–1996
    '@sr4 25015:1986 25089:1987 25136:1987 25214:1987 25389:1987 25509:1987 25766:1987 25993:1987 26334:1987 26594:1987 26060:1988 26901:1988',
    '28020:1989 28305:1989 28741:1989 29108:1989 29485:1989 29948:1990 30108:1990 30345:1990 31021:1990 31310:1990 31940:1990',
    '32347:1991 32665:1991 33125:1991 33579:1991 34009:1992 34500:1992 35059:1992 35761:1992 36169:1992 36614:1993 37079:1993 37805:1993',
    '38798:1993 39323:1994 39672:1994 40270:1994 40782:1994 41764:1994 42619:1994 43373:1994 44131:1995 44724:1995 45177:1995 46028:1995',
    '46854:1995 47475:1995 48193:1996 48927:1996 49184:1996',
    // B + 5 Ziffern (1996), D + 5 Ziffern (1997–1998)
    '@b5 B03032:1996 B03407:1996 B03796:1996 B04108:1996 B04876:1996 B04503:1997',
    '@d D05141:1997 D05500:1997 D06134:1997 D06801:1997 D07380:1997 D08114:1997 D08338:1997 D08525:1998 D08809:1998',
    // E + 5 Ziffern, StingRay 1998–2010
    '@e E00137:1998 E01222:1998 E02251:1998 E03058:1998 E04405:1998 E05701:1998 E06610:1999 E07456:1999 E08340:1999 E09290:1999',
    'E10471:1999 E11130:1999 E11650:2000 E12326:2000 E13337:2000 E14063:2000 E15243:2000 E16153:2000 E17025:2000 E18013:2000',
    'E19275:2000 E20395:2001 E21255:2001 E22297:2001 E23105:2001 E24250:2001 E25691:2001 E26362:2001 E27789:2002 E28833:2002',
    'E30062:2002 E31152:2002 E32224:2002 E33049:2002 E34000:2002 E34915:2003 E36034:2003 E36990:2003 E38127:2003 E38920:2004',
    'E39682:2004 E40527:2004 E41071:2004 E43059:2004 E44097:2004 E44851:2005 E45540:2005 E46102:2005 E47263:2005 E48428:2005',
    'E49646:2005 E50509:2006 E51874:2006 E52743:2006 E53796:2006 E54715:2006 E56785:2006 E57785:2007 E58479:2007 E59800:2007',
    'E60966:2007 E62449:2007 E63633:2007 E64988:2008 E65857:2008 E67100:2008 E68388:2008 E69193:2008 E71332:2009 E72247:2009',
    'E73693:2009 E74573:2009 E74830:2010',
    // Gitarren
    '@g G10312:2000 G61797:2012 G63307:2012', '@g8 85837:1995', '@f F76072:2017'
  ];

  /* ===== Bekannte Nummernkreise (Struktur) ===== */
  var KREISE = [
    {id:'b6', re:/^B\d{6}$/, name:'StingRay bass with B number', bereich:'1976–1989', text:'Until 1979 pre-Ernie Ball (Leo Fender/CLF), from 1984 early Ernie Ball basses with old-style bridges.', db:'teils'},
    {id:'sr4', re:/^[234]\d{4}$/, name:'StingRay 4 (five digits)', bereich:'1986–1996', text:'Five-digit numbers on the bridge, roughly consecutive.', db:'ja'},
    {id:'sr5', re:/^5\d{4}$/, name:'StingRay 5', bereich:'from 1987', text:'From 1987 the 5xxxx numbers were assigned to five-string StingRays. Comparison data are still missing.', db:'ja'},
    {id:'gjj', re:/^8[5-9]\d{3}$/, name:'Guitar, Format YYNNN', bereich:'1985–1989', text:'The first two digits give the year. Note: the same numbers also occur on EVH and Axis neck plates from 1990–1997.', db:'selten', jahrAusNummer:true},
    {id:'g8', re:/^8\d{4}$/, name:'Guitar, neck plate 8xxxx', bereich:'1990–1997', text:'Only roughly consecutive, mostly EVH and Axis.', db:'ja', tabelle89:true},
    {id:'g9', re:/^9\d{4}$/, name:'Guitar, neck plate 9xxxx', bereich:'1990–1997', text:'Only roughly consecutive, mainly Steve Morse, Albert Lee, Luke and Silhouette, partly also EVH and Axis.', db:'ja', tabelle89:true},
    {id:'a', re:/^A[89]\d{4}$/, name:'Guitar with A number', bereich:'1997', text:'Short-lived series A8xxxx and A9xxxx.', db:'ja', fest:[1997,1997]},
    {id:'b5', re:/^B\d{5}$/, name:'StingRay 4 with B + 5 digits', bereich:'1996–1997', text:'Short transitional series.', db:'ja'},
    {id:'d', re:/^D\d{5}$/, name:'StingRay 4 (D) or guitar from the Ball Family Reserve series', bereich:'Bass 1997–1998, guitar from 2021', text:'The D prefix was issued twice. Bass or guitar decides.', db:'ja'},
    {id:'e', re:/^E\d{5}$/, name:'StingRay-Bass (E)', bereich:'1998–2010', text:'Largely consecutive; individual neck plates were fitted years later.', db:'ja'},
    {id:'g', re:/^G\d{5}$/, name:'Guitar (G)', bereich:'Dec. 1997–2021', text:'Neck plates were made in large quantities in advance and taken from stock during building. The numbers are therefore not reliably consecutive.', db:'ja', fest:[1997,2021], streut:true},
    {id:'h', re:/^H\d{5}$/, name:'Guitar (H)', bereich:'from 2021', text:'Standard prefix of current production.', db:'ja', fest:[2021,HEUTE]},
    {id:'m', re:/^M\d{5,6}$/, name:'Majesty', bereich:'from Oct. 2016', text:'Screen-printed under the California logo on the back of the headstock.', db:'ja', fest:[2016,HEUTE]},
    {id:'s', re:/^S\d{5}$/, name:'Artist-Model (S)', bereich:'from 2021', text:'For example Kaizen, Jason Richardson, Stephen Edgerton.', db:'ja', fest:[2021,HEUTE]},
    {id:'l', re:/^L\d{5}$/, name:'Left-handed', bereich:'from 1996', text:'Separate series for left-handed instruments.', db:'ja'},
    {id:'f', re:/^F\d{5}$/, name:'Sterling bass, Bongo or JP7', bereich:'from approx. 1993', text:'F numbers are used on basses of the Sterling and Bongo families and on seven-string Petrucci guitars.', db:'ja'},
    {id:'x', re:/^X\d{5}$/, name:'SUB (USA)', bereich:'2003–2007', text:'Sticker on the back of the headstock.', db:'ja', fest:[2003,2007]},
    {id:'sterling', re:/^S[A-Z]\d{4,6}$/, name:'Sterling by Music Man', bereich:'Asia-Fertigung', text:'These instruments aren’t recorded in the Music Man database.', db:'nein'}
  ];
  var TAB89 = {'80':[1991,1992],'81':[1992,1992],'82':[1992,1993],'83':[1993,1993],'84':[1993,1994],'86':[1994,1995],'87':[1995,1997],'88':[1995,1997],
               '90':[1990,1990],'91':[1990,1991],'92':[1991,1991],'93':[1992,1993],'94':[1993,1994],'95':[1994,1994],'96':[1994,1995],'97':[1996,1996],'98':[1996,1996]};

  /* ===== Vergleichsdaten einlesen ===== */
  function zerlege(s){ var m = String(s).match(/^([A-Z]*)(\d+)$/); return m ? {p:m[1], n:+m[2], l:m[2].length} : null; }
  function kreisVon(roh){ for (var i = 0; i < KREISE.length; i++) if (KREISE[i].re.test(roh)) return KREISE[i].id; return null; }
  var PUNKTE = {};      // Nummernkreis -> [{n, jahr, roh, quelle}]
  function punkt(kreis, roh, jahr, quelle){ var z = zerlege(roh); if (!z || !kreis) return; (PUNKTE[kreis] = PUNKTE[kreis] || []).push({n:z.n, jahr:jahr, roh:roh, quelle:quelle}); }
  var aktKreis = null;   // Zeilen ohne @-Kennung gehören zum zuletzt genannten Nummernkreis
  DATEN.forEach(function(zeile){ zeile.split(' ').forEach(function(x){
    if (x.charAt(0) === '@'){ aktKreis = x.slice(1); return; }
    var a = x.split(':'); if (a.length === 2) punkt(aktKreis, a[0], +a[1], 'sammlung'); }); });
  var zahlEigene = 0;
  function eigeneSetzen(liste){ // bestätigte Rückmeldungen aus der Datenbank
    Object.keys(PUNKTE).forEach(function(k){ PUNKTE[k] = PUNKTE[k].filter(function(p){ return p.quelle !== 'kunde'; }); });
    liste.forEach(function(r){ if (r && r.nummer && r.jahr) punkt(r.kreis || kreisVon(String(r.nummer)), String(r.nummer), +r.jahr, 'kunde'); });
    zahlEigene = liste.length;
  }

  /* ===== Schätzung aus Nachbarnummern ===== */
  function median(a){ var s = a.slice().sort(function(x,y){ return x-y; }), m = Math.floor(s.length/2); return s.length % 2 ? s[m] : Math.round((s[m-1]+s[m])/2); }
  function schaetze(kreis, z){
    var pts = (PUNKTE[kreis] || []).slice().sort(function(a,b){ return a.n - b.n; });
    if (!pts.length) return null;
    var genau = pts.filter(function(p){ return p.n === z.n; });
    if (genau.length) return {art:'genau', jahr:genau[0].jahr, von:genau[0].jahr, bis:genau[0].jahr, nachbarn:genau, anzahl:genau.length};
    var i = 0; while (i < pts.length && pts[i].n < z.n) i++;
    var L = pts[i-1], U = pts[i];
    var fenster = pts.slice(Math.max(0, i-3), Math.min(pts.length, i+3));
    var jahre = fenster.map(function(p){ return p.jahr; }).sort(function(a,b){ return a-b; });
    var abst = []; for (var k = 1; k < pts.length; k++) abst.push(pts[k].n - pts[k-1].n);
    var typisch = abst.length ? median(abst) : 0;
    if (L && U){
      var von = Math.min(L.jahr, U.jahr), bis = Math.max(L.jahr, U.jahr);
      var q1 = jahre[Math.floor((jahre.length-1)/4)], q3 = jahre[Math.ceil((jahre.length-1)*3/4)];
      von = Math.min(von, q1); bis = Math.max(bis, q3);
      var luecke = typisch && (U.n - L.n) > typisch * 8;
      var best = Math.round(L.jahr + (U.jahr - L.jahr) * (z.n - L.n) / (U.n - L.n));
      if (!luecke) best = Math.min(bis, Math.max(von, median(jahre)));
      return {art:'zwischen', jahr:best, von:von, bis:bis, nachbarn:[L, U], anzahl:fenster.length, luecke:luecke};
    }
    if (L){ var weit = typisch && (z.n - L.n) > typisch * 10;
      return {art:'danach', jahr:L.jahr, von:L.jahr, bis:null, nachbarn:[L], anzahl:1, weit:weit}; }
    var weit2 = typisch && (U.n - z.n) > typisch * 10;
    return {art:'davor', jahr:U.jahr, von:null, bis:U.jahr, nachbarn:[U], anzahl:1, weit:weit2};
  }

  /* ===== Darstellung ===== */
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function normal(s){ return String(s||'').toUpperCase().replace(/[\s\-\.\/#]/g,''); }
  function spanne(e){ if (e.von == null) return 'to '+e.bis; if (e.bis == null) return 'from '+e.von; return e.von === e.bis ? String(e.von) : e.von+' to '+e.bis; }
  function sicher(st){ var x = STATUS[st]; return '<p class="sicherheit"><span class="punkte" aria-hidden="true">'+x.punkte+'</span><span><b>'+x.text+'.</b> '+x.erkl+'</span></p>'; }

  function karte(kreis, z, s){
    var e = schaetze(kreis.id, z), seg, titel, reihen = [], notiz = [], st = 'unbestaetigt';
    seg = z.p ? [[z.p,'Prefix'],[s.slice(z.p.length),'Serial number']] : [[s,'Serial number']];
    if (kreis.jahrAusNummer){ var jj = 1900 + +s.slice(0,2); reihen.push(['Year according to number format', jj]); seg = [[s.slice(0,2),'Year'],[s.slice(2),'Serial number']]; }
    if (e && e.art !== 'genau' && (PUNKTE[kreis.id] || []).length < 3) e = null;   // zu wenig Vergleichsdaten
    if (e && e.art === 'genau'){ st = 'belegt'; titel = 'Music Man '+kreis.name+', '+e.jahr; reihen.unshift(['Fertigungsjahr', e.jahr]); }
    else if (e && !e.weit){
      var duenn = kreis.streut || e.luecke || (PUNKTE[kreis.id] || []).length < 6;
      if (duenn && e.art === 'zwischen'){ var nb2 = e.nachbarn; e.jahr = Math.round(nb2[0].jahr + (nb2[1].jahr - nb2[0].jahr) * (z.n - nb2[0].n) / (nb2[1].n - nb2[0].n)); }
      st = (!duenn && e.art === 'zwischen' && !e.luecke && e.bis - e.von <= 2) ? 'wahrscheinlich' : 'unbestaetigt';
      titel = 'Music Man '+kreis.name+', '+(duenn ? spanne(e) : 'in about '+(e.art === 'zwischen' ? e.jahr : spanne(e)));
      if (duenn && !e.luecke) notiz.push(kreis.streut ? 'Because these numbers weren’t issued consecutively, only a rough range is possible.' : 'There are only a few comparison data for this number range so far.');
      reihen.unshift(['Estimate', e.art === 'zwischen' ? e.jahr : spanne(e)], ['Spanne', spanne(e)]);
      if (e.luecke) notiz.push('There is a gap in the comparison data between the two nearest known numbers, so the range is wide.');
      if (e.art !== 'zwischen') notiz.push('The number lies '+(e.art === 'danach' ? 'hinter' : 'vor')+' allen bekannten comparison numbers dieser series.');
    } else if (kreis.tabelle89 && TAB89[s.slice(0,2)]){
      var t = TAB89[s.slice(0,2)]; e = {von:t[0], bis:t[1]};
      titel = 'Music Man '+kreis.name+', '+spanne(e); reihen.unshift(['Period', spanne(e)]);
      notiz.push('Rough classification by the first two digits, compiled by forum moderators from observations.');
    } else if (kreis.fest){
      e = {von:kreis.fest[0], bis:kreis.fest[1]};
      titel = 'Music Man '+kreis.name+', '+spanne(e); reihen.unshift(['Period of the series', spanne(e)]);
    } else {
      titel = 'Music Man '+kreis.name; reihen.unshift(['Period of the series', kreis.bereich]);
      notiz.push('There are no comparison data for this number range yet.');
    }
    reihen.push(['Series', kreis.name]);
    if (e && e.anzahl) reihen.push(['Comparison instruments', e.anzahl]);
    var nb = e && e.nachbarn ? '<p class="notiz">Nearest known numbers: '+e.nachbarn.map(function(p){ return '<span class="mono">'+esc(p.roh)+'</span> '+p.jahr+(p.quelle==='kunde'?' (report)':''); }).join(', ')+'.</p>' : '';
    return '<article class="deutung"><h3>'+esc(titel)+'</h3><p class="format">'+esc(kreis.text)+'</p>'
      + '<div class="anatomie" aria-hidden="true">'+seg.map(function(g){ return '<div class="seg"><span class="zeichen">'+esc(g[0])+'</span><span class="was">'+esc(g[1])+'</span></div>'; }).join('')+'</div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + nb + notiz.map(function(n){ return '<p class="notiz">'+esc(n)+'</p>'; }).join('')
      + sicher(st)
      + pruefen(kreis, s, e)
      + '</article>';
  }

  function pruefen(kreis, s, e){
    if (kreis.db === 'nein') return '<div class="mm-pruef"><p>Sterling by Music Man instruments aren’t recorded in the Music Man database.</p></div>';
    var preEB = /^B0(0|1)\d{4}$/.test(s);
    return '<div class="mm-pruef" data-kreis="'+kreis.id+'" data-nummer="'+esc(s)+'" data-schaetzung="'+esc(e && e.jahr || '')+'">'
      + '<p><b>Check the exact date:</b> '+(preEB ? 'Ernie Ball keeps no records for instruments before 1984. Comparison lists are available at <a href="'+PRE_EB+'" target="_blank" rel="noopener">musicmanbass.global</a>.'
        : 'The Music Man database gives the exact production date for most instruments from 1987. <a href="'+EBMM_DB+'" target="_blank" rel="noopener">Check the number at Music Man</a>')+'</p>'
      + '<details class="mm-rueck"><summary>Report the result</summary>'
      + '<p class="notiz">Enter what the Music Man database (or a date in the neck pocket) shows. Every confirmed report makes the estimate for the next number more accurate.</p>'
      + '<div class="mm-felder"><label>month <select class="mm-monat"><option value="">unknown</option>'+MONATE.map(function(m,i){ return '<option value="'+(i+1)+'">'+m+'</option>'; }).join('')+'</select></label>'
      + '<label>Year <input class="mm-jahr" inputmode="numeric" maxlength="4" placeholder="'+(e && e.jahr || '1995')+'"></label>'
      + '<label>Source <select class="mm-quelle"><option value="ebmm">Music Man database</option><option value="hals">Date in the neck pocket</option><option value="beleg">Receipt or dealer</option></select></label></div>'
      + '<button type="button" class="pill mm-senden">Send report</button><p class="mm-status notiz" aria-live="polite"></p></details></div>';
  }

  function ergebnis(roh){
    var s = normal(roh); if (!s) return '';
    var z = zerlege(s), passend = KREISE.filter(function(k){ return k.re.test(s); });
    if (!z || !passend.length){
      return '<p class="meldung">“'+esc(s)+'” doesn’t match any known Music Man number range.</p>'
        + '<div class="merk">Check that the number is complete. On StingRay basses it is usually on the bridge or neck plate, on guitars on the neck plate or the back of the headstock. The most reliable is the <a href="'+EBMM_DB+'" target="_blank" rel="noopener">Music-Man-Datenbank</a>.</div>';
    }
    // 8xxxx: JJNNN-Format und Halsplatten-Tabelle gemeinsam zeigen; sonst ersten Treffer je Reihe
    var karten = passend.map(function(k){ return karte(k, z, s); });
    var e = schaetze(passend[0].id, z); if (e && e.art !== 'genau' && (PUNKTE[passend[0].id] || []).length < 3) e = null;
    var kopf;
    if (passend.length > 1) kopf = '“'+esc(s)+'” matches '+passend.length+' Music-Man-Nummernkreise.';
    else if (e && e.art === 'genau') kopf = 'This instrument was built '+e.jahr+' gefertigt.';
    else if (e && e.art === 'zwischen' && !e.weit && !passend[0].streut && !e.luecke) kopf = 'Estimated: '+e.jahr+(e.von !== e.bis ? ', with a range of '+spanne(e) : '')+'.';
    else if (e && e.art === 'zwischen' && (passend[0].streut || e.luecke)) kopf = 'Roughly narrowed down: '+spanne(e)+'.';
    else kopf = 'Music Man doesn’t assign numbers by year. Here is what can be read.';
    return '<p class="meldung">'+kopf+'</p>' + karten.join('')
      + (zahlEigene ? '<p class="notiz">The estimate includes '+zahlEigene+' confirmed reports.</p>' : '');
  }

  /* ===== Rückmeldungen (gemeinsame Datenbank der Seite) ===== */
  var db = null, istInhaber = false, lauscher = null;
  function verbinden(_db, _user, aufAenderung){
    db = _db; if (!db) return;
    db.collection('mmReferenz').onSnapshot(function(snap){
      eigeneSetzen(snap.docs.map(function(d){ return d.data(); }));
      if (aufAenderung) aufAenderung();
    }, function(){});
    if (_user) _user.isOwner().then(function(o){ istInhaber = !!o; if (o && aufAenderung) aufAenderung('inhaber'); });
  }
  async function senden(box){
    var stat = box.querySelector('.mm-status'), jahr = +box.querySelector('.mm-jahr').value;
    if (!(jahr >= 1976 && jahr <= HEUTE)){ stat.textContent = 'Please enter a year between 1976 and '+HEUTE+' eintragen.'; return; }
    if (!db){ stat.textContent = 'Reports aren’t possible in this view.'; return; }
    try {
      await db.collection('mmMeldungen').add({nummer:box.dataset.nummer, kreis:box.dataset.kreis, jahr:jahr, monat:+box.querySelector('.mm-monat').value || null,
        quelle:box.querySelector('.mm-quelle').value, schaetzung:+box.dataset.schaetzung || null, zeit:Date.now()});
      stat.textContent = 'Thank you. The report will be checked and then included in the estimate.';
      box.querySelector('.mm-senden').disabled = true;
    } catch(e){ stat.textContent = 'Sending isn’t enabled for your account here.'; }
  }
  function nachRender(el){
    Array.prototype.forEach.call(el.querySelectorAll('.mm-senden'), function(b){ b.addEventListener('click', function(){ senden(b.closest('.mm-pruef')); }); });
  }
  // Prüfbereich für den Inhaber: offene Rückmeldungen übernehmen oder verwerfen
  function pruefliste(ziel){
    if (!db || !istInhaber || !ziel) return;
    if (lauscher) lauscher();
    lauscher = db.collection('mmMeldungen').orderBy('zeit','desc').limit(50).onSnapshot(function(snap){
      if (snap.empty){ ziel.innerHTML = '<p class="notiz">Keine offenen Rückmeldungen.</p>'; return; }
      var Q = {ebmm:'Music-Man-Datenbank', hals:'Neck pocket', beleg:'Beleg/dealer'};
      ziel.innerHTML = snap.docs.map(function(d){ var r = d.data();
        return '<div class="mm-zeile" data-id="'+esc(d.id)+'"><span class="mono">'+esc(r.nummer)+'</span><span>'+(r.monat ? MONATE[r.monat-1]+' ' : '')+esc(r.jahr)+'</span><span class="notiz">'+esc(Q[r.quelle]||'')+(r.schaetzung ? ', Schätzung war '+esc(r.schaetzung) : '')+'</span>'
          + '<button type="button" class="kand mm-ok">Übernehmen</button><button type="button" class="kand mm-weg">Verwerfen</button></div>'; }).join('');
      Array.prototype.forEach.call(ziel.querySelectorAll('.mm-zeile'), function(z){
        var id = z.dataset.id, ref = db.collection('mmMeldungen').doc(id);
        z.querySelector('.mm-ok').addEventListener('click', async function(){
          var d = (await ref.get()).data(); if (!d) return;
          await db.collection('mmReferenz').doc(id).set({nummer:d.nummer, kreis:d.kreis || null, jahr:d.jahr, monat:d.monat || null, quelle:d.quelle, zeit:Date.now()});
          await ref.delete();
        });
        z.querySelector('.mm-weg').addEventListener('click', function(){ ref.delete(); });
      });
    }, function(){ ziel.innerHTML = '<p class="notiz">Rückmeldungen konnten nicht geladen werden.</p>'; });
  }

  var TABELLE = '<thead><tr><th>Number</th><th>Instruments</th><th>Period</th><th>Dating</th></tr></thead><tbody>'
    + [['B + 6 digits','StingRay bass, pre-EB and early EB','1976–1989','Comparison data'],
       ['20000–49999','StingRay 4','1986–1996','Comparison data'],
       ['50000–59999','StingRay 5','from 1987','Datenbank'],
       ['85xxx–89xxx','Guitars, Format YYNNN','1985–1989','Year in the number'],
       ['8xxxx, 9xxxx','Guitars-Halsplatten','1990–1997','rough table'],
       ['B + 5, D + 5','StingRay 4','1996–1998','Comparison data'],
       ['E + 5 digits','StingRay basses','1998–2010','Comparison data'],
       ['G + 5 digits','Guitars','1997–2021','not consecutive'],
       ['H, D, S, M','Guitars, BFR, Artist, Majesty','from 2016/2021','Datenbank'],
       ['F, L, X','Sterling/Bongo/JP7, left-handed, SUB','various','Datenbank'],
       ['S + letter','Sterling by Music Man','Asia','not recorded']]
      .map(function(r){ return '<tr><td class="mono">'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td>'+esc(r[3])+'</td></tr>'; }).join('') + '</tbody>';
  var anzahl = 0; Object.keys(PUNKTE).forEach(function(k){ anzahl += PUNKTE[k].length; });

  return {kurz:function(roh){ var s = normal(roh), z = zerlege(s); if (!z) return [];
      return KREISE.filter(function(k){ return k.re.test(s); }).map(function(k){ var e = schaetze(k.id, z);
        if (e && e.art !== 'genau' && (PUNKTE[k.id] || []).length < 3) e = null;
        if (e && e.art === 'genau') return {text:k.name+': '+e.jahr, status:'belegt'};
        if (e && e.art === 'zwischen') return {text:k.name+': '+(e.von === e.bis ? e.von : e.von+'–'+e.bis), status:'unbestaetigt'};
        return {text:k.name+': '+(k.fest ? k.fest[0]+'–'+k.fest[1] : k.bereich), status:'unbestaetigt'}; }); },
    ergebnis:ergebnis, tabelle:TABELLE, formate:KREISE.length, vergleich:anzahl, nachRender:nachRender, verbinden:verbinden, pruefliste:pruefliste,
    schaetze:function(x){ var n = normal(x); return schaetze(kreisVon(n), zerlege(n)); }, istInhaber:function(){ return istInhaber; }};
})();

(function(){
  'use strict';
  var MARKEN = {
    fender: {name:'Fender', mod:BF_FENDER, platzhalter:'US16123456', beispiele:['US16123456','MZ4123456','JD18123456','L23456'],
      zusatz:{label:'Herkunftsaufdruck', leer:'Origin unknown', optionen:'<option value="usa">Made in USA, auch Custom Shop</option><option value="mex">Made in Mexico</option><option value="mij">Made in Japan</option><option value="cij">Crafted in Japan</option><option value="kor">Made in Korea</option><option value="ind">Made in Indonesia</option>'},
      kurz:'USA, Mexico, Japan, Korea and Indonesia since 1950', umfang:BF_FENDER.formate+' formats, from Fender tables'},
    fendercs: {name:'Fender Custom Shop', mod:BF_FENDERCS, platzhalter:'CZ547376', beispiele:['CZ547376','R86094','R8940','CN94561'],
      zusatz:{label:'Where is the number?', leer:'I don’t know', optionen:BF_FENDERCS.optionen},
      kurz:'Corona since 1987, CZ, R, CN and XN without a year table', umfang:BF_FENDERCS.formate+' Nummernkreise, '+BF_FENDERCS.vergleich+' comparison instruments'},
    gibson: {name:'Gibson', mod:BF_GIBSON, platzhalter:'82765432', beispiele:['82765432','020050123','160012345','94012345','A38005','CS10845'],
      zusatz:{label:'How is the number applied?', leer:'Unbekannt', optionen:'<option value="praeg_usa">Impressed into the wood, with “MADE IN USA”</option><option value="praeg_without">Impressed into the wood, without “MADE IN USA”</option><option value="tinte">Stamped on in ink</option><option value="aufkleber">Sticker on the headstock</option><option value="praeg_etikett">Impressed into the wood and also on the label in the f-hole</option><option value="etikett">Only on the label inside</option><option value="fon">Stamped inside the body (factory order number)</option>'},
      kurz:'From the early label numbers from 1903 to the Custom Shop and today', umfang:BF_GIBSON.formate+' formats, from Gibson tables'},
    epiphone: {name:'Epiphone', mod:BF_EPIPHONE, platzhalter:'11051500160', beispiele:['11051500160','SI02060234','R04G0123','T32222'],
      kurz:'Korea, China, Indonesia and Japan since the eighties, usually with factory and month', umfang:BF_EPIPHONE.formate+' formats, from Gibson information'},
    tokai: {name:'Tokai', mod:BF_TOKAI, platzhalter:'0012456', beispiele:['0012456','8912345','1004560','L30369'],
      zusatz:{label:'Bauart', leer:'Construction unknown', optionen:'<option value="gibson">Gibson-Kopie (Love Rock, Reborn, SG, ES)</option><option value="fender">Fender-Kopie (Springy Sound, Goldstar, Silver Star)</option>'},
      kurz:'Japan since 1977, Les Paul and Strat copies', umfang:BF_TOKAI.formate+' formats, from collector sources'},
    martin: {name:'Martin', mod:BF_MARTIN, platzhalter:'1557000', beispiele:['1557000','475000','901500','150000'],
      zusatz:{label:'Series', leer:'Series unknown', optionen:BF_MARTIN.optionen},
      kurz:'Nazareth and Navojoa since 1898, consecutive without gaps', umfang:BF_MARTIN.formate+' series, from Martin tables'},
    gretsch: {name:'Gretsch', mod:BF_GRETSCH, platzhalter:'JT07115922', beispiele:['JT07115922','68409','2-365','998120-345'],
      kurz:'Brooklyn, Booneville and Asia since 1939, often with month', umfang:BF_GRETSCH.formate+' formats, from Gretsch tables'},
    rickenbacker: {name:'Rickenbacker', mod:BF_RICKENBACKER, platzhalter:'CE245', beispiele:['CE245','F21254','1718017','6C8456'],
      kurz:'Los Angeles and Santa Ana since 1954, usually with month', umfang:BF_RICKENBACKER.formate+' Formate'},
    collings: {name:'Collings', mod:BF_COLLINGS, platzhalter:'13581', beispiele:['13581','290181443','I35LC232197','A1500'],
      zusatz:{label:'Model family', leer:'Model family unknown', optionen:BF_COLLINGS.optionen},
      kurz:'Austin, Texas, numbered since 1988, factory tables up to 2019', umfang:BF_COLLINGS.formate+' families, from factory tables'},
    santacruz: {name:'Santa Cruz', mod:BF_SANTACRUZ, platzhalter:'TR-4433', beispiele:['TR-4433','VA-724','FTC-30','300'],
      zusatz:{label:'Model family', leer:'Model family unknown', optionen:BF_SANTACRUZ.optionen},
      kurz:'Santa Cruz, California, each body shape counts separately, table 1990–2012', umfang:BF_SANTACRUZ.formate+' families, from the factory table'},
    larrivee: {name:'Larrivée', mod:BF_LARRIVEE, platzhalter:'03 28463', beispiele:['03 28463','141694','02000'],
      zusatz:{label:'Serial number type', leer:'Serial number type unknown', optionen:'<option value="standard">Stamped or lasered, main series</option><option value="satin">Satin 03 or 02, four digits in ink</option><option value="elektro">Electric guitar or commissioned build</option><option value="frueh">Before 1987</option>'},
      kurz:'Canada and California, official lookup with exact date', umfang:'Reading guide and lookup link'},
    taylor: {name:'Taylor', mod:BF_TAYLOR, platzhalter:'1107064001', beispiel:null, beispiele:['1107064001','20070311301','980311301','5500'],
      kurz:'El Cajon and Tecate since 1975, since 1993 with the day building started', umfang:BF_TAYLOR.formate+' formats, from Taylor tables'},
    ibanez: {name:'Ibanez', mod:BF_IBANEZ, platzhalter:'F0330210', beispiele:['F0330210','F784123','L808472','I7100262'],
      kurz:'Japan, Korea, Indonesia and China since 1975', umfang:BF_IBANEZ.formate+' Formate'},
    guild: {name:'Guild', mod:BF_GUILD, platzhalter:'DA112500', beispiele:['TK123045','85000','AJ1500'],
      zusatz:{label:'Model, if known', leer:'Model unknown', optionen:BF_GUILD.optionen},
      kurz:'USA and Asia since 1960, many models numbered individually', umfang:BF_GUILD.modelle+' model lists, 10 Systeme'},
    prs: {name:'PRS', mod:BF_PRS, platzhalter:'7 31234', beispiele:['7 31234','9 7 1234','CTIE012345','SCM2FTHFIBS_VS_N7-77'], modcat:true,
      kurz:'USA, SE series, acoustics and amplifiers since 1985, plus the MODCAT spec code', umfang:BF_PRS.formate+' formats, MODCAT with '+BF_MODCAT.modelle+' Modellcodes'},
    lowden: {name:'Lowden', mod:BF_LOWDEN, platzhalter:'8934', beispiele:['8934','2650','4065','10050'],
      zusatz:{label:'Label in the soundhole', leer:'Label unknown', optionen:BF_LOWDEN.optionen},
      kurz:'Northern Ireland and Japan since 1974, numbered consecutively', umfang:BF_LOWDEN.formate+' eras'},
    musicman: {name:'Music Man', mod:BF_MUSICMAN, platzhalter:'E31200', beispiele:['E31200','25500','B018000','G40000'],
      kurz:'StingRay, Sterling and guitars since 1976, without a fixed system', umfang:BF_MUSICMAN.vergleich+' comparison instruments'}
  };
  var GEPLANT = ['Squier','Höfner'];
  /* ---------- Verlinkung in den Shop ----------
     Hier trägst du später die echten Adressen ein. {marke} wird durch den Kurznamen
     der Marke ersetzt. Jeder Link trägt utm-Angaben, damit sich in der Auswertung
     zeigt, welche Verkäufe über den Decoder kamen. Leere Adresse = Block erscheint nicht. */
  var SHOP = {
    filterseite: 'https://www.bigfoot-guitars.de/en/instruments/?marke={marke}',
    verkaufen:   'https://www.bigfoot-guitars.de/en/sell-your-instrument/',
    // Abweichende Kurznamen je Marke, sonst gilt der interne Name (z. B. taylor)
    kurznamen:   {musicman:'music-man', santacruz:'santa-cruz', prs:'prs', fendercs:'fender-custom-shop'},
    // Marken ohne eigene Filterseite hier auf false setzen
    ohneFilter:  {}
  };
  function shopLink(url, id, inhalt){
    var sep = url.indexOf('?') >= 0 ? '&' : '?';
    return url.replace('{marke}', encodeURIComponent((SHOP.kurznamen[id] || id))) + sep + 'utm_source=seriennummer-decoder&utm_medium=ergebnis&utm_campaign='+encodeURIComponent(id)+'&utm_content='+inhalt;
  }
  var QUELLE_LINK = {
    fender:['Fender: Gear Genealogy, How to Date Your Guitar','https://www.fender.com/articles/maintenance/gear-genealogy-how-to-date-your-guitar'],
    gibson:['Gibson: Serial Number Search','https://www.gibson.com/pages/serial-number-search'],
    epiphone:['Gibson Help Center: Gibson Serial Numbers, Epiphone section','https://www.gibson.com/pages/serial-number-search'],
    tokai:['Tokai Forum Registry: Dating & ID','https://www.tokaiforum.com/registry/reference/'],
    fendercs:['Fender Support: dating US instruments, plus Bigfoot comparison data','https://support.fender.com/hc/en-us/articles/42521696369947-How-can-I-find-out-when-my-American-made-instrument-was-manufactured'],
    martin:['Martin: Dating Your Martin','https://www.martinguitar.com/support-serial-number-lookup.html'],
    taylor:['Taylor: Decoding a Taylor Guitar\'s Serial #','https://www.taylorguitars.com/support/general/decoding-taylor-guitars-serial'],
    prs:['PRS Support: Year Identification','https://support.prsguitars.com/hc/en-us/articles/4408314427547-Year-Identification'],
    gretsch:['Gretsch: Product Dating','https://www.gretschguitars.com/support/product-dating'],
    larrivee:['Larrivée: Manufacture Date Lookup','https://www.larrivee.com/manufacture-date-lookup'],
    collings:['Collings: FAQ and archived factory tables','https://collingsguitars.com/support/faq/'],
    santacruz:['Santa Cruz: archived factory table, compilation','https://guitarserialnumbers.com/santa-cruz/'],
    ibanez:['Ibanez Wiki: Ibanez serial numbers','https://ibanez.fandom.com/wiki/Ibanez_serial_numbers'],
    guild:['guitarinsite.nl: Guild serial numbers','https://guitarinsite.nl/serienummers-guild_eng/'],
    rickenbacker:['guitarinsite.nl: Rickenbacker serial numbers','https://guitarinsite.nl/serienummers-rick_eng/'],
    musicman:['Ernie Ball Music Man: Serial Number Database','https://www.music-man.com/serial-number-database'],
    lowden:['Lowden: FAQs','https://lowdenguitars.com/faqs']
  };
  function quelleHtml(id){ var q = QUELLE_LINK[id]; return q ? '<p class="notiz quelle-zeile">Source: <a href="'+esc(q[1])+'" target="_blank" rel="noopener">'+esc(q[0])+'</a></p>' : ''; }
  function shopHtml(id){
    var m = MARKEN[id]; if (!m) return '';
    var t = '';
    if (SHOP.filterseite && SHOP.ohneFilter[id] !== false)
      t += '<a class="shop-link" target="_top" href="'+esc(shopLink(SHOP.filterseite, id, 'filterseite'))+'"><span class="shop-titel">Current '+esc(m.name)+' at Bigfoot</span><span class="shop-pfeil" aria-hidden="true">→</span></a>';
    if (SHOP.verkaufen)
      t += '<p class="notiz shop-verkaufen">Want to sell your instrument? <a target="_top" href="'+esc(shopLink(SHOP.verkaufen, id, 'verkaufen'))+'">Trade-in or consignment</a></p>';
    return t ? '<div class="shop-block">'+t+'</div>' : '';
  }

  var BEISPIELE_ALLE = ['82765432','US16123456','CE245','JT07115922','SCM2FTHFIBS_VS_N7-77'];
  var PUNKTE = {belegt:'●●●', wahrscheinlich:'●●○', unbestaetigt:'●○○'}, RANG = {belegt:0, wahrscheinlich:1, unbestaetigt:2};
  var aktiv = null;

  var $ = function(id){ return document.getElementById(id); };
  var feld = $('nummer'), modell = $('modell'), modellZeile = $('modell-zeile'), typSel = $('typ'), typZeile = $('typ-zeile'), typVon = null;
  var box = $('ergebnis'), inhalt = $('ergebnis-inhalt'), fotoInfo = $('foto-info');
  var suche = $('marke-suche'), liste = $('marke-vorschlaege'), weg = $('marke-weg');
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function scrollZu(el){ var r = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; el.scrollIntoView({behavior: r ? 'auto' : 'smooth', block:'start'}); }

  /* ---------- Markenwahl ---------- */
  var zusatzVon = null;
  function beispiele(liste){ $('beispiele').innerHTML = 'Beispiele: ' + liste.map(function(b){ return '<button type="button" data-bsp="'+esc(b)+'">'+esc(b)+'</button>'; }).join(''); }
  function uebersicht(){
    return '<thead><tr><th>Brand</th><th>Coverage</th><th>Scope</th></tr></thead><tbody>' + Object.keys(MARKEN).map(function(id){ var m = MARKEN[id];
      return '<tr><td>'+esc(m.name)+'</td><td>'+esc(m.kurz)+'</td><td>'+esc(m.umfang)+'</td></tr>'; }).join('') + '</tbody>';
  }
  function waehle(id, still){
    aktiv = id && MARKEN[id] ? id : null; var m = aktiv ? MARKEN[aktiv] : null;
    suche.value = m ? m.name : ''; weg.hidden = !m;
    modellZeile.hidden = !(m && m.zusatz);
    $('zusatztext-zeile').hidden = !(m && m.modcat);
    if (m && m.zusatz && zusatzVon !== aktiv){ $('zusatz-label').textContent = m.zusatz.label; modell.innerHTML = '<option value="">'+esc(m.zusatz.leer)+'</option>' + m.zusatz.optionen; zusatzVon = aktiv; }
    if (!(m && m.mod.typfrage)) { typZeile.hidden = true; typSel.value = ''; }
    else if (typVon !== aktiv){ $('typ-label').textContent = m.mod.typfrage.label; typSel.innerHTML = '<option value="">'+esc(m.mod.typfrage.leer)+'</option>' + m.mod.typfrage.optionen; typVon = aktiv; typZeile.hidden = true; }
    feld.placeholder = m ? m.platzhalter : '82765432';
    beispiele(m ? m.beispiele : BEISPIELE_ALLE);
    $('formate-titel').textContent = m ? 'What the decoder recognises for ' + m.name + '' : 'All brands at a glance';
    $('formattabelle').innerHTML = m ? m.mod.tabelle : uebersicht();
    if (!still && feld.value.trim()) zeigen();
  }

  /* ---------- Suchfeld mit Vorschlägen ---------- */
  var markiert = -1;
  function vorschlaege(){
    var q = suche.value.trim().toLowerCase();
    var treffer = Object.keys(MARKEN).filter(function(id){ return !q || MARKEN[id].name.toLowerCase().indexOf(q) >= 0; })
      .sort(function(a,b){ return MARKEN[a].name.localeCompare(MARKEN[b].name, 'de'); });
    var bald = GEPLANT.filter(function(n){ return q && n.toLowerCase().indexOf(q) >= 0; });
    if (!treffer.length && !bald.length){ liste.innerHTML = '<li class="mv-leer">No brand found. Leave the field empty and the decoder searches all brands.</li>'; }
    else liste.innerHTML = treffer.map(function(id, i){ return '<li role="option" id="mv-'+id+'" data-marke="'+id+'" aria-selected="'+(i === markiert)+'">'+esc(MARKEN[id].name)+'</li>'; }).join('')
      + bald.map(function(n){ return '<li class="mv-bald" aria-disabled="true">'+esc(n)+' <span>folgt</span></li>'; }).join('');
    liste.hidden = false; suche.setAttribute('aria-expanded', 'true');
  }
  function schliessen(){ liste.hidden = true; suche.setAttribute('aria-expanded', 'false'); markiert = -1; suche.removeAttribute('aria-activedescendant'); }
  function optionen(){ return Array.prototype.slice.call(liste.querySelectorAll('li[data-marke]')); }
  suche.addEventListener('focus', function(){ if (!aktiv) vorschlaege(); });
  suche.addEventListener('input', function(){ aktiv = null; weg.hidden = !suche.value; markiert = -1; vorschlaege(); });
  suche.addEventListener('keydown', function(e){
    var o = optionen();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if (liste.hidden) vorschlaege(); o = optionen(); if (!o.length) return;
      markiert = (markiert + (e.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length;
      o.forEach(function(li, i){ li.setAttribute('aria-selected', i === markiert ? 'true' : 'false'); });
      suche.setAttribute('aria-activedescendant', o[markiert].id); o[markiert].scrollIntoView({block:'nearest'}); }
    else if (e.key === 'Enter' && !liste.hidden){ var w = o[markiert >= 0 ? markiert : 0]; if (w){ e.preventDefault(); waehle(w.dataset.marke); schliessen(); } }
    else if (e.key === 'Escape'){ schliessen(); }
  });
  liste.addEventListener('mousedown', function(e){ e.preventDefault(); });
  liste.addEventListener('click', function(e){ var li = e.target.closest('li[data-marke]'); if (!li) return; waehle(li.dataset.marke); schliessen(); feld.focus(); });
  suche.addEventListener('blur', function(){
    setTimeout(schliessen, 0);
    if (!aktiv){ var q = suche.value.trim().toLowerCase(); var id = Object.keys(MARKEN).filter(function(k){ return MARKEN[k].name.toLowerCase() === q; })[0];
      if (id) waehle(id, true); else if (!q) waehle(null, true); }
  });
  weg.addEventListener('click', function(){ waehle(null); suche.focus(); });

  $('beispiele').addEventListener('click', function(e){ var b = e.target.closest('[data-bsp]'); if (!b) return; feld.value = b.dataset.bsp; modell.value = ''; typSel.value = ''; fotoInfo.hidden = true; zeigen(); });
  $('marken-raster').innerHTML = Object.keys(MARKEN).map(function(id){ var m = MARKEN[id];
    return '<button type="button" class="marke-karte" data-marke="'+id+'"><span class="mk-name">'+esc(m.name)+'</span><span class="mk-kurz">'+esc(m.kurz)+'</span><span class="mk-umfang">'+esc(m.umfang)+'</span></button>'; }).join('');
  document.querySelectorAll('.marke-karte').forEach(function(k){ k.addEventListener('click', function(){ waehle(k.dataset.marke); scrollZu($('start')); feld.focus({preventScroll:true}); }); });

  /* ---------- Lesarten je Marke (für die Markensuche) ---------- */
  function zeitText(d){ if (d.datum) return d.datum; if (typeof d.anzeige === 'string') return d.anzeige; if (typeof d.jahre === 'string') return d.jahre; if (typeof d.text === 'string' && /^\d{4}((, | oder )\d{4})*$/.test(d.text)) return d.text; if (d.von == null) return 'without a year'; return d.von === d.bis ? String(d.von) : d.von+'–'+d.bis; }
  function lesarten(id, s){
    var M = MARKEN[id].mod;
    try {
      if (id === 'gretsch') BF_GRETSCH.ergebnis(s);           // wertet einen Bindestrich aus
      if (M.kurz) return M.kurz(s);
      if (id === 'ibanez') return BF_IBANEZ.deuten(s).map(function(d){ return {text:d.fabrik+': '+(d.modelljahr ? 'Model year '+d.modelljahr : (d.jahre.join(' or ') || 'without a year')), status:d.status}; });
      if (id === 'prs'){
        var out = BF_PRS.deuten(s).map(function(d){ return {text:(d.serie || d.regel.name)+': '+d.jahre.join(' or '), status:d.status}; });
        if (BF_MODCAT.istModcat(s)) out.unshift({text:'Spec code MODCAT', status:'belegt'});
        return out;
      }
      return M.deuten(s).map(function(d){ return {text:(d.serie || d.regel.name)+': '+zeitText(d), status:d.status}; });
    } catch(e){ return []; }
  }
  function markenFilter(s){
    var treffer = Object.keys(MARKEN).map(function(id){ var l = lesarten(id, s); return {id:id, l:l, rang: l.length ? Math.min.apply(null, l.map(function(x){ return x.status in RANG ? RANG[x.status] : 2; })) : 9}; })
      .filter(function(t){ return t.l.length; })
      .sort(function(a,b){ return a.rang - b.rang || a.l.length - b.l.length || MARKEN[a.id].name.localeCompare(MARKEN[b.id].name, 'de'); });
    return treffer;
  }

  /* ---------- Entschlüsseln ---------- */
  function zeigen(ohneScroll){
    var html, s = feld.value;
    if (!aktiv){
      if (!s.trim()){ box.hidden = true; return; }
      var t = markenFilter(s);
      if (t.length === 1){ markeZeigen(t[0].id, true); box.hidden = false; if (!ohneScroll) scrollZu(box); return; }
      inhalt.innerHTML = t.length
        ? '<p class="meldung">“'+esc(s.trim())+'” matches '+t.length+' brands.</p><p class="mut">Tap your brand to see the full reading. If the brand is on the instrument, it is almost always clear.</p>'
          + '<div class="treffer-liste">' + t.map(function(x){ var b = x.l.slice().sort(function(a,c){ return RANG[a.status] - RANG[c.status]; });
            return '<button type="button" class="marke-treffer" data-marke="'+x.id+'"><span class="mt-name">'+esc(MARKEN[x.id].name)+'</span>'
              + '<span class="mt-lesart"><span class="punkte" aria-hidden="true">'+(PUNKTE[b[0].status] || '')+'</span> '+esc(b[0].text)+'</span>'
              + (b.length > 1 ? '<span class="mt-mehr">and '+(b.length-1)+' more reading'+(b.length > 2 ? 's' : '')+'</span>' : '') + '</button>'; }).join('') + '</div>'
        : '<p class="meldung">“'+esc(s.trim())+'” doesn’t match any of the stored brands.</p><div class="merk">Check that the number is complete and look out for mix-ups such as <b>0 and O</b>. With some brands the number is split, for example around the output jack on a Rickenbacker. Stored are '+Object.keys(MARKEN).length+' brands, more to follow.</div>';
      inhalt.insertAdjacentHTML('beforeend', meldeBlock(null, s, !t.length));
      box.hidden = false; if (!ohneScroll) scrollZu(box); return;
    }
    markeZeigen(aktiv, false);
    box.hidden = false;
    if (!ohneScroll) scrollZu(box);
  }
  // Ergebnis einer Marke rendern; automatisch = ohne feste Markenwahl, weil nur diese Marke passt
  function markeZeigen(id, automatisch){
    var m = MARKEN[id], s = feld.value, html;
    if (m.modcat){
      var nr = s, mc = $('zusatztext').value;
      if (!mc.trim() && BF_MODCAT.istModcat(nr)){ mc = nr; nr = ''; }
      html = (nr.trim() ? m.mod.ergebnis(nr) : '') + (mc.trim() ? BF_MODCAT.ergebnis(mc) : '');
    } else if (m.mod.typfrage && !automatisch){
      var w0 = modell.value || null, tv = typSel.value || (m.mod.typRelevant && m.mod.typRelevant(s, w0));
      typZeile.hidden = !tv;
      html = m.mod.ergebnis(s, w0, tv ? typSel.value || null : null);
    } else { typZeile.hidden = true; html = m.zusatz && !automatisch ? m.mod.ergebnis(s, modell.value) : m.mod.ergebnis(s); }
    inhalt.innerHTML = '<p class="marke-label">'+esc(m.name)+(automatisch ? '' : ' <button type="button" class="marke-zurueck">Check another brand</button>')+'</p>' + (html || '');
    if (m.mod.nachRender) m.mod.nachRender(inhalt);
    if (m.modcat) BF_MODCAT.nachRender(inhalt);
    inhalt.insertAdjacentHTML('beforeend', sonderHtml(id, s) + quelleHtml(id) + shopHtml(id) + meldeBlock(id, s, !(m.modcat && BF_MODCAT.istModcat(s)) && !lesarten(id, s).length));
    if (automatisch){ var k0 = inhalt.querySelector('.meldung'); if (k0){
      k0.insertAdjacentHTML('beforebegin', '<p class="meldung">In our database this number only matches '+esc(m.name)+'.</p>');
      k0.className = 'mut meldung-folge'; k0.innerHTML = 'If it’s a '+esc(m.name)+': '+k0.innerHTML; } }
    var gx = geprueftFall(id, s);
    if (gx){
      var kopf = inhalt.querySelector('.meldung'); if (kopf){ kopf.innerHTML = exaktGeprueft(id, s); kopf.classList.add('meldung-geprueft'); }
      Array.prototype.forEach.call(inhalt.querySelectorAll('.deutung'), function(k){ if (!k.querySelector('.mc-anatomie')) k.remove(); });
      if (kopf) kopf.insertAdjacentHTML('afterend', geprueftKarte(id, s, gx));
      var lern = Array.prototype.filter.call(inhalt.querySelectorAll('.merk'), function(m){ return /Schätzung aus Vergleichsdaten/.test(m.textContent); });
      lern.forEach(function(m){ m.remove(); });
    }
  }
  inhalt.addEventListener('click', function(e){
    var ms = e.target.closest('.mel-senden'); if (ms){ melden(ms.closest('.mel-box')); return; }
    var t = e.target.closest('.marke-treffer'); if (t){ waehle(t.dataset.marke); return; }
    if (e.target.closest('.marke-zurueck')){ waehle(null); zeigen(); return; }
    var k = e.target.closest('.kand'); if (!k) return; modell.value = k.dataset.modell; zeigen();
  });
  $('formular').addEventListener('submit', function(e){ e.preventDefault(); fotoInfo.hidden = true; zeigen(); });
  /* Instrumentenart: neue Nummer oder neue Anbringung setzt sie zurück, Änderung zeigt das Ergebnis sofort neu */
  feld.addEventListener('input', function(){ typSel.value = ''; });
  modell.addEventListener('change', function(){ typSel.value = ''; });
  typSel.addEventListener('change', function(){ if (!box.hidden) zeigen(true); });

  /* ---------- Foto: Claude liest nur ab, entschlüsselt wird mit den Regeln ---------- */
  var PROMPT = 'Du siehst ein Foto von einer Gitarre, einem Bass oder einem Verstärker, meist die Rückseite der Kopfplatte, eine Halsplatte oder ein Innenetikett. '
    + 'Bei Rickenbacker steht die Nummer geteilt um die Klinkenbuchse: zuerst die Zeichen oberhalb, dann die unterhalb lesen und zusammensetzen. '
    + 'Lies die Seriennummer zeichengenau ab und erkenne, wenn möglich, die Marke des Instruments am Logo, an der Kopfplattenform oder am Aufdruck. Marken von Bauteilen wie Mechaniken (etwa Grover, Kluson, Schaller), Tonabnehmern oder Brücken sind nicht die Marke des Instruments; nenne in marke_text nur die Instrumentenmarke oder null. Erfinde nichts. Ist etwas nicht lesbar, setze null. '
    + 'Antworte ausschließlich mit JSON in genau dieser Form: '
    + '{"lesbar": true|false, "seriennummer": "string oder null, ohne Leerzeichen, einen Bindestrich aber mitlesen", "alternativen": ["andere plausible Lesarten der Nummer"], '
    + '"unsicher": "kurzer Hinweis auf unsichere Zeichen auf Englisch, z. B. 3. Zeichen 0 oder O, sonst null", '
    + '"marke": "fender|gibson|epiphone|tokai|martin|taylor|larrivee|collings|santacruz|gretsch|rickenbacker|ibanez|guild|prs|musicman|lowden|andere|unbekannt" (musicman für Ernie Ball Music Man, StingRay und Sterling), "marke_text": "Markenname wie auf dem Foto oder null", '
    + '"modell": "Modellbezeichnung nur wenn auf dem Foto lesbar, sonst null", '
    + '"herkunft": "Herkunftsaufdruck wie Made in Japan, sonst null", "fundort": "kopfplatte|halsplatte|etikett|unbekannt", '
    + '"modcat": "nur bei PRS: der Ausstattungscode MODCAT vom Aufkleber (Koffer, Karton, Hangtag oder Elektronikfach), rund 20 Zeichen aus Buchstaben, Ziffern, Unterstrichen und Bindestrichen, zeichengenau und ohne Leerzeichen, sonst null", '
    + '"nummernart": "nur bei Gibson: praeg_usa (ins Holz geprägt und MADE IN USA darunter), praeg_ohne (ins Holz geprägt, kein MADE IN USA zu sehen), tinte (mit Farbe aufgestempelt, nicht vertieft), aufkleber, praeg_etikett (ins Holz geprägt und dieselbe Nummer zusätzlich auf dem Etikett im F-Loch), etikett (nur auf dem Etikett im Inneren) oder fon (Fabrikationsnummer im Korpus gestempelt, oft mit Buchstabe vorn), sonst null", '
    + '"etikett": "nur bei Lowden die Farbe und Form des Etiketts im Schallloch: blau (hellblau, rechteckig), beige (hellbeige, rechteckig), oval (creme, oval mit grünem Rand), weiss (weiß, großes Rechteck), sonst null"}';
  function verkleinere(datei){
    return new Promise(function(ok, fehler){
      var url = URL.createObjectURL(datei), img = new Image();
      img.onload = function(){
        var max = 1600, f = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){ b ? ok(b) : fehler(new Error('bild')); }, 'image/jpeg', 0.86);
      };
      img.onerror = function(){ URL.revokeObjectURL(url); fehler(new Error('bild')); };
      img.src = url;
    });
  }
  var FEHLER = {
    not_granted:'Photo recognition wasn’t enabled. You can still type in the number.',
    rate_limited:'Too many requests right now. Please try again in a minute.',
    images_unavailable:'Images can’t be analysed in this view. Please type in the number.'
  };
  (async function(){
    var sample = null;
    try { sample = window.claude && await window.claude.use('sample'); } catch(e){ sample = null; }
    if (!sample) return;
    try { var lim = await sample.limits(); if (!lim || !lim.images) return; } catch(e){ return; }
    var knopf = $('foto-knopf'), wahl = $('foto-datei');
    knopf.hidden = false; $('foto-hinweis').hidden = false;
    knopf.addEventListener('click', function(){ wahl.click(); });
    wahl.addEventListener('change', async function(){
      var datei = wahl.files && wahl.files[0]; wahl.value = ''; if (!datei) return;
      var vorschau = URL.createObjectURL(datei);
      fotoInfo.hidden = false; box.hidden = true;
      fotoInfo.innerHTML = '<img class="foto-vorschau" alt="Your photo" src="'+vorschau+'"><div><p class="foto-status">Reading the number …</p><p class="notiz">This usually takes a few seconds.</p></div>';
      knopf.disabled = true; scrollZu(fotoInfo);
      try {
        var bild = await verkleinere(datei);
        var r = await sample.json(PROMPT, {images:[bild], modelTier:'default'});
        var nr = r && r.lesbar && r.seriennummer ? String(r.seriennummer).replace(/\s+/g,'') : '';
        var mcode = r && r.modcat ? String(r.modcat).replace(/\s+/g,'') : '';
        var marke = r && MARKEN[r.marke] ? r.marke : null;
        var zeilen = [];
        zeilen.push(nr ? '<p class="foto-status">Read: <span class="mono">'+esc(nr)+'</span></p>' : '<p class="foto-status">No serial number can be read reliably in the photo.</p>');
        if (mcode) zeilen.push('<p class="notiz">MODCAT: <span class="mono">'+esc(mcode)+'</span></p>');
        var details = [];
        if (r && r.marke_text) details.push('Brand: '+esc(r.marke_text));
        if (r && r.modell) details.push('Model: '+esc(r.modell));
        if (r && r.herkunft) details.push('Aufdruck: '+esc(r.herkunft));
        if (details.length) zeilen.push('<p class="notiz">'+details.join('<br>')+'</p>');
        if (r && r.unsicher) zeilen.push('<p class="notiz"><b>Uncertain:</b> '+esc(r.unsicher)+'</p>');
        // Nur Lesarten anbieten, die sich von der Hauptlesung unterscheiden und zum Nummernsystem passen
        var gesehen = {}; gesehen[nr.toUpperCase()] = true;
        var alts = (r && r.alternativen || []).map(function(a){ return String(a).replace(/\s+/g,''); }).filter(function(a){
          var k = a.toUpperCase(); if (!a || gesehen[k]) return false; gesehen[k] = true;
          return marke ? lesarten(marke, a).length > 0 : markenFilter(a).length > 0; });
        var verworfen = (r && r.alternativen || []).length > 0 && (r.alternativen.length - alts.length) > (r.alternativen.some(function(a){ return String(a).replace(/\s+/g,'').toUpperCase() === nr.toUpperCase(); }) ? 1 : 0);
        if (alts.length) zeilen.push('<p class="notiz">Other possible readings: '+alts.slice(0,3).map(function(a){ return '<button type="button" class="alt" data-alt="'+esc(a)+'">'+esc(a)+'</button>'; }).join(' ')+'</p>');
        if (verworfen) zeilen.push('<p class="notiz">Other readings of the photo don’t fit the numbering system'+(marke ? ' of '+esc(MARKEN[marke].name) : '')+' and aren’t offered.</p>');
        if (r && r.marke === 'andere') zeilen.push('<p class="notiz">There is no decoder for '+esc(r.marke_text || 'this brand')+' yet. Below you can see which stored brands the number would match.</p>');
        zeilen.push('<p class="notiz">Please compare the number read with the instrument before relying on the result.</p>');
        fotoInfo.innerHTML = '<img class="foto-vorschau" alt="Your photo" src="'+vorschau+'"><div>'+zeilen.join('')+'</div>';
        if (mcode && !nr){ waehle('prs', true); feld.value = ''; $('zusatztext').value = mcode; zeigen(true); return; }
        if (nr){
          feld.value = nr;
          waehle(marke, true);
          if (marke === 'prs') $('zusatztext').value = mcode;
          if (marke === 'guild' && r.modell){ var gm = BF_GUILD.findeModell(r.modell); if (gm) modell.value = gm; }
          if (marke === 'lowden' && r.etikett && /^(blau|beige|oval|weiss)$/.test(r.etikett)) modell.value = r.etikett;
          if (marke === 'martin'){ var mr = BF_MARTIN.reiheAusModell((r.modell || '')+' '+(r.marke_text || '')); if (mr) modell.value = mr; }
          if (marke === 'gibson' && /^(praeg_usa|praeg_ohne|tinte|aufkleber|praeg_etikett|etikett|fon)$/.test(r.nummernart || '')) modell.value = r.nummernart;
          zeigen(true);
        }
      } catch(e){
        var code = e && e.code;
        if (code === 'not_granted' || code === 'images_unavailable'){ knopf.hidden = true; $('foto-hinweis').hidden = true; }
        fotoInfo.innerHTML = '<img class="foto-vorschau" alt="Your photo" src="'+vorschau+'"><div><p class="foto-status">The photo couldn’t be analysed.</p><p class="notiz">'+esc(FEHLER[code] || 'Try a sharper photo, taken straight on and without reflections, or type in the number.')+'</p></div>';
      } finally { knopf.disabled = false; }
    });
    fotoInfo.addEventListener('click', function(e){ var a = e.target.closest('.alt'); if (!a) return; feld.value = a.dataset.alt; zeigen(); });
  })();

  /* ---------- Meldungen: ein Formular für alle Marken, eine Prüfliste ---------- */
  var DB = null, SONDER = [];
  var QUELLEN = {hersteller:'Manufacturer information', zertifikat:'Certificate or provenance card', hals:'Date on the neck heel or inside', beleg:'Receipt or original invoice', haendler:'Dealer or forum information', sonst:'Sonstiges'};
  var MONATE = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function norm(s){ return String(s || '').toUpperCase().replace(/[\s\-\.\/#]/g,''); }
  function decoderSagt(id, s){
    if (id){ var M0 = MARKEN[id] && MARKEN[id].mod, l0 = M0 && M0.kurzAlle ? M0.kurzAlle(s) : lesarten(id, s); return l0.slice(0, 4).map(function(x){ return x.text; }).join(' | ') || 'no reading'; }
    var t = markenFilter(s); return t.length ? 'matches: '+t.map(function(x){ return MARKEN[x.id].name; }).join(', ') : 'matches no brand';
  }
  var ORTE = {kopf_hinten:'Back of headstock', kopf_vorn:'Front of headstock', halsplatte:'Neck plate', halsfuss:'Neck heel or neck pocket', etikett:'Label in the soundhole or f-hole', korpus:'Body or control cavity', sonst:'woanders'};
  function meldeBlock(id, s, fehlt){
    var jahrNow = new Date().getFullYear();
    if (fehlt) return '<div class="mel-box mel-fehlt" id="melden" data-art="nummernkreis" data-marke="'+(id || '')+'" data-nummer="'+esc(s.trim())+'"><details class="mm-rueck" open><summary>Number not found? Report a missing number range</summary>'
      + '<p>Perhaps the decoder is missing exactly this scheme. With a few details about the instrument we can research the number range and add it. The year is helpful but not required.</p>'
      + '<p class="notiz">Every report is checked before it goes into the decoder. Please don’t enter any personal data.</p><div class="mm-felder">'
      + (id ? '' : '<label>Brand <select class="mel-marke"><option value="">please choose</option>'+Object.keys(MARKEN).map(function(k){ return '<option value="'+k+'">'+esc(MARKEN[k].name)+'</option>'; }).join('')+'<option value="andere">other brand</option></select></label>'
        + '<label>Other brand <input class="mel-markefrei" maxlength="40" placeholder="e.g. Squier, Yamaha"></label>')
      + '<label>Model <input class="mel-modell" maxlength="60" placeholder="e.g. Les Paul Standard"></label>'
      + '<label>Where is the number? <select class="mel-ort"><option value="">unknown</option>'+Object.keys(ORTE).map(function(k){ return '<option value="'+k+'">'+esc(ORTE[k])+'</option>'; }).join('')+'</select></label>'
      + '<label>Country of manufacture <input class="mel-land" maxlength="30" placeholder="as printed"></label>'
      + '<label>Year, if known <input class="mel-jahr" inputmode="numeric" maxlength="4" placeholder="'+(jahrNow - 30)+'"></label>'
      + '<label>month <select class="mel-monat"><option value="">unknown</option>'+MONATE.map(function(m,i){ return '<option value="'+(i+1)+'">'+m+'</option>'; }).join('')+'</select></label>'
      + '<label>Where does the year come from? <select class="mel-quelle">'+Object.keys(QUELLEN).map(function(k){ return '<option value="'+k+'">'+esc(QUELLEN[k])+'</option>'; }).join('')+'</select></label></div>'
      + '<label class="mel-textlabel">What else is on the instrument? <textarea class="mel-text" rows="3" maxlength="600" placeholder="e.g. other characters next to the number, prints, label, special features"></textarea></label>'
      + '<button type="button" class="pill mel-senden">Report number range</button><p class="mel-status notiz" aria-live="polite"></p></details></div>';
    // Bei lernenden Marken ist das Baujahr der Normalfall, nicht der Fehler: anders beschriften und hervorheben
    var lernend = !!(id && LERNKREISE[id] && lernTeile(LERNKREISE[id], s)) && !exaktGeprueft(id, s);
    return '<div class="mel-box'+(lernend ? ' mel-lernend' : '')+'" id="melden" data-marke="'+(id || '')+'" data-nummer="'+esc(s.trim())+'"><details class="mm-rueck"'+(lernend ? ' open' : '')+'><summary>'+(lernend ? 'Report the year' : 'Something wrong or missing? Report it')+'</summary>'
      + '<p class="notiz">Every report is checked before it goes into the decoder. Please don’t enter any personal data.</p><div class="mm-felder">'
      + (id ? '' : '<label>Brand <select class="mel-marke"><option value="">please choose</option>'+Object.keys(MARKEN).map(function(k){ return '<option value="'+k+'">'+esc(MARKEN[k].name)+'</option>'; }).join('')+'<option value="andere">other brand</option></select></label>')
      + '<label>Actual year <input class="mel-jahr" inputmode="numeric" maxlength="4" placeholder="'+(jahrNow - 30)+'"></label>'
      + '<label>day <input class="mel-tag" inputmode="numeric" maxlength="2" placeholder="–"></label><label>month <select class="mel-monat"><option value="">unknown</option>'+MONATE.map(function(m,i){ return '<option value="'+(i+1)+'">'+m+'</option>'; }).join('')+'</select></label>'
      + '<label>Source <select class="mel-quelle">'+Object.keys(QUELLEN).map(function(k){ return '<option value="'+k+'">'+esc(QUELLEN[k])+'</option>'; }).join('')+'</select></label></div>'
      + '<label class="mel-textlabel">What isn’t right? <textarea class="mel-text" rows="3" maxlength="600" placeholder="e.g. model, label, where the number is"></textarea></label>'
      + '<button type="button" class="pill mel-senden">Send report</button><p class="mel-status notiz" aria-live="polite"></p></details></div>';
  }
  async function melden(box){
    var st = box.querySelector('.mel-status'), jahr = box.querySelector('.mel-jahr').value.trim(), text = box.querySelector('.mel-text').value.trim();
    var mk = box.dataset.marke || (box.querySelector('.mel-marke') ? box.querySelector('.mel-marke').value : '');
    var wert = function(k){ var e = box.querySelector(k); return e ? e.value.trim() : ''; };
    var fehlt = box.dataset.art === 'nummernkreis', frei = wert('.mel-markefrei'), modelltext = wert('.mel-modell'), ort = wert('.mel-ort'), land = wert('.mel-land');
    if (frei && (!mk || mk === 'andere')) mk = 'andere: '+frei;
    if (fehlt){ if (!mk || mk === 'andere'){ st.textContent = 'Please state the brand so we can assign the number range.'; return; } }
    else if (!jahr && text.length < 5){ st.textContent = 'Please enter a year or a short description.'; return; }
    if (jahr && !(+jahr >= 1890 && +jahr <= new Date().getFullYear())){ st.textContent = 'The year doesn’t look plausible.'; return; }
    if (!DB){ st.textContent = 'Reports aren’t possible in this view.'; return; }
    var zusatz = '';
    if (mk && MARKEN[mk] && MARKEN[mk].zusatz && modell.value) zusatz = $('zusatz-label').textContent+': '+modell.options[modell.selectedIndex].text;
    if (mk === 'prs' && $('zusatztext').value.trim()) zusatz = 'MODCAT: '+$('zusatztext').value.trim();
    try {
      await DB.collection('meldungen').add({art:fehlt ? 'nummernkreis' : 'korrektur', marke:mk || 'unbekannt', nummer:box.dataset.nummer, zusatz:zusatz, jahr:jahr ? +jahr : null,
        modell:modelltext, ort:ort, land:land,
        monat:+box.querySelector('.mel-monat').value || null, tag:(function(t){ return t >= 1 && t <= 31 ? t : null; })(+wert('.mel-tag')), quelle:fehlt && !jahr ? null : box.querySelector('.mel-quelle').value, text:text,
        decoder:decoderSagt(box.dataset.marke || null, box.dataset.nummer), status:'offen', zeit:Date.now()});
      st.textContent = fehlt ? 'Thank you. We’ll research the number range and add it once it is documented.' : 'Thank you. The report will be checked.'; box.querySelector('.mel-senden').disabled = true;
    } catch(e){ var c = e && (e.code || e.name) ? ' (Code: '+(e.code || e.name)+')' : ''; st.textContent = (e && (e.code === 'not_granted' || e.code === 'permission_denied' || e.code === 'not_writer') ? 'Sending isn’t enabled for your account here.' : 'Sending didn’t work. Please try again in a moment.')+c; }
  }
  // Übernommene Sonderfälle: gleiche Nummer oder eng benachbarte Nummer derselben Bauart
  // Schätzung aus geprüften Fällen für fortlaufende Nummern ohne Jahr (Fender Custom Shop)
  var LERNKREISE = {fender:/^(CZ|CN|XN|R)(\d{4,6})$/,
    larrivee:function(s){ var z = BF_LARRIVEE.zerlege(s); return z && +z.nummer >= BF_LARRIVEE.boden ? [z.nummer, '', z.nummer] : null; }};
  function lernTeile(re, s){ return typeof re === 'function' ? re(s) : norm(s).match(re); }
  function lernHtml(id, s){
    var re = LERNKREISE[id], m = re && lernTeile(re, s); if (!m) return '';
    var n = +m[2], pts = [];
    SONDER.forEach(function(x){ if (x.marke !== id || !x.jahr || x.stufe === 'hinweis') return;
      if (x.von && x.bis){ var a = lernTeile(re, String(x.von)), b = lernTeile(re, String(x.bis)); if (a && a[1] === m[1]) pts.push({n:+a[2], j:+x.jahr, nr:String(x.von)}); if (b && b[1] === m[1]) pts.push({n:+b[2], j:+x.jahr, nr:String(x.bis)}); return; }
      var k = lernTeile(re, x.nummer); if (k && k[1] === m[1]) pts.push({n:+k[2], j:+x.jahr, nr:x.nummer}); });
    pts = pts
      .filter(Boolean).sort(function(a,b){ return a.n - b.n; });
    var vor = null, nach = null; pts.forEach(function(p){ if (p.n <= n) vor = p; if (p.n >= n && !nach) nach = p; });
    var kopf = '<div class="merk"><b>Estimate from comparison data</b><br>';
    if (!pts.length) return kopf + 'For '+(m[1] ? m[1]+'-Nummern' : 'diese numbers')+' there are no verified cases yet.</div>';
    var txt;
    if (vor && nach && vor !== nach){ var j = Math.round(vor.j + (nach.j - vor.j) * (n - vor.n) / Math.max(1, nach.n - vor.n));
      txt = 'etwa '+j+', between <span class="mono">'+esc(vor.nr)+'</span> ('+vor.j+') and <span class="mono">'+esc(nach.nr)+'</span> ('+nach.j+').'; }
    else { var p = vor || nach; txt = p.n === n ? 'This exact number has been verified: '+p.j+'.' : (vor ? 'not before ' : 'not after ')+p.j+', next verified case <span class="mono">'+esc(p.nr)+'</span>.'; }
    return kopf + txt + ' Grundlage: '+pts.length+' verified'+(pts.length === 1 ? 'r Fall' : ' cases')+'. Numbers aren’t always issued strictly in build order, so this remains an estimate.</div>';
  }
  // Genau diese Nummer ist als geprüfter Fall hinterlegt: dann gilt dessen Jahr
  function gleicheNummer(id, a, b){ var re = LERNKREISE[id];
    if (typeof re === 'function'){ var x = re(a), y = re(b); return !!(x && y && x[2] === y[2]); }
    return norm(a) === norm(b); }
  function nummerWert(id, s){ var re = LERNKREISE[id];
    if (typeof re === 'function'){ var x = re(s); return x ? +x[2] : null; }
    var m = norm(s).match(/^([A-Z]*)(\d+)$/); return m ? {p:m[1], n:+m[2]} : null; }
  function imBlock(id, f, s){
    if (!(f.von && f.bis)) return false;
    var a = nummerWert(id, String(f.von)), b = nummerWert(id, String(f.bis)), x = nummerWert(id, s);
    if (a == null || b == null || x == null) return false;
    if (typeof a === 'number') return x >= a && x <= b;
    return x.p === a.p && x.n >= a.n && x.n <= b.n;
  }
  // Larrivée: geprüfte Fälle gelten nur im passenden Nummernkreis
  function reiheOk(id, f, s){
    if (id !== 'larrivee') return true;
    var r = BF_LARRIVEE.reiheVon(s, aktiv === 'larrivee' ? modell.value : '');
    return !!r && (f.reihe || 'standard') === r;
  }
  function gleicheNummerRoh(id, a, b){
    if (id !== 'larrivee') return gleicheNummer(id, a, b);
    var x = BF_LARRIVEE.zerlege(a), y = BF_LARRIVEE.zerlege(b); return !!(x && y && x.nummer === y.nummer);
  }
  var STUFEN = {verifiziert:'verified by the manufacturer or an original document', plausibel:'checked for plausibility by Bigfoot', hinweis:'Nutzerhinweis'};
  function stufeVon(x){ return x.stufe || 'plausibel'; }
  function geprueftFall(id, s){
    return SONDER.filter(function(f){ return f.marke === id && f.jahr && stufeVon(f) !== 'hinweis' && reiheOk(id, f, s) && (imBlock(id, f, s) || (f.nummer && !f.von && gleicheNummerRoh(id, f.nummer, s))); })[0] || null;
  }
  function datumText(x){ return (x.tag && x.monat ? x.tag+' ' : '')+(x.monat ? MONATE[x.monat-1]+' ' : '')+x.jahr; }
  function exaktGeprueft(id, s){
    var x = geprueftFall(id, s); if (!x) return '';
    var modell = !x.von && x.notiz && x.notiz.length < 20 ? ' '+esc(x.notiz) : '';
    return (stufeVon(x) === 'verifiziert' ? 'Verified: ' : 'Reported case: ')+'Your '+esc(MARKEN[id].name)+modell+' is dated '+(x.tag && x.monat ? 'den ' : '')+esc(datumText(x))+' datiert.';
  }
  // Ersetzt die grobe Herstellerkarte, sobald die Nummer geprüft ist
  function geprueftKarte(id, s, x){
    var nr = String(s).trim(), reihen = [['Date', datumText(x)]];
    if (x.von) reihen.push(['Number block', x.von+' to '+x.bis]);
    if (!x.von && x.notiz && x.notiz.length < 20) reihen.push(['Model', x.notiz]);
    reihen.push(['Source', QUELLEN[x.quelle] || 'Report']);
    return '<article class="deutung deutung-geprueft"><h3>'+esc(MARKEN[id].name+', '+datumText(x))+'</h3>'
      + '<div class="anatomie" aria-hidden="true"><div class="seg"><span class="zeichen">'+esc(nr)+'</span><span class="was">serial number</span></div></div>'
      + '<dl class="daten">'+reihen.map(function(r){ return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'; }).join('')+'</dl>'
      + (x.von ? '<p class="notiz">'+esc(x.notiz || 'For all numbers in this block the manufacturer gives the same date.')+'</p>' : '')
      + (stufeVon(x) === 'verifiziert'
        ? '<p class="sicherheit"><span class="punkte" aria-hidden="true">●●●</span><span><b>Verified.</b> '+(x.von ? 'The number block was looked up with the manufacturer.' : 'Confirmed by manufacturer information or an original document.')+'</span></p>'
        : '<p class="sicherheit"><span class="punkte" aria-hidden="true">●●○</span><span><b>Checked for plausibility by Bigfoot.</b> Reported with the source “'+esc(QUELLEN[x.quelle] || 'Report')+'”, but not confirmed by an original document.</span></p>')+'</article>';
  }
  function exaktGepruefttAlt(id, s){
    var x = geprueftFall(id, s); if (!x) return '';
    if (x.von) return 'Verified: Your '+esc(MARKEN[id].name)+' comes from the number block '+esc(x.von)+' to '+esc(x.bis)+', dated '+(x.tag && x.monat ? 'to '+x.tag+' ' : '')+(x.monat ? MONATE[x.monat-1]+' ' : '')+x.jahr+'.<span class="meldung-quelle">'+esc(x.notiz || 'For all numbers in this block the manufacturer gives the same date.')+' Quelle: '+esc(QUELLEN[x.quelle] || 'Report')+'.</span>';
    return 'Verified: Your '+esc(MARKEN[id].name)+(x.notiz && x.notiz.length < 20 ? ' '+esc(x.notiz) : '')+' was built '+(x.tag && x.monat ? 'on '+x.tag+' ' : '')+(x.monat ? MONATE[x.monat-1]+' ' : '')+x.jahr+'.<span class="meldung-quelle">This number is stored as a verified case, source: '+esc(QUELLEN[x.quelle] || 'Report')+'.</span>';
  }
  function sonderHtml(id, s){
    return lernHtml(id, s) + sonderHtmlBasis(id, s);
  }
  function sonderHtmlBasis(id, s){
    var n = norm(s), m = n.match(/^([A-Z]*)(\d+)$/);
    var treffer = SONDER.filter(function(x){
      if (x.marke !== id) return false; var y = norm(x.nummer); if (y === n) return true;
      var k = y.match(/^([A-Z]*)(\d+)$/); return m && k && k[1] === m[1] && k[2].length === m[2].length && Math.abs(+k[2] - +m[2]) <= 500;
    }).slice(0, 5);
    if (!treffer.length) return '';
    return '<div class="merk"><b>Comparison cases</b><br>' + treffer.map(function(x){
      return '<span class="mono">'+esc(x.nummer)+'</span>: '+esc(x.jahr ? (x.tag && x.monat ? x.tag+' ' : '')+(x.monat ? MONATE[x.monat-1]+' ' : '')+x.jahr : 'no year')+(x.notiz && x.notiz.length < 20 ? ', '+esc(x.notiz) : '')+' ('+esc(STUFEN[stufeVon(x)])+', Source: '+esc(QUELLEN[x.quelle] || x.quelle || 'Report')+')'; }).join('<br>') + '</div>';
  }
  // Prüfliste für den Inhaber
  var meldungen = [];
  var EINSCH = {plausibel:'plausibel', widerspruch:'Widerspruch zum Decoder', unklar:'unklar'};
  var EMPF = {sonderfall:'als special case übernehmen', regel_pruefen:'Regel prüfen', verwerfen:'verwerfen', recherche:'genauer recherchieren'};
  function prueflisteZeigen(){
    var offen = meldungen.filter(function(d){ var r = d.data(); return r.status === 'offen' || r.status === 'geprueft'; });
    $('mel-anzahl').textContent = offen.length ? offen.length+' offen' : 'keine offenen Meldungen';
    $('mel-liste').innerHTML = offen.map(function(d){ var r = d.data(), p = r.pruefung;
      return '<div class="mel-zeile" data-id="'+esc(d.id)+'"><p>'+(r.art === 'nummernkreis' ? '<span class="mel-typ">Fehlender number range</span> ' : '')+'<b>'+esc(MARKEN[r.marke] ? MARKEN[r.marke].name : r.marke)+'</b> <span class="mono">'+esc(r.nummer)+'</span>'+(r.zusatz ? ' <span class="notiz">'+esc(r.zusatz)+'</span>' : '')+'</p>'
        + '<p class="notiz">Decoder: '+esc(r.decoder || '')+'</p>'
        + (r.modell || r.ort || r.land ? '<p>'+[r.modell ? 'Model: '+esc(r.modell) : '', r.ort ? 'Number: '+esc(ORTE[r.ort] || r.ort) : '', r.land ? 'Land: '+esc(r.land) : ''].filter(Boolean).join(', ')+'</p>' : '')
        + '<p>Reported: '+esc(r.jahr ? (r.monat ? MONATE[r.monat-1]+' ' : '')+r.jahr : 'kein year')+', '+esc(QUELLEN[r.quelle] || '')+(r.text ? '. „'+esc(r.text)+'“' : '')+'</p>'
        + (p ? '<p class="mel-pruefung"><b>Claude: '+esc(EINSCH[p.einschaetzung] || p.einschaetzung)+'</b>, Empfehlung '+esc(EMPF[p.empfehlung] || p.empfehlung)+'. '+esc(p.begruendung || '')+(p.quelle ? ' Quelle: '+esc(p.quelle) : '')+'</p>' : '')
        + '<div class="mel-knoepfe"><button type="button" class="kand mel-ok" data-stufe="verifiziert">Verified übernehmen (Hersteller, Originalbeleg)</button><button type="button" class="kand mel-ok" data-stufe="plausibel">Plausibel übernehmen</button><button type="button" class="kand mel-ok" data-stufe="hinweis">Only als Nutzerhinweis</button><button type="button" class="kand mel-fertig">Erledigt, without Übernahme</button><button type="button" class="kand mel-weg">Verwerfen</button></div></div>'; }).join('');
  }
  async function aktion(z, art, stufe){
    var ref = DB.collection('meldungen').doc(z.dataset.id), r = (await ref.get()).data(); if (!r) return;
    if (art === 'ok') await DB.collection('sonderfaelle').doc(z.dataset.id).set({marke:r.marke, nummer:r.nummer, jahr:r.jahr, monat:r.monat || null, tag:r.tag || null, quelle:r.quelle, stufe:stufe || 'plausibel',
      notiz:r.pruefung && r.pruefung.notiz ? r.pruefung.notiz : (r.zusatz || ''), zeit:Date.now()});
    if (art === 'weg') await ref.delete(); else await ref.update({status: art === 'ok' ? 'uebernommen' : 'erledigt'});
  }
  async function vorpruefen(){
    var knopf = $('mel-pruefen'), stat = $('mel-status');
    var sample = null; try { sample = await window.claude.use('sample'); } catch(e){}
    if (!sample){ stat.textContent = 'Die Prüfung with Claude ist in dieser Ansicht nicht verfügbar.'; return; }
    var offen = meldungen.filter(function(d){ return d.data().status === 'offen'; }).slice(0, 10);
    if (!offen.length){ stat.textContent = 'Keine ungeprüften Meldungen.'; return; }
    knopf.disabled = true;
    for (var i = 0; i < offen.length; i++){
      var d = offen[i], r = d.data(); stat.textContent = 'Prüfe '+(i+1)+' of '+offen.length+' …';
      var aktuell = MARKEN[r.marke] ? decoderSagt(r.marke, r.nummer) : r.decoder;
      var prompt = 'Du prüfst Kundenmeldungen für einen Seriennummer-Decoder für Gitarren und Bässe. Erfinde keine Quellen und keine Zahlen. '
        + 'Bewerte die Meldung auf Grundlage der Angaben und deines Wissens über die Seriennummernsysteme der Marke.\n'
        + 'Brand: '+(MARKEN[r.marke] ? MARKEN[r.marke].name : r.marke)+'\nSeriennummer: '+r.nummer+(r.zusatz ? '\nZusatz: '+r.zusatz : '')
        + '\nDer Decoder sagt: '+aktuell+'\nGemeldetes Baujahr: '+(r.jahr || 'keins')+(r.monat ? ', month '+r.monat : '')+'\nQuelle laut Kunde: '+(QUELLEN[r.quelle] || r.quelle)
        + (r.art === 'nummernkreis' ? '\nArt: Die number passt on kein hinterlegtes Schema. Prüfe, ob ein dokumentierter number range der Brand fehlt (empfehlung regel_pruefen or recherche), or ob eher ein Tippfehler or eine Fälschung vorliegt.' : '')
        + (r.modell ? '\nModell: '+r.modell : '') + (r.ort ? '\nNummer steht: '+(ORTE[r.ort] || r.ort) : '') + (r.land ? '\nHerstellungsland: '+r.land : '')
        + '\nKommentar: '+(r.text || 'keiner')
        + '\nAntworte ausschließlich mit JSON: {"einschaetzung":"plausibel|widerspruch|unklar","empfehlung":"sonderfall|regel_pruefen|verwerfen|recherche",'
        + '"begruendung":"höchstens zwei Sätze auf Deutsch","notiz":"kurze Einordnung für die Anzeige beim Sonderfall auf Deutsch, höchstens zehn Wörter, oder leer"}';
      try { var a = await sample.json(prompt, {modelTier:'default', cache:false});
        await DB.collection('meldungen').doc(d.id).update({status:'geprueft', pruefung:{einschaetzung:a.einschaetzung, empfehlung:a.empfehlung, begruendung:a.begruendung, notiz:a.notiz || '', von:'Claude in the Seite', zeit:Date.now()}});
      } catch(e){ if (e && e.code === 'not_granted'){ stat.textContent = 'Die Prüfung wurde nicht freigegeben.'; break; } if (e && e.code === 'rate_limited'){ stat.textContent = 'Zu viele Anfragen, bitte gleich noch einmal.'; break; } }
    }
    if (!/nicht|Zu viele/.test(stat.textContent)) stat.textContent = 'Fertig. Für eine gründliche Prüfung with Recherche sag in Chat: „Prüf die Meldungen“.';
    knopf.disabled = false;
  }
  /* ---------- Stichproben: Marken ohne Tabelle über die Herstellerabfrage erschließen ----------
     Raster in festen Abständen, danach Jahresgrenzen per Halbierung und Blockkandidaten.
     Jeder Eintrag landet direkt als geprüfter Fall in „sonderfaelle“. */
  var STICHPROBEN = {
    larrivee: {name:'Larrivée', von:8000, bis:150000, schritt:2000, toleranz:250, abfrage:'https://www.larrivee.com/manufacture-date-lookup',
      hinweis:'Only die main series from Nr. 6100. Unter 10000 liefert die Abfrage oft Satin-Modelle der 03- or 02-series, solche Treffer bitte überspringen. Only die untere Zeile eingeben, without führende Null.'}
  };
  var spMarke = 'larrivee', spAusgelassen = {}, spBereit = false, spFrisch = false;
  var MON_EN = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,'mär':3,mai:5,okt:10,dez:12};
  function datumLesen(t){
    t = String(t || '').trim().toLowerCase().replace(/\s+/g,' '); var m;
    if ((m = t.match(/^([a-zäö]{3})[a-zäö]*\.? (\d{1,2}),? (\d{4})$/)) && MON_EN[m[1]]) return {jahr:+m[3], monat:MON_EN[m[1]], tag:+m[2]};
    if ((m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) return {jahr:+m[3], monat:+m[2], tag:+m[1]};
    if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return {jahr:+m[1], monat:+m[2], tag:+m[3]};
    if ((m = t.match(/^(\d{1,2})\/(\d{4})$/))) return {jahr:+m[2], monat:+m[1], tag:null};
    if ((m = t.match(/^(\d{4})$/))) return {jahr:+m[1], monat:null, tag:null};
    return null;
  }
  function spPunkte(id){
    var re = LERNKREISE[id], out = [];
    SONDER.forEach(function(x){ if (x.marke !== id || !x.jahr || x.stufe === 'hinweis') return;
      var f = function(nr){ var k = typeof re === 'function' ? re(String(nr)) : norm(String(nr)).match(/^()(\d+)$/); return k ? +k[2] : null; };
      if (x.von && x.bis){ var a = f(x.von), b = f(x.bis); if (a != null) out.push({n:a, x:x, block:true}); if (b != null) out.push({n:b, x:x, block:true}); }
      else { var n = f(x.nummer); if (n != null) out.push({n:n, x:x}); } });
    return out.sort(function(a,b){ return a.n - b.n; });
  }
  function gleichesDatum(a, b){ return a.jahr === b.jahr && a.monat && a.monat === b.monat && a.tag && a.tag === b.tag; }
  function spVorschlaege(id){
    var cfg = STICHPROBEN[id], pts = spPunkte(id), raster = [], grenzen = [], bloecke = [];
    for (var r = cfg.von; r <= cfg.bis; r += cfg.schritt){
      var gedeckt = pts.some(function(p){ return Math.abs(p.n - r) <= cfg.toleranz; }) || SONDER.some(function(x){ return x.marke === id && x.von && +x.von <= r && +x.bis >= r; });
      if (!gedeckt && !spAusgelassen[r]) raster.push(r);
    }
    for (var i = 1; i < pts.length; i++){
      var a = pts[i-1], b = pts[i]; if (b.n - a.n < 2 || (a.block && b.block && a.x === b.x)) continue;
      if (a.x.jahr !== b.x.jahr && b.n - a.n > 30){ var mitte = Math.round((a.n + b.n) / 2); if (!spAusgelassen[mitte]) grenzen.push({a:a, b:b, mitte:mitte}); }
      else if (gleichesDatum(a.x, b.x)) bloecke.push({a:a, b:b, mitte:Math.round((a.n + b.n) / 2)});
    }
    grenzen.sort(function(p, q){ return (q.b.n - q.a.n) - (p.b.n - p.a.n); });
    var gesamt = Math.floor((cfg.bis - cfg.von) / cfg.schritt) + 1;
    return {raster:raster, grenzen:grenzen.slice(0, 6), bloecke:bloecke.slice(0, 6), gesamt:gesamt, erledigt:gesamt - raster.length, punkte:pts.length};
  }
  function spRender(){
    var ziel = $('sp-werkzeug'); if (!ziel || !spBereit) return;
    var cfg = STICHPROBEN[spMarke], v = spVorschlaege(spMarke);
    var naechste = v.grenzen.length && v.raster.length < v.gesamt / 2 ? v.grenzen[0].mitte : (v.raster[0] || (v.grenzen[0] && v.grenzen[0].mitte) || '');
    var feld = $('sp-nummer'), behalten = feld && feld.dataset.manuell === '1' ? feld.value : null;
    var altD = !spFrisch && $('sp-datum') ? $('sp-datum').value : '', altM = !spFrisch && $('sp-modell') ? $('sp-modell').value : ''; spFrisch = false;
    ziel.innerHTML = '<p class="mut">'+esc(cfg.name)+': '+v.erledigt+' of '+v.gesamt+' grid points covered, '+v.punkte+' geprüfte Datenpunkte. '+esc(cfg.hinweis)+'</p>'
      + '<div class="sp-karte"><label>number <input id="sp-nummer" inputmode="numeric" value="'+esc(behalten != null ? behalten : naechste)+'"'+(behalten != null ? ' data-manuell="1"' : '')+'></label>'
      + '<a class="kand" href="'+esc(cfg.abfrage)+'" target="_blank" rel="noopener">Bei '+esc(cfg.name)+' abfragen</a>'
      + '<label>Datum <input id="sp-datum" placeholder="Nov 30, 1994 or 30.11.1994"></label>'
      + '<label>Model <input id="sp-modell" placeholder="e.g. OM-03"></label>'
      + '<div class="mel-knoepfe"><button type="button" class="pill mel-senden" id="sp-speichern">Speichern</button><button type="button" class="kand" id="sp-auslassen">Nicht gefunden, überspringen</button></div>'
      + '<p class="notiz" id="sp-status" aria-live="polite"></p></div>'
      + (v.grenzen.length ? '<p class="sonder-titel">Narrow year boundaries</p>' + v.grenzen.map(function(g){ return '<button type="button" class="kand sp-wahl" data-nr="'+g.mitte+'">'+g.mitte+'<span class="kj">between '+g.a.n+' ('+g.a.x.jahr+') and '+g.b.n+' ('+g.b.x.jahr+')</span></button>'; }).join('') : '')
      + (v.bloecke.length ? '<p class="sonder-titel">Mögliche Blöcke</p><p class="notiz">Beide numbers haben dasselbe Datum. Frag die mid ab. Liefert sie ebenfalls dieses Datum, kannst du den Bereich save as block.</p>'
        + v.bloecke.map(function(k){ return '<div class="sp-block"><button type="button" class="kand sp-wahl" data-nr="'+k.mitte+'">mid '+k.mitte+' abfragen</button><button type="button" class="kand sp-blocksp" data-von="'+k.a.n+'" data-bis="'+k.b.n+'">'+k.a.n+' to '+k.b.n+' save as block</button></div>'; }).join('') : '');
    $('sp-datum').value = altD; $('sp-modell').value = altM;
    $('sp-nummer').addEventListener('input', function(){ this.dataset.manuell = '1'; });
  }
  async function spSpeichern(){
    var st = $('sp-status'), nr = $('sp-nummer').value.replace(/\D/g,'').replace(/^0+/,''), d = datumLesen($('sp-datum').value);
    if (!nr){ st.textContent = 'Bitte eine number eintragen.'; return; }
    if (!d || d.jahr < 1960 || d.jahr > new Date().getFullYear()){ st.textContent = 'Das Datum verstehe ich nicht. Beispiele: Nov 30, 1994 or 30.11.1994.'; return; }
    spFrisch = true; $('sp-nummer').dataset.manuell = '';
    try { await DB.collection('sonderfaelle').doc(spMarke+'_'+nr).set({marke:spMarke, nummer:nr, jahr:d.jahr, monat:d.monat, tag:d.tag, notiz:$('sp-modell').value.trim().slice(0, 30), quelle:'hersteller', stichprobe:true, stufe:'verifiziert', zeit:Date.now()});
      if ($('sp-status')) $('sp-status').textContent = 'Gespeichert: '+nr+'.';
    } catch(e){ spFrisch = false; st.textContent = 'Speichern hat nicht geklappt'+(e && e.code ? ' (Code: '+e.code+')' : '')+'.'; }
  }
  async function spAuslassen(){
    var nr = +$('sp-nummer').value.replace(/\D/g,''); if (!nr) return;
    spAusgelassen[nr] = true; $('sp-nummer').dataset.manuell = '';
    try { await DB.collection('stichproben').doc(spMarke).set({ausgelassen:Object.keys(spAusgelassen).map(Number), zeit:Date.now()}); } catch(e){}
    spRender();
  }
  async function spBlock(von, bis){
    var a = spPunkte(spMarke).filter(function(p){ return p.n === von; })[0]; if (!a) return;
    if (!confirm('Bereich '+von+' to '+bis+' als Block with dem Datum '+datumText(a.x)+' speichern?')) return;
    await DB.collection('sonderfaelle').doc(spMarke+'_block_'+von+'_'+bis).set({marke:spMarke, von:String(von), bis:String(bis), jahr:a.x.jahr, monat:a.x.monat, tag:a.x.tag,
      notiz:'For all numbers in this block the manufacturer gives the same date.', quelle:'hersteller', stichprobe:true, stufe:'verifiziert', zeit:Date.now()});
  }
  function stichprobenStarten(){
    var ziel = $('sp-werkzeug'); if (!ziel) return;
    DB.collection('stichproben').doc(spMarke).onSnapshot(function(d){ var r = d && d.data ? d.data() : null; spAusgelassen = {}; (r && r.ausgelassen || []).forEach(function(n){ spAusgelassen[n] = true; }); spBereit = true; spRender(); }, function(){ spBereit = true; spRender(); });
    ziel.addEventListener('click', function(e){
      if (e.target.id === 'sp-speichern') return spSpeichern();
      if (e.target.id === 'sp-auslassen') return spAuslassen();
      var w = e.target.closest('.sp-wahl'); if (w){ var f = $('sp-nummer'); f.value = w.dataset.nr; f.dataset.manuell = '1'; f.focus(); return; }
      var b = e.target.closest('.sp-blocksp'); if (b) spBlock(+b.dataset.von, +b.dataset.bis);
    });
  }

  function inhaberStarten(){
    $('mm-inhaber').hidden = false;
    stichprobenStarten();
    DB.collection('meldungen').orderBy('zeit','desc').limit(200).onSnapshot(function(snap){ meldungen = snap.docs; prueflisteZeigen(); }, function(){ $('mel-liste').innerHTML = '<p class="notiz">Meldungen konnten nicht geladen werden.</p>'; });
    $('mel-pruefen').addEventListener('click', vorpruefen);
    $('mel-liste').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var z = b.closest('.mel-zeile');
      b.disabled = true; aktion(z, b.classList.contains('mel-ok') ? 'ok' : b.classList.contains('mel-fertig') ? 'fertig' : 'weg', b.dataset.stufe).catch(function(){ b.disabled = false; }); });
  }

  /* ---------- Gemeinsame Datenbank für Rückmeldungen ---------- */
  (async function(){
    var db = null, user = null;
    try { db = window.claude && await window.claude.use('db'); } catch(e){ db = null; }
    try { user = window.claude && await window.claude.use('user'); } catch(e){ user = null; }
    if (!db) return;
    DB = db; document.getElementById('bf-decoder').classList.remove('ohne-meldungen');
    // Ergebnis nur neu aufbauen, wenn niemand gerade in einem Formular tippt
    function amTippen(){ var a = document.activeElement; if (a && inhalt.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return true;
      return Array.prototype.some.call(inhalt.querySelectorAll('input, textarea'), function(f){ return f.value.trim() !== ''; }); }
    db.collection('sonderfaelle').onSnapshot(function(snap){ SONDER = snap.docs.map(function(d){ return d.data(); }); spRender(); if (!box.hidden && !amTippen()) zeigen(true); }, function(){});
    if (user) user.isOwner().then(function(o){ if (o) inhaberStarten(); });
    function auffrischen(id){ if (aktiv === id && !box.hidden && !amTippen()) zeigen(true); }
    BF_MUSICMAN.verbinden(db, user, function(art){
      if (art === 'inhaber'){ $('mm-inhaber').hidden = false; BF_MUSICMAN.pruefliste($('mm-liste')); return; }
      auffrischen('musicman');
      var k = $('marken-raster').querySelector('[data-marke="musicman"] .mk-umfang'); if (k) k.textContent = BF_MUSICMAN.vergleich+' comparison instruments';
    });
    BF_MODCAT.verbinden(db, user, function(art){ if (art === 'inhaber'){ $('mm-inhaber').hidden = false; BF_MODCAT.pruefliste($('mc-liste')); return; } auffrischen('prs'); });
    BF_LOWDEN.verbinden(db, user, function(art){ if (art === 'inhaber'){ $('mm-inhaber').hidden = false; BF_LOWDEN.pruefliste($('low-liste')); return; } auffrischen('lowden'); });
  })();

  $('geplant').textContent = GEPLANT.join(', ') + ' and more';
  waehle(null, true);
})();

