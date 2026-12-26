export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { type = "ҚМЖ", title = "Сабақ", prompt = "" } = req.body || {};

    const systemPrompt = [
      "Сен қазақ тіліндегі ҚМЖ, презентация және интерактивті ойын сценарийлерін дайындайтын көмекшісің.",
      "Тек негізгі оқу-әдістемелік материалды жаз.",
      "Ешқандай тексерушінің пікірін, қорытынды бағасын немесе «Абдуллах» деген есімді мүлде қоспа.",
      "Мәтінді таза, құрылымды, Times New Roman 12 pt құжатына сай етіп бер."
    ].join(" ");

    const userMessage = `Түрі: ${type}\nТақырыбы: ${title}\nТапсырма: ${prompt || "Сабақ жоспарын құрастыр."}`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const fallbackReply = sanitizeOutput(
        `${title}\n\n1. Сабақтың мақсаты:\n${prompt || "Оқушылардың жаңа тақырыпты меңгеруі."}\n\n2. Сабақ барысы:\n- Ұйымдастыру кезеңі (3 мин)\n- Жаңа тақырыпты түсіндіру (15 мин)\n- Бекіту тапсырмалары (17 мин)\n- Рефлексия (5 мин)`
      );
      return res.status(200).json({ reply: fallbackReply, mode: "local-fallback" });
    }

    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      encodeURIComponent(apiKey);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userMessage }] }],
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 2048
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: "Upstream API error", detail: errText });
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("\n")
        .trim() || "";

    const reply = sanitizeOutput(rawText) || `${title}\n\nМатериал дайындалды.`;
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "Server error", detail: err?.message || String(err) });
  }
}

function sanitizeOutput(text = "") {
  return String(text)
    .split(/Абдуллахтың тексеру пікірі|Тексеруші Абдуллахтың|Тексерушінің қорытындысы|Абдуллах тексергені/i)[0]
    .replace(/\r\n/g, "\n")
    .trim();
} 
