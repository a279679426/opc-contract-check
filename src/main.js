import {
  createIcons, ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, ChevronDown, ClipboardCheck,
  ClipboardList, Copy, DoorOpen, FileCheck, FileText, Fingerprint, Info, LocateFixed,
  LockKeyhole, ScanLine, Scale, ShieldCheck, TriangleAlert,
  Sparkles, Upload, Wallet, X,
} from 'lucide';
import { categories, LEGAL_NOTICE, MAX_CHARS, reviewContract, sample } from './review.js';
import { DEEP_REVIEW_PATH, DEEP_REVIEW_PROVIDER, LAW_VERIFICATION_SCOPE, MAX_DEEP_REVIEW_CHARS } from './deep-review-config.js';
import './style.css';

const icons = {
  ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, ChevronDown, ClipboardCheck, ClipboardList,
  Copy, DoorOpen, FileCheck, FileText, Fingerprint, Info, LocateFixed, LockKeyhole,
  ScanLine, Scale, ShieldCheck, Sparkles, TriangleAlert, Upload, Wallet, X,
};
const app = document.querySelector('#app');
const state = {
  view: 'input', tab: 'file', title: '', text: '', amount: '', isSample: false,
  busy: false, error: '', warning: '', filter: 'all', findings: [], deep: null, deepError: '',
  sourceEvidence: null,
};
let importVersion = 0;
let savedDraft;
let deepRequest;

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const icon = (name, className = '') => `<i data-lucide="${name}" class="${className}" aria-hidden="true"></i>`;
const currency = (value) => new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 2 }).format(value);
const levels = { high: '优先协商', medium: '建议明确', check: '待确认' };
const categoryLabel = (id) => categories.find((category) => category.id === id)?.label;

function header() {
  return `<header class="site-header"><div class="header-inner">
    <a href="#workspace" class="brand" data-action="workspace">
      <span class="brand-mark">${icon('file-check')}</span>
      <strong>签前看看</strong>
    </a>
    <nav aria-label="功能导航">
      <span class="header-mode">${icon('lock-keyhole')} 默认本地审查</span>
      <button type="button" class="nav-button" data-action="guide">${icon('book-open')} 审查清单</button>
    </nav>
  </div></header>`;
}

function hero() {
  return `<section class="hero">
    <div class="hero-content">
      <p class="context">给一人公司和独立接单者</p>
      <h1 id="view-heading" tabindex="-1">把合同看明白，<br>再签字。</h1>
      <p class="hero-description">先看钱什么时候收、要改几轮、出了问题谁负责。</p>
      <button type="button" class="hero-button" data-action="sample" ${state.busy ? 'disabled' : ''}>试一份示例合同 ${icon('arrow-right')}</button>
    </div>
    <figure class="sample-sheet">
      <figcaption><span>${icon('file-text')} 短视频制作服务合同</span><small>示例节选</small></figcaption>
      <div class="sample-clause">
        <h2>第二条　费用与结算</h2>
        <p>项目总价为人民币 30,000 元。<br><mark>甲方收到最终客户的款项后，再向乙方支付尾款。</mark></p>
      </div>
      <aside class="sample-note"><span></span><div><strong>尾款被上游回款卡住</strong><p>就算按时交付，你也可能收不到尾款。签前可把付款期限单独写清楚。</p></div></aside>
    </figure>
  </section>`;
}

function scope() {
  return `<aside class="scope-card">
    <div class="scope-heading"><span class="scope-mark">${icon('clipboard-list')}</span><h2>重点检查</h2></div>
    <ul class="scope-list">${categories.map((category) => `<li>
      <span class="scope-row-icon">${icon(category.icon.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase())}</span>
      <span><strong>${category.label}</strong><small>${category.note}</small></span>
    </li>`).join('')}</ul>
    <button type="button" class="scope-more" data-action="guide">查看完整清单 ${icon('arrow-right')}</button>
  </aside>`;
}

