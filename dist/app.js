'use strict';

const $ = id => document.getElementById(id);
const taskPrefix = 'meow.task.';
const priorities = { high: 'Высокая', medium: 'Средняя', low: 'Низкая' };
const rank = { high: 0, medium: 1, low: 2 };
const shortDate = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' });
const datedYear = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' });
const portrait = document.querySelector('.portrait');
const editor = $('editor');
let selected = dateKey(new Date());
let editing = null;
let lastDeleted = null;
let toastTimer;
let themeTimer;

function dateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function validDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && day >= '0001-01-01' && dateKey(new Date(day + 'T12:00:00')) === day;
}

function notify(message, deleted = null) {
  clearTimeout(toastTimer);
  lastDeleted = deleted;
  $('message').textContent = message;
  $('undo').hidden = !deleted;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; lastDeleted = null; }, deleted ? 10000 : 4500);
}

function readTask(id) {
  const raw = localStorage.getItem(taskPrefix + id);
  if (!raw) return null;
  try {
    const task = JSON.parse(raw);
    if (task?.id === id && typeof task.title === 'string' && validDay(task.day)
        && Object.hasOwn(priorities, task.priority) && typeof task.note === 'string') {
      task.time = typeof task.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(task.time) ? task.time : '';
      return task;
    }
  } catch { /* Leave an unreadable entry untouched. */ }
  return null;
}

function saveTask(task) {
  try {
    localStorage.setItem(taskPrefix + task.id, JSON.stringify(task));
    return true;
  } catch {
    notify('Браузер не смог сохранить изменения. Проверьте доступное место и настройки хранилища.');
    return false;
  }
}

function newTask(title) {
  return { id: crypto.randomUUID(), title, priority: 'medium', note: '', done: false, day: selected, time: '', created: Date.now() };
}

function selectDay(day) {
  if (!validDay(day)) return;
  selected = day;
  render();
}

function renderDate() {
  const date = new Date(selected + 'T12:00:00');
  const now = new Date();
  const isToday = selected === dateKey(now);
  $('day-heading').textContent = isToday ? 'Сегодня' : 'Мои задачи';
  const formatter = date.getFullYear() === now.getFullYear() ? shortDate : datedYear;
  $('date-label').textContent = formatter.format(date);
  $('jump').value = selected;
  $('today').hidden = isToday;
}

function icon(name) {
  return '<svg aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
}

function formatRemaining(deadline, now) {
  const remaining = deadline - now;
  if (remaining < 0) return 'Время прошло';
  if (remaining < 60_000) return 'Меньше минуты';

  const minutes = Math.floor(remaining / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days) return 'Через ' + days + ' д' + (hours % 24 ? ' ' + hours % 24 + ' ч' : '');
  if (hours) return 'Через ' + hours + ' ч' + (minutes % 60 ? ' ' + minutes % 60 + ' мин' : '');
  return 'Через ' + minutes + ' мин';
}

function updateCountdowns() {
  const now = Date.now();
  for (const countdown of $('tasks').querySelectorAll('[data-deadline]')) {
    const text = formatRemaining(Number(countdown.dataset.deadline), now);
    if (countdown.textContent !== text) countdown.textContent = text;
  }
}

