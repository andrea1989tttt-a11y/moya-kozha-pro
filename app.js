'use strict';

const key = 'moya-kozha-pro-v1';
const byId = id => document.getElementById(id);
const sections = ['home', 'quiz', 'result', 'ritual', 'diary'];
const emptyData = () => ({ theme: 'rose', answers: [], completed: false, rituals: {}, diaryStart: null, diary: {} });
const warning = byId('storage-warning');
const dataFeedback = byId('data-feedback');
const feedback = byId('feedback');
let data = emptyData();
let questionIndex = 0;
let diaryDate;
let visibleDiaryStart;
let diaryDrafts = new Map();
let activeSection;

function storageError() {
  warning.hidden = false;
  warning.textContent = 'Хранилище браузера недоступно. Изменения могут исчезнуть после закрытия страницы. При необходимости скачайте экспорт.';
}

try {
  const stored = localStorage.getItem(key);
  if (stored) data = { ...emptyData(), ...JSON.parse(stored) };
} catch {
  storageError();
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    warning.hidden = true;
    return true;
  } catch {
    storageError();
    return false;
  }
}

function theme() {
  document.documentElement.dataset.theme = data.theme;
  byId('theme').value = data.theme;
}

byId('theme').addEventListener('change', event => {
  data.theme = event.target.value;
  theme();
  save();
});

const questions = [
  ['Как кожа обычно ощущается после умывания?', ['Комфортно', 'Иногда стягивает', 'Ощущения меняются']],
  ['Сколько времени удобно отводить на уход?', ['Хочу самый короткий ритуал', 'Готова или готов к нескольким шагам', 'Зависит от дня']],
  ['Какую текстуру увлажняющего ухода вы предпочитаете?', ['Лёгкую', 'Более плотную', 'Пока не знаю']],
  ['Как вы относитесь к отдушкам в уходе?', ['Предпочитаю без отдушки', 'Мне подходят средства с ароматом', 'Нет предпочтения']],
  ['Нужно ли вам вечером снимать макияж или стойкое солнцезащитное средство?', ['Часто', 'Иногда', 'Редко или никогда']],
  ['Как часто вы вспоминаете о SPF, когда выходите днём?', ['Обычно вспоминаю', 'Иногда забываю', 'Пока нет привычки']],
  ['Что хотите упростить в первую очередь?', ['Весь ритуал', 'Вечернее очищение', 'Утренний шаг с SPF', 'Выбор комфортного увлажнения']]
];

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function button(label, action, className) {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function link(label, target, className = 'button') {
  const node = element('a', label, className);
  node.href = '#' + target;
  return node;
}

function restartQuiz() {
  data.answers = [];
  data.completed = false;
  questionIndex = 0;
  save();
  if (activeSection === 'quiz') renderQuiz(true);
  else location.hash = 'quiz';
}

function renderQuiz(focus = false) {
  const panel = byId('quiz-content');
  if (data.completed) {
    panel.replaceChildren(element('h2', 'Анкета заполнена'), link('Открыть мой уход', 'result', 'button primary'), document.createTextNode(' '), button('Пройти заново', restartQuiz));
    return;
  }
  const [prompt, options] = questions[questionIndex];
  const step = 'Вопрос ' + (questionIndex + 1) + ' из ' + questions.length;
  const form = element('form');
  const progress = element('progress');
  progress.max = questions.length;
  progress.value = questionIndex + 1;
  progress.setAttribute('aria-label', step);
  const group = element('fieldset');
  const legend = element('legend', prompt);
  legend.tabIndex = -1;
  group.append(legend);
  options.forEach((option, index) => {
    const label = element('label', '', 'choice');
    const input = element('input');
    input.type = 'radio';
    input.name = 'answer';
    input.value = index;
    input.required = true;
    input.checked = data.answers[questionIndex] === index;
    input.addEventListener('change', () => {
      data.answers[questionIndex] = index;
      save();
    });
    label.append(input, document.createTextNode(option));
    group.append(label);
  });
  const actions = element('div', '', 'actions');
  if (questionIndex > 0) actions.append(button('Назад', () => {
    questionIndex--;
    renderQuiz(true);
  }));
  const last = questionIndex === questions.length - 1;
  const next = element('button', last ? 'Посмотреть результат' : 'Далее', 'primary');
  next.type = 'submit';
  actions.append(next);
  form.append(group, actions);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (last) {
      data.completed = true;
      save();
      location.hash = 'result';
    } else {
      questionIndex++;
      renderQuiz(true);
    }
  });
  panel.replaceChildren(element('p', step), progress, form);
  if (focus) legend.focus();
}

