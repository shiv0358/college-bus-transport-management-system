import { Router } from 'express';

import {
  updateStop,
  deleteStop,
} from '../controllers/stopController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('admin'));

// Stop APIs
router.put('/:id', updateStop);
router.delete('/:id', deleteStop);

export default router;