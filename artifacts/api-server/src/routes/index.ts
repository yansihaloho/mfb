import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import fbRouter from "./fb.js";
import multiRouter from "./multi.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(fbRouter);
router.use(multiRouter);

export default router;