const scenarios = [
  ['Короткий ритуал', 'Держите привычные средства рядом и выполняйте основные шаги в одном порядке.'],
  ['Вечернее очищение', 'Если нужно снять макияж или стойкое средство, выберите привычный деликатный способ и избегайте сильного трения.'],
  ['SPF в утреннем ритуале', 'Поставьте солнцезащитное средство рядом с увлажняющим, чтобы проще вспоминать о нём утром.'],
  ['Комфортное увлажнение', 'Выберите текстуру, которой удобно пользоваться ежедневно.']
];

function renderResult() {
  const panel = byId('result-content');
  if (!data.completed) {
    panel.replaceChildren(element('p', 'Ответьте на семь вопросов, чтобы получить карточку базового ухода.'), link('Открыть анкету', 'quiz', 'button primary'));
    return;
  }
  const [comfort, time, texture, fragrance, removing, spf, priority] = data.answers;
  const [title, intro] = scenarios[priority];
  const textureText = ['Попробуйте лёгкую текстуру.', 'Выберите более плотную текстуру, если она комфортна.', 'Ориентируйтесь на комфорт после нанесения.'][texture];
  const steps = element('ul');
  [
    'Очищение. Умывайтесь деликатно по потребности.' + (comfort === 1 ? ' Если после умывания стягивает, обратите внимание на комфорт и избегайте трения.' : '') + (removing !== 2 && priority !== 1 ? ' Вечером снимайте макияж или стойкое SPF-средство, если пользовались ими.' : ''),
    'Увлажнение. ' + textureText + (fragrance === 0 ? ' Подойдёт привычное средство без отдушки, если оно комфортно.' : ''),
    'Защита от солнца. Утром используйте SPF 30+ перед выходом на улицу.' + (spf !== 0 && priority !== 2 ? ' Добавьте этот шаг в привычную последовательность утреннего ухода.' : '')
  ].forEach(text => steps.append(element('li', text)));
  const actions = element('div', '', 'actions');
  actions.append(link('Открыть ритуал', 'ritual', 'button primary'), button('Пройти анкету заново', restartQuiz));
  panel.replaceChildren(element('h2', title), element('p', intro));
  if (time === 0 && priority !== 0) panel.append(element('p', 'Начните с короткой последовательности из базовых шагов.'));
  panel.append(steps, actions);
}

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

function fromKey(value) {
  const [year, month, day] = value.split('-');
  const isoYear = year.length > 4 ? '+' + year.padStart(6, '0') : year;
  return new Date(isoYear + '-' + month + '-' + day + 'T12:00:00');
}

function today() {
  return dateKey(new Date());
}

const longDate = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' });
const ritualDate = byId('ritual-date');
ritualDate.value = today();
const routines = [
  ['Утро', [['am-clean', 'Деликатное очищение по потребности'], ['am-moisture', 'Увлажнение'], ['am-spf', 'SPF 30+ перед выходом на улицу']]],
  ['Вечер', [['pm-clean', 'Деликатное очищение по потребности'], ['pm-moisture', 'Увлажнение']]]
];

function renderRitual() {
  const container = byId('ritual-content');
  const date = ritualDate.value;
  container.replaceChildren();
  if (!date || !ritualDate.validity.valid) {
    container.append(element('p', 'Выберите дату ухода.'));
    return;
  }
  routines.forEach(([title, steps]) => {
    const card = element('div', '', 'card');
    const count = element('p');
    const updateCount = () => {
      const checked = steps.filter(([id]) => data.rituals[date]?.[id]).length;
      count.textContent = 'Отмечено ' + checked + ' из ' + steps.length;
    };
    card.append(element('h2', title), count);
    steps.forEach(([id, text]) => {
      const label = element('label', '', 'choice');
      const input = element('input');
      input.type = 'checkbox';
      input.checked = Boolean(data.rituals[date]?.[id]);
      input.addEventListener('change', () => {
        data.rituals[date] ??= {};
        if (input.checked) data.rituals[date][id] = true;
        else delete data.rituals[date][id];
        if (!Object.keys(data.rituals[date]).length) delete data.rituals[date];
        save();
        updateCount();
      });
      label.append(input, document.createTextNode(text));
      card.append(label);
    });
    updateCount();
    container.append(card);
  });
}

