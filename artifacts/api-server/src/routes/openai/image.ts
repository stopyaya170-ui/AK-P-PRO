import { Router } from "express";
import {
  GenerateOpenaiImageBody,
  AnalyzeOpenaiImageBody,
  SketchToDrawingBody,
} from "@workspace/api-zod";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/generate-image", async (req, res) => {
  const parsed = GenerateOpenaiImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const size: "1024x1024" | "512x512" | "256x256" = "1024x1024";
    const buffer = await generateImageBuffer(parsed.data.prompt, size);
    res.json({ b64_json: buffer.toString("base64") });
  } catch (err) {
    req.log.error({ err }, "Failed to generate image");
    res.status(500).json({ error: "Failed to generate image" });
  }
});

router.post("/analyze-image", async (req, res) => {
  const parsed = AnalyzeOpenaiImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const question = parsed.data.question ?? "Analyze this architectural image in detail.";
    const response = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${parsed.data.imageBase64}`,
              },
            },
            {
              type: "text",
              text: `You are an expert architectural analyst. ${question}
              
Please analyze this architectural image and respond with a JSON object containing:
- materials: array of materials detected (e.g. ["ACP", "Glass", "Steel Frame", "Concrete"])
- facadeStyle: the facade style (e.g. "Modern Curtain Wall", "Classical", "Parametric")
- structuralSystem: the structural system (e.g. "Steel Frame with Curtain Wall", "Concrete Core")
- insights: a detailed paragraph about the design
- recommendations: array of 3-5 design improvement recommendations

Respond ONLY with valid JSON, no markdown.`,
            },
          ],
        },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "{}";
    let analysisData;
    try {
      analysisData = JSON.parse(rawContent);
    } catch {
      analysisData = {
        materials: ["Unknown"],
        facadeStyle: "Unknown",
        structuralSystem: "Unknown",
        insights: rawContent,
        recommendations: [],
      };
    }

    res.json(analysisData);
  } catch (err) {
    req.log.error({ err }, "Failed to analyze image");
    res.status(500).json({ error: "Failed to analyze image" });
  }
});

router.post("/sketch-to-drawing", async (req, res) => {
  const parsed = SketchToDrawingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { sketchBase64, description, drawingType, scale } = parsed.data;

  try {
    const visionResponse = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: `data:image/png;base64,${sketchBase64}` },
            },
            {
              type: "text",
              text: `You are an expert architectural drafter. The user has hand-drawn a rough architectural sketch.
Drawing type requested: ${drawingType}
Scale: ${scale}
User description: ${description}

Analyze this sketch and describe in precise architectural terms:
- The spaces/rooms visible and their approximate sizes
- Wall positions, openings (doors/windows), and circulation paths
- Any structural elements, columns, or special features
- The overall layout logic and organization

Return a concise technical description (2-3 sentences) that captures the architectural intent accurately. Focus on what to draw, not critique.`,
            },
          ],
        },
      ],
    });

    const sketchAnalysis = visionResponse.choices[0]?.message?.content ?? description;

    const typeLabels: Record<string, string> = {
      "floor-plan":   "floor plan (top view, rooms labeled, walls 200mm thick)",
      "elevation":    "front elevation (vertical facade view, windows and doors shown)",
      "section":      "building section (cut through, showing interior heights and structure)",
      "panel-layout": "facade panel layout grid (cladding panels, joints, fixings)",
    };
    const typeLabel = typeLabels[drawingType] ?? drawingType;

    const imagePrompt = `Professional architectural technical drawing: ${typeLabel} at scale ${scale}.
Based on this architectural description: ${sketchAnalysis}
Additional context: ${description}

Style requirements: Clean black line drawing on pure white background. Architectural CAD/AutoCAD drafting style. Precise straight lines, dimension annotations, room labels, north arrow if floor plan. No color fills — only line weights vary (thick walls, thin annotations). Professional title block at bottom with scale and drawing type. High precision, no artistic rendering, purely technical.`;

    const buffer = await generateImageBuffer(imagePrompt, "1024x1024");

    res.json({
      b64_json: buffer.toString("base64"),
      sketchAnalysis,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to convert sketch to drawing");
    res.status(500).json({ error: "Failed to convert sketch to drawing" });
  }
});

export default router;