function uploadForm() {
  return `<div class="input-grid">
    <form class="card input-card" id="contract-form">
      <div class="section-heading"><h2>添加合同</h2><span class="input-privacy">${icon('lock-keyhole')} 正文先留在本机</span></div>
      <div class="tabs" aria-label="添加方式">
        <button type="button" class="${state.tab === 'file' ? 'selected' : ''}" aria-pressed="${state.tab === 'file'}" data-action="tab" data-value="file" ${state.busy ? 'disabled' : ''}>${icon('upload')} 导入文件</button>
        <button type="button" class="${state.tab === 'text' ? 'selected' : ''}" aria-pressed="${state.tab === 'text'}" data-action="tab" data-value="text" ${state.busy ? 'disabled' : ''}>${icon('file-text')} 粘贴文本</button>
      </div>
      <input id="file-picker" type="file" accept=".pdf,.docx,.txt" hidden>
      ${state.tab === 'file'
        ? `<button type="button" class="drop-zone" id="drop-zone" data-action="pick" ${state.busy ? 'disabled aria-busy="true"' : ''}>
            <span class="upload-icon">${icon('upload')}</span>
            <strong>${state.busy ? '正在提取合同文字…' : '点击选择文件，或拖拽到这里'}</strong>
            <small>${state.text ? '选择新文件会替换当前合同' : 'PDF、DOCX、TXT，最大 15 MB'}</small>
          </button>`
        : `<label class="sr-only" for="contract-text">合同正文</label>
          <textarea id="contract-text" spellcheck="false" placeholder="粘贴合同全文，尽量包含付款、交付、验收等条款和附件内容。">${esc(state.text)}</textarea>
          <div class="text-meta"><span>${esc(state.title || '合同文本')}</span><span id="char-count">${state.text.length.toLocaleString()} 字</span></div>`}
      ${state.warning ? `<p class="notice">${icon('info')} ${esc(state.warning)}</p>` : ''}
      <div class="form-footer">
        <label class="amount-field">合同金额 <span>选填</span>
          <span class="amount-box"><span aria-hidden="true">¥</span><input id="contract-amount" type="number" inputmode="decimal" min="0" max="10000000000" step="0.01" placeholder="0.00" value="${esc(state.amount)}"></span>
        </label>
        <button type="submit" class="primary" ${state.busy ? 'disabled' : ''}>${icon('scan-line')} 开始审查 ${icon('arrow-right', 'trailing')}</button>
      </div>
      ${state.error ? `<p class="error" role="alert">${icon('triangle-alert')} ${esc(state.error)}</p>` : ''}
    </form>
    ${scope()}
  </div>`;
}

function findingCard(finding, index) {
  const evidence = finding.evidence.map(({ quote, line }, index) => `<blockquote>
    <button type="button" class="evidence-link" data-action="evidence" data-finding="${esc(finding.id)}" data-value="${index}"
      aria-pressed="${state.sourceEvidence?.id === finding.id && state.sourceEvidence.index === index}">${icon('locate-fixed')} 定位原文<span>第 ${line} 行</span></button>
    <p>${esc(quote)}</p>
  </blockquote>`).join('');
  return `<details class="finding ${finding.level}" ${index === 0 ? 'open' : ''}>
    <summary><span class="finding-badge">${levels[finding.level]}</span><span class="finding-title"><strong>${esc(finding.title)}</strong><small>${categoryLabel(finding.category)}</small></span>${icon('chevron-down', 'finding-chevron')}</summary>
    <div class="finding-body">
      ${evidence || '<p class="missing-note">提取文本未匹配到对应约定，请核对合同及附件。</p>'}
      <div class="finding-section"><h3>可能的后果</h3><p>${esc(finding.consequence)}</p></div>
      <div class="finding-section"><h3>建议改法</h3><p>${esc(finding.clause)}</p></div>
      ${finding.source ? `<a class="law-link" href="${finding.source.url}" target="_blank" rel="noopener noreferrer">${icon('book-open')} ${finding.source.label}</a>` : ''}
      ${finding.laws ? verifiedLawCard(finding.laws) : ''}
      ${finding.review ? '<p class="lawyer-review">涉及责任范围或权属，建议请执业律师结合全文复核。</p>' : ''}
      <div class="message-box"><div><h3>怎么跟客户说</h3><p>${esc(finding.message)}</p></div><button type="button" class="outline compact" data-action="copy" data-value="${esc(finding.id)}">${icon('copy')} 复制话术</button></div>
    </div>
  </details>`;
}

