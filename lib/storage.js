// 設定の保存・取得ユーティリティ

const DEFAULT_SETTINGS = {
  aiProvider: 'openai',
  openaiKey: '',
  geminiKey: ''
};

/**
 * 設定を保存
 * @param {Object} settings
 */
export async function saveSettings(settings) {
  await chrome.storage.sync.set({ settings });
}

/**
 * 設定を取得
 * @returns {Promise<Object>}
 */
export async function getSettings() {
  const result = await chrome.storage.sync.get('settings');
  return { ...DEFAULT_SETTINGS, ...result.settings };
}

/**
 * 現在選択中のAPIキーを取得
 * @returns {Promise<{provider: string, apiKey: string}>}
 */
export async function getActiveApiKey() {
  const settings = await getSettings();
  const provider = settings.aiProvider;
  const apiKey = provider === 'openai' ? settings.openaiKey : settings.geminiKey;
  return { provider, apiKey };
}
