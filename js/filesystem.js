// Виртуальные пути всегда разбираются относительно текущей папки симуляции.
export const home = '/home/analyst';

export function resolvePath(cwd, path = '.') {
  if (path === '~' || path.startsWith('~/')) path = home + path.slice(1);
  const parts = (path.startsWith('/') ? path : cwd + '/' + path).split('/');
  const stack = [];
  for (const part of parts) {
    if (part === '..') stack.pop();
    else if (part && part !== '.') stack.push(part);
  }
  return '/' + stack.join('/');
}

export function createFilesystem(records) {
  const files = new Map();
  const directories = new Set(['/', '/home', home, home + '/Quarantine']);
  for (const record of records) {
    const file = { ...record, id: record.path.slice(home.length + 1) };
    files.set(file.path, file);
    let path = file.path;
    while (path !== '/') {
      path = resolvePath(path, '..');
      directories.add(path);
    }
  }
  return { files, directories };
}

export function moveToQuarantine(fs, file) {
  fs.files.delete(file.path);
  let name = file.name;
  let index = 1;
  while (fs.files.has(home + '/Quarantine/' + name)) name = file.name + '.' + index++;
  file.path = home + '/Quarantine/' + name;
  file.name = name;
  fs.files.set(file.path, file);
}