function verifiedLawCard({ verified, unverified }) {
  return `<div class="law-check">
    <h3>${icon('book-open')} 法条引用核验</h3>
    ${verified.map((source) => `<div class="law-check-item">
      <a class="law-link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a>
      <span class="law-confirmed">目录已核对</span>
      <p>${esc(source.summary)}</p><small>${esc(source.version)}</small>
    </div>`).join('')}
    ${unverified ? `<p class="lawyer-review">${unverified} 条引用未通过条号或主题核对，已省略。</p>` : ''}
    ${!verified.length && !unverified ? '<p>这项提醒暂无可核对的法条引用。</p>' : ''}
  </div>`;
}

function deepReviewCard() {
  const tooLong = state.text.length > MAX_DEEP_REVIEW_CHARS;
  const description = state.deep
    ? '结果附在本地风险清单下方，可查看原文和法条来源。'
    : '用 AI 补查付款、验收与解约等条款之间的影响，并核对法条引用。';
  return `<section class="deep-offer" aria-labelledby="deep-title">
    <span class="deep-mark">${icon('sparkles')}</span>
    <div class="deep-offer-body">
      <h2 id="deep-title">AI 深度审查</h2>
      <p>${deepRequest ? '正在分析合同和核对引用。你可以继续查看本地报告。' : description}</p>
      ${tooLong ? '<p>当前合同超过 3 万字。可返回合同，选取要审查的部分。</p>' : ''}
      ${state.deepError ? `<p class="deep-error" role="alert">${esc(state.deepError)}</p>` : ''}
      ${deepRequest ? '<p class="sr-only" role="status">AI 深度审查正在进行</p>' : ''}
    </div>
    ${deepRequest
      ? '<button type="button" class="outline" data-action="deep-cancel">取消等待</button>'
      : state.deep
        ? '<button type="button" class="outline" data-action="deep-result">查看 AI 结果</button>'
        : `<button type="button" class="outline" data-action="deep-open" ${tooLong ? 'disabled' : ''}>选择深度审查 ${icon('arrow-right')}</button>`}
  </section>`;
}

function deepReviewResults() {
  if (!state.deep) return '';
  const { findings, questions, excluded } = state.deep;
  return `<section class="deep-results" aria-labelledby="deep-result-heading">
    <h2 id="deep-result-heading" tabindex="-1">AI 深度审查结果</h2>
    <p class="deep-scope">${LAW_VERIFICATION_SCOPE}</p>
    ${excluded ? `<p class="notice">${icon('info')} 有 ${excluded} 条 AI 项目因原文或内容校验未通过，已从报告移除。</p>` : ''}
    <div class="deep-finding-list">${findings.length ? findings.map(findingCard).join('') : '<div class="empty-state">没有新增通过原文校验的风险项。可继续对照本地报告与附件。</div>'}</div>
    ${questions.length ? `<div class="card deep-questions"><h3>还需要你确认</h3><ul>${questions.map((question) => `<li>${esc(question)}</li>`).join('')}</ul></div>` : ''}
  </section>`;
}

function sourceText() {
  const text = state.text.replace(/\r\n?/g, '\n');
  const evidence = state.sourceEvidence;
  if (!evidence) return esc(text);
  const lines = text.split('\n');
  const parts = evidence.quote.split('\n');
  const firstLine = evidence.line - 1;
  const lastLine = firstLine + parts.length - 1;
  const first = lines[firstLine]?.indexOf(parts[0]) ?? -1;
  const last = lines[lastLine]?.indexOf(parts.at(-1), firstLine === lastLine ? first : 0) ?? -1;
  if (first < 0 || last < 0) return esc(text);

  const before = lines.slice(0, firstLine).join('\n') + (firstLine ? '\n' : '') + lines[firstLine].slice(0, first);
  const matched = parts.length === 1
    ? parts[0]
    : [lines[firstLine].slice(first), ...lines.slice(firstLine + 1, lastLine), lines[lastLine].slice(0, last + parts.at(-1).length)].join('\n');
  const after = text.slice(before.length + matched.length);
  return `${esc(before)}<mark>${esc(matched)}</mark>${esc(after)}`;
}

