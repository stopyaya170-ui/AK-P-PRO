import { Router, type IRouter } from "express";
import healthRouter from "./health";
import openaiRouter from "./openai";
import projectsRouter from "./projects";
import geminiRouter from "./gemini";
import openrouterRouter from "./openrouter";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/openai", openaiRouter);
router.use("/gemini", geminiRouter);
router.use("/openrouter", openrouterRouter);
router.use(projectsRouter);

export default router;
