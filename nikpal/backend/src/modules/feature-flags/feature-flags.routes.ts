import { Router } from 'express';
import { authGuard, roleGuard } from '../auth/auth.middleware';
import { featureFlagsController } from './feature-flags.controller';

export const featureFlagsRouter = Router();

featureFlagsRouter.get('/', authGuard, roleGuard(['super_admin','admin']), (req, res) => void featureFlagsController.list(req, res));
featureFlagsRouter.put('/', authGuard, roleGuard(['super_admin','admin']), (req, res) => void featureFlagsController.upsert(req, res));
