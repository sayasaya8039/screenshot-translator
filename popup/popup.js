// ポップアップロジック

import { getActiveApiKey } from '../lib/storage.js';
import { analyzeWithOpenAI } from '../lib/openai.js';
import { analyzeWithGemini } from '../lib/gemini.js';
import { getHistory, addToHistory, removeFromHistory, clearHistory, getHistoryItem } from '../lib/history.js';

// DOM要素
const buttonArea = document.getElementById('buttonArea');
const areaBtn = document.getElementById('areaBtn');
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

// ナビゲーション
const translateBtn = document.getElementById('translateBtn');
const historyBtn = document.getElementById('historyBtn');

// 履歴関連
const historyView = document.getElementById('historyView');
const historyList = document.getElementById('historyList');
const historyEmpty = document.getElementById('historyEmpty');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const historyDetail = document.getElementById('historyDetail');
const historyDetailDate = document.getElementById('historyDetailDate');
const historyDetailContent = document.getElementById('historyDetailContent');
const backToHistoryBtn = document.getElementById('backToHistoryBtn');

// ショートカットヒント
const shortcutHint = document.querySelector('.shortcut-hint');

// 状態
let lastImageBase64 = null;
let lastResultText = '';
let currentMode = 'translate'; // 'translate' or 'history'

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

// セクションのHTMLを生成（DOM直接構築）
function createSectionHTML(section, index, showCopyBtn = true) {
  const div = document.createElement('div');
  div.className = 'result-section';

  // ヘッダー
  const header = document.createElement('div');
  header.className = 'result-section-header';

  const title = document.createElement('span');
  title.className = 'result-section-title';
  title.textContent = section.title;

  header.appendChild(title);

  if (showCopyBtn) {
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-section-btn';
    copyBtn.dataset.index = index;
    copyBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
      </svg>
      コピー
    `;
    header.appendChild(copyBtn);
  }

  // コンテンツ
  const content = document.createElement('div');
  content.className = 'result-section-content';

  // テキストノードを明示的に作成して追加
  const textNode = document.createTextNode(section.content);
  content.appendChild(textNode);

  div.appendChild(header);
  div.appendChild(content);

  return div;
}

// 結果を表示
async function displayResult(text, saveToHistory = true) {
  lastResultText = text;
  const sections = parseResult(text);

  resultSections.innerHTML = '';
  sections.forEach((section, index) => {
    const sectionEl = createSectionHTML(section, index);
    resultSections.appendChild(sectionEl);

    // コピーボタンのイベント
    const copyBtn = sectionEl.querySelector('.copy-section-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => copySection(copyBtn, section.content));
    }
  });

  // 履歴に保存
  if (saveToHistory) {
    await addToHistory({ text });
  }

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
  // 翻訳モードの要素を全て非表示
  buttonArea.classList.add('hidden');
  loading.classList.add('hidden');
  error.classList.add('hidden');
  result.classList.add('hidden');
  noApiKey.classList.add('hidden');

  // 履歴モードの要素を全て非表示
  historyView.classList.add('hidden');
  historyDetail.classList.add('hidden');

  // ショートカットヒントは翻訳モードでのみ表示
  if (shortcutHint) {
    shortcutHint.classList.toggle('hidden', currentMode !== 'translate');
  }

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
    case 'history':
      historyView.classList.remove('hidden');
      break;
    case 'historyDetail':
      historyDetail.classList.remove('hidden');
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

    await displayResult(resultText);
  } catch (err) {
    console.error('解析エラー:', err);
    showError(err.message || '解析中にエラーが発生しました');
  }
}

// 範囲選択キャプチャ
async function captureArea() {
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

    // 範囲選択開始をbackgroundに通知
    const response = await chrome.runtime.sendMessage({
      action: 'startAreaCapture',
      tabId: tab.id
    });

    if (!response?.success) {
      showError('範囲選択の開始に失敗しました: ' + (response?.error || ''));
      return;
    }

    // ポップアップを閉じる（選択UIを表示するため）
    window.close();
  } catch (err) {
    console.error('範囲選択エラー:', err);
    showError('範囲選択に失敗しました: ' + (err.message || ''));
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

// ナビゲーション切り替え
function switchMode(mode) {
  currentMode = mode;

  // ナビゲーションのアクティブ状態を更新
  translateBtn.classList.toggle('active', mode === 'translate');
  historyBtn.classList.toggle('active', mode === 'history');

  if (mode === 'translate') {
    showState('buttons');
  } else if (mode === 'history') {
    loadHistoryList();
  }
}

// 履歴一覧を読み込み
async function loadHistoryList() {
  const history = await getHistory();

  historyList.innerHTML = '';

  if (history.length === 0) {
    historyEmpty.classList.remove('hidden');
    historyList.classList.add('hidden');
    clearHistoryBtn.style.display = 'none';
  } else {
    historyEmpty.classList.add('hidden');
    historyList.classList.remove('hidden');
    clearHistoryBtn.style.display = 'flex';

    history.forEach(item => {
      const el = createHistoryItem(item);
      historyList.appendChild(el);
    });
  }

  showState('history');
}

// 履歴アイテムのDOM要素を作成
function createHistoryItem(item) {
  const div = document.createElement('div');
  div.className = 'history-item';
  div.dataset.id = item.id;

  // プレビューテキストを取得（要約セクションを優先）
  const sections = parseResult(item.text);
  const summarySection = sections.find(s => s.title === '要約') || sections[0];
  const preview = summarySection.content.substring(0, 100) + (summarySection.content.length > 100 ? '...' : '');

  // 日時フォーマット
  const date = new Date(item.timestamp);
  const dateStr = formatDate(date);

  div.innerHTML = `
    <div class="history-item-content">
      <div class="history-item-date">${dateStr}</div>
      <div class="history-item-preview">${escapeHtml(preview)}</div>
    </div>
    <button class="history-item-delete" data-id="${item.id}">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
    </button>
  `;

  // クリックで詳細表示
  div.querySelector('.history-item-content').addEventListener('click', () => {
    showHistoryDetail(item.id);
  });

  // 削除ボタン
  div.querySelector('.history-item-delete').addEventListener('click', async (e) => {
    e.stopPropagation();
    await removeFromHistory(item.id);
    loadHistoryList();
  });

  return div;
}

// HTMLエスケープ
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 日時フォーマット
function formatDate(date) {
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const timeStr = date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });

  if (isToday) {
    return `今日 ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `昨日 ${timeStr}`;
  }

  return date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }) + ' ' + timeStr;
}

