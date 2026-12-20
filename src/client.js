window.__ModuleLoader__.load({id:'@shihua0721/dsh-mneme',factory:require=>{
 const {createElement:h,useEffect,useState}=require('react')
 const KINDS=['用户','关系','助手','经验','近期'],DESC={用户:'长期有效的你',关系:'我们的相处',助手:'互动反馈',经验:'踩过的坑',近期:'最近一两周'}
 const ST={active:'',pending:'待确认',disputed:'有争议',revoked:'已撤销',expired:'已过期'}
 const IC={用户:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',关系:'<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',助手:'<path d="M7 4c-1 4 0 6 2 8M17 4c1 4 0 6-2 8"/><path d="M6 13c1.5 5 4 7 6 7s4.5-2 6-7"/>',经验:'<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M21 12v3"/>',近期:'<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>'}
 const svg=(p,c)=>h('svg',{className:c,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.3,dangerouslySetInnerHTML:{__html:p}})
 const api=async(p,o)=>{const r=await fetch('/api/mneme'+p,{method:o?'POST':'GET',headers:{'X-Mneme':'1','Content-Type':'application/json'},body:o?JSON.stringify(o):undefined});if(!r.ok)throw Error(String(r.status));return r.json()}
 const themes={a:'黄昏神殿',b:'爱琴海晨光',c:'星夜与蝴蝶'}
 const readSkin=()=>{try{const k=localStorage.getItem('fia-skin');if(Object.hasOwn(themes,k))return k}catch{}return 'c'}
 const scenery={__html:`<svg aria-hidden="true" width="0" height="0" class="symbols"><defs>
<symbol id="mn-bf" viewBox="0 0 48 40"><g fill="currentColor"><path d="M24 20c-3-9-10-16-19-15-3 .3-2 6 1 10 2 3 6 4 9 4-3 1-6 3-6 6 0 5 8 5 12 0 1-1.5 2-3 3-5z" opacity=".85"/><path d="M24 20c3-9 10-16 19-15 3 .3 2 6-1 10-2 3-6 4-9 4 3 1 6 3 6 6 0 5-8 5-12 0-1-1.5-2-3-3-5z" opacity=".7"/></g><path d="M24 12v26M24 14c-2-5-4-7-6-8M24 14c2-5 4-7 6-8" stroke="currentColor" stroke-width="1.1" fill="none"/></symbol>
<symbol id="mn-fm" viewBox="0 0 40 40"><g fill="currentColor" opacity=".92"><circle cx="20.0" cy="11.0" r="6.5"/><circle cx="28.6" cy="17.2" r="6.5"/><circle cx="25.3" cy="27.3" r="6.5"/><circle cx="14.7" cy="27.3" r="6.5"/><circle cx="11.4" cy="17.2" r="6.5"/></g><circle cx="20" cy="20" r="3.5" fill="#ffe08a"/></symbol>
<symbol id="mn-col" viewBox="0 0 30 200"><rect x="0" y="0" width="30" height="10"/><rect x="3" y="10" width="24" height="6"/><rect x="5" y="16" width="20" height="164"/><g fill="#0000002a"><rect x="9" y="16" width="2" height="164"/><rect x="15" y="16" width="2" height="164"/><rect x="21" y="16" width="2" height="164"/></g><rect x="2" y="180" width="26" height="8"/><rect x="0" y="188" width="30" height="12"/></symbol>
<symbol id="mn-gull" viewBox="0 0 30 12"><path d="M1 8c5-7 10-7 14-1 4-6 9-6 14 1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="mn-laurel" viewBox="0 0 120 60"><path d="M4 56C40 52 80 38 116 6" fill="none" stroke="currentColor" stroke-width="1.6"/><g fill="currentColor" opacity=".8"><ellipse cx="12" cy="52.0" rx="9" ry="3.6" transform="rotate(-28.0 12 52.0)"/><ellipse cx="16" cy="46.0" rx="9" ry="3.6" transform="rotate(-62.0 16 46.0)"/><ellipse cx="23" cy="47.8" rx="9" ry="3.6" transform="rotate(-29.5 23 47.8)"/><ellipse cx="27" cy="41.8" rx="9" ry="3.6" transform="rotate(-63.5 27 41.8)"/><ellipse cx="34" cy="43.6" rx="9" ry="3.6" transform="rotate(-31.0 34 43.6)"/><ellipse cx="38" cy="37.6" rx="9" ry="3.6" transform="rotate(-65.0 38 37.6)"/><ellipse cx="45" cy="39.4" rx="9" ry="3.6" transform="rotate(-32.5 45 39.4)"/><ellipse cx="49" cy="33.4" rx="9" ry="3.6" transform="rotate(-66.5 49 33.4)"/><ellipse cx="56" cy="35.2" rx="9" ry="3.6" transform="rotate(-34.0 56 35.2)"/><ellipse cx="60" cy="29.2" rx="9" ry="3.6" transform="rotate(-68.0 60 29.2)"/><ellipse cx="67" cy="31.0" rx="9" ry="3.6" transform="rotate(-35.5 67 31.0)"/><ellipse cx="71" cy="25.0" rx="9" ry="3.6" transform="rotate(-69.5 71 25.0)"/><ellipse cx="78" cy="26.8" rx="9" ry="3.6" transform="rotate(-37.0 78 26.8)"/><ellipse cx="82" cy="20.8" rx="9" ry="3.6" transform="rotate(-71.0 82 20.8)"/><ellipse cx="89" cy="22.6" rx="9" ry="3.6" transform="rotate(-38.5 89 22.6)"/><ellipse cx="93" cy="16.6" rx="9" ry="3.6" transform="rotate(-72.5 93 16.6)"/><ellipse cx="100" cy="18.4" rx="9" ry="3.6" transform="rotate(-40.0 100 18.4)"/><ellipse cx="104" cy="12.4" rx="9" ry="3.6" transform="rotate(-74.0 104 12.4)"/></g></symbol>
</defs></svg>
<svg class="scene a" aria-hidden="true">
<defs><radialGradient id="mn-sunA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".45" stop-color="#ff9fc4" stop-opacity=".9"/><stop offset="1" stop-color="#ff9fc4" stop-opacity="0"/></radialGradient>
<linearGradient id="mn-skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1646" stop-opacity="0"/><stop offset=".7" stop-color="#ff9fc4" stop-opacity=".2"/><stop offset="1" stop-color="#f2c27b" stop-opacity=".4"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#mn-skyA)"/>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMin meet">

<g fill="#ffd2e6" opacity=".26"><ellipse cx="760" cy="50" rx="170" ry="14"/><ellipse cx="850" cy="34" rx="90" ry="10"/><ellipse cx="1060" cy="110" rx="120" ry="12"/><ellipse cx="560" cy="120" rx="110" ry="10"/></g>
<g color="#ffe7b0" opacity=".8"><use href="#mn-gull" x="640" y="70" width="34" height="14"/><use href="#mn-gull" x="684" y="48" width="26" height="11"/><use href="#mn-gull" x="722" y="84" width="22" height="9"/><use href="#mn-gull" x="1010" y="60" width="26" height="11"/></g>
<g fill="#fff" opacity=".7"><circle cx="520" cy="30" r="1.5"/><circle cx="940" cy="22" r="1.5"/><circle cx="1120" cy="60" r="1.2"/></g>
</svg>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMax meet"><g transform="translate(0 230)">
<circle cx="900" cy="360" r="210" fill="url(#mn-sunA)"/><circle cx="900" cy="360" r="62" fill="#ffe7b0" opacity=".9"/>
<g fill="none" stroke="#f2c27b" opacity=".4"><circle cx="900" cy="360" r="110"/><circle cx="900" cy="360" r="170" stroke-dasharray="3 7"/></g>
<g fill="#1a0f33" opacity=".82"><polygon points="700,430 900,372 1100,430"/><rect x="700" y="430" width="400" height="12"/><rect x="690" y="442" width="420" height="10"/><rect x="680" y="452" width="440" height="10"/></g>
<g fill="#1a0f33" opacity=".82"><use href="#mn-col" x="715" y="262" width="26" height="172"/><use href="#mn-col" x="780" y="262" width="26" height="172"/><use href="#mn-col" x="845" y="262" width="26" height="172"/><use href="#mn-col" x="910" y="262" width="26" height="172"/><use href="#mn-col" x="975" y="262" width="26" height="172"/><use href="#mn-col" x="1040" y="262" width="26" height="172"/></g>
<g fill="#1a0f33" opacity=".7"><use href="#mn-col" x="40" y="300" width="22" height="150"/><use href="#mn-col" x="82" y="360" width="20" height="90"/><use href="#mn-col" x="126" y="330" width="22" height="120"/><rect x="0" y="452" width="1180" height="110"/></g>
<g color="#f2c27b" opacity=".7"><use href="#mn-laurel" x="170" y="470" width="170" height="85"/><use href="#mn-laurel" x="340" y="470" width="170" height="85" transform="translate(850 0) scale(-1 1)"/></g></g></svg>
</svg>
<svg class="scene b" aria-hidden="true">
<defs><radialGradient id="mn-sunB" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c8"/><stop offset=".5" stop-color="#ffd9b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffd9b0" stop-opacity="0"/></radialGradient>
<linearGradient id="mn-seaB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5ff" stop-opacity=".55"/><stop offset="1" stop-color="#4f86c6" stop-opacity=".8"/></linearGradient></defs>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMin meet">
<circle cx="922" cy="63" r="140" fill="url(#mn-sunB)"/><circle cx="922" cy="63" r="42" fill="#fff6d8"/>
<g fill="#ffffff" opacity=".9"><ellipse cx="640" cy="60" rx="120" ry="15"/><ellipse cx="720" cy="42" rx="70" ry="11"/><ellipse cx="520" cy="118" rx="100" ry="10"/><ellipse cx="860" cy="120" rx="110" ry="11"/></g>
<g color="#ffffff"><use href="#mn-gull" x="560" y="86" width="36" height="15"/><use href="#mn-gull" x="606" y="64" width="28" height="12"/><use href="#mn-gull" x="900" y="150" width="30" height="12"/></g>
</svg>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMax meet"><g transform="translate(0 230)"><path d="M0 400L1180 400V560H0Z" fill="url(#mn-seaB)" transform="translate(0 40)"/>
<path d="M0 430.0 L20 431.5 L40 433.0 L60 434.3 L80 435.4 L100 436.3 L120 436.8 L140 437.0 L160 436.9 L180 436.4 L200 435.6 L220 434.5 L240 433.2 L260 431.8 L280 430.2 L300 428.7 L320 427.2 L340 425.8 L360 424.7 L380 423.8 L400 423.2 L420 423.0 L440 423.1 L460 423.5 L480 424.3 L500 425.3 L520 426.6 L540 428.0 L560 429.6 L580 431.1 L600 432.6 L620 434.0 L640 435.2 L660 436.1 L680 436.7 L700 437.0 L720 436.9 L740 436.5 L760 435.8 L780 434.8 L800 433.6 L820 432.2 L840 430.6 L860 429.1 L880 427.6 L900 426.2 L920 425.0 L940 424.0 L960 423.4 L980 423.0 L1000 423.0 L1020 423.4 L1040 424.1 L1060 425.0 L1080 426.2 L1100 427.6 L1120 429.1 L1140 430.7 L1160 432.2 L1180 433.6 L1180 600 L0 600Z" fill="#a9d2ff" opacity=".5"/><path d="M0 473.0 L20 472.8 L40 472.3 L60 471.4 L80 470.1 L100 468.7 L120 467.0 L140 465.2 L160 463.5 L180 461.8 L200 460.2 L220 458.9 L240 457.9 L260 457.3 L280 457.0 L300 457.1 L320 457.6 L340 458.5 L360 459.7 L380 461.1 L400 462.8 L420 464.5 L440 466.3 L460 468.0 L480 469.6 L500 470.9 L520 471.9 L540 472.6 L560 473.0 L580 472.9 L600 472.5 L620 471.6 L640 470.5 L660 469.1 L680 467.5 L700 465.7 L720 464.0 L740 462.2 L760 460.6 L780 459.3 L800 458.2 L820 457.4 L840 457.0 L860 457.1 L880 457.5 L900 458.2 L920 459.3 L940 460.7 L960 462.3 L980 464.0 L1000 465.8 L1020 467.5 L1040 469.1 L1060 470.6 L1080 471.7 L1100 472.5 L1120 472.9 L1140 473.0 L1160 472.6 L1180 471.9 L1180 600 L0 600Z" fill="#7fb2ee" opacity=".55"/><path d="M0 510.6 L20 512.0 L40 513.1 L60 513.7 L80 514.0 L100 513.8 L120 513.2 L140 512.2 L160 510.8 L180 509.1 L200 507.3 L220 505.3 L240 503.3 L260 501.4 L280 499.7 L300 498.2 L320 497.1 L340 496.3 L360 496.0 L380 496.1 L400 496.7 L420 497.7 L440 499.0 L460 500.6 L480 502.5 L500 504.5 L520 506.4 L540 508.4 L560 510.1 L580 511.6 L600 512.8 L620 513.6 L640 514.0 L660 513.9 L680 513.4 L700 512.5 L720 511.2 L740 509.6 L760 507.8 L780 505.8 L800 503.8 L820 501.9 L840 500.1 L860 498.6 L880 497.3 L900 496.5 L920 496.1 L940 496.1 L960 496.5 L980 497.4 L1000 498.6 L1020 500.2 L1040 502.0 L1060 503.9 L1080 505.9 L1100 507.9 L1120 509.7 L1140 511.2 L1160 512.5 L1180 513.4 L1180 600 L0 600Z" fill="#4f86c6" opacity=".6"/>
<g fill="#fff" opacity=".95"><use href="#mn-col" x="980" y="262" width="20" height="90"/><use href="#mn-col" x="1014" y="262" width="20" height="90"/><use href="#mn-col" x="1048" y="262" width="20" height="90"/><rect x="970" y="350" width="120" height="8"/><polygon points="970,262 1030,236 1090,262"/></g>
<path d="M0 560V380C50 372 120 360 200 380C260 395 330 410 380 440L420 560Z" fill="#e6ddf5"/><rect x="40" y="380" width="70" height="60" fill="#ffffff"/><rect x="57.5" y="405.2" width="12.6" height="18.0" fill="#9db9e6"/><rect x="120" y="350" width="60" height="64" fill="#ffffff"/><rect x="135.0" y="376.88" width="10.799999999999999" height="19.2" fill="#9db9e6"/><rect x="190" y="395" width="80" height="50" fill="#ffffff"/><rect x="210.0" y="416.0" width="14.399999999999999" height="15.0" fill="#9db9e6"/><rect x="70" y="430" width="90" height="56" fill="#ffffff"/><rect x="92.5" y="453.52" width="16.2" height="16.8" fill="#9db9e6"/><rect x="210" y="440" width="70" height="48" fill="#ffffff"/><rect x="227.5" y="460.16" width="12.6" height="14.399999999999999" fill="#9db9e6"/><rect x="280" y="420" width="64" height="50" fill="#ffffff"/><rect x="296.0" y="441.0" width="11.52" height="15.0" fill="#9db9e6"/><rect x="20" y="470" width="80" height="50" fill="#ffffff"/><rect x="40.0" y="491.0" width="14.399999999999999" height="15.0" fill="#9db9e6"/>
<path d="M120 338a22 22 0 0 1 44 0z" fill="#4f86c6"/><path d="M200 388a18 18 0 0 1 36 0z" fill="#4f86c6"/>
<g fill="#e0708f"><circle cx="30" cy="450" r="6"/><circle cx="44" cy="458" r="5"/><circle cx="64" cy="464" r="6"/><circle cx="260" cy="436" r="5"/><circle cx="276" cy="430" r="6"/><circle cx="300" cy="440" r="5"/></g>
<g><path d="M730 470h110l-18 18H748z" fill="#ffffff"/><path d="M786 400v68l46-10z" fill="#ffffff"/><path d="M780 408v60l-40-12z" fill="#ffd6df"/></g></g></svg>
</svg>
<svg class="scene c" aria-hidden="true">
<defs><radialGradient id="mn-moonC" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#9fd0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="mn-nebC" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b9a2ff" stop-opacity=".4"/><stop offset="1" stop-color="#b9a2ff" stop-opacity="0"/></radialGradient></defs><g fill="#fff">
<circle cx="79.3%" cy="74.2%" r="1.6" opacity="0.9"/><circle cx="89.0%" cy="77.8%" r="1" opacity="0.5"/><circle cx="89.7%" cy="63.2%" r="2" opacity="0.5"/><circle cx="17.1%" cy="59.4%" r="1.2" opacity="0.5"/><circle cx="16.5%" cy="71.4%" r="0.8" opacity="0.9"/><circle cx="79.4%" cy="86.5%" r="2" opacity="0.5"/><circle cx="3.4%" cy="70.1%" r="0.8" opacity="0.35"/><circle cx="7.0%" cy="25.6%" r="1" opacity="0.35"/><circle cx="81.4%" cy="43.6%" r="1.6" opacity="0.5"/><circle cx="90.9%" cy="31.4%" r="1.2" opacity="0.9"/><circle cx="1.6%" cy="87.7%" r="0.8" opacity="0.9"/><circle cx="49.1%" cy="54.1%" r="2" opacity="0.35"/><circle cx="44.9%" cy="42.1%" r="1" opacity="0.7"/><circle cx="70.3%" cy="14.9%" r="1.2" opacity="0.9"/><circle cx="69.7%" cy="55.8%" r="0.8" opacity="0.5"/><circle cx="47.6%" cy="44.9%" r="0.8" opacity="0.7"/><circle cx="58.6%" cy="2.7%" r="1.6" opacity="0.35"/><circle cx="24.2%" cy="33.1%" r="0.8" opacity="0.35"/><circle cx="11.2%" cy="61.8%" r="1.6" opacity="0.5"/><circle cx="97.9%" cy="25.4%" r="1.6" opacity="0.5"/><circle cx="23.6%" cy="55.8%" r="1.6" opacity="0.35"/><circle cx="69.3%" cy="55.9%" r="1" opacity="0.35"/><circle cx="47.6%" cy="78.5%" r="1.2" opacity="0.35"/><circle cx="37.4%" cy="25.3%" r="1.6" opacity="0.35"/><circle cx="8.1%" cy="19.9%" r="1" opacity="0.9"/><circle cx="45.6%" cy="1.9%" r="2" opacity="0.7"/><circle cx="52.2%" cy="51.4%" r="0.8" opacity="0.35"/><circle cx="16.4%" cy="28.1%" r="2" opacity="0.5"/><circle cx="3.5%" cy="79.6%" r="1.2" opacity="0.7"/><circle cx="79.5%" cy="17.4%" r="2" opacity="0.9"/><circle cx="24.3%" cy="51.4%" r="1" opacity="0.5"/><circle cx="54.7%" cy="30.6%" r="2" opacity="0.5"/><circle cx="33.7%" cy="21.5%" r="2" opacity="0.5"/><circle cx="68.2%" cy="64.1%" r="2" opacity="0.35"/><circle cx="74.0%" cy="6.9%" r="0.8" opacity="0.35"/><circle cx="7.5%" cy="67.9%" r="1.2" opacity="0.5"/><circle cx="68.8%" cy="34.5%" r="1.6" opacity="0.9"/><circle cx="51.7%" cy="69.0%" r="1" opacity="0.35"/><circle cx="22.7%" cy="30.6%" r="1.6" opacity="0.35"/><circle cx="49.4%" cy="28.6%" r="1" opacity="0.35"/><circle cx="12.8%" cy="36.0%" r="1.6" opacity="0.9"/><circle cx="44.1%" cy="8.6%" r="0.8" opacity="0.5"/><circle cx="49.7%" cy="49.1%" r="2" opacity="0.5"/><circle cx="16.8%" cy="48.2%" r="1" opacity="0.9"/><circle cx="58.2%" cy="86.9%" r="2" opacity="0.5"/><circle cx="54.9%" cy="5.1%" r="0.8" opacity="0.35"/><circle cx="84.5%" cy="9.5%" r="1.2" opacity="0.7"/><circle cx="95.6%" cy="49.0%" r="0.8" opacity="0.5"/><circle cx="60.1%" cy="46.9%" r="0.8" opacity="0.9"/><circle cx="14.3%" cy="55.5%" r="0.8" opacity="0.9"/><circle cx="3.3%" cy="82.7%" r="1.6" opacity="0.9"/><circle cx="3.0%" cy="80.6%" r="0.8" opacity="0.35"/><circle cx="16.5%" cy="84.6%" r="0.8" opacity="0.7"/><circle cx="73.1%" cy="44.1%" r="1.6" opacity="0.9"/><circle cx="77.3%" cy="61.4%" r="2" opacity="0.35"/><circle cx="90.8%" cy="68.2%" r="0.8" opacity="0.7"/><circle cx="16.0%" cy="63.8%" r="0.8" opacity="0.5"/><circle cx="20.4%" cy="66.0%" r="2" opacity="0.9"/><circle cx="45.2%" cy="2.2%" r="1.2" opacity="0.7"/><circle cx="25.7%" cy="89.7%" r="2" opacity="0.5"/><circle cx="90.8%" cy="22.9%" r="1.2" opacity="0.9"/><circle cx="87.3%" cy="32.4%" r="1.2" opacity="0.9"/><circle cx="44.3%" cy="26.8%" r="1.6" opacity="0.5"/><circle cx="38.0%" cy="51.2%" r="1" opacity="0.7"/><circle cx="37.2%" cy="18.6%" r="1" opacity="0.9"/><circle cx="61.7%" cy="6.0%" r="0.8" opacity="0.7"/><circle cx="48.6%" cy="28.8%" r="1.6" opacity="0.9"/><circle cx="91.0%" cy="65.5%" r="1.2" opacity="0.9"/><circle cx="56.4%" cy="10.5%" r="0.8" opacity="0.7"/><circle cx="8.0%" cy="89.7%" r="1.2" opacity="0.7"/><circle cx="54.4%" cy="85.9%" r="2" opacity="0.35"/><circle cx="24.4%" cy="53.8%" r="1.6" opacity="0.5"/><circle cx="5.1%" cy="35.6%" r="1" opacity="0.5"/><circle cx="9.0%" cy="83.3%" r="0.8" opacity="0.9"/><circle cx="19.7%" cy="83.5%" r="2" opacity="0.7"/><circle cx="14.3%" cy="26.7%" r="1" opacity="0.9"/><circle cx="45.3%" cy="24.1%" r="0.8" opacity="0.9"/><circle cx="93.6%" cy="5.5%" r="1" opacity="0.5"/><circle cx="48.1%" cy="46.2%" r="2" opacity="0.5"/><circle cx="69.1%" cy="30.1%" r="0.8" opacity="0.9"/><circle cx="68.1%" cy="17.8%" r="1.6" opacity="0.9"/><circle cx="35.0%" cy="82.8%" r="0.8" opacity="0.9"/><circle cx="96.3%" cy="75.4%" r="2" opacity="0.7"/><circle cx="81.3%" cy="43.6%" r="1" opacity="0.35"/><circle cx="22.2%" cy="28.7%" r="1" opacity="0.9"/><circle cx="16.0%" cy="41.4%" r="2" opacity="0.7"/><circle cx="46.3%" cy="2.8%" r="1.2" opacity="0.35"/><circle cx="7.3%" cy="58.6%" r="1.2" opacity="0.9"/><circle cx="48.6%" cy="64.7%" r="0.8" opacity="0.5"/><circle cx="11.9%" cy="57.1%" r="0.8" opacity="0.5"/><circle cx="93.3%" cy="44.7%" r="1" opacity="0.9"/><circle cx="26.6%" cy="68.5%" r="2" opacity="0.9"/><circle cx="86.3%" cy="76.7%" r="0.8" opacity="0.5"/><circle cx="77.0%" cy="69.9%" r="2" opacity="0.7"/><circle cx="98.3%" cy="84.6%" r="1" opacity="0.7"/><circle cx="54.9%" cy="88.8%" r="1.6" opacity="0.5"/><circle cx="53.6%" cy="19.2%" r="2" opacity="0.7"/><circle cx="87.2%" cy="27.1%" r="1.6" opacity="0.35"/><circle cx="88.1%" cy="1.4%" r="2" opacity="0.9"/><circle cx="5.6%" cy="71.4%" r="0.8" opacity="0.9"/><circle cx="95.3%" cy="74.6%" r="0.8" opacity="0.9"/><circle cx="16.9%" cy="22.6%" r="0.8" opacity="0.9"/><circle cx="72.6%" cy="53.7%" r="1.2" opacity="0.5"/><circle cx="83.0%" cy="65.4%" r="1" opacity="0.7"/><circle cx="76.1%" cy="63.2%" r="2" opacity="0.7"/><circle cx="19.7%" cy="25.9%" r="1.6" opacity="0.35"/><circle cx="45.9%" cy="17.7%" r="0.8" opacity="0.35"/><circle cx="34.5%" cy="21.2%" r="1" opacity="0.35"/><circle cx="50.1%" cy="42.9%" r="1.2" opacity="0.5"/><circle cx="87.4%" cy="14.5%" r="1.6" opacity="0.35"/><circle cx="89.4%" cy="82.6%" r="1.2" opacity="0.5"/><circle cx="92.9%" cy="58.1%" r="0.8" opacity="0.9"/><circle cx="72.5%" cy="70.3%" r="2" opacity="0.5"/><circle cx="94.2%" cy="27.6%" r="2" opacity="0.5"/><circle cx="92.7%" cy="29.1%" r="2" opacity="0.5"/><circle cx="41.2%" cy="83.1%" r="1.2" opacity="0.5"/><circle cx="55.6%" cy="79.9%" r="1.2" opacity="0.5"/><circle cx="38.6%" cy="26.3%" r="0.8" opacity="0.5"/><circle cx="42.4%" cy="18.1%" r="0.8" opacity="0.7"/><circle cx="68.1%" cy="13.5%" r="1.6" opacity="0.9"/><circle cx="95.1%" cy="17.3%" r="1" opacity="0.9"/><circle cx="63.5%" cy="15.9%" r="2" opacity="0.7"/><circle cx="88.1%" cy="25.5%" r="0.8" opacity="0.9"/><circle cx="26.3%" cy="25.6%" r="1" opacity="0.35"/><circle cx="36.2%" cy="23.3%" r="1" opacity="0.7"/><circle cx="17.4%" cy="76.8%" r="0.8" opacity="0.5"/><circle cx="81.0%" cy="10.9%" r="0.8" opacity="0.7"/><circle cx="68.6%" cy="62.1%" r="1.6" opacity="0.7"/><circle cx="75.4%" cy="28.3%" r="2" opacity="0.7"/><circle cx="3.1%" cy="84.0%" r="0.8" opacity="0.5"/><circle cx="32.3%" cy="54.2%" r="1.6" opacity="0.7"/><circle cx="65.1%" cy="54.0%" r="1" opacity="0.5"/><circle cx="17.3%" cy="67.9%" r="0.8" opacity="0.7"/><circle cx="15.5%" cy="83.3%" r="1.6" opacity="0.5"/><circle cx="88.3%" cy="77.4%" r="1.2" opacity="0.7"/><circle cx="49.3%" cy="16.0%" r="1" opacity="0.9"/><circle cx="23.9%" cy="44.0%" r="2" opacity="0.7"/><circle cx="75.8%" cy="24.5%" r="1.6" opacity="0.5"/><circle cx="82.2%" cy="14.0%" r="0.8" opacity="0.7"/><circle cx="9.4%" cy="31.2%" r="1.2" opacity="0.7"/><circle cx="59.4%" cy="29.1%" r="1.6" opacity="0.5"/>
</g>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMin meet"><ellipse cx="880" cy="94" rx="260" ry="100" fill="#ffb6dd" opacity=".12"/>
<g transform="translate(-175 -47)"><circle cx="1090" cy="116" r="96" fill="url(#mn-moonC)"/><circle cx="1090" cy="116" r="36" fill="#f4f1ff"/><circle cx="1105" cy="108" r="32" fill="#171250"/></g>
<path d="M760 8L850 54" stroke="#fff" stroke-width="1.5" opacity=".7"/><path d="M760 8L805 31" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>
<g class="dipper" fill="#fff" stroke="#fff">
  <path d="M504 52L554 40 604 54 654 67 746 73 739 113 666 109 654 67" fill="none" stroke="#9fd0ff"/>
  <defs><g id="mn-star"><circle r="14" opacity=".14"/><circle r="7" opacity=".23"/><path d="M-11 0H11M0 -11V11" opacity=".8"/><circle r="3"/></g></defs>
  <use href="#mn-star" x="504" y="52"/>
  <use href="#mn-star" x="554" y="40"/>
  <use href="#mn-star" x="604" y="54"/>
  <use href="#mn-star" x="654" y="67"/>
  <use href="#mn-star" x="746" y="73"/>
  <use href="#mn-star" x="739" y="113"/>
  <use href="#mn-star" x="666" y="109"/>
</g></svg>
<svg viewBox="0 0 1180 780" preserveAspectRatio="xMidYMax meet"><ellipse cx="600" cy="610" rx="560" ry="200" fill="url(#mn-nebC)"/>
<g color="#ffb6dd" opacity=".9" style="filter:drop-shadow(0 0 10px #ffb6dd)"><use href="#mn-bf" x="150" y="560" width="84" height="70" transform="rotate(-16 192.0 593.6)"/></g><g color="#b9a2ff" opacity=".9" style="filter:drop-shadow(0 0 10px #b9a2ff)"><use href="#mn-bf" x="720" y="570" width="100" height="83" transform="rotate(-8 770.0 610.0)"/></g><g color="#9fd0ff" opacity=".9" style="filter:drop-shadow(0 0 10px #9fd0ff)"><use href="#mn-bf" x="470" y="640" width="52" height="43" transform="rotate(14 496.0 660.8)"/></g><use href="#mn-fm" x="30" y="670" width="46" height="46" color="#8fc2ff"/><use href="#mn-fm" x="86" y="712" width="34" height="34" color="#b9d8ff"/><use href="#mn-fm" x="10" y="738" width="40" height="40" color="#8fc2ff"/><use href="#mn-fm" x="1090" y="680" width="44" height="44" color="#8fc2ff"/><use href="#mn-fm" x="1130" y="724" width="32" height="32" color="#b9d8ff"/><use href="#mn-fm" x="1040" y="732" width="38" height="38" color="#8fc2ff"/><use href="#mn-fm" x="240" y="740" width="30" height="30" color="#b9d8ff"/><use href="#mn-fm" x="900" y="735" width="32" height="32" color="#8fc2ff"/><use href="#mn-fm" x="560" y="742" width="34" height="34" color="#8fc2ff"/><use href="#mn-fm" x="660" y="722" width="26" height="26" color="#b9d8ff"/>
<g fill="none" stroke="#8fc2ff" opacity=".4" stroke-width="1.4"><path d="M0 770C60 740 80 730 120 710"/><path d="M1180 775C1120 750 1090 735 1060 710"/></g></svg>
</svg>`}
 const styles=`/* 与 Mneme 共用原型的配色、字体和回纹。 */
.mn {
  --serif:"Noto Serif SC","Songti SC","Source Han Serif SC",Georgia,serif;
  --sans:-apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Segoe UI",sans-serif;
  --mark:var(--acc2); --button-text:var(--bg1);
  --gradient:linear-gradient(100deg,var(--hl),var(--acc));
  color-scheme:dark;
}
.mn[data-skin=a] {
  --bg1:#150f2e;--bg2:#40205a;--pane:rgba(26,14,52,.6);--line:#ffffff30;
  --txt:#f6eefc;--sub:#cdbde6;
  --acc:#ff9fc4;--acc2:#f2c27b;--glow:#ff9fc44d;--hl:#c9a8ff;
}
.mn[data-skin=b] {
  --bg1:#eaf0ff;--bg2:#ffe3ea;--pane:rgba(255,255,255,.7);--line:#7a6cd832;
  --txt:#2b2548;--sub:#5f5a86;
  --acc:#e0708f;--acc2:#4f86c6;--glow:#e0708f33;--hl:#7a6cd8;
  color-scheme:light;
  --mark:color-mix(in srgb,var(--acc2) 52%,var(--txt)); --button-text:white;
  --gradient:linear-gradient(100deg,color-mix(in srgb,var(--hl) 60%,var(--txt)),color-mix(in srgb,var(--acc) 60%,var(--txt)));
}
.mn[data-skin=c] {
  --bg1:#060a22;--bg2:#1a1352;--pane:rgba(8,12,46,.58);--line:#aab4ff3c;
  --txt:#eef0ff;--sub:#b3bbe8;
  --acc:#9fd0ff;--acc2:#ffb6dd;--glow:#9fd0ff40;--hl:#b9a2ff;
}

.mn .w{position:relative;z-index:1;max-width:1040px;margin:0 auto}
.mn h1{font:600 26px/1 var(--serif);letter-spacing:.08em;margin:0}.mn h1 i{color:var(--g);font-style:normal}
.mn .hd{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:12px}
.mn .hd span{color:var(--m);font-size:12px;letter-spacing:.18em;margin-left:12px}
.mn .mea{height:12px;background:var(--g);opacity:.5;margin-bottom:18px;-webkit-mask:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='12' viewBox='0 0 24 12'><path d='M0 11H4V3H12V8H8V5' fill='none' stroke='black' stroke-width='1.3'/><path d='M12 11H16V3H24' fill='none' stroke='black' stroke-width='1.3'/></svg>") repeat-x left center/24px 12px;mask:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='12' viewBox='0 0 24 12'><path d='M0 11H4V3H12V8H8V5' fill='none' stroke='black' stroke-width='1.3'/><path d='M12 11H16V3H24' fill='none' stroke='black' stroke-width='1.3'/></svg>") repeat-x left center/24px 12px}
.mn nav{display:flex;gap:24px;border-bottom:1px solid var(--l2);margin-bottom:20px}
.mn nav a{padding:6px 0 9px;color:var(--m);cursor:pointer;font-size:13px;letter-spacing:.06em;border-bottom:2px solid transparent;margin-bottom:-1px}
.mn nav a.on{color:var(--p);border-color:var(--g)}.mn nav b{font-weight:400;color:var(--d);margin-left:5px;font-size:11px}
.mn h2{font:600 15px var(--serif);letter-spacing:.1em;color:var(--g2);margin:0 0 3px}.mn .sub{color:var(--m);font-size:12px;margin-bottom:12px}
.mn .dr{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:22px}
.mn .d1{position:relative;min-height:128px;border:1px solid var(--l);background:var(--i2);border-radius:3px;padding:16px 13px 12px;cursor:pointer}
.mn .d1:hover{border-color:var(--g)}.mn .d1::before{content:"";position:absolute;left:50%;top:8px;width:30px;height:3px;margin-left:-15px;background:var(--l);border-radius:2px}
.mn .d1 .n{font:600 28px/1 var(--serif);margin-top:10px}.mn .d1 .t{font-size:13px;margin-top:6px;letter-spacing:.14em}.mn .d1 .s{font-size:11px;color:var(--m)}
.mn .d1 .ic{position:absolute;right:11px;top:15px;width:24px;height:24px;color:var(--g);opacity:.55}
.mn .d1 .no{position:absolute;left:13px;bottom:9px;font:10px var(--mono);color:var(--d);letter-spacing:.14em}.mn .d1 .q{position:absolute;right:11px;bottom:9px;font-size:11px;color:var(--g2)}
.mn .cd{position:relative;border:1px solid var(--l);background:var(--i2);border-radius:3px;padding:16px 18px;margin-bottom:14px}
.mn .cd::before,.mn .cd::after{content:"";position:absolute;width:9px;height:9px;border:1px solid var(--g);opacity:.6}.mn .cd::before{left:-1px;top:-1px;border-right:0;border-bottom:0}.mn .cd::after{right:-1px;bottom:-1px;border-left:0;border-top:0}
.mn .inj{font:13px/1.8 var(--serif);border-left:2px solid var(--g);padding-left:13px;white-space:pre-wrap}
.mn .inj em{display:block;font-style:normal;color:var(--g2);letter-spacing:.2em;font-size:11px;margin:10px 0 1px}.mn .inj em:first-child{margin-top:0}
.mn .bar{height:3px;background:var(--l);margin:12px 0 5px;position:relative}.mn .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--g)}
.mn .sm{font-size:11px;color:var(--m);display:flex;justify-content:space-between}
.mn .st{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px dashed var(--l2);font-size:13px}.mn .st span{color:var(--m)}
.mn .tl{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.mn .tl input{flex:1;min-width:180px;background:var(--i2);border:1px solid var(--l);color:var(--p);padding:7px 11px;border-radius:3px}
.mn .ch{border:1px solid var(--l);color:var(--m);padding:5px 11px;border-radius:3px;cursor:pointer;font-size:12px;background:none}.mn .ch.on{color:var(--g2);border-color:var(--g)}
.mn .rw{display:grid;grid-template-columns:54px 1fr 86px;gap:12px;padding:11px 4px;border-bottom:1px solid var(--l2);cursor:pointer}.mn .rw:hover{background:var(--i2)}
.mn .rw .k{color:var(--g);font:12px var(--serif);letter-spacing:.1em;padding-top:2px}.mn .rw .m{font-size:11px;color:var(--d);margin-top:2px}.mn .rw .r{text-align:right;font-size:11px;color:var(--red)}
.mn .dt{position:fixed;right:0;top:0;bottom:0;width:min(420px,100%);background:var(--i2);border-left:1px solid var(--l);padding:26px 24px;z-index:50;overflow:auto;box-shadow:-18px 0 36px #0006}
.mn .dt h3{font:600 17px/1.5 var(--serif);margin:6px 0 12px}.mn .lb{font-size:11px;color:var(--d);letter-spacing:.2em;margin:16px 0 5px}
.mn .qt{border-left:2px solid var(--l);padding-left:11px;color:var(--m);font-family:var(--serif)}
.mn .bt{display:flex;gap:8px;margin-top:20px;flex-wrap:wrap}.mn .bn{border:1px solid var(--l);background:none;color:var(--p);padding:6px 15px;border-radius:3px;cursor:pointer;font-size:13px}.mn .bn:hover{border-color:var(--g);color:var(--g2)}
.mn .bn.pri{background:var(--g);border-color:var(--g);color:var(--i)}.mn .bn.dg:hover{border-color:var(--red);color:var(--red)}
.mn .fx{display:grid;grid-template-columns:190px 1fr;gap:18px;padding:13px 0;border-bottom:1px solid var(--l2);align-items:start}.mn .fx label small{display:block;color:var(--d);font-size:11px}
.mn select,.mn .nm{background:var(--i2);border:1px solid var(--l);color:var(--p);padding:6px 9px;border-radius:3px;min-width:240px}
.mn table{width:100%;border-collapse:collapse;font-size:12px}.mn th{font-weight:400;color:var(--d);text-align:left;padding:7px 5px;border-bottom:1px solid var(--l)}.mn td{padding:7px 5px;border-bottom:1px solid var(--l2);color:var(--m)}.mn td:first-child{color:var(--p);font-family:var(--mono)}
.mn .ms{color:var(--g2);font-size:12px;margin:8px 0}
.mn{position:relative;box-sizing:border-box;max-width:100%;min-width:0;overflow:hidden;container:archive / inline-size;--i:var(--bg1);--i2:var(--pane);--l:var(--line);--l2:var(--line);--p:var(--txt);--m:var(--sub);--d:var(--sub);--g:var(--mark);--g2:var(--mark);--red:var(--mark);--grn:var(--txt);--mono:ui-monospace,monospace;background:linear-gradient(165deg,var(--bg1),var(--bg2));color:var(--txt);font:14px/1.7 var(--sans);overflow-wrap:anywhere}
.mn *{box-sizing:border-box;min-width:0}.mn button,.mn input,.mn select{font:inherit}
.mn .sky,.mn .scene{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mn .scene{display:none;width:min(100%,1200px);height:100%;margin:auto}
.mn[data-skin=a] .scene.a,.mn[data-skin=b] .scene.b,.mn[data-skin=c] .scene.c{display:block}
.mn .w{padding:0 20px min(30cqw,360px)}.mn[data-skin=c] .w{padding-bottom:min(21cqw,252px)}
.mn .hd{min-height:clamp(104px,12cqw,150px);align-items:center;padding:12px;gap:8px;flex-wrap:wrap}
.mn .hd h1{display:flex;align-items:center;gap:7px}.mn .hd span{display:block;margin:7px 0 0 39px;font-size:10px}
.mn .flower{color:var(--acc);width:32px;height:32px;filter:drop-shadow(0 0 7px var(--glow))}
.mn .picker{display:flex;gap:12px;align-items:center}
.mn .picker button{border:2px solid var(--line);border-radius:50%;width:25px;height:25px;padding:0;box-shadow:0 0 0 2px var(--bg1);cursor:pointer}
.mn .picker button[data-skin=a] { background:linear-gradient(135deg,#ff9fc4,#40205a) }
.mn .picker button[data-skin=b] { background:linear-gradient(135deg,#ffe3ea,#4f86c6) }
.mn .picker button[data-skin=c] { background:linear-gradient(135deg,#9fd0ff,#1a1352) }
.mn .picker button[aria-pressed=true]{border-color:var(--acc2);box-shadow:0 0 0 2px var(--bg1),0 0 0 4px var(--glow)}
.mn .sheet{padding:10px 22px 18px;background:var(--pane);border:1px solid var(--line);border-radius:20px}
.mn .d1,.mn .cd,.mn .ch,.mn .bn,.mn .tl input,.mn .nm,.mn select{border-radius:11px}
.mn .d1{background:linear-gradient(165deg,var(--glow),transparent 72%),var(--pane);min-height:142px}
.mn .cd:before,.mn .cd:after{display:none}.mn .dt,.mn option{background:var(--bg1)}
.mn .bn.pri,.mn .bar i{background:var(--gradient);color:var(--button-text);border:0}
.mn .tl input::placeholder{color:var(--sub);opacity:1}.mn .fx :is(select,.nm){max-width:100%;min-width:0}
@container archive (width < 720px){
 .mn .scene>svg:first-of-type,.mn .hd span:not(.ms){display:none}
 .mn .w{padding-inline:8px}.mn .sheet{padding:10px 12px}.mn .hd{min-height:76px;padding:8px}
 .mn .hd h1{font-size:21px;gap:4px}.mn .picker{gap:9px}.mn nav{gap:12px;flex-wrap:wrap}
 .mn .dr{grid-template-columns:repeat(2,1fr)}.mn .fx{grid-template-columns:1fr;gap:8px}
 .mn .rw{grid-template-columns:40px 1fr 52px;gap:6px}.mn .cd{padding:12px}.mn table{table-layout:fixed}
}
`
 const fd=t=>t?new Date(t).toLocaleDateString('zh-CN'):'长期'
 function Page(){
  const [tab,setTab]=useState('ov'),[skin,setSkin]=useState(readSkin),[prof,setProf]=useState(null),[main,setMain]=useState(null),[err,setErr]=useState('')
  const [kind,setKind]=useState('全部'),[q,setQ]=useState(''),[list,setList]=useState(null),[pend,setPend]=useState(null),[det,setDet]=useState(null),[msg,setMsg]=useState('')
  const loadBase=()=>{api('/profiles').then(setProf).catch(()=>setErr('读取失败，请确认已登录后刷新'));api('').then(setMain).catch(()=>{})}
  const loadList=()=>{const p=new URLSearchParams({limit:'60'});if(kind!=='全部')p.set('kind',kind);if(q)p.set('q',q);api('/notes?'+p).then(setList).catch(()=>setList({items:[],total:0}))}
  const loadPend=()=>Promise.all([api('/notes?state=pending&limit=50'),api('/notes?state=disputed&limit=50')]).then(([a,b])=>setPend([...a.items,...b.items])).catch(()=>setPend([]))
  useEffect(()=>{
   loadBase()
   const sync=e=>{if(e.key==='fia-skin'||e.key===null)setSkin(readSkin())}
   window.addEventListener('storage',sync)
   return()=>window.removeEventListener('storage',sync)
  },[])
  function choose(k){setSkin(k);try{localStorage.setItem('fia-skin',k)}catch{}}
  const picker=h('div',{className:'picker'},Object.entries(themes).map(([k,title])=>h('button',{key:k,title,type:'button','data-skin':k,'aria-label':title,'aria-pressed':skin===k,onClick:()=>choose(k)})))
  useEffect(()=>{if(tab==='en')loadList()},[tab,kind,q])
  useEffect(()=>{if(tab==='pd')loadPend()},[tab])
  const open=id=>api('/notes/'+id).then(setDet).catch(()=>setMsg('读取条目失败'))
  const act=async(path,body,done)=>{try{await api(path,body);setMsg(done);setDet(null);loadBase();if(tab==='en')loadList();if(tab==='pd')loadPend()}catch(e){setMsg(e.message==='409'?'这条刚被改过，请刷新后再试':'操作失败')}}
  const go=(t,k)=>{setTab(t);if(k)setKind(k)}
  const pr=prof&&prof.profiles||[],total=pr.reduce((s,p)=>s+p.count,0),cnt=k=>(pr.find(p=>p.kind===k)||{}).count
  const nav=[['ov','馆藏',total],['en','条目'],['pd','待定',pend&&pend.length],['st','设置与状态']]
  const Ov=()=>!prof?h('div',{className:'sub'},err||'读取中…'):h('div',null,h('h2',null,'五个抽屉'),h('div',{className:'sub'},'助手每次开场翻到的，就是这五格里最上面的几张卡。点开一格看里面。'),
   h('div',{className:'dr'},pr.map((p,i)=>h('div',{key:p.kind,className:'d1',onClick:()=>go('en',p.kind)},svg(IC[p.kind],'ic'),h('div',{className:'no'},'№ 0'+(i+1)),h('div',{className:'n'},p.count),h('div',{className:'t'},p.kind),h('div',{className:'s'},DESC[p.kind]),!p.ready&&main?.config.enabled&&h('div',{className:'q'},'整理中')))),
   h('div',{className:'cd'},h('h2',null,'今日开场所见'),h('div',{className:'sub'},'注入版 · 实际放进上下文的内容'),
    h('div',{className:'inj'},pr.filter(p=>p.summary).map(p=>[h('em',{key:'e'+p.kind},p.kind),p.summary])),
    h('div',{className:'bar'},h('i',{style:{width:Math.min(100,(prof.preview||'').length*100/prof.budget)+'%'}})),h('div',{className:'sm'},h('span',null,'预算 '+prof.budget+' 字节'),h('span',null,'是上限，不是目标'))),
   main&&h('div',{className:'cd'},h('h2',null,'近况'),h('div',{className:'sub'},main.config.enabled?'后台整理 · '+main.config.provider+' / '+main.config.model:'后台整理已关闭'),
    [['等待中',main.stats.pending],['运行中',main.stats.running],['已完成',main.stats.done],['退避重试',main.stats.failed],['已停止重试',main.stats.exhausted],['今日后台调用 (UTC)',main.stats.dailyCalls+' / '+main.stats.dailyLimit],['最近错误',main.stats.last_error||'无']].map(([a,b])=>h('div',{className:'st',key:a},h('span',null,a),h('b',{style:{fontWeight:500}},String(b))))))
  const Row=n=>h('div',{className:'rw',key:n.id,onClick:()=>open(n.id)},h('div',{className:'k'},n.kind),h('div',null,h('div',null,n.body),h('div',{className:'m'},fd(n.ts)+' · '+(n.src||'')+(n.expires?' · '+fd(n.expires)+' 淡出':''))),h('div',{className:'r'},ST[n.state]||''))
  const En=()=>h('div',null,h('div',{className:'tl'},h('input',{placeholder:'搜索记忆内容…',value:q,onChange:e=>setQ(e.target.value)}),['全部',...KINDS].map(k=>h('button',{key:k,className:'ch'+(kind===k?' on':''),onClick:()=>setKind(k)},k))),
   !list?h('div',{className:'sub'},'读取中…'):list.items.length?[...list.items.map(Row),h('div',{key:'t',className:'sub',style:{paddingTop:10}},'共 '+list.total+' 条，显示前 '+list.items.length+' 条')]:h('div',{className:'sub',style:{padding:'24px 0'}},'没有找到。'))
  const Pd=()=>h('div',null,h('h2',null,'待定'),h('div',{className:'sub'},'模型拿不准的，或前后说法冲突的。选一个，其余的会淡出。'),!pend?h('div',{className:'sub'},'读取中…'):pend.length?pend.map(n=>h('div',{className:'cd',key:n.id},h('div',{className:'lb',style:{marginTop:0}},n.kind+' · '+(ST[n.state]||n.state)),h('div',null,n.body),h('div',{className:'sm',style:{margin:'6px 0'}},h('span',null,fd(n.ts)+' · '+(n.src||''))),
    h('div',{className:'bt',style:{marginTop:8}},h('button',{className:'bn pri',onClick:()=>act('/notes/'+n.id+'/resolve',{decision:'accept',expectedVersion:n.version},'已采纳')},'记下来'),h('button',{className:'bn dg',onClick:()=>act('/notes/'+n.id+'/resolve',{decision:'reject',expectedVersion:n.version},'已忽略')},'忽略')))):h('div',{className:'sub'},'没有待定的。'))
  const St=()=>{if(!main)return h('div',{className:'sub'},'读取中…');const c=main.config,set=p=>setMain({...main,config:{...c,...p}})
   const save=()=>api('',main.config).then(d=>{setMain(d);setMsg('已保存，后续任务使用新配置')}).catch(()=>setMsg('保存失败，请核对模型及预算'))
   return h('div',null,h('h2',null,'后台模型'),h('div',{className:'sub'},'默认关闭。选择模型并保存，表示同意将已有记忆、相关原话与相邻助手回复发给该服务，可能产生费用。关闭后不再发起后台请求；主对话仍可使用记忆。'),
    h('div',{className:'fx'},h('label',null,'后台处理',h('small',null,main.models.length?'仅列管理员允许的模型':'请先配置 providers 并检查模型可用性')),h('select',{value:c.enabled?JSON.stringify([c.provider,c.model]):'',onChange:e=>{const v=e.target.value;if(!v)return set({enabled:false,provider:'',model:''});const [provider,model]=JSON.parse(v);set({enabled:true,provider,model})}},h('option',{value:''},'关闭后台处理'),c.enabled&&!main.models.some(m=>m.provider===c.provider&&m.model===c.model)&&h('option',{value:JSON.stringify([c.provider,c.model]),disabled:true},'当前模型不可用'),main.models.map(m=>{const v=JSON.stringify([m.provider,m.model]);return h('option',{key:v,value:v},m.provider+' / '+m.model)}))),
    h('div',{className:'fx'},h('label',null,'复核',h('small',null,'找出可能记错的')),h('select',{value:c.review,onChange:e=>set({review:e.target.value})},['off','risk','all'].map((v,i)=>h('option',{key:v,value:v},['关闭','高风险＋5% 抽样','全量'][i])))),
    h('div',{className:'fx'},h('label',null,'开场预算',h('small',null,'400–2000 字节，是上限不是目标')),h('input',{className:'nm',type:'number',min:400,max:2000,value:c.budget,onChange:e=>set({budget:Number(e.target.value)})})),
    h('div',{className:'fx'},h('label',null,'强信号提示',h('small',null,'你说"记住/以后/别再"时，下一轮轻轻提醒助手')),h('select',{value:c.hints?'1':'0',onChange:e=>set({hints:e.target.value==='1'})},h('option',{value:'1'},'开'),h('option',{value:'0'},'关'))),
    h('div',{className:'bt'},h('button',{className:'bn pri',onClick:save},'保存设置'),h('button',{className:'bn',onClick:loadBase},'刷新')),
    h('div',{style:{height:22}}),h('h2',null,'各模型的记忆习惯'),h('div',{className:'sub'},'哪个模型太懒、哪个太勤，一眼能看出来。'),
    h('table',null,h('thead',null,h('tr',null,['模型','轮次','主动提交','被拒','补提命中','峰值'].map(x=>h('th',{key:x},x)))),h('tbody',null,main.metrics.map(m=>h('tr',{key:String(m.model)},h('td',null,m.model||'未识别'),h('td',null,m.turns),h('td',null,m.submitted),h('td',null,m.rejected),h('td',null,m.filled),h('td',null,m.bytes+' B'))))))}
  const Det=()=>{if(!det)return null;const n=det.item;return h('aside',{className:'dt'},h('span',{style:{position:'absolute',right:16,top:10,cursor:'pointer',fontSize:20,color:'var(--m)'},onClick:()=>setDet(null)},'×'),h('div',{className:'lb'},n.kind+(ST[n.state]?' · '+ST[n.state]:'')),h('h3',null,n.body),
   h('div',{className:'lb'},'原话出处'),h('div',{className:'qt'},det.quote?'“'+det.quote+'”':'（无原话）',h('br'),h('small',null,fd(n.ts)+' · '+(n.src||''))),
   det.history&&det.history.length?h('div',null,h('div',{className:'lb'},'相关变更'),det.history.map((x,i)=>h('div',{key:i,className:'sub'},typeof x==='string'?x:(x.body||JSON.stringify(x))))):null,
   h('div',{className:'bt'},h('button',{className:'bn pri',onClick:()=>{const v=prompt('改成：',n.body);if(v&&v!==n.body)act('/notes/'+n.id+'/correct',{body:v,expectedVersion:n.version},'已修改')}},'修改'),h('button',{className:'bn dg',onClick:()=>{if(confirm('撤销这条记忆？不再用于正常回查，原文和修订仍保存在本地。'))act('/notes/'+n.id+'/revoke',{expectedVersion:n.version},'已撤销')}},'撤销')))}
  return h('div',{className:'mn','data-skin':skin},h('style',null,styles),
   h('div',{className:'sky','aria-hidden':true,dangerouslySetInnerHTML:scenery}),
   h('div',{className:'w'},h('div',{className:'hd'},h('div',null,h('h1',null,h('svg',{className:'flower','aria-hidden':true},h('use',{href:'#mn-fm'})),'Mneme ',h('i',null,'·'),' 记'),h('span',null,'MEMORY ARCHIVE')),picker),h('div',{className:'sheet'},msg&&h('span',{className:'ms'},msg),h('div',{className:'mea'}),
   h('nav',null,nav.map(([k,t,n])=>h('a',{key:k,className:tab===k?'on':'',onClick:()=>go(k)},t,n?h('b',null,n):null))),
   tab==='ov'?Ov():tab==='en'?En():tab==='pd'?Pd():St()),Det()))
 }
 function apply(ctx){ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id:'mneme',label:'Mneme 记忆',order:54,inject:()=>({})},Page))}
 const mod={apply,inject:['slots']};Object.defineProperty(mod,Symbol.toStringTag,{value:'Module'});return mod
}})
