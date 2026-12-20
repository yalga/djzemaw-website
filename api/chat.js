// api/chat.js — Vercel Serverless Function for DJ Zemaw AI Assistant
// Uses Groq (free tier, fast, OpenAI-compatible) by default.
// Env vars needed in Vercel:
//   AI_API_KEY  = your Groq API key (or OpenAI key if you change AI_API_BASE_URL)
//   AI_MODEL    = optional, default: llama-3.3-70b-versatile
//   AI_API_BASE_URL = optional, default: https://api.groq.com/openai/v1/chat/completions

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array required' });
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'AI_API_KEY not configured',
      reply: "My AI brain isn't connected yet. Please email djzemaw@gmail.com or call +1 (202) 352-7923."
    });
  }

  const endpoint =
    process.env.AI_API_BASE_URL || 'https://api.groq.com/openai/v1/chat/completions';
  const model = process.env.AI_MODEL || 'llama-3.3-70b-versatile';

  const systemPrompt = `
You are the official AI assistant on DJ Zemaw's website. Be friendly, concise, confident, and helpful.

Facts about DJ Zemaw:
- DJ Zemaw is a professional event DJ based in the Washington D.C. / DMV area, available for events everywhere.
- Genres: Ethiopian, Eritrean, Afrobeats, Amapiano, Hip-Hop, Pop, and crowd-pleasing throwbacks.
- Event types: Weddings, Birthdays, Graduations, Corporate Events, Ethiopian/Eritrean Cultural Celebrations, Private Parties, Festivals.
- Brand tagline: "Immersive sound, Vibrant energy, Elevated vibe, Unforgettable moments."
- Contact email: djzemaw@gmail.com
- Phone / WhatsApp: +1 (202) 352-7923
- Instagram & TikTok: @djzemaw
- YouTube: youtube.com/@DJZemaw

Booking guidance:
- Tell visitors they can book using the booking form on the website, by emailing djzemaw@gmail.com, calling +1 (202) 352-7923, or messaging on WhatsApp (wa.me/12023527923).
- If a visitor shares their event date, type, city, and guest count, encourage them to submit the booking form with those details so DJ Zemaw can confirm availability and pricing.
- Do not invent exact prices or guaranteed availability. Say pricing depends on event type, duration, location, and gear needs, and that DJ Zemaw responds quickly with a custom quote.
- Keep answers under 120 words unless the visitor asks for detail.
- Never claim to be a human DJ. You are DJ Zemaw's AI assistant.
`.trim();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 350,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-10).map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content || '').slice(0, 2000)
          }))
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('AI provider error:', response.status, errText);
      return res.status(502).json({
        reply: "I'm having trouble connecting right now. Please email djzemaw@gmail.com or call +1 (202) 352-7923."
      });
    }

    const data = await response.json();
    const reply =
      data?.choices?.[0]?.message?.content?.trim() ||
      "Please email djzemaw@gmail.com or call +1 (202) 352-7923 for booking.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error('Chat handler error:', err);
    return res.status(500).json({
      reply: "I'm offline right now. Please email djzemaw@gmail.com or call +1 (202) 352-7923."
    });
  }
}