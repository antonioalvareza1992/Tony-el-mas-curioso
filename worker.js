
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://antonioalvareza1992.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const respond = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...cors, "Content-Type": "application/json" }
      });

    if (request.method !== "POST") {
      return respond({ message: "Tony Video API activa" });
    }

    try {
      if (!env.GEMINI_API_KEY) {
        return respond({ error: "Falta configurar la clave de Gemini" }, 500);
      }

      const body = await request.json();
      const topic = String(body.topic || "").trim();

      if (!topic) return respond({ error: "Escribe un tema" }, 400);

      const prompt = `
Crea un guion para un video vertical de 30 a 45 segundos
para el canal Tony el más curioso.
Tema: ${topic}

Responde en español de México.
Incluye gancho inicial, narración, 5 escenas visuales,
subtítulos, título, descripción y hashtags.
No inventes datos. Si algo no está confirmado, indícalo.
`;

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
          encodeURIComponent(env.GEMINI_API_KEY),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return respond({ error: "Gemini no pudo generar el guion", details: result }, 502);
      }

      const script = result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("\n");

      return respond({ success: true, script });
    } catch (error) {
      return respond({ error: error.message }, 500);
    }
  }
};
