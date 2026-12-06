import { Router } from 'express';

import {
  listRoutes,
  getRoute,
  createRoute,
  updateRoute,
  deleteRoute,
} from '../controllers/routeController.js';

import {
  listStops,
  createStop,
} from '../controllers/stopController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('admin'));

// Route APIs
router.get('/', listRoutes);
router.get('/:id', getRoute);
router.post('/', createRoute);
router.put('/:id', updateRoute);
router.delete('/:id', deleteRoute);

// Stop APIs belonging to a route
router.get('/:routeId/stops', listStops);
router.post('/:routeId/stops', createStop);

export default router;