export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { words } = req.body;

  if (!words || !Array.isArray(words) || words.length === 0) {
    return res.status(400).json({ error: 'Words array is required' });
  }

  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Google Translate API key not configured' });
  }

  try {
    // Translate all words in a single batch request
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: words,
          source: 'ko',
          target: 'en',
          format: 'text',
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Translate API error:', errorText);
      return res.status(response.status).json({ error: 'Translation failed' });
    }

    const data = await response.json();

    // Map translations back to words
    const translations = data.data.translations.map((t, i) => ({
      korean: words[i],
      english: t.translatedText,
    }));

    return res.status(200).json({ translations });
  } catch (error) {
    console.error('Translation error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
