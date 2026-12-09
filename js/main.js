import {icon} from './icons.js';
import {modules,moduleUrl} from './catalog.js';
import {summary} from './storage.js';

const page = document.body.dataset.page;
const root = document.querySelector('#content');
const nav = [
 ['index','home','Главная'],['theory','book','Теория'],['training','layers','Тренажёры'],
 ['terminal','terminal','Терминал'],['results','chart','Статистика']
];
const current = nav.find(([id])=>id===(page==='quiz'?'training':page));
function shell(){
 const stats=summary();
 document.querySelector('#sidebar').innerHTML=`
 <a href="index.html" class="brand"><img src="assets/icons/logo.svg" alt="" width="34"><span>Cyber<span>Trainer</span></span></a>
 <div class="nav-caption">Рабочее пространство</div>
 <nav aria-label="Основная навигация">${nav.map(([id,glyph,label])=>`<a href="${id}.html" ${id===current[0]?'aria-current="page"':''}>${icon(glyph)}${label}</a>`).join('')}</nav>
 <div class="side-bottom"><div class="path-label">${icon('activity',16)} Прогресс обучения <b>${stats.progress}%</b></div><div class="track"><i style="width:${stats.progress}%"></i></div><small>Пройдено модулей · ${stats.completed} из ${modules.length}</small>
 <div class="profile"><span class="avatar">${icon('user')}</span><div><strong>Ученик</strong><small>${stats.level}</small></div></div></div>`;
 document.querySelector('#topbar').innerHTML=`<button class="mobile-menu" aria-label="Открыть меню" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button><span class="crumb">${icon('folder',16)} Платформа</span><span class="slash">/</span><strong>${current[2]}</strong><span class="env"><i></i> Учебная среда</span><button class="nav-shade" aria-label="Закрыть меню" tabindex="-1" hidden></button>`;
 const toggle=document.querySelector('.mobile-menu');
 const sidebar=document.querySelector('#sidebar');
 const shade=document.querySelector('.nav-shade');
 function setMenu(open){
   document.body.classList.toggle('nav-open',open);
   toggle.setAttribute('aria-expanded',String(open));
   toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
   shade.hidden=!open;
   root.inert=open;
   if(open) sidebar.querySelector('[aria-current]').focus();
   else if(toggle.offsetWidth) toggle.focus();
 }
 toggle.onclick=()=>setMenu(shade.hidden);
 shade.onclick=()=>setMenu(false);
 document.onkeydown=event=>{
   if(shade.hidden) return;
   if(event.key==='Escape') setMenu(false);
   if(event.key==='Tab'){
     const first=sidebar.querySelector('a');
     if(event.shiftKey && document.activeElement===first){event.preventDefault();toggle.focus()}
     if(!event.shiftKey && document.activeElement===toggle){event.preventDefault();first.focus()}
   }
 };
 window.onresize=()=>{if(innerWidth>700 && !shade.hidden)setMenu(false)};

}
function cards(catalog=false){
 const stats=summary();
 return `<div class="cards">${modules.map(m=>{
 const result=stats.modules[m.id];
 const finished=m.id==='terminal'?stats.missionCount:result.covered;
 return `<a class="module-card ${m.color}" href="${moduleUrl(m.id)}"><div class="card-top"><span class="card-diagram" aria-hidden="true">${icon(m.icon,70)}</span><span class="tile">${icon(m.icon,25)}</span><span class="count">${m.count} ${m.unit}</span></div><h3>${m.title}</h3><p>${m.desc}</p>${catalog?`<small>Лучший результат · ${result.score} / ${result.max}</small><small>Пройдено · ${finished} из ${m.count}</small><div class="track"><i style="width:${100*finished/m.count}%"></i></div>`:''}<div class="card-foot"><span>${result.completed?'Пройти ещё раз':'Открыть модуль'}</span>${icon('arrow',16)}</div></a>`;
 }).join('')}</div>`;
}
function home(){
 const s=summary();
 root.innerHTML=`<section class="hero"><div class="hero-copy"><div class="hero-tag"><span></span> Интерактивный практикум</div>
 <h1>Лаборатория<br>кибербезопасности</h1><p>Учитесь распознавать цифровые угрозы<br class="wide"> и защищать себя на практике.</p>
 <a class="btn primary" href="theory.html">Начать обучение ${icon('arrow',17)}</a></div><img class="hero-art" src="assets/shield.svg" alt=""></section>
 <div class="metrics">
 ${metric('layers','violet','Пройдено модулей',s.completed,'/ '+modules.length)}
 ${metric('trophy','orange','Набрано баллов',s.points,'баллов')}
 ${metric('target','mint','Точность ответов',s.answered?s.accuracy:'—',s.answered?'%':'')}
 </div>
 <section><div class="section-head"><div><h2>Учебные модули</h2><p>Выберите тему для практики</p></div><a href="training.html">Все тренажёры ${icon('arrow',15)}</a></div>${cards()}</section>
 <section class="note panel"><h3>Зачем тренироваться?</h3><p>Поддельное письмо может выглядеть как настоящее. Практика помогает заметить детали и проверить просьбу до того, как вы передадите данные.</p></section>`;
}
function metric(glyph,color,title,value,unit){
 return `<div class="metric ${color}"><span class="metric-icon">${icon(glyph,22)}</span><div><small>${title}</small><strong>${value} <em>${unit}</em></strong></div></div>`;
}
async function start(){
 shell();
 if(page==='index') return home();
 if(page==='training'){root.innerHTML=`<div class="page-title"><h1>Тренажёры</h1><p>Выберите модуль и проверьте свои навыки.</p></div>${cards(true)}`;return}
 if(page==='terminal')return (await import('./terminal.js')).renderTerminal(root);
 if(page==='results')return (await import('./results.js')).renderResults(root);
 if(page==='theory')return (await import('./theory.js')).renderTheory(root);
 const id=new URLSearchParams(location.search).get('module')||'final';
 return (await import('./quiz.js')).renderQuiz(root,id);
}
start().catch(error=>{console.error(error);root.innerHTML='<section class="panel"><h2>Не удалось открыть занятие</h2><p>Проверьте соединение и откройте страницу через локальный HTTP-сервер.</p><button class="btn">Повторить</button></section>';root.querySelector('button').onclick=()=>location.reload()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('cybertrainer-progress',shell);
