import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import ttsRoutes from './ttsRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/tts', ttsRoutes);

export default router;
