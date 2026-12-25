function cleanMarkdownForDoc(text = "") {
  return text
    .replace(/\*\*\*(.*?)\*\*\*/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^---+\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const userPrompt = body.prompt || body.message || "";

    if (!userPrompt.trim()) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
    }

    const formattedPrompt = `${userPrompt}\n\nМаңызды талап: Мәтінді таза етіп жаз, Markdown белгілерін (**, *, ###, ---) қолданба. ҚМЖ немесе құжат болса, Word-қа салып басып шығаруға ыңғайлы етіп ретте.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: formattedPrompt }] }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok || data?.error) {
      const apiMessage = data?.error?.message || `Gemini API error (${response.status})`;
      return res.status(response.status || 500).json({
        error: apiMessage,
        details: data?.error || null
      });
    }

    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "Жауап алу мүмкін болмады.";
    const cleanText = cleanMarkdownForDoc(rawText);

    return res.status(200).json({ reply: cleanText });
  } catch (error) {
    return res.status(500).json({
      error: error?.message || "Server error"
    });
  }
} 
function cleanMarkdownForDoc(text = "") {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const userPrompt = String(body.prompt || body.message || "").trim();

    if (!userPrompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
    }

    // Мұнда өзіңіздің fetch(...) арқылы Gemini API шақыруыңызды қойыңыз
    // және нәтижесін text айнымалысына алыңыз:
    const text = "";

    return res.status(200).json({
      text,
      docText: cleanMarkdownForDoc(text),
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Server error" });
  }
}