function sourcePanel() {
  const cue = state.sourceEvidence ? `第 ${state.sourceEvidence.line} 行已标记` : '点风险中的「定位原文」查看对应位置';
  return `<div class="source-caption" aria-live="polite">${cue}</div>
    <pre tabindex="0" aria-label="提取文本，可滚动" class="source-scroll"><code>${sourceText()}</code></pre>`;
}

function scrollToSource(container) {
  const scroller = container.querySelector('.source-scroll');
  const mark = scroller.querySelector('mark');
  if (mark) scroller.scrollTop += mark.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 40;
}

function selectEvidence(id, index) {
  const finding = [...state.findings, ...(state.deep?.findings ?? [])].find((item) => item.id === id);
  const evidence = finding?.evidence[index];
  if (!evidence) return;
  state.sourceEvidence = { ...evidence, id, index };
  for (const button of document.querySelectorAll('[data-action="evidence"]')) {
    button.setAttribute('aria-pressed', String(button.dataset.finding === id && Number(button.dataset.value) === index));
  }
  const source = document.querySelector('#source-panel');
  source.innerHTML = sourcePanel();
  if (matchMedia('(max-width: 760px)').matches) openSourceDialog();
  else scrollToSource(source);
}

function openSourceDialog() {
  const dialog = document.querySelector('#source-dialog');
  dialog.querySelector('.source-dialog-body').innerHTML = sourcePanel();
  dialog.showModal();
  scrollToSource(dialog);
}

function report() {
  const high = state.findings.filter((item) => item.level === 'high').length;
  const shown = state.filter === 'all' ? state.findings : state.findings.filter((item) => item.level === state.filter);
  const counts = Object.keys(levels).map((key) => state.findings.filter((item) => item.level === key).length);
  const amount = Number(state.amount);
  return `<button type="button" class="back-button" data-action="back">${icon('arrow-left')} 返回合同</button>
    <section class="report-banner">
      <div><div class="report-meta">${state.isSample ? '虚构示例' : '合同审查报告'} · 接单方视角 · 本地规则初筛</div>
      <h1 id="view-heading" tabindex="-1">${high ? '签前先确认高风险条款' : '核对审查结果与合同全文'}</h1>
      <p>${esc(state.title || '粘贴的合同')}${amount > 0 ? ' · ' + currency(amount) : ''}</p></div>
      <div class="report-actions">
        <button type="button" class="outline mobile-source" data-action="source-open">${icon('file-text')} 查看原文</button>
        <button type="button" class="outline" data-action="download">${icon('arrow-down-to-line')} 下载报告</button>
      </div>
    </section>
    ${state.warning ? `<p class="notice report-warning">${icon('info')} ${esc(state.warning)}</p>` : ''}
    ${deepReviewCard()}
    <div class="report-grid">
      <section class="report-findings">
        <h2>风险与待确认项</h2>
        <div class="filters" aria-label="筛选风险">
          ${[['all', '全部', state.findings.length], ...Object.entries(levels).map(([key, label], index) => [key, label, counts[index]])].map(([key, label, count]) =>
            `<button type="button" aria-pressed="${key === state.filter}" class="${key === state.filter ? 'selected' : ''}" data-action="filter" data-value="${key}">${label} <span>${count}</span></button>`
          ).join('')}
        </div>
        <div id="findings-list">${shown.length ? shown.map(findingCard).join('') : '<div class="empty-state">当前筛选没有命中项。请对照原文与附件继续核对。</div>'}</div>
        ${deepReviewResults()}
      </section>
      <aside class="report-aside">
        <section class="source-reader" aria-labelledby="source-heading">
          <div class="source-header"><h2 id="source-heading">${icon('file-text')} 合同原文</h2><span>提取文本</span></div>
          <div id="source-panel">${sourcePanel()}</div>
        </section>
        <section class="card calculation">
          <div class="scope-heading"><span class="scope-mark">${icon('wallet')}</span><h2>返工成本试算</h2></div>
          <p>填入你自己的成本，估算额外修改会占用多少预算。</p>
          <div class="calculation-fields">
            <label>每轮成本（元）<input id="cost" type="number" inputmode="decimal" min="0" max="1000000000" step="0.01" placeholder="800" value="${esc(state.cost || '')}"></label>
            <label>额外修改轮数<input id="rounds" type="number" inputmode="numeric" min="0" max="100000" step="1" placeholder="10" value="${esc(state.rounds || '')}"></label>
          </div>
          <output id="cost-output" for="cost rounds" aria-live="polite">填完即可试算</output>
        </section>
        <p class="report-note">${icon('shield-check')} <span>${LEGAL_NOTICE}</span></p>
      </aside>
    </div>
    <dialog id="source-dialog" aria-labelledby="source-dialog-title">
      <div class="dialog-header"><h2 id="source-dialog-title">合同原文</h2>
        <form method="dialog"><button class="icon-button" aria-label="返回风险清单">${icon('x')}</button></form>
      </div>
      <div class="source-dialog-body"></div>
    </dialog>`;
}

