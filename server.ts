import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase request size limit to handle larger base64 screenshots securely
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy initiation of the Gemini client to avoid crashes if GEMINI_API_KEY is missing on server startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Ensure clean base64 string splitting for inlineData payload
function cleanBase64(dataUrl: string): { mimeType: string; base64: string } {
  const matches = dataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    return {
      mimeType: matches[1],
      base64: matches[2],
    };
  }
  // Try cleaning popular image headers
  return {
    mimeType: "image/png",
    base64: dataUrl.replace(/^data:image\/\w+;base64,/, ""),
  };
}

// AI Analysis Visual Regression endpoint
app.post("/api/analyze", async (req, res) => {
  try {
    const { baseline, current } = req.body;
    if (!baseline || !current) {
      return res.status(400).json({ error: "Отсутствует эталон (baseline) или текущая верстка (current) для анализа" });
    }

    const baselineData = cleanBase64(baseline);
    const currentData = cleanBase64(current);

    const ai = getGeminiClient();

    // Cascading list of models for high robustness / fallback
    const modelsToTry = [
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
      "gemini-3-flash-preview",
    ];

    const systemInstruction = 
      "Ты — элитный лидер-разработчик верстки с идеальным глазомером, ведущий QA-инженер и UI/UX дизайнер со знанием Frontend-технологий (CSS3, HTML5, Flexbox, Tailwind, Grid, SVG). " +
      "Твоя цель — помочь разработчику сделать текущую верстку идеальной копией эталона (pixel-perfect). Сравни предоставленный эталон (Baseline) и текущий скриншот верстки (Current). " +
      "Определяй конкретные визуальные проблемы в верстке (разъехалось меню, смещение кнопок, неверный размер шрифта, лишний элемент, неверное выравнивание, цвет, тень или рамка). " +
      "Постарайся давать максимально точные и ценные пошаговые CSS-решения в поле 'fix'. Координаты в пикселях указывать не требуется.";

    const userPrompt = 
      "Сделай попиксельный сравнительный анализ. Изучи Baseline (изображение 1) и Current (изображение 2).\n\n" +
      "Для каждого выявленного дефекта укажи:\n" +
      "1. Понятное описание проблемы на русском языке.\n" +
      "2. Конкретные рекомендации по исправлению стилей CSS (HTML/React-классов).\n\n" +
      "Верни ответ СТРОГО в формате JSON по заданной схеме.";

    const schema = {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description: "Краткий итог на русском сопоставительной работы (процент схожести и общий вердикт качества верстки).",
        },
        status: {
          type: Type.STRING,
          description: "passed (если сходство выше 95% и нет критических багов) или failed.",
        },
        bugs: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "Уникальный лаконичный ID бага (например, bug_1, bug_2)." },
              description: { type: Type.STRING, description: "Что именно не так в верстке по сравнению с эталоном." },
              fix: { type: Type.STRING, description: "Конкретные CSS-свойство и значение для исправления ошибки." },
              severity: { type: Type.STRING, description: "Критичность: 'low' | 'medium' | 'high' | 'critical'." }
            },
            required: ["id", "description", "fix", "severity"],
          },
        },
        uxRecommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "2-3 продуктовых UX/UI совета, выходящих за рамки простого пиксельного сравнения.",
        },
      },
      required: ["summary", "status", "bugs", "uxRecommendations"],
    };

    let responseText = "";
    let lastError: any = null;

    // Sequential fallback traversal
    for (const modelName of modelsToTry) {
      try {
        console.log(`[VisionQA Backend] Attempting analysis with ${modelName}...`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: {
            parts: [
              { text: "Вот эталонное изображение (Baseline):" },
              { inlineData: { mimeType: baselineData.mimeType, data: baselineData.base64 } },
              { text: "Вот текущая верстка с дефектами (Current):" },
              { inlineData: { mimeType: currentData.mimeType, data: currentData.base64 } },
              { text: userPrompt },
            ],
          },
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: schema,
            temperature: 0.1,
          },
        });

        if (response.text) {
          responseText = response.text;
          console.log(`[VisionQA Backend] Successfully parsed with ${modelName}`);
          break;
        }
      } catch (err: any) {
        console.warn(`[VisionQA Backend] Model ${modelName} failed, trying next. Error: ${err.message || err}`);
        lastError = err;
      }
    }

    if (!responseText) {
      throw new Error(`Все модели Gemini временно недоступны. Последняя ошибка: ${lastError?.message || lastError}`);
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(responseText.trim());
    } catch {
      // Fallback regex matching in case details are wrapped in backticks
      const match = responseText.match(/\{[\s\S]*\}/);
      if (match) {
        parsedResult = JSON.parse(match[0].trim());
      } else {
        throw new Error("Не удалось разобрать JSON-ответ от ИИ модели.");
      }
    }

    return res.json(parsedResult);
  } catch (error: any) {
    console.error("[VisionQA Backend] Error:", error);
    return res.status(500).json({ error: error.message || "Внутренняя ошибка сервера при анализе макетов" });
  }
});

// Global Express JSON error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("[VisionQA Global Error Handler] Error:", err);
  const status = err.status || err.statusCode || 500;
  let message = err.message || "Внутренняя ошибка сервера при обработке запроса";
  
  if (status === 413) {
    message = "Загруженные скриншоты слишком большие. Пожалуйста, сожмите их или загрузите картинки меньшего разрешения (до 10MB каждая).";
  }
  
  res.status(status).json({
    error: message
  });
});

// Start integration with Vite or serve production build
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VisionQA Server] Server is running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
