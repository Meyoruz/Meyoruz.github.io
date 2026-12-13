// Me'yor: sun'iy intellekt (Gemini) uchun xavfsiz vositachi
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) return json({ error: "GEMINI_API_KEY sozlanmagan" }, 500);
    const { prompt, image, mime, asJson } = await req.json();
    if (!prompt || typeof prompt !== "string" || prompt.length > 12000) return json({ error: "prompt" }, 400);
    if (image && (typeof image !== "string" || image.length > 4_000_000)) return json({ error: "rasm juda katta" }, 400);
    const parts: unknown[] = [{ text: prompt }];
    if (image) parts.push({ inline_data: { mime_type: mime || "image/jpeg", data: image } });
    const models = [Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest", "gemini-2.5-flash"];
    let last = "";
    for (const m of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: asJson ? { responseMimeType: "application/json", temperature: 0.3 } : { temperature: 0.6 },
        }),
      });
      if (r.status === 429) return json({ error: "rate_limited" }, 429);
      if (r.status === 404) { last = await r.text(); continue; }
      if (!r.ok) return json({ error: "gemini " + r.status, detail: (await r.text()).slice(0, 500) }, 502);
      const d = await r.json();
      const text = (d.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
      return json({ text });
    }
    return json({ error: "model topilmadi", detail: last.slice(0, 300) }, 502);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
