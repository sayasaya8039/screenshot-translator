// 翻訳履歴の保存・取得ユーティリティ

const HISTORY_KEY = 'translationHistory';
const MAX_HISTORY_ITEMS = 50;

/**
 * 履歴を取得
 * @returns {Promise<Array>}
 */
export async function getHistory() {
  const result = await chrome.storage.local.get(HISTORY_KEY);
  return result[HISTORY_KEY] || [];
}

/**
 * 履歴に追加
 * @param {Object} item - { text: string, thumbnail?: string }
 */
export async function addToHistory(item) {
  const history = await getHistory();

  const newItem = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    text: item.text,
    thumbnail: item.thumbnail || null
  };

  // 先頭に追加
  history.unshift(newItem);

  // 最大件数を超えたら古いものを削除
  if (history.length > MAX_HISTORY_ITEMS) {
    history.splice(MAX_HISTORY_ITEMS);
  }

  await chrome.storage.local.set({ [HISTORY_KEY]: history });
  return newItem;
}

/**
 * 履歴から削除
 * @param {string} id
 */
export async function removeFromHistory(id) {
  const history = await getHistory();
  const filtered = history.filter(item => item.id !== id);
  await chrome.storage.local.set({ [HISTORY_KEY]: filtered });
}

/**
 * 履歴をクリア
 */
export async function clearHistory() {
  await chrome.storage.local.remove(HISTORY_KEY);
}

/**
 * 履歴アイテムを取得
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getHistoryItem(id) {
  const history = await getHistory();
  return history.find(item => item.id === id) || null;
}