let followToday = true;
ritualDate.addEventListener('change', () => {
  followToday = ritualDate.value === today();
  renderRitual();
});
byId('ritual-today').addEventListener('click', () => {
  followToday = true;
  ritualDate.value = today();
  renderRitual();
});
function refreshToday() {
  if (activeSection === 'ritual' && followToday && ritualDate.value !== today()) {
    ritualDate.value = today();
    renderRitual();
  }
}
window.addEventListener('focus', refreshToday);
window.setInterval(refreshToday, 30000);

function diaryDates() {
  const first = fromKey(data.diaryStart || today());
  return Array.from({ length: 30 }, (_, offset) => {
    const date = new Date(first);
    date.setDate(first.getDate() + offset);
    return dateKey(date);
  });
}

function renderDiary() {
  const dates = diaryDates();
  visibleDiaryStart = dates[0];
  if (!dates.includes(diaryDate)) diaryDate = dates.includes(today()) ? today() : dates[0];
  const filled = dates.filter(date => data.diary[date]).length;
  byId('diary-range').textContent = longDate.format(fromKey(dates[0])) + ' — ' + longDate.format(fromKey(dates[29]));
  byId('diary-progress').textContent = 'Заполнено ' + filled + ' из 30 дней';
  byId('diary-meter').value = filled;
  const calendar = byId('calendar');
  calendar.replaceChildren();
  for (const day of ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']) {
    calendar.append(element('span', day, 'weekday'));
  }
  const padding = (fromKey(dates[0]).getDay() + 6) % 7;
  for (let index = 0; index < padding; index++) {
    const gap = element('span');
    gap.setAttribute('aria-hidden', 'true');
    calendar.append(gap);
  }
  dates.forEach(date => {
    const filledDay = Boolean(data.diary[date]);
    const day = button(String(fromKey(date).getDate()), () => {
      diaryDate = date;
      feedback.textContent = '';
      renderDiary();
      byId('entry-date').focus();
    }, filledDay ? 'recorded' : '');
    day.setAttribute('aria-label', longDate.format(fromKey(date)) + (filledDay ? ', есть запись' : ''));
    day.setAttribute('aria-pressed', String(date === diaryDate));
    if (date === today()) day.setAttribute('aria-current', 'date');
    calendar.append(day);
  });
  const entry = diaryDrafts.get(diaryDate) || data.diary[diaryDate];
  byId('entry-date').textContent = longDate.format(fromKey(diaryDate));
  byId('feeling').value = entry?.feeling || '';
  byId('note').value = entry?.note || '';
}

function entryValues() {
  return { feeling: byId('feeling').value, note: byId('note').value };
}

byId('diary-form').addEventListener('input', () => {
  diaryDrafts.set(diaryDate, entryValues());
  feedback.textContent = 'Есть несохранённые изменения.';
});
byId('diary-form').addEventListener('submit', event => {
  event.preventDefault();
  const entry = entryValues();
  entry.note = entry.note.trim();
  data.diaryStart ??= visibleDiaryStart;
  data.diary[diaryDate] = entry;
  diaryDrafts.delete(diaryDate);
  feedback.textContent = save() ? 'Запись сохранена.' : 'Запись доступна до закрытия страницы.';
  renderDiary();
});

function renderRoute(focus = false) {
  const hash = location.hash.slice(1);
  const target = sections.includes(hash) ? hash : 'home';
  const previous = activeSection;
  activeSection = target;
  sections.forEach(section => { byId(section).hidden = section !== target; });
  document.querySelectorAll('nav a').forEach(anchor => {
    if (anchor.hash === '#' + target) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  });
  feedback.textContent = '';
  if (target === 'quiz') renderQuiz();
  if (target === 'result') renderResult();
  if (target === 'ritual') {
    if (followToday) ritualDate.value = today();
    renderRitual();
  }
  if (target === 'diary') renderDiary();
  if (previous && focus) byId(target + '-title').focus();
}

byId('export').addEventListener('click', () => {
  try {
    const snapshot = { version: 1, ...data };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const download = element('a');
    download.href = url;
    download.download = 'moya-kozha-pro-' + today() + '.json';
    document.body.append(download);
    download.click();
    download.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    dataFeedback.textContent = 'Браузеру передан файл экспорта.';
  } catch {
    dataFeedback.textContent = 'Не удалось создать файл экспорта.';
  }
});

