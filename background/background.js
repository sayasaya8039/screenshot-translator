// Service Worker (Background Script)

// 拡張機能インストール時
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // 初回インストール時に設定画面を開く
    chrome.runtime.openOptionsPage();
  }
});
