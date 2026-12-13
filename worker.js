
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://antonioalvareza1992.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const respond = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...cors,
          "Content-Type": "application/json"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method !== "POST") {
      return respond({
        message: "Tony Video API está funcionando."
      });
    }

    try {
      if (!env.GEMINI_API_KEY) {
        return respond({
          error: "Falta configurar GEMINI_API_KEY."
        }, 500);
      }

      const body = await request.json();
      const topic = String(body.topic || "").trim();

      if (!topic) {
        return respond({
          error: "Escribe un tema para el video."
        }, 400);
      }

      const prompt = `
Crea contenido para un video corto en español mexicano
para el canal Tony el más curioso.

Tema: ${topic}

Duración: 30 a 45 segundos.
Estilo: curioso, entretenido y educativo.
Usa datos reales y no inventes información.

Devuelve únicamente JSON válido con esta estructura:
{
  "title": "Título atractivo",
  "hook": "Frase inicial que atrape",
  "narration": "Narración completa",
  "scenes": [
    {
      "visual": "Descripción visual",
      "subtitle": "Texto breve en pantalla"
    }
  ],
  "description": "Descripción para publicar",
  "hashtags": ["#curiosidades", "#TonyElMasCurioso"]
}

Incluye entre 5 y 7 escenas.
`;

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
          encodeURIComponent(env.GEMINI_API_KEY),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }]
              }
            ],
            generationConfig: {
              responseMimeType: "application/json"
            }
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return respond({
          error: "Error al consultar Gemini.",
          details: result.error?.message || "Error desconocido"
        }, 502);
      }

      const generatedText =
        result.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        return respond({
          error: "Gemini no devolvió contenido."
        }, 502);
      }

      return respond(JSON.parse(generatedText));

    } catch (error) {
      return respond({
        error: error.message || "Error interno."
      }, 500);
    }
  }
};
