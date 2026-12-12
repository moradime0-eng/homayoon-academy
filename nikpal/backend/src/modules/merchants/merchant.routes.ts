import { Router, Request, Response } from 'express';
import { authGuard, permissionGuard } from '../auth/auth.middleware';
import { validateRequest } from '../../shared/validation';
import { listMerchantsValidator, createMerchantValidator, updateMerchantValidator, statusPatchValidator, notesValidators } from './merchant.validators';
import { merchantsController } from './merchants.controller';

export const merchantsRouter = Router();

merchantsRouter.get('/', authGuard, permissionGuard(['merchant.view']), listMerchantsValidator, validateRequest, (req: Request, res: Response) => merchantsController.list(req, res));
merchantsRouter.get('/:id', authGuard, permissionGuard(['merchant.view']), (req: Request, res: Response) => merchantsController.get(req, res));
merchantsRouter.get('/:merchantId/account', authGuard, permissionGuard(['merchant.view']), (req: Request, res: Response) => merchantsController.getAccount(req, res));
merchantsRouter.post('/:merchantId/account', authGuard, permissionGuard(['merchant.update']), (req: Request, res: Response) => merchantsController.createAccount(req, res));
merchantsRouter.patch('/:merchantId/account/password', authGuard, permissionGuard(['merchant.update']), (req: Request, res: Response) => merchantsController.updateAccountPassword(req, res));
merchantsRouter.patch('/:merchantId/account/status', authGuard, permissionGuard(['merchant.update']), (req: Request, res: Response) => merchantsController.toggleAccount(req, res));
merchantsRouter.post('/', authGuard, permissionGuard(['merchant.create']), createMerchantValidator, validateRequest, (req: Request, res: Response) => merchantsController.create(req, res));
merchantsRouter.put('/:id', authGuard, permissionGuard(['merchant.update']), updateMerchantValidator, validateRequest, (req: Request, res: Response) => merchantsController.update(req, res));
merchantsRouter.post('/:id/api-credentials', authGuard, permissionGuard(['merchant.update']), (req: Request, res: Response) => merchantsController.generateApiCredentials(req, res));
merchantsRouter.patch('/:id/status', authGuard, permissionGuard(['merchant.activate','merchant.suspend']), statusPatchValidator, validateRequest, (req: Request, res: Response) => merchantsController.patchStatus(req, res));
merchantsRouter.delete('/:id', authGuard, permissionGuard(['merchant.delete']), (req: Request, res: Response) => merchantsController.remove(req, res));

merchantsRouter.get('/:id/timeline', authGuard, permissionGuard(['merchant.view']), (req: Request, res: Response) => merchantsController.timeline(req, res));
merchantsRouter.get('/:id/notes', authGuard, permissionGuard(['merchant.note']), notesValidators.list, validateRequest, (req: Request, res: Response) => merchantsController.listNotes(req, res));
merchantsRouter.post('/:id/notes', authGuard, permissionGuard(['merchant.note']), notesValidators.create, validateRequest, (req: Request, res: Response) => merchantsController.addNote(req, res));
merchantsRouter.put('/:id/notes/:noteId', authGuard, permissionGuard(['merchant.note']), notesValidators.update, validateRequest, (req: Request, res: Response) => merchantsController.updateNote(req, res));
merchantsRouter.delete('/:id/notes/:noteId', authGuard, permissionGuard(['merchant.note']), notesValidators.remove, validateRequest, (req: Request, res: Response) => merchantsController.removeNote(req, res));
merchantsRouter.patch('/:id/terminals', authGuard, permissionGuard(['merchant.update']), (req: Request, res: Response) => merchantsController.updateTerminalAssignment(req, res));