function taskRow(task) {
  const row = document.createElement('li');
  row.className = task.done ? 'task done' : 'task';
  row.dataset.id = task.id;
  const toggle = document.createElement('button');
  toggle.className = 'toggle';
  toggle.setAttribute('aria-label', 'Выполнено: ' + task.title);
  toggle.setAttribute('aria-pressed', String(task.done));
  toggle.innerHTML = '<span>' + icon('check') + '</span>';
  const open = document.createElement('button');
  open.className = 'task-open';
  open.setAttribute('aria-label', 'Открыть задачу: ' + task.title + (task.time ? ', в ' + task.time : ''));
  open.innerHTML = '<span class="task-title"></span><span class="task-meta"><span class="priority"></span></span>';
  open.firstChild.textContent = task.title;
  const meta = open.lastChild;
  meta.firstChild.textContent = priorities[task.priority];
  meta.firstChild.classList.add(task.priority);
  if (task.time) {
    const time = document.createElement('time');
    time.dateTime = task.day + 'T' + task.time;
    time.className = 'task-time';
    time.innerHTML = icon('bell');
    time.append('в ' + task.time);
    meta.prepend(time);
    if (!task.done) {
      const countdown = document.createElement('span');
      countdown.className = 'countdown';
      countdown.id = 'countdown-' + task.id;
      countdown.dataset.deadline = new Date(time.dateTime).getTime();
      open.setAttribute('aria-describedby', countdown.id);
      time.after(countdown);
    }
  }
  if (task.note.trim()) {
    const preview = document.createElement('span');
    preview.className = 'note-preview';
    preview.innerHTML = icon('note') + '<span></span>';
    preview.lastChild.textContent = task.note.trim().split('\n')[0];
    open.append(preview);
  }
  const remove = document.createElement('button');
  remove.className = 'remove';
  remove.type = 'button';
  remove.setAttribute('aria-label', 'Удалить задачу: ' + task.title);
  remove.title = 'Удалить задачу';
  remove.innerHTML = icon('trash') + '<span>Удалить</span>';
  row.append(toggle, open, remove);
  return row;
}

function render() {
  const tasks = [];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(taskPrefix)) continue;
      const task = readTask(key.slice(taskPrefix.length));
      if (task) tasks.push(task);
    }
  } catch { notify('Хранилище браузера недоступно. Разрешите сохранение данных для этого сайта.'); }
  const focused = document.activeElement;
  const focusedId = focused.closest('.task')?.dataset.id;
  renderDate();
  const list = tasks.filter(task => task.day === selected);
  const sort = $('sort').value;
  list.sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    if (sort === 'time' && a.time !== b.time) {
      return (a.time || '24:00').localeCompare(b.time || '24:00');
    }
    if (sort === 'priority' && a.priority !== b.priority) return rank[a.priority] - rank[b.priority];
    return sort === 'old' ? a.created - b.created : b.created - a.created;
  });
  $('tasks').replaceChildren(...list.map(taskRow));
  updateCountdowns();
  $('count').textContent = list.length;
  document.querySelector('.list-head').hidden = list.length === 0;
  document.querySelector('.sort').hidden = list.length < 2;
  $('empty').hidden = list.length > 0;
  $('progress').hidden = list.length === 0;
  const done = list.filter(task => task.done).length;
  $('progress-text').textContent = 'Готово ' + done + ' из ' + list.length;
  const progress = document.querySelector('progress');
  progress.max = list.length || 1;
  progress.value = done;
  if (focusedId) focusTask(focusedId, '.' + focused.className);
}

function focusTask(id, control = '.task-open') {
  const row = [...$('tasks').children].find(item => item.dataset.id === id);
  (row?.querySelector(control) ?? $('new-title')).focus({ preventScroll: true });
}

function changeTheme(theme, animate) {
  clearTimeout(themeTimer);
  const dark = theme === 'dark';
  const changed = document.documentElement.dataset.theme !== theme;
  document.documentElement.dataset.theme = theme;
  $('theme').setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? '#211e26' : '#fcf8f6';
  const finalFrame = dark ? 'black-night' : 'silver-day';
  portrait.setAttribute('aria-label', dark ? 'Чёрный котик у вечернего окна смотрит вправо' : 'Серо-белый котик под сакурой смотрит влево');
  if (animate && changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    portrait.dataset.frame = dark ? 'silver-night' : 'black-day';
    themeTimer = setTimeout(() => { portrait.dataset.frame = finalFrame; }, 340);
  } else portrait.dataset.frame = finalFrame;
}

function openEditor(task) {
  editing = task;
  $('edit-title').value = task.title;
  $('edit-title').setCustomValidity('');
  $('edit-date').value = task.day;
  $('edit-time').value = task.time;
  $('clear-time').hidden = !task.time;
  $('edit-priority').value = task.priority;
  $('edit-note').value = task.note;
  editor.showModal();
  $('close').focus();
}

