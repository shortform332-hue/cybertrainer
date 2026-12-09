import { execute, startMission, goalsDone, score, answer, help } from './missions.js';
import { home } from './filesystem.js';
import { saveMission, getState } from './storage.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export async function renderTerminal(root) {
  let missions;
  try {
    const response = await fetch(new URL('../data/missions.json', import.meta.url));
    if (!response.ok) throw new Error();
    missions = await response.json();
  } catch {
    root.replaceChildren(element('p','Не удалось загрузить миссии. Проверьте соединение и обновите страницу.'));
    return;
  }
  const first = missions.findIndex((_, i) => !getState().missions[i]);
  openMission(Math.max(first,0));

  function openMission(index) {
    const config = missions[index];
    const state = startMission(config);
    let cursor = 0;
    let draft = '';
    root.innerHTML = `
      <section class="ct-lab">
        <div class="ct-mast"><div><p class="ct-eyebrow">Практическая лаборатория</p>
        <h1>Терминал</h1></div><label class="ct-picker">Выбор миссии<select></select></label></div>
        <div class="ct-brief"><div class="ct-eyebrow ct-case"></div><h2 class="ct-title"></h2><p class="ct-description"></p></div>
        <div class="ct-columns"><div class="ct-left">
          <div class="ct-window"><div class="ct-bar"><span aria-hidden="true">❯_</span> Консоль аналитика</div>
          <div class="ct-screen"><div class="ct-output" role="log" aria-live="polite"></div>
          <form class="ct-command"><label for="ct-input" class="ct-prompt"></label><input id="ct-input" aria-label="Команда терминала" autocomplete="off" autocapitalize="off" spellcheck="false"><button aria-label="Выполнить команду">↵</button></form></div></div>
          <details class="ct-help"><summary>Справочник команд</summary><pre></pre></details>
        </div><aside class="ct-side"><div class="ct-panel"><h3>Цели миссии</h3><div class="ct-progress"></div><progress value="0" max="1"></progress><ul></ul></div>
        <div class="ct-panel"><h3>Подсказки</h3><p class="ct-small">Каждая открытая подсказка уменьшает результат на 10 баллов.</p>
        <ol class="ct-hints"></ol><button class="ct-hint" type="button"></button></div></aside></div>
        <form class="ct-investigate" hidden><label for="ct-verdict"></label>
          <input id="ct-verdict" required autocomplete="off"><button>Проверить вывод</button><p role="status"></p></form>
        <div class="ct-finish" role="status" hidden></div>
        <div class="ct-controls"><button type="button" class="ct-restart">Начать миссию заново</button>
        <button type="button" class="ct-next" hidden>Следующая миссия →</button></div>
      </section>`;
    const q = selector => root.querySelector(selector);
    const select = q('select');
    missions.forEach((mission, i) => {
      const completed = Boolean(getState().missions[i]);
      select.add(new Option((i+1) + '. ' + mission.title + (completed ? ' ✓' : ''), i));
    });
    select.value = String(index);
    select.onchange = () => openMission(Number(select.value));
    q('.ct-case').textContent = 'Миссия ' + (index + 1) + ' / ' + missions.length + ' · ' + config.level + ' сложность';
    q('.ct-title').textContent = config.title;
    q('.ct-description').textContent = config.description;
    q('.ct-help pre').textContent = help;
    const screen = q('.ct-screen');
    const output = q('.ct-output');
    const input = q('#ct-input');
    function prompt() {
      const folder = state.cwd === home || state.cwd.startsWith(home + '/')
        ? '~' + state.cwd.slice(home.length) : state.cwd;
      return 'analyst@cybertrainer:' + folder + '$';
    }
    function write(text, kind) {
      output.append(element('div',text,'ct-line ct-' + kind));
      screen.scrollTop = screen.scrollHeight;
    }
    function update() {
      const done = goalsDone(state);
      const count = done.filter(Boolean).length;
      q('.ct-progress').textContent = count + ' из ' + done.length + ' выполнено';
      q('progress').max = done.length;
      q('progress').value = count;
      q('ul').replaceChildren(...config.goals.map((goal,i) => element('li',
        (done[i] ? '✓ ' : '○ ') + goal.label,done[i] ? 'ct-done' : '')));
      q('.ct-prompt').textContent = prompt();
      q('.ct-hint').textContent = state.hints === 3 ? 'Все подсказки открыты' : 'Подсказка ' + (state.hints + 1) + ' из 3';
      q('.ct-hint').disabled = state.hints >= 3;
      if (config.question && !state.finished) q('.ct-investigate').hidden = false;
      if (count === done.length && !state.finished) {
        state.finished = true;
        saveMission(index,{ score:score(state), hints:state.hints, commands:[...state.commands], found:[...state.found] });
        window.dispatchEvent(new Event('cybertrainer-progress'));
        q('.ct-finish').hidden = false;
        q('.ct-finish').textContent = 'Расследование завершено · ' + score(state) + ' / 100 баллов. ' + config.lesson;
        q('.ct-command').hidden = true;
        q('.ct-investigate').hidden = true;
        q('.ct-hint').disabled = true;
        q('.ct-next').hidden = false;
        select.selectedOptions[0].textContent = (index+1) + '. ' + config.title + ' ✓';
      }
      screen.scrollTop = screen.scrollHeight;
    }
    q('.ct-command').onsubmit = event => {
      event.preventDefault();
      const line = input.value.trim();
      if (!line || state.finished) return;
      write(prompt() + ' ' + line,'echo');
      const result = execute(state,line);
      if (result.clear) output.replaceChildren();
      else write(result.text,result.kind);
      input.value = '';
      cursor = state.history.length;
      draft = '';
      update();
      input.focus();
    };
    input.onkeydown = event => {
      if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      if (cursor === state.history.length) draft = input.value;
      cursor = Math.max(0, Math.min(state.history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = cursor === state.history.length ? draft : state.history[cursor];
      input.setSelectionRange(input.value.length,input.value.length);
    };
    if (config.question) {
      q('.ct-investigate label').textContent = config.question;
      q('.ct-investigate').onsubmit = event => {
        event.preventDefault();
        q('.ct-investigate p').textContent = answer(state,q('#ct-verdict').value);
        update();
      };
    }
    q('.ct-hint').onclick = () => {
      if (state.hints >= 3 || state.finished) return;
      q('.ct-hints').append(element('li',config.hints[state.hints++]));
      update();
    };
    q('.ct-restart').onclick = () => openMission(index);
    q('.ct-next').onclick = () => {
      if (index + 1 < missions.length) openMission(index + 1);
      else location.assign('results.html');
    };
    if (index + 1 === missions.length) q('.ct-next').textContent = 'Посмотреть статистику →';
    write('Учебная сессия открыта. Введите ls для обзора или help для справки.', 'info');
    update();
  }
}
