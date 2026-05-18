import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/lisp/generate", async (req, res) => {
  const { systemPrompt, userPrompt, element, scriptType } = req.body as {
    systemPrompt?: string;
    userPrompt?: string;
    element?: string;
    scriptType?: string;
  };

  if (!systemPrompt || typeof systemPrompt !== "string" || !systemPrompt.trim()) {
    res.status(400).json({ error: "systemPrompt is required" });
    return;
  }
  if (!userPrompt || typeof userPrompt !== "string" || !userPrompt.trim()) {
    res.status(400).json({ error: "userPrompt is required" });
    return;
  }

  req.log.info({ element, scriptType }, "LISP generation started");

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "LISP generation failed");
    if (!res.headersSent) {
      res.status(500).json({ error: "Code generation failed" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "Generation error" })}\n\n`);
      res.end();
    }
  }
});

export default router;