$('theme').onclick = () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  changeTheme(theme, true);
  try { localStorage.setItem('meow.theme', theme); } catch {}
};
$('today').onclick = () => selectDay(dateKey(new Date()));
$('jump').onchange = e => {
  if (validDay(e.target.value)) selectDay(e.target.value);
  else e.target.value = selected;
};
const showCalendar = () => {
  try { $('jump').showPicker?.(); } catch { /* The native input handles its own activation. */ }
};
$('jump').onclick = showCalendar;
$('jump').onkeydown = event => {
  if ((event.key === 'Enter' || event.key === ' ') && $('jump').showPicker) {
    event.preventDefault();
    showCalendar();
  }
};
$('sort').onchange = () => {
  try { localStorage.setItem('meow.sort', $('sort').value); } catch {}
  render();
};

function titleValue(input) {
  const value = input.value.trim();
  input.setCustomValidity(value ? '' : 'Введите название задачи.');
  if (!value) input.reportValidity();
  return value;
}
for (const id of ['edit-title', 'new-title']) $(id).oninput = e => e.target.setCustomValidity('');
$('quick-add').onsubmit = e => {
  e.preventDefault();
  const title = titleValue($('new-title'));
  if (!title || !saveTask(newTask(title))) return;
  $('quick-add').reset();
  render();
  $('new-title').focus();
};
$('tasks').onclick = e => {
  const row = e.target.closest('.task');
  if (!row) return;
  const task = readTask(row.dataset.id);
  if (!task) return render();
  if (e.target.closest('.toggle')) {
    if (saveTask({ ...task, done: !task.done })) render();
  } else if (e.target.closest('.remove')) {
    deleteTask(task.id);
  } else if (e.target.closest('.task-open')) openEditor(task);
};
$('close').onclick = () => editor.close();
$('edit-time').oninput = e => { $('clear-time').hidden = !e.target.value; };
$('clear-time').onclick = () => {
  $('edit-time').value = '';
  $('clear-time').hidden = true;
  $('edit-time').focus();
};
editor.onclose = () => {
  if (editing) focusTask(editing.id);
  editing = null;
};
$('edit-form').onsubmit = e => {
  e.preventDefault();
  const title = titleValue($('edit-title'));
  if (!title || !editing) return;
  const latest = readTask(editing.id);
  if (!latest) {
    editor.close();
    notify('Эта задача была удалена в другой вкладке.');
    return;
  }
  const fields = {
    title,
    day: $('edit-date').value,
    time: $('edit-time').value,
    priority: $('edit-priority').value,
    note: $('edit-note').value
  };
  for (const [field, value] of Object.entries(fields)) {
    if (value !== editing[field]) latest[field] = value;
  }
  if (!saveTask(latest)) return;
  editor.close();
  selectDay(latest.day);
};
function deleteTask(id) {
  const latest = readTask(id);
  try { localStorage.removeItem(taskPrefix + id); }
  catch { notify('Не удалось удалить задачу из хранилища.'); return; }
  if (editor.open) editor.close();
  render();
  if (latest) notify('Задача удалена', latest);
}

$('delete-task').onclick = () => deleteTask(editing.id);
$('undo').onclick = () => {
  if (!lastDeleted || !saveTask(lastDeleted)) return;
  selectDay(lastDeleted.day);
  notify('Задача восстановлена');
};
window.addEventListener('storage', e => {
  if (!e.key || e.key.startsWith(taskPrefix)) render();
  if (e.key === 'meow.theme') changeTheme(e.newValue === 'dark' ? 'dark' : 'light', true);
});
try {
  const savedSort = localStorage.getItem('meow.sort');
  if (['time', 'priority', 'new', 'old'].includes(savedSort)) $('sort').value = savedSort;
} catch {}
changeTheme(document.documentElement.dataset.theme, false);
render();
setInterval(updateCountdowns, 1000);
document.addEventListener('visibilitychange', updateCountdowns);