function guide() {
  return `<dialog id="guide"><div class="dialog-header"><div><h2>审查清单</h2><p>适用于一人公司以服务方身份签约的情况。</p></div><form method="dialog"><button class="icon-button" aria-label="关闭清单">${icon('x')}</button></form></div>
    <ul class="guide-list">${categories.map((item) => `<li><strong>${item.label}</strong><span>${item.note}</span></li>`).join('')}</ul>
    <div class="guide-notice">${icon('info')} <span>工具按本地规则初筛。签署前还应核对签约主体、附件版本和签字权限。</span></div>
  </dialog>`;
}

function deepReviewDialog() {
  return `<dialog id="deep-dialog" aria-labelledby="deep-dialog-title" aria-describedby="deep-disclosure">
    <div class="dialog-header">
      <div><h2 id="deep-dialog-title">发送合同做深度审查</h2>
        <p id="deep-disclosure">确认后，当前合同的提取文本将发送至${DEEP_REVIEW_PROVIDER}。模型调用可能使用你的额度。</p>
      </div>
      <form method="dialog"><button class="icon-button" aria-label="关闭深度审查">${icon('x')}</button></form>
    </div>
    <form id="deep-form" class="deep-form" autocomplete="off">
      <details class="deep-text-preview"><summary>查看即将发送的正文（${state.text.length.toLocaleString()} 字）</summary><pre>${esc(state.text)}</pre></details>
      <p id="deep-connection" class="deep-scope" role="status">正在检查本机连接…</p>
      <div id="deep-fields" hidden>
        <label class="deep-key">百炼 API Key
          <input id="deep-api-key" type="password" name="api-key" maxlength="200" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="输入北京地域的 API Key">
        </label>
        <p class="deep-key-note">密钥只用于这次调用。<a href="https://www.alibabacloud.com/help/zh/model-studio/get-api-key" target="_blank" rel="noopener noreferrer">获取百炼 API Key</a></p>
        <label class="deep-consent"><input id="deep-consent" type="checkbox" required> <span>我同意将上面的合同正文发送给阿里云百炼。</span></label>
      </div>
      <div class="deep-actions"><button type="button" class="outline" data-action="deep-dismiss">返回本地报告</button>
        <button type="submit" class="primary" id="deep-confirm" disabled>${icon('sparkles')} 确认发送并审查</button></div>
    </form>
  </dialog>`;
}

