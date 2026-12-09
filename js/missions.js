import { home, resolvePath, createFilesystem, moveToQuarantine } from './filesystem.js';

export const help = [
  'help                     справка',
  'ls [-la] [каталог]       содержимое каталога',
  'cd [каталог]             переход (.. — вверх, ~ — домой)',
  'pwd                      текущий путь',
  'cat файл                 прочитать текст',
  'file файл                определить формат',
  'stat файл                показать метаданные',
  'find [путь] -name маска  найти по имени (* — любые символы)',
  'grep текст файл          найти строки в тексте',
  'sha256sum файл           показать контрольную сумму',
  'quarantine файл          учебная команда изоляции CyberTrainer',
  'history                  история ввода',
  'clear                    очистить экран'
].join('\n');

export function startMission(config) {
  return { config, fs: createFilesystem(config.files), cwd: home, events: new Set(),
    commands: new Set(), found: new Set(), history: [], hints: 0, mistakes: 0, finished: false };
}

export function goalsDone(state) {
  return state.config.goals.map(goal => goal.events.every(event => state.events.has(event)));
}

export function score(state) {
  return Math.max(0, 100 - 10 * state.hints - 15 * state.mistakes);
}

export function answer(state, value) {
  const ready = state.config.goals.filter(goal => !goal.events.includes('answer'))
    .every(goal => goal.events.every(event => state.events.has(event)));
  if (!ready) return 'Сначала соберите улики по остальным целям.';
  if (!state.config.answers.includes(value.trim())) return 'Ответ пока не совпадает с уликами. Проверьте записи ещё раз.';
  state.events.add('answer');
  return 'Вывод подтверждён.';
}

const badArgs = 'Проверьте аргументы команды. Форматы приведены в help.';
function requireValue(condition, message = badArgs) {
  if (!condition) throw new Error(message);
}

// Парсер понимает имена в кавычках. Никакая строка не передаётся оболочке ОС.
function parse(line) {
  const tokens = line.trim().match(/"[^"]*"|'[^']*'|[^\s"']+|["']/g) || [];
  requireValue(!tokens.includes('"') && !tokens.includes("'"), 'Закройте кавычки.');
  return tokens.map(token => ['"', "'"].includes(token[0]) ? token.slice(1,-1) : token);
}

function listDirectory(state, dir, details) {
  const label = dir === home ? '.' : dir.slice(home.length + 1);
  if (dir.startsWith(home)) {
    state.events.add('visit:' + label);
    state.events.add((details ? 'all:' : 'list:') + label);
    if (details && label !== '.') state.events.add('list:' + label);
  }
  const lines = [];
  for (const path of [...state.fs.directories, ...state.fs.files.keys()].sort()) {
    if (path === dir || resolvePath(path, '..') !== dir) continue;
    const name = path.split('/').pop();
    if (!details && name.startsWith('.')) continue;
    const file = state.fs.files.get(path);
    const prefix = details ? (file ? file.permissions + '  ' + file.size + ' Б' : 'drwxr-xr-x  каталог') + '  ' : '';
    lines.push(prefix + name + (file ? '' : '/'));
  }
  return lines.join('\n') || 'Каталог пуст.';
}

function run(state, command, args) {
  const path = name => resolvePath(state.cwd, name);
  const directory = name => {
    const dir = path(name);
    requireValue(state.fs.directories.has(dir), 'Каталог не найден.');
    return dir;
  };
  if (['pwd','history','clear','help'].includes(command)) {
    requireValue(!args.length);
    if (command === 'history') return state.history.map((line,i) => (i+1) + '  ' + line).join('\n');
    if (command === 'pwd') return state.cwd;
    return command === 'help' ? help : '';
  }
  if (command === 'cd') {
    requireValue(args.length <= 1);
    state.cwd = directory(args[0] || '~');
    if (state.cwd.startsWith(home + '/')) state.events.add('visit:' + state.cwd.slice(home.length + 1));
    return state.cwd;
  }
  if (command === 'ls') {
    const details = args[0] === '-la';
    const paths = details ? args.slice(1) : args;
    requireValue(paths.length <= 1 && !paths[0]?.startsWith('-'));
    return listDirectory(state, directory(paths[0]), details);
  }
  if (command === 'find') {
    if (args[0] === '-name') args.unshift('.');
    requireValue(args.length === 3 && args[1] === '-name' && args[2]);
    const dir = directory(args[0]);
    // Экранируем текст маски. Только звёздочка означает произвольный фрагмент.
    const fragments = args[2].split('*');
    function matches(name) {
      if (!name.startsWith(fragments[0]) || !name.endsWith(fragments.at(-1))) return false;
      if (fragments.length === 1) return name === fragments[0];
      let offset = fragments[0].length;
      for (const fragment of fragments.slice(1,-1)) {
        const index = name.indexOf(fragment, offset);
        if (index < 0) return false;
        offset = index + fragment.length;
      }
      return offset <= name.length - fragments.at(-1).length;
    }
    const files = [...state.fs.files.values()].filter(file =>
      file.path.startsWith(dir === '/' ? '/' : dir + '/') && matches(file.name));
    for (const file of files) state.events.add('find:' + file.id);
    return files.map(file => file.path).join('\n') || 'Совпадений нет.';
  }
  requireValue(['cat','file','stat','sha256sum','quarantine','grep'].includes(command),'Неизвестная команда. Введите help для справки.');
  requireValue(args.length === (command === 'grep' ? 2 : 1));
  const file = state.fs.files.get(path(args.at(-1)));
  requireValue(file, 'Файл не найден. Проверьте путь через pwd и ls.');
  const event = command + ':' + file.id;
  if (command === 'grep' || command === 'cat') {
    requireValue(file.content !== null, 'Этот объект не содержит доступного текста.');
    if (command === 'grep') {
      requireValue(args[0].length > 0);
      const lines = file.content.split('\n').filter(line => line.includes(args[0]));
      if (lines.length && lines.every(line => line.includes('ОТКАЗ'))) state.events.add('match:' + file.id);
      return lines.join('\n') || 'Совпадений нет.';
    }
    state.events.add(event);
    return file.content;
  }
  if (command === 'quarantine') {
    requireValue(!file.path.startsWith(home + '/Quarantine/'), 'Файл уже в карантине.');
    const checks = state.config.requirements[file.id] || [];
    requireValue(checks.every(check => state.events.has(check + ':' + file.id)), 'Недостаточно улик. Исследуйте файл по целям миссии.');
    moveToQuarantine(state.fs,file);
    state.events.add(event);
    if (file.evidence) {
      state.found.add(file.id);
      return 'Подтверждённый объект изолирован: ' + file.path;
    }
    state.mistakes++;
    return 'Обычный файл помещён в карантин (−15 баллов). Он доступен в ~/Quarantine.';
  }
  state.events.add(event);
  if (command === 'file') return file.name + ': ' + file.type;
  if (command === 'sha256sum') return file.sha256 + '  ' + file.name;
  return [file.path, 'Тип: ' + file.type, 'Размер: ' + file.size + ' Б', 'Права: ' + file.permissions,
    'Создан: ' + file.created, 'Изменён: ' + file.modified].join('\n');
}

export function execute(state,line) {
  if (!line.trim() || state.finished) return {text:'',kind:'info'};
  state.history.push(line);
  try {
    const [command,...args] = parse(line);
    const before = state.mistakes;
    const text = run(state,command,args);
    state.commands.add(command);
    return {text, clear:command === 'clear', kind:state.mistakes > before ? 'warning' : 'output'};
  } catch (error) {
    return {text:error.message, kind:'error'};
  }
}
