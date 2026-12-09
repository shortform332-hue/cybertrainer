import {saveQuiz} from './storage.js';
import {addPasswordLab} from './password.js';

import {modules} from './catalog.js';

function element(parent, tag, className, content) {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  parent.append(node);
  return node;
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function context(card, question, id) {
  if (id !== 'mail' && id !== 'scam') return null;
  const frame = element(card, 'article', 'scenario ' + id);
  const top = element(frame, 'div', 'scenario-head');
  element(top, 'span', 'avatar', question.sender.charAt(0));
  const contact = element(top, 'div', 'contact');
  element(contact, 'strong', '', question.sender);
  element(contact, 'small', '', id === 'mail' ? question.address : 'Личные сообщения');
  if (id === 'mail') element(frame, 'h3', '', question.subject);
  return element(frame, 'p', 'scenario-body', question.body);
}

function showClue(body, question) {
  if (!body || !question.flag) return;
  const [before, after] = question.body.split(question.flag);
  body.replaceChildren(document.createTextNode(before));
  element(body, 'mark', '', question.flag);
  body.append(document.createTextNode(after));
}

export async function renderQuiz(root, id) {
  root.replaceChildren();
  const module = modules.find(item => item.id === id && item.id !== 'terminal');
  if (!module) {
    element(root, 'h1', '', 'Тренажёр не найден');
    element(root, 'a', 'btn', 'К каталогу').href = 'training.html';
    return;
  }
  element(root, 'a', 'quiz-back', '←  Все тренажёры').href = 'training.html';
  element(root, 'h1', 'quiz-title', module.title);
  if (id === 'caesar') {
    element(root, 'a', 'quiz-back', 'Повторить правило сдвига').href = 'theory.html#caesar';
    element(root, 'p', 'cipher-alphabet', 'А Б В Г Д Е Ё Ж З И Й К Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ Ъ Ы Ь Э Ю Я');
  }
  const area = element(root, 'section', 'quiz-area', 'Загружаем задания…');
  let questions;
  try {
    const response = await fetch(new URL('../data/questions.json', import.meta.url));
    if (!response.ok) throw new Error();
    questions = (await response.json())[id];
    if (!Array.isArray(questions) || !questions.length) throw new Error();
  } catch {
    area.textContent = 'Не удалось загрузить задания. Проверьте подключение и запуск через HTTP.';
    element(area, 'button', 'btn', 'Повторить загрузку').onclick = () => renderQuiz(root, id);
    return;
  }
  if (id === 'final') questions = shuffled(questions);
  if (id === 'password') addPasswordLab(root);
  let index = 0;
  let correct = 0;
  const mistakes = [];

  function showResult() {
    saveQuiz(id, {correct, total: questions.length, errors: mistakes.map(item => item.explanation)});
    area.replaceChildren();
    const card = element(area, 'section', 'panel quiz-card');
    const heading = element(card, 'h2', '', 'Модуль пройден');
    heading.tabIndex = -1;
    heading.focus();
    element(card, 'strong', 'quiz-score', correct + ' / ' + questions.length);
    element(card, 'p', '', 'Правильных ответов · ' + correct * 10 + ' баллов за прохождение');
    if (mistakes.length) {
      element(card, 'h3', '', 'Разбор ошибок');
      for (const item of mistakes) {
        const details = element(card, 'details', 'quiz-review');
        element(details, 'summary', '', item.subject || item.body || item.prompt);
        element(details, 'p', '', 'Ваш ответ — ' + item.chosen);
        element(details, 'p', '', 'Правильный ответ — ' + item.options[item.answer]);
        element(details, 'p', '', item.explanation);
      }
    } else element(card, 'p', '', 'Все решения верны. Можно переходить к следующему модулю.');
    const actions = element(card, 'div', 'quiz-tools');
    element(actions, 'a', 'btn primary', 'Моя статистика').href = 'results.html';
    element(actions, 'button', 'btn', 'Пройти ещё раз').onclick = () => renderQuiz(root, id);
  }

  function showQuestion() {
    const question = questions[index];
    area.replaceChildren();
    const card = element(area, 'div', 'panel quiz-card');
    const meta = element(card, 'div', 'quiz-meta');
    element(meta, 'span', '', 'Задание ' + (index + 1) + ' из ' + questions.length);
    element(meta, 'span', '', correct * 10 + ' баллов');
    const track = element(card, 'div', 'quiz-track');
    element(track, 'span', '').style.width = (index / questions.length * 100) + '%';
    const body = context(card, question, id);
    const title = element(card, 'h2', '', question.prompt);
    title.tabIndex = -1;
    if (index > 0) title.focus();
    const options = element(card, 'div', 'quiz-options');
    const feedback = element(card, 'div', 'quiz-feedback');
    feedback.setAttribute('aria-live', 'polite');
    let answered = false;
    const choices = question.options.map((value, number) => ({value, number}));
    for (const choice of shuffled(choices)) {
      const button = element(options, 'button', 'quiz-option', choice.value);
      button.dataset.number = choice.number;
      button.onclick = () => {
        if (answered) return;
        answered = true;
        const success = choice.number === question.answer;
        if (success) correct++;
        else mistakes.push({...question, chosen: choice.value});
        for (const b of options.children) {
          b.disabled = true;
          if (Number(b.dataset.number) === question.answer) b.classList.add('right');
        }
        if (!success) button.classList.add('wrong');
        showClue(body, question);
        track.firstElementChild.style.width = (index + 1) / questions.length * 100 + '%';
        meta.lastElementChild.textContent = correct * 10 + ' баллов';
        element(feedback, 'strong', success ? 'good' : 'bad', success ? 'Верно · +10 баллов' : 'Ответ неверный');
        if (!success) element(feedback, 'p', '', 'Правильный ответ — ' + question.options[question.answer]);
        element(feedback, 'p', '', question.explanation);
        const last = index + 1 === questions.length;
        const next = element(card, 'button', 'btn primary quiz-next', last ? 'Посмотреть результат' : 'Следующее задание →');
        next.onclick = () => {
          next.disabled = true;
          index++;
          if (last) showResult();
          else showQuestion();
        };
        next.focus({preventScroll:true});
      };
    }
  }
  showQuestion();
}