function render({ focusHeading = false } = {}) {
  app.innerHTML = `${header()}<div class="workspace" id="workspace">
    <main class="main-content">${state.view === 'input' ? hero() + uploadForm() : report()}
      <footer class="page-footer"><span>${icon('shield-check')} 默认在浏览器内处理，AI 发送由你确认</span><span>适用于中文服务合同</span></footer>
    </main></div>${guide()}${state.view === 'report' ? deepReviewDialog() : ''}<div id="toast" class="toast" role="status" hidden></div>`;
  createIcons({ icons });
  if (state.view === 'report') {
    updateCosts();
    scrollToSource(document.querySelector('#source-panel'));
    const dialog = document.querySelector('#deep-dialog');
    dialog.addEventListener('close', () => dialog.querySelector('#deep-form').reset());
  }
  if (focusHeading) {
    window.scrollTo(0, 0);
    document.querySelector('#view-heading').focus({ preventScroll: true });
  }
}

function startReview() {
  if (state.tab === 'file' && state.text) {
    state.tab = 'text';
    render();
    document.querySelector('#contract-text').focus();
    return;
  }
  if (state.text.trim().length < 20 || !/\p{Script=Han}/u.test(state.text)) {
    state.error = '请导入或粘贴至少 20 字的中文合同正文。';
    render();
    document.querySelector('#contract-text, #drop-zone')?.focus();
    return;
  }
  if (state.text.length > MAX_CHARS) {
    state.error = '合同超过 10 万字，请拆分后审查。';
    render();
    return;
  }
  state.findings = reviewContract(state.text);
  const first = state.findings.find((finding) => finding.evidence.length);
  state.sourceEvidence = first ? { ...first.evidence[0], id: first.id, index: 0 } : null;
  state.deep = null;
  state.deepError = '';
  state.view = 'report';
  state.filter = 'all';
  state.error = '';
  state.cost = state.isSample ? '800' : '';
  state.rounds = state.isSample ? '10' : '';
  render({ focusHeading: true });
}

async function processFiles(files) {
  if (state.busy || !files.length) return;
  if (files.length !== 1) {
    state.error = '一次可审查一份合同，请只选择一个文件。';
    render();
    return;
  }
  const [file] = files;
  const version = ++importVersion;
  state.busy = true;
  state.error = '';
  render();
  try {
    const { extractContract } = await import('./files.js');
    const { text, warning } = await extractContract(file);
    if (version !== importVersion) return;
    Object.assign(state, { text, warning, title: file.name, isSample: false, tab: 'text' });
  } catch (error) {
    if (version === importVersion) state.error = error.message;
  } finally {
    if (version === importVersion) {
      state.busy = false;
      render();
      document.querySelector(state.error ? '#drop-zone' : '#contract-text')?.focus();
    }
  }
}

function updateCosts() {
  const output = document.querySelector('#cost-output');
  const cost = document.querySelector('#cost');
  const rounds = document.querySelector('#rounds');
  if (!output) return;
  if (!cost.value || !rounds.value) {
    output.textContent = '填完即可试算';
    return;
  }
  if (!cost.validity.valid || !rounds.validity.valid) {
    output.textContent = '请输入有效金额与整数轮数';
    return;
  }
  const total = Number(cost.value) * Number(rounds.value);
  const amount = Number(state.amount);
  output.textContent = `预计额外支出 ${currency(total)}${amount > 0 ? `（占合同金额 ${(total / amount * 100).toFixed(1)}%）` : ''}`;
}

let toastTimeout;
function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { element.hidden = true; }, 2200);
}

async function copyMessage(id) {
  const finding = [...state.findings, ...(state.deep?.findings ?? [])].find((item) => item.id === id);
  if (!finding) return;
  try {
    await navigator.clipboard.writeText(finding.message);
    toast('话术已复制');
  } catch {
    toast('剪贴板不可用，请选中文字复制');
  }
}

