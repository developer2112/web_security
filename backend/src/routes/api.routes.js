import { Router } from 'express';
import { provideCsrfToken } from '../middleware/csrf.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/csrf-token', optionalAuth, provideCsrfToken);

export default router;
