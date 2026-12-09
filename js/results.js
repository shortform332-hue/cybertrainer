import {getState, summary, resetProgress, storageAvailable} from './storage.js';

import {modules} from './catalog.js';

const names = Object.fromEntries(modules.map(m => [m.id, m.title]));
const missionNames = ['Подозрительная загрузка', 'Скрытый файл', 'Поиск подозрительных файлов',
  'Анализ системных журналов', 'Проверка целостности файлов', 'Проверка резервной копии'];

function textElement(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function metric(title, value, note) {
  return `<article class="result-box"><span>${title}</span><strong>${value}</strong><small>${note}</small></article>`;
}

export function renderResults(root) {
  const state = getState();
  const data = summary(state);
  root.innerHTML = `<section class="study-page">
    <header class="study-header"><h1>Статистика</h1><p>Ваши результаты и темы, к которым стоит вернуться.</p></header>
    <div class="result-metrics">
      ${metric('Всего баллов', data.points, 'Из ' + Object.values(data.modules).reduce((sum, m) => sum + m.max, 0) + ' возможных')}
      ${metric('Пройдено модулей', data.completed + ' / ' + modules.length, data.progress + '% программы')}
      ${metric('Точность ответов', data.accuracy + '%', data.right + ' верных из ' + data.answered)}
      ${metric('Успеваемость', data.performance + '%', data.level)}
    </div>
    <div class="study-columns">
      <section class="study-panel"><h2>Результаты по модулям</h2><p>Лучшие баллы в процентах от максимума каждого модуля.</p>
        <div class="result-bars"></div>
      </section>
      <section class="study-panel"><h2>Что повторить</h2><div class="study-recommendations"></div></section>
    </div>
    <section class="study-panel"><h2>Терминальные миссии</h2>
      <p>Пройдено ${data.missionCount} из ${data.modules.terminal.count} · ${data.terminalPoints} из ${data.modules.terminal.max} баллов</p>
      <ul class="mission-results">${missionNames.map((name,i) => `<li><span>${name}</span><b>${state.missions[i] ? state.missions[i].score + ' / 100' : 'Предстоит'}</b></li>`).join('')}</ul>
      <p>В завершённых расследованиях использовано подсказок — ${data.hints}. Обнаружено подозрительных файлов — ${data.found}.</p>
      <p class="known-commands"></p>
      <a class="study-link" href="terminal.html">Открыть терминал →</a>
    </section>
    <section class="study-panel"><h2>Последние попытки</h2>
      <div class="result-history"></div></section>
    <div class="study-reset"><span>Результаты хранятся в этом браузере.</span><button type="button">Сбросить прогресс</button></div>
  </section>`;
  if (!storageAvailable()) {
    root.querySelector('.study-reset span').textContent = 'Хранилище браузера недоступно. Результаты могут исчезнуть при переходе на другую страницу.';
  }
  root.querySelector('.known-commands').textContent = data.commands.length ?
    'Изученные команды — ' + data.commands.join(', ') : 'Здесь появятся команды из завершённых миссий.';
  root.querySelector('.result-bars').innerHTML = Object.entries(names).map(([id,name]) => {
    const row = data.modules[id];
    return `<div class="result-bar"><div><span>${name}</span><b>${row.score} / ${row.max} · ${row.percent}%</b></div>
      <progress value="${row.percent}" max="100" aria-label="${name}"></progress></div>`;
  }).join('');
  const recommendations = root.querySelector('.study-recommendations');
  for (const [id, row] of Object.entries(state.quizzes)) {
    if (!row.errors.length) continue;
    const block = document.createElement('details');
    block.open = !recommendations.childElementCount;
    block.append(textElement('summary', names[id] + ' · ' + row.errors.length));
    const list = document.createElement('ul');
    row.errors.forEach(error => list.append(textElement('li', error)));
    block.append(list);
    recommendations.append(block);
  }
  if (data.missionCount && data.terminalPoints < data.missionCount * 100) {
    recommendations.append(textElement('p', 'Повторите миссии с результатом ниже 100. Перед карантином проверьте тип файла и сопоставьте его с описанием инцидента.'));
  }
  if (!recommendations.childElementCount) recommendations.append(textElement('p', data.answered ?
    'В последних завершённых тестах все ответы верны. Закрепите навыки в терминале.' :
    'Завершите тренажёр. Здесь появятся рекомендации по вашим ответам.'));
  const theory = textElement('a', 'Перейти к теории →');
  theory.className = 'study-link'; theory.href = 'theory.html';
  recommendations.append(theory);
  const history = root.querySelector('.result-history');
  if (state.history.length) {
    history.innerHTML = '<p>До десяти последних результатов в порядке прохождения.</p>' +
      state.history.map(({id,percent}) => `<div class="result-bar"><div><span>${names[id]}</span><b>${percent}%</b></div>
      <progress max="100" value="${percent}" aria-label="${names[id]}"></progress></div>`).join('');
  } else history.append(textElement('p', 'Завершите первую попытку, чтобы увидеть результат.'));
  root.querySelector('.study-reset button').onclick = () => {
    if (confirm('Удалить все сохранённые результаты CyberTrainer в этом браузере?')) {
      resetProgress();
      // Обновляем также общий счётчик в навигации.
      location.reload();
    }
  };
}
