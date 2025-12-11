// Service Worker (Background Script)

// 一時的なデータ保存
let pendingSelection = null;

// 拡張機能インストール時
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // 初回インストール時に設定画面を開く
    chrome.runtime.openOptionsPage();
  }
});

// キーボードショートカット
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'capture-area') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      startAreaCapture(tab.id);
    }
  } else if (command === 'capture-tab') {
    await captureFullTab();
  } else if (command === 'paste-clipboard') {
    await pasteFromClipboard();
  }
});

// メッセージリスナー
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startAreaCapture') {
    // ポップアップからの範囲選択開始リクエスト
    handleStartAreaCapture(message.tabId).then(sendResponse);
    return true;
  }

  if (message.action === 'areaSelected') {
    // 範囲選択完了
    handleAreaSelected(message.selection, sender.tab?.id).then(sendResponse);
    return true;
  }

  if (message.action === 'selectionCancelled') {
    // キャンセル
    pendingSelection = null;
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'getCroppedImage') {
    // クロップ済み画像を取得（クリップボードフラグも含む）
    sendResponse({
      imageData: pendingSelection?.croppedImage,
      pasteFromClipboard: pendingSelection?.pasteFromClipboard || false
    });
    pendingSelection = null;
    return true;
  }
});

// 範囲選択開始
async function startAreaCapture(tabId) {
  try {
    // content scriptを注入
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content/content.js']
    });

    // 選択開始メッセージを送信
    await chrome.tabs.sendMessage(tabId, { action: 'startAreaSelection' });
    return { success: true };
  } catch (error) {
    console.error('Failed to start area capture:', error);
    return { success: false, error: error.message };
  }
}

// ポップアップからの範囲選択開始
async function handleStartAreaCapture(tabId) {
  return await startAreaCapture(tabId);
}

// 範囲選択完了
async function handleAreaSelected(selection, tabId) {
  try {
    // タブ全体をキャプチャ
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });

    // 画像をクロップ
    const croppedImage = await cropImage(dataUrl, selection);

    // 保存しておく
    pendingSelection = {
      croppedImage: croppedImage,
      selection: selection
    };

    // ポップアップを再表示
    await openPopupWindow();

    return { success: true, imageData: croppedImage };
  } catch (error) {
    console.error('Failed to capture area:', error);
    return { success: false, error: error.message };
  }
}

// タブ全体をキャプチャ
async function captureFullTab() {
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });

    // 保存しておく
    pendingSelection = {
      croppedImage: dataUrl,
      selection: null
    };

    // ポップアップを表示
    await openPopupWindow();

    return { success: true, imageData: dataUrl };
  } catch (error) {
    console.error('Failed to capture tab:', error);
    return { success: false, error: error.message };
  }
}

// クリップボードから貼り付け（ポップアップを開くだけ、実際の処理はpopup.jsで行う）
async function pasteFromClipboard() {
  try {
    // フラグを設定
    pendingSelection = {
      croppedImage: null,
      selection: null,
      pasteFromClipboard: true
    };

    // ポップアップを表示
    await openPopupWindow();

    return { success: true };
  } catch (error) {
    console.error('Failed to open popup for clipboard:', error);
    return { success: false, error: error.message };
  }
}

// ポップアップウィンドウを開く
async function openPopupWindow() {
  try {
    if (chrome.action.openPopup) {
      await chrome.action.openPopup();
    } else {
      await chrome.windows.create({
        url: chrome.runtime.getURL('popup/popup.html'),
        type: 'popup',
        width: 540,
        height: 500
      });
    }
  } catch (e) {
    await chrome.windows.create({
      url: chrome.runtime.getURL('popup/popup.html'),
      type: 'popup',
      width: 540,
      height: 500
    });
  }
}

// 画像をクロップ
async function cropImage(dataUrl, selection) {
  // OffscreenDocumentを使わずにImageBitmapでクロップ
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const imageBitmap = await createImageBitmap(blob);

  // デバイスピクセル比を考慮
  const dpr = selection.devicePixelRatio || 1;
  const sx = Math.round(selection.x * dpr);
  const sy = Math.round(selection.y * dpr);
  const sw = Math.round(selection.width * dpr);
  const sh = Math.round(selection.height * dpr);

  // OffscreenCanvasでクロップ
  const canvas = new OffscreenCanvas(sw, sh);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageBitmap, sx, sy, sw, sh, 0, 0, sw, sh);

  // Blobに変換
  const croppedBlob = await canvas.convertToBlob({ type: 'image/png' });

  // Base64に変換
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(croppedBlob);
  });
}