async function openDeepReview() {
  const dialog = document.querySelector('#deep-dialog');
  if (!dialog || deepRequest || state.text.length > MAX_DEEP_REVIEW_CHARS) return;
  dialog.querySelector('#deep-form').reset();
  const connection = dialog.querySelector('#deep-connection');
  const fields = dialog.querySelector('#deep-fields');
  const key = dialog.querySelector('#deep-api-key');
  const submit = dialog.querySelector('#deep-confirm');
  connection.textContent = '正在检查本机连接…';
  fields.hidden = true;
  submit.disabled = true;
  dialog.showModal();
  try {
    const response = await fetch(DEEP_REVIEW_PATH, { cache: 'no-store', signal: AbortSignal.timeout(5_000) });
    if (!response.ok) throw new Error();
    const { configured } = await response.json();
    if (typeof configured !== 'boolean') throw new Error();
    if (!dialog.isConnected || !dialog.open) return;
    connection.textContent = configured ? '可使用本机配置的密钥，也可临时输入其他密钥。' : '';
    key.required = !configured;
    key.placeholder = configured ? '留空使用本机配置' : '输入北京地域的 API Key';
    fields.hidden = false;
    submit.disabled = false;
  } catch {
    connection.textContent = '未连接到本机审查服务。请使用 npm run dev 或 npm run preview 启动工作台。';
  }
}

async function startDeepReview(form) {
  if (deepRequest || !form.querySelector('#deep-consent').checked) return;
  const apiKey = form.querySelector('#deep-api-key').value.trim();
  const controller = new AbortController();
  deepRequest = controller;
  state.deepError = '';
  form.reset();
  form.closest('dialog').close();
  render();
  document.querySelector('[data-action="deep-cancel"]')?.focus({ preventScroll: true });
  try {
    const response = await fetch(DEEP_REVIEW_PATH, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ consent: true, text: state.text, ...(apiKey && { apiKey }) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'AI 审查暂时不可用，请重试。');
    if (!Array.isArray(result.findings) || !Array.isArray(result.questions)) throw new Error('AI 返回的报告格式不完整，请重试。');
    if (deepRequest === controller) state.deep = result;
  } catch (error) {
    if (deepRequest === controller) {
      state.deepError = error instanceof TypeError || error instanceof SyntaxError
        ? '无法连接本机审查服务。你仍可查看和下载本地报告。'
        : error.message;
    }
  } finally {
    if (deepRequest === controller) {
      deepRequest = null;
      render();
      document.querySelector('[data-action="deep-result"], [data-action="deep-open"]')?.focus({ preventScroll: true });
      if (state.deep) toast('AI 深度审查已完成');
    }
  }
}

function cancelDeepReview() {
  deepRequest?.abort();
  deepRequest = null;
}

function appendFindings(reportLines, findings) {
  for (const finding of findings) {
    reportLines.push(`[${levels[finding.level]}] ${finding.title}`);
    for (const evidence of finding.evidence) reportLines.push(`提取文本第 ${evidence.line} 行：${evidence.quote}`);
    if (!finding.evidence.length) reportLines.push('请核对合同与附件是否有对应约定。');
    reportLines.push(`可能的后果：${finding.consequence}`, `建议改法：${finding.clause}`, `沟通话术：${finding.message}`);
    if (finding.source) reportLines.push(`${finding.source.label} ${finding.source.url}`);
    if (finding.review) reportLines.push('涉及责任范围或权属，建议请执业律师结合全文复核。');
    for (const law of finding.laws?.verified ?? []) {
      reportLines.push(`目录已核对：${law.label}（${law.version}）`, law.summary, law.url);
    }
    if (finding.laws?.unverified) reportLines.push(`${finding.laws.unverified} 条引用未通过条号或主题核对，已省略。`);
    reportLines.push('');
  }
}

