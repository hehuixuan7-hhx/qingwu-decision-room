const jobs = [
  ['审计助理实习生', '须持有初级会计专业技术资格证书。', '每周至少 4 天，连续 3 个月', '凭证抽查、Excel'],
  ['共享财务实习生', '有初级会计证书者优先。', '每周至少 3 天，连续 3 个月', '费用审核、表格核对'],
  ['财务分析实习生', '在校生，能使用 Excel 处理和分析数据。', '每周至少 3 天，连续 2 个月', '数据整理、透视表'],
];
const $ = id => document.getElementById(id);
const key = 'qingwu.finance.v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch {}
const state = { choice: '', evidence: [], labels: {}, ...saved };
const fields = document.querySelectorAll('[data-field]');

function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    $('status').textContent = '已保存';
  } catch {
    $('status').textContent = '浏览器存储不可用，本次更新仅在当前页面有效。';
  }
  renderSheet();
}

function renderSheet() {
  for (const button of document.querySelectorAll('[data-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.choice === state.choice));
  }
  $('reveal').hidden = !(state.choice && state.reason?.trim());
  $('sheet-body').replaceChildren();
  const evidence = state.evidence.map(index => {
    const [title, quote] = jobs[index];
    return title + ' · ' + (state.labels[index] || '待标注') + '\n「' + quote + '」';
  });
  const entries = [
    ['最初的判断', [state.choice, state.reason].filter(Boolean).join(' · ')],
    ['留下的岗位证据', evidence.join('\n\n')],
    ['判断如何变化', state.changed],
    ['岗位与时间', [state.role, state.time, state.window].filter(Boolean).join(' · ')],
    ['更新后的决定', [state.path, state.action].filter(Boolean).join(' · ')],
    ['待确认的问题', state.question],
    ['朋辈建议', state.reply],
  ];
  for (const [label, value] of entries) {
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value || '待填写';
    $('sheet-body').append(term, detail);
  }
  $('reply').hidden = !state.reply;
  $('reply').textContent = state.reply || '';
}

function renderJobs() {
  const selected = $('filter').value;
  for (const [index, post] of [...$('posts').children].entries()) {
    const label = state.labels[index] || '待标注';
    const kept = state.evidence.includes(index);
    const button = post.querySelector('button');
    post.hidden = Boolean(selected && selected !== label);
    button.textContent = kept ? '从决策单移除' : '存入决策单';
    button.setAttribute('aria-pressed', String(kept));
    button.disabled = !kept && state.evidence.length >= 2;
  }
}

jobs.forEach(([title, quote, hours, skills], index) => {
  const post = document.createElement('article');
  post.className = 'post';
  post.innerHTML = `<strong>${title}</strong><blockquote>${quote}</blockquote>
    <div class="muted">演示招聘摘录 · ${hours} · ${skills}</div>
    <label for="job-${index}">证书要求</label><select id="job-${index}"><option>待标注</option><option>必须</option><option>优先</option><option>未提及</option></select>
    <div class="row"><button type="button"></button></div>`;
  const select = post.querySelector('select');
  select.value = state.labels[index] || '待标注';
  select.addEventListener('change', () => {
    state.labels[index] = select.value;
    persist();
    renderJobs();
    if (post.hidden) $('filter').focus();
  });
  post.querySelector('button').addEventListener('click', () => {
    state.evidence = state.evidence.includes(index)
      ? state.evidence.filter(item => item !== index)
      : [...state.evidence, index];
    persist();
    renderJobs();
  });
  $('posts').append(post);
});

for (const field of fields) {
  const name = field.dataset.field;
  if (field.type === 'checkbox') field.checked = Boolean(state[name]);
  else field.value = state[name] || '';
  field.addEventListener('input', () => {
    state[name] = field.type === 'checkbox' ? field.checked : field.value;
    if (name === 'question') {
      field.setCustomValidity('');
      state.reply = '';
      state.feedback = null;
    }
    persist();
  });
}
for (const button of document.querySelectorAll('[data-choice]')) {
  button.addEventListener('click', () => {
    state.choice = button.dataset.choice;
    persist();
  });
}
$('filter').addEventListener('change', renderJobs);
$('example').setAttribute('aria-controls', 'example-panel');
$('example').setAttribute('aria-expanded', 'false');
$('example').addEventListener('click', () => {
  const panel = $('example-panel');
  panel.hidden = !panel.hidden;
  $('example').setAttribute('aria-expanded', String(!panel.hidden));
  $('example').textContent = panel.hidden ? '查看答辩示例' : '收起答辩示例';
});
$('send').addEventListener('click', () => {
  if (!state.question?.trim()) {
    $('question').setCustomValidity('请先写下你想核对的问题。');
    $('question').reportValidity();
    return;
  }
  state.reply = '演示回信：先核对样本是否来自不同公司、是否明确招在校生，再找一份证书措辞不同的岗位比较。';
  state.feedback = state.consent ? { eligible: true } : null;
  persist();
  $('status').textContent = state.consent ? '已保存演示回信和本地选题授权。' : '已保存演示回信。';
});
renderJobs();
renderSheet();