// 履歴詳細を表示
async function showHistoryDetail(id) {
  const item = await getHistoryItem(id);
  if (!item) return;

  const sections = parseResult(item.text);
  const date = new Date(item.timestamp);

  historyDetailDate.textContent = date.toLocaleString('ja-JP');
  historyDetailContent.innerHTML = '';

  sections.forEach((section, index) => {
    const sectionEl = createSectionHTML(section, index, false);
    historyDetailContent.appendChild(sectionEl);
  });

  showState('historyDetail');
}

// 全履歴削除
async function handleClearHistory() {
  if (confirm('全ての履歴を削除しますか？')) {
    await clearHistory();
    loadHistoryList();
  }
}

// backgroundからのメッセージを受信
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'areaCaptureComplete') {
    // 範囲選択完了、画像を解析
    analyzeImage(message.imageData);
    sendResponse({ success: true });
  }
  return true;
});

// イベントリスナー
areaBtn.addEventListener('click', captureArea);
captureBtn.addEventListener('click', captureTab);
pasteBtn.addEventListener('click', pasteFromClipboard);
copyAllBtn.addEventListener('click', copyAllResult);
newBtn.addEventListener('click', reset);
retryBtn.addEventListener('click', retry);
settingsBtn.addEventListener('click', openSettings);
openSettingsBtn.addEventListener('click', openSettings);

// ナビゲーション
translateBtn.addEventListener('click', () => switchMode('translate'));
historyBtn.addEventListener('click', () => switchMode('history'));

// 履歴関連
clearHistoryBtn.addEventListener('click', handleClearHistory);
backToHistoryBtn.addEventListener('click', () => loadHistoryList());

// 初期化
async function init() {
  const { apiKey } = await getActiveApiKey();
  if (!apiKey) {
    showState('noApiKey');
    return;
  }

  // 範囲選択で保存された画像があるか確認
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getCroppedImage' });
    if (response?.imageData) {
      // 保存された画像があれば解析開始
      await analyzeImage(response.imageData);
      return;
    }
    if (response?.pasteFromClipboard) {
      // クリップボードから貼り付けフラグがある場合
      await pasteFromClipboard();
      return;
    }
  } catch (e) {
    // エラーは無視
  }

  showState('buttons');
}

init();
