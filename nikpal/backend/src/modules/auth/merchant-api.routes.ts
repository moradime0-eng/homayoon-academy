import { Router } from 'express';
import { merchantApiKeyGuard } from './merchant-api.middleware';
import { merchantApiController } from './merchant-api.controller';

export const merchantApiRouter = Router();

merchantApiRouter.get('/me', merchantApiKeyGuard, (req, res) => merchantApiController.me(req, res));
