import { Router } from 'express';
import { settingsController } from './settings.controller';
import { authGuard, roleGuard } from '../auth/auth.middleware';

export const settingsRouter = Router();

settingsRouter.get('/', authGuard, roleGuard(['super_admin','admin']), (req, res) => void settingsController.get(req, res));
settingsRouter.put('/', authGuard, roleGuard(['super_admin','admin']), (req, res) => void settingsController.upsert(req, res));
