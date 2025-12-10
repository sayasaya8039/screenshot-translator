// ポップアップロジック

import { getActiveApiKey } from '../lib/storage.js';
import { analyzeWithOpenAI } from '../lib/openai.js';
import { analyzeWithGemini } from '../lib/gemini.js';

// DOM要素
const buttonArea = document.getElementById('buttonArea');
const captureBtn = document.getElementById('captureBtn');
const pasteBtn = document.getElementById('pasteBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');
const result = document.getElementById('result');
const resultSections = document.getElementById('resultSections');
const copyAllBtn = document.getElementById('copyAllBtn');
const newBtn = document.getElementById('newBtn');
const noApiKey = document.getElementById('noApiKey');
const settingsBtn = document.getElementById('settingsBtn');
const openSettingsBtn = document.getElementById('openSettingsBtn');

// 状態
let lastImageBase64 = null;
let lastResultText = '';

// 結果をセクションにパース
function parseResult(text) {
  const sections = [];
  const sectionRegex = /【(.+?)】\n?([\s\S]*?)(?=【|$)/g;
  let match;

  while ((match = sectionRegex.exec(text)) !== null) {
    const title = match[1].trim();
    const content = match[2].trim();
    if (content) {
      sections.push({ title, content });
    }
  }

  // パースできなかった場合は全体を1つのセクションとして扱う
  if (sections.length === 0) {
    sections.push({ title: '結果', content: text.trim() });
  }

  return sections;
}

// セクションのHTMLを生成
function createSectionHTML(section, index) {
  const div = document.createElement('div');
  div.className = 'result-section';
  div.innerHTML = `
    <div class="result-section-header">
      <span class="result-section-title">${section.title}</span>
      <button class="copy-section-btn" data-index="${index}">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        コピー
      </button>
    </div>
    <div class="result-section-content">${section.content}

</div>
  `;
  return div;
}

// 結果を表示
function displayResult(text) {
  lastResultText = text;
  const sections = parseResult(text);

  resultSections.innerHTML = '';
  sections.forEach((section, index) => {
    const sectionEl = createSectionHTML(section, index);
    resultSections.appendChild(sectionEl);

    // コピーボタンのイベント
    const copyBtn = sectionEl.querySelector('.copy-section-btn');
    copyBtn.addEventListener('click', () => copySection(copyBtn, section.content));
  });

  showState('result');
}

// セクションをコピー
async function copySection(btn, content) {
  try {
    await navigator.clipboard.writeText(content);
    btn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      完了
    `;
    btn.classList.add('copied');
    setTimeout(() => {
      btn.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        コピー
      `;
      btn.classList.remove('copied');
    }, 2000);
  } catch (err) {
    console.error('コピーエラー:', err);
  }
}

// UI状態管理
function showState(state) {
  buttonArea.classList.add('hidden');
  loading.classList.add('hidden');
  error.classList.add('hidden');
  result.classList.add('hidden');
  noApiKey.classList.add('hidden');

  switch (state) {
    case 'buttons':
      buttonArea.classList.remove('hidden');
      break;
    case 'loading':
      loading.classList.remove('hidden');
      break;
    case 'error':
      error.classList.remove('hidden');
      break;
    case 'result':
      result.classList.remove('hidden');
      break;
    case 'noApiKey':
      noApiKey.classList.remove('hidden');
      break;
  }
}

// エラー表示
function showError(message) {
  errorMessage.textContent = message;
  showState('error');
}

// 画像解析
async function analyzeImage(imageBase64) {
  lastImageBase64 = imageBase64;
  showState('loading');

  try {
    const { provider, apiKey } = await getActiveApiKey();

    if (!apiKey) {
      showState('noApiKey');
      return;
    }

    let resultText;
    if (provider === 'openai') {
      resultText = await analyzeWithOpenAI(apiKey, imageBase64);
    } else {
      resultText = await analyzeWithGemini(apiKey, imageBase64);
    }

    displayResult(resultText);
  } catch (err) {
    console.error('解析エラー:', err);
    showError(err.message || '解析中にエラーが発生しました');
  }
}

// タブをキャプチャ
async function captureTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id) {
      showError('タブが見つかりませんでした');
      return;
    }

    // chrome:// や edge:// などの特殊ページはキャプチャできない
    if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('edge://') || tab.url?.startsWith('about:')) {
      showError('このページはキャプチャできません');
      return;
    }

    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
    await analyzeImage(dataUrl);
  } catch (err) {
    console.error('キャプチャエラー:', err);
    showError('キャプチャに失敗しました: ' + (err.message || ''));
  }
}

// クリップボードから画像取得
async function pasteFromClipboard() {
  try {
    const clipboardItems = await navigator.clipboard.read();

    for (const item of clipboardItems) {
      const imageType = item.types.find(type => type.startsWith('image/'));

      if (imageType) {
        const blob = await item.getType(imageType);
        const reader = new FileReader();

        reader.onload = async (e) => {
          await analyzeImage(e.target.result);
        };

        reader.readAsDataURL(blob);
        return;
      }
    }

    showError('クリップボードに画像がありません');
  } catch (err) {
    console.error('クリップボードエラー:', err);
    showError('クリップボードの読み取りに失敗しました');
  }
}

// 全てコピー
async function copyAllResult() {
  try {
    await navigator.clipboard.writeText(lastResultText);
    copyAllBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      コピー完了
    `;
    setTimeout(() => {
      copyAllBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        全てコピー
      `;
    }, 2000);
  } catch (err) {
    console.error('コピーエラー:', err);
  }
}

// 設定を開く
function openSettings() {
  chrome.windows.create({
    url: chrome.runtime.getURL('options/options.html'),
    type: 'popup',
    width: 450,
    height: 500
  });
}

// リセット
function reset() {
  lastImageBase64 = null;
  lastResultText = '';
  resultSections.innerHTML = '';
  showState('buttons');
}

// リトライ
async function retry() {
  if (lastImageBase64) {
    await analyzeImage(lastImageBase64);
  } else {
    reset();
  }
}

// イベントリスナー
captureBtn.addEventListener('click', captureTab);
pasteBtn.addEventListener('click', pasteFromClipboard);
copyAllBtn.addEventListener('click', copyAllResult);
newBtn.addEventListener('click', reset);
retryBtn.addEventListener('click', retry);
settingsBtn.addEventListener('click', openSettings);
openSettingsBtn.addEventListener('click', openSettings);

// 初期化
async function init() {
  const { apiKey } = await getActiveApiKey();
  if (!apiKey) {
    showState('noApiKey');
  } else {
    showState('buttons');
  }
}

init();
