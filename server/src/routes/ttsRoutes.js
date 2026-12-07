import { Router } from 'express';
import {
  generateTts,
  generateTtsSchema,
  getTtsMetadata,
} from '../controllers/ttsController.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/metadata', getTtsMetadata);
router.post('/generate', validateRequest({ body: generateTtsSchema }), generateTts);

export default router;
