// 設定画面ロジック

import { saveSettings, getSettings } from '../lib/storage.js';

// DOM要素
const openaiKeyInput = document.getElementById('openaiKey');
const geminiKeyInput = document.getElementById('geminiKey');
const saveBtn = document.getElementById('saveBtn');
const statusEl = document.getElementById('status');
const providerRadios = document.querySelectorAll('input[name="aiProvider"]');
const toggleBtns = document.querySelectorAll('.toggle-btn');
const openShortcutsBtn = document.getElementById('openShortcutsBtn');

// 初期化
async function init() {
  const settings = await getSettings();

  // プロバイダー選択
  providerRadios.forEach(radio => {
    radio.checked = radio.value === settings.aiProvider;
  });

  // APIキー
  openaiKeyInput.value = settings.openaiKey || '';
  geminiKeyInput.value = settings.geminiKey || '';
}

// 保存
async function save() {
  const settings = {
    aiProvider: document.querySelector('input[name="aiProvider"]:checked').value,
    openaiKey: openaiKeyInput.value.trim(),
    geminiKey: geminiKeyInput.value.trim()
  };

  await saveSettings(settings);

  // 保存完了メッセージ
  statusEl.textContent = '保存しました';
  setTimeout(() => {
    statusEl.textContent = '';
  }, 2000);
}

// パスワード表示切替
function togglePassword(btn) {
  const targetId = btn.dataset.target;
  const input = document.getElementById(targetId);

  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '隠す';
  } else {
    input.type = 'password';
    btn.textContent = '表示';
  }
}

// Chromeショートカット設定を開く
function openShortcutsPage() {
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
}

// イベントリスナー
saveBtn.addEventListener('click', save);
toggleBtns.forEach(btn => {
  btn.addEventListener('click', () => togglePassword(btn));
});
openShortcutsBtn.addEventListener('click', openShortcutsPage);

// 初期化実行
init();
