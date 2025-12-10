// OpenAI GPT-4o Vision API連携

const SYSTEM_PROMPT = `あなたは画像内のテキストを読み取り、翻訳・要約する専門家です。
以下の形式で必ず回答してください：

【翻訳】
（画像内のテキストを全て日本語に翻訳。原文が日本語の場合はそのまま記載）

【要約】
・（1行目：最も重要なポイント）
・（2行目：補足情報）
・（3行目：結論または行動指針）

注意：
- 画像にテキストがない場合は「テキストが見つかりませんでした」と回答
- 翻訳は自然な日本語で
- 要約は簡潔に、わかりやすく`;

/**
 * OpenAI GPT-4oで画像を解析
 * @param {string} apiKey
 * @param {string} imageBase64 - base64エンコードされた画像
 * @returns {Promise<string>}
 */
export async function analyzeWithOpenAI(apiKey, imageBase64) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: imageBase64.startsWith('data:')
                  ? imageBase64
                  : `data:image/png;base64,${imageBase64}`
              }
            }
          ]
        }
      ],
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'OpenAI APIエラー');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
