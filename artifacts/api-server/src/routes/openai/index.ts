import { Router } from "express";
import conversationsRouter from "./conversations";
import voiceRouter from "./voice";
import imageRouter from "./image";
import lispRouter from "./lisp";

const router = Router();

router.use(conversationsRouter);
router.use(voiceRouter);
router.use(imageRouter);
router.use(lispRouter);

export default router;
