  export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(200).json({
      reply:
        "Қате: GEMINI_API_KEY табылмады. Vercel -> Settings -> Environment Variables бөліміне GEMINI_API_KEY қосып, Redeploy жасаңыз."
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : req.body || {};
    const userPrompt = String(body.prompt || body.message || "").trim();

    if (!userPrompt) {
      return res.status(200).json({ reply: "Сұраныс мәтіні бос болды." });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: userPrompt }]
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      return res.status(200).json({
        reply: `Gemini API қатесі: ${errMsg}`
      });
    }

    const replyText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Gemini бос жауап қайтарды. Қайта жіберіп көріңіз.";

    return res.status(200).json({ reply: replyText });
  } catch (error) {
    const msg =
      error?.name === "AbortError"
        ? "Сұраныс уақыты бітіп кетті (timeout). Қайта жіберіп көріңіз."
        : `Сервер қатесі: ${error?.message || "Белгісіз қате"}`;

    return res.status(200).json({ reply: msg });
  } finally {
    clearTimeout(timeoutId);
  }
}