function downloadReport() {
  const reportLines = [
    '签前看看 · 合同审查报告', state.title || '粘贴的合同', '审查视角：服务接单方',
    state.amount ? `合同金额：${currency(Number(state.amount))}` : '',
    state.warning, LEGAL_NOTICE, '', '本地规则初筛', '',
  ];
  appendFindings(reportLines, state.findings);
  if (!state.findings.length) reportLines.push('当前规则未命中风险，请继续人工核对。', '');
  if (state.deep) {
    const { findings, questions, excluded } = state.deep;
    reportLines.push('AI 深度审查', LAW_VERIFICATION_SCOPE, '');
    if (excluded) reportLines.push(`${excluded} 条 AI 项目因原文或内容校验未通过，已省略。`);
    if (!findings.length) reportLines.push('没有新增通过原文校验的风险项。');
    appendFindings(reportLines, findings);
    if (questions.length) reportLines.push('还需要你确认', ...questions.map((item) => `- ${item}`), '');
  }
  const cost = document.querySelector('#cost');
  const rounds = document.querySelector('#rounds');
  if (cost.value && rounds.value && cost.validity.valid && rounds.validity.valid) {
    reportLines.push(`返工成本试算：${currency(Number(cost.value))} × ${rounds.value} 轮 = ${currency(Number(cost.value) * Number(rounds.value))}`);
  }
  const url = URL.createObjectURL(new Blob(['\ufeff', reportLines.join('\n')], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '签前看看-审查报告.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

app.addEventListener('submit', (event) => {
  if (event.target.id === 'contract-form') {
    event.preventDefault();
    startReview();
  }
  if (event.target.id === 'deep-form') {
    event.preventDefault();
    startDeepReview(event.target);
  }
});

app.addEventListener('input', ({ target }) => {
  if (target.id === 'contract-text') {
    state.text = target.value;
    document.querySelector('#char-count').textContent = `${target.value.length.toLocaleString()} 字`;
  }
  if (target.id === 'contract-amount') state.amount = target.value;
  if (target.id === 'cost') state.cost = target.value;
  if (target.id === 'rounds') state.rounds = target.value;
  if (target.id === 'cost' || target.id === 'rounds') updateCosts();
});

app.addEventListener('change', ({ target }) => {
  if (target.id === 'file-picker') processFiles(target.files);
});

app.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, value } = control.dataset;
  if (action === 'guide') document.querySelector('#guide').showModal();
  if (action === 'evidence') selectEvidence(control.dataset.finding, Number(value));
  if (action === 'source-open') openSourceDialog();
  if (action === 'deep-open') openDeepReview();
  if (action === 'deep-dismiss') document.querySelector('#deep-dialog').close();
  if (action === 'deep-cancel') {
    cancelDeepReview();
    render();
    document.querySelector('[data-action="deep-open"]')?.focus({ preventScroll: true });
  }
  if (action === 'deep-result') {
    const heading = document.querySelector('#deep-result-heading');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }
  if (action === 'pick') document.querySelector('#file-picker').click();
  if (action === 'tab') {
    if (state.tab === value) return;
    state.tab = value;
    state.error = '';
    render();
    document.querySelector(`[data-action="tab"][data-value="${value}"]`)?.focus();
  }
  if (action === 'sample') {
    savedDraft = {
      text: state.text, title: state.title, amount: state.amount, warning: state.warning,
      tab: state.tab, error: state.error,
    };
    Object.assign(state, { text: sample, title: '短视频制作服务合同', amount: '30000', warning: '', isSample: true, tab: 'text' });
    startReview();
  }
  if (action === 'workspace' || action === 'back') {
    event.preventDefault();
    if (state.view === 'input') {
      document.querySelector('#view-heading').focus();
      return;
    }
    state.view = 'input';
    cancelDeepReview();
    state.deep = null;
    state.deepError = '';
    if (savedDraft) {
      Object.assign(state, savedDraft, { isSample: false });
      savedDraft = undefined;
    }
    state.findings = [];
    render({ focusHeading: true });
  }
  if (action === 'filter') {
    state.filter = value;
    render();
    document.querySelector(`[data-action="filter"][data-value="${value}"]`)?.focus({ preventScroll: true });
  }
  if (action === 'copy') copyMessage(value);
  if (action === 'download') downloadReport();
});

app.addEventListener('dragover', (event) => {
  if (!event.target.closest('#drop-zone')) return;
  event.preventDefault();
  if (!state.busy) document.querySelector('#drop-zone').classList.add('dragging');
});

app.addEventListener('dragleave', (event) => {
  const zone = event.target.closest('#drop-zone');
  if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove('dragging');
});

app.addEventListener('drop', (event) => {
  const zone = event.target.closest('#drop-zone');
  if (!zone) return;
  event.preventDefault();
  zone.classList.remove('dragging');
  processFiles(event.dataTransfer.files);
});

render();
