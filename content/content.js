// 範囲選択キャプチャ用 Content Script

(function() {
  // 古いUI要素をクリーンアップ（拡張機能リロード時用）
  function cleanupOldElements() {
    document.querySelectorAll('.sst-overlay, .sst-selection, .sst-hint, .sst-size-indicator').forEach(el => el.remove());
    const oldStyles = document.getElementById('screenshot-translator-styles');
    if (oldStyles) oldStyles.remove();
  }

  // 初期化時にクリーンアップ
  cleanupOldElements();

  // 既に初期化済みの場合はリセット
  if (window.__screenshotTranslatorInitialized) {
    window.__screenshotTranslatorInitialized = false;
  }
  window.__screenshotTranslatorInitialized = true;

  let overlay = null;
  let selectionBox = null;
  let isSelecting = false;
  let startX = 0;
  let startY = 0;

  // CSSを注入
  function injectStyles() {
    if (document.getElementById('screenshot-translator-styles')) return;

    const style = document.createElement('style');
    style.id = 'screenshot-translator-styles';
    style.textContent = `
      .sst-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.3);
        cursor: crosshair;
        z-index: 2147483647;
        user-select: none;
      }

      .sst-selection {
        position: fixed;
        border: 2px solid #3B9DFF;
        background-color: rgba(59, 157, 255, 0.1);
        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5);
        z-index: 2147483647;
        pointer-events: none;
      }

      .sst-selection::before {
        content: '';
        position: absolute;
        top: -2px;
        left: -2px;
        right: -2px;
        bottom: -2px;
        border: 2px dashed #fff;
        opacity: 0.5;
      }

      .sst-hint {
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #3B9DFF 0%, #5BB8FF 100%);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        z-index: 2147483647;
        box-shadow: 0 4px 12px rgba(59, 157, 255, 0.4);
        pointer-events: none;
      }

      .sst-size-indicator {
        position: fixed;
        background-color: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-family: monospace;
        z-index: 2147483647;
        pointer-events: none;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  // 選択UI開始
  function startSelection() {
    injectStyles();

    // オーバーレイ作成
    overlay = document.createElement('div');
    overlay.className = 'sst-overlay';
    document.body.appendChild(overlay);

    // ヒント表示
    const hint = document.createElement('div');
    hint.className = 'sst-hint';
    hint.textContent = 'ドラッグで範囲を選択 • ESCでキャンセル';
    overlay.appendChild(hint);

    // イベントリスナー
    overlay.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keydown', onKeyDown);
  }

  // 選択UI終了
  function endSelection() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    if (selectionBox) {
      selectionBox.remove();
      selectionBox = null;
    }
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    document.removeEventListener('keydown', onKeyDown);
    isSelecting = false;
  }

  // マウスダウン
  function onMouseDown(e) {
    e.preventDefault();
    isSelecting = true;
    startX = e.clientX;
    startY = e.clientY;

    // 選択ボックス作成
    selectionBox = document.createElement('div');
    selectionBox.className = 'sst-selection';
    selectionBox.style.left = startX + 'px';
    selectionBox.style.top = startY + 'px';
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    document.body.appendChild(selectionBox);

    // ヒントを隠す
    const hint = overlay.querySelector('.sst-hint');
    if (hint) hint.style.display = 'none';
  }

  // マウス移動
  function onMouseMove(e) {
    if (!isSelecting || !selectionBox) return;

    const currentX = e.clientX;
    const currentY = e.clientY;

    const left = Math.min(startX, currentX);
    const top = Math.min(startY, currentY);
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);

    selectionBox.style.left = left + 'px';
    selectionBox.style.top = top + 'px';
    selectionBox.style.width = width + 'px';
    selectionBox.style.height = height + 'px';

    // サイズ表示を更新
    updateSizeIndicator(currentX, currentY, width, height);
  }

  // サイズ表示
  let sizeIndicator = null;
  function updateSizeIndicator(x, y, width, height) {
    if (!sizeIndicator) {
      sizeIndicator = document.createElement('div');
      sizeIndicator.className = 'sst-size-indicator';
      document.body.appendChild(sizeIndicator);
    }

    sizeIndicator.textContent = `${Math.round(width)} × ${Math.round(height)}`;
    sizeIndicator.style.left = (x + 10) + 'px';
    sizeIndicator.style.top = (y + 10) + 'px';
  }

  function removeSizeIndicator() {
    if (sizeIndicator) {
      sizeIndicator.remove();
      sizeIndicator = null;
    }
  }

  // マウスアップ
  function onMouseUp(e) {
    if (!isSelecting || !selectionBox) return;

    const rect = selectionBox.getBoundingClientRect();
    const selection = {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      devicePixelRatio: window.devicePixelRatio || 1
    };

    removeSizeIndicator();

    // 最小サイズチェック
    if (selection.width < 10 || selection.height < 10) {
      endSelection();
      return;
    }

    // 選択範囲を送信
    chrome.runtime.sendMessage({
      action: 'areaSelected',
      selection: selection
    });

    endSelection();
  }

  // キーダウン（ESCでキャンセル）
  function onKeyDown(e) {
    if (e.key === 'Escape') {
      removeSizeIndicator();
      endSelection();
      chrome.runtime.sendMessage({ action: 'selectionCancelled' });
    }
  }

  // メッセージリスナー
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'startAreaSelection') {
      startSelection();
      sendResponse({ success: true });
    }
    return true;
  });
})();