byId('delete').addEventListener('click', () => {
  if (!window.confirm('Удалить ответы, отметки, записи и выбранную тему? Это действие нельзя отменить.')) return;
  try {
    localStorage.removeItem(key);
    warning.hidden = true;
  } catch {
    storageError();
    dataFeedback.textContent = 'Не удалось удалить данные из хранилища браузера.';
    return;
  }
  applyData(emptyData());
  dataFeedback.textContent = 'Данные приложения удалены.';
});

function applyData(next) {
  data = next;
  diaryDrafts.clear();
  diaryDate = undefined;
  const firstUnanswered = questions.findIndex((_, index) => !Number.isInteger(data.answers[index]));
  questionIndex = firstUnanswered === -1 ? questions.length - 1 : firstUnanswered;
  followToday = true;
  theme();
  renderRoute();
}

function parseBackup(raw) {
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const validDate = value => typeof value === 'string' &&
    /^\d{4,6}-\d{2}-\d{2}$/.test(value) && dateKey(fromKey(value)) === value;
  const requireValid = condition => {
    if (!condition) throw new Error('Invalid backup');
  };
  requireValid(record(raw) && raw.version === 1);
  const { theme, answers, completed, rituals, diaryStart, diary } = raw;
  requireValid(['rose', 'champagne'].includes(theme) && Array.isArray(answers) &&
    answers.length <= questions.length && typeof completed === 'boolean');
  requireValid(answers.every((answer, index) =>
    Number.isInteger(answer) && answer >= 0 && answer < questions[index][1].length));
  requireValid(!completed || answers.length === questions.length);
  requireValid(record(rituals) && record(diary) && (diaryStart === null || validDate(diaryStart)));
  const stepIds = routines.flatMap(([, steps]) => steps.map(([id]) => id));
  const safeRituals = {};
  for (const [date, steps] of Object.entries(rituals)) {
    requireValid(validDate(date) && record(steps));
    const entries = Object.entries(steps);
    requireValid(entries.every(([id, checked]) => stepIds.includes(id) && checked === true));
    safeRituals[date] = Object.fromEntries(entries);
  }
  const feelings = Array.from(byId('feeling').options).map(option => option.value).filter(Boolean);
  const safeDiary = {};
  const end = diaryStart === null ? null : fromKey(diaryStart);
  if (end) end.setDate(end.getDate() + 29);
  for (const [date, entry] of Object.entries(diary)) {
    requireValid(end && validDate(date) && fromKey(date) >= fromKey(diaryStart) && fromKey(date) <= end);
    requireValid(record(entry) && feelings.includes(entry.feeling) &&
      typeof entry.note === 'string' && entry.note.length <= byId('note').maxLength);
    safeDiary[date] = { feeling: entry.feeling, note: entry.note };
  }
  return { theme, answers, completed, rituals: safeRituals, diaryStart, diary: safeDiary };
}

const importFile = byId('import-file');
let importPending = false;
byId('import').addEventListener('click', () => {
  if (!importPending) importFile.click();
});
importFile.addEventListener('change', async () => {
  const file = importFile.files[0];
  importFile.value = '';
  if (!file || importPending) return;
  if (file.size > 10 * 1024 * 1024) {
    dataFeedback.textContent = 'Файл больше 10 МБ. Импорт отменён.';
    return;
  }
  importPending = true;
  try {
    let next;
    try {
      next = parseBackup(JSON.parse(await file.text()));
    } catch {
      dataFeedback.textContent = 'Не удалось прочитать резервную копию «МОЯ КОЖА PRO». Текущие данные сохранены.';
      return;
    }
    if (!window.confirm('Восстановить данные из файла? Текущие ответы, отметки, записи, черновики и тема будут заменены.')) {
      dataFeedback.textContent = 'Импорт отменён.';
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      dataFeedback.textContent = 'Браузер не смог сохранить импорт. Текущие данные сохранены.';
      return;
    }
    warning.hidden = true;
    applyData(next);
    dataFeedback.textContent = 'Данные из JSON восстановлены.';
  } finally {
    importPending = false;
  }
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  byId('main').focus();
});

const firstUnanswered = questions.findIndex((_, index) => !Number.isInteger(data.answers[index]));
questionIndex = firstUnanswered === -1 ? questions.length - 1 : firstUnanswered;
theme();
renderRoute();
window.addEventListener('hashchange', () => renderRoute(true));
