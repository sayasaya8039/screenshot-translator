// Google Gemini Vision API連携

const PROMPT = `以下の画像を解析し、次の形式で回答してください：

【原文】
（画像内のテキストをそのまま転記）

【翻訳】
（原文をそのまま日本語に翻訳。原文が日本語の場合はそのまま記載）

【要約】
・（1行目：これは何か、最も重要なポイント）
・（2行目：主要な設定や値）
・（3行目：目的や影響）

注意：
- 画像にテキストがない場合は「テキストが見つかりませんでした」と回答
- 原文が長い場合は主要部分のみ記載し「...」で省略可
- 翻訳は原文の構造を保ったまま日本語に訳す
- 要約は必ず出力する`;

/**
 * Google Geminiで画像を解析
 * @param {string} apiKey
 * @param {string} imageBase64 - base64エンコードされた画像（data:プレフィックス付きまたはなし）
 * @returns {Promise<string>}
 */
export async function analyzeWithGemini(apiKey, imageBase64) {
  // data:image/xxx;base64, プレフィックスを除去
  let base64Data = imageBase64;
  let mimeType = 'image/png';

  if (imageBase64.startsWith('data:')) {
    const matches = imageBase64.match(/^data:(.+?);base64,(.+)$/);
    if (matches) {
      mimeType = matches[1];
      base64Data = matches[2];
    }
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: {
          maxOutputTokens: 2000
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Gemini APIエラー');
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}
