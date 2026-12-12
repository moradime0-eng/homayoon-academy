import { Router, Request, Response } from 'express';
import { sandboxController } from './sandbox.controller';

export const sandboxRouter = Router();

// GET /sandbox/pay — dummy bank payment page
sandboxRouter.get('/pay', (req: Request, res: Response) => sandboxController.showPayPage(req, res));

// GET /sandbox/callback — handles dummy bank callback and shows result page
sandboxRouter.get('/callback', (req: Request, res: Response) => sandboxController.handleCallback(req, res));
