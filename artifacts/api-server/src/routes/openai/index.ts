import { Router } from "express";
import conversationsRouter from "./conversations";
import voiceRouter from "./voice";
import imageRouter from "./image";

const router = Router();

router.use(conversationsRouter);
router.use(voiceRouter);
router.use(imageRouter);

export default router;
