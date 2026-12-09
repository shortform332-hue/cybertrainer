// Это учебная эвристика. Значение существует только в поле ввода и в памяти страницы.
export function assessPassword(value) {
  if (!value) return {score: 0, label: 'Введите учебный пример', tips: []};
  const text = value.toLowerCase();
  const length = Array.from(text).length;
  const types = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter(rule => rule.test(value)).length;
  const common = /password|пароль|qwerty|йцукен|admin|letmein|123456|p[a@]ssw[o0]rd/.test(text);
  const runs = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'йцукенгшщзхъ'];
  const sequence = runs.some(run => [run, [...run].reverse().join('')].some(line => {
    for (let i = 0; i <= line.length - 4; i++) {
      if (text.includes(line.slice(i, i + 4))) return true;
    }
    return false;
  }));
  const repeated = /(.{1,8})\1{2,}/u.test(text) || new Set(text).size <= 3;
  const tips = [];
  if (length < 16) tips.push('Увеличьте длину, например до 16 символов или нескольких случайных слов.');
  if (common) tips.push('Замените распространённое слово или комбинацию.');
  if (sequence) tips.push('Уберите последовательности букв, цифр и соседних клавиш.');
  if (repeated) tips.push('Замените повторяющийся фрагмент независимыми символами.');
  if (types < 2 && length < 20) tips.push('Добавьте разнообразие или используйте длинную случайную фразу.');
  let score = length < 8 ? 1 : length < 12 ? 2 : length < 16 ? 3 : 4;
  if (types < 2 && length < 20) score = Math.min(score, 2);
  if (common || repeated) score = Math.min(score, 1);
  if (sequence) score = Math.min(score, 2);
  return {score, label: ['','Слабый','Требует улучшения','Средний','Сильный по учебной оценке'][score], tips};
}

export function randomPassword() {
  // 64 равновероятных символа: остаток от деления байта на 64 не вносит смещения.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), n => alphabet[n % 64]).join('');
}

export function addPasswordLab(parent) {
  const panel = document.createElement('section');
  panel.className = 'panel quiz-lab';
  panel.innerHTML = `<h2>Лаборатория паролей</h2>
    <p>Используйте выдуманный пример. Не вводите настоящий пароль.</p>
    <label for="sample-password">Учебный пароль</label>
    <input id="sample-password" type="text" autocomplete="off" spellcheck="false" maxlength="160" placeholder="Придумайте комбинацию">
    <div class="strength"><span></span></div><strong class="rating" aria-live="polite"></strong>
    <ul class="advice"></ul><div class="quiz-tools"><button class="btn generate">Сгенерировать</button>
    <button class="btn copy" disabled>Скопировать</button></div><small role="status"></small>`;
  parent.append(panel);
  const input = panel.querySelector('input');
  const copy = panel.querySelector('.copy');
  const notice = panel.querySelector('small');
  function update() {
    const result = assessPassword(input.value);
    const meter = panel.querySelector('.strength span');
    meter.style.width = result.score * 25 + '%';
    meter.style.background = ['transparent','#ef6666','#f59e0b','#38bdf8','#22c55e'][result.score];
    panel.querySelector('.rating').textContent = result.label;
    panel.querySelector('.advice').replaceChildren(...result.tips.map(tip => {
      const item = document.createElement('li');
      item.textContent = tip;
      return item;
    }));
    copy.disabled = !input.value;
    notice.textContent = '';
  }
  input.addEventListener('input', update);
  panel.querySelector('.generate').onclick = () => { input.value = randomPassword(); update(); };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      notice.textContent = 'Скопировано в буфер обмена.';
    } catch {
      input.select();
      notice.textContent = 'Текст выделен. Используйте команду копирования устройства.';
    }
  };
  update();
}
