import { Router, Request, Response } from 'express';
import { authGuard, permissionGuard } from '../auth/auth.middleware';
import { validateRequest } from '../../shared/validation';
import { asyncHandler } from '../../shared/async-handler';
import {
  listGatewaysValidator,
  createGatewayValidator,
  updateGatewayValidator,
  statusPatchValidator,
  notesValidators,
  terminalValidators,
  routingValidators,
  settlementValidators,
  operationsValidators,
} from './gateway.validators';
import { gatewaysController } from './gateways.controller';
import { operationsController } from './operations/operations.controller';

export const gatewaysRouter = Router();

// Specific routes BEFORE /:id to avoid param capture
gatewaysRouter.get('/dashboard/summary', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.dashboard(req, res)));

// All terminals across all gateways (for terminal assignment UI)
gatewaysRouter.get('/terminals/all', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.listAllTerminals(req, res)));

gatewaysRouter.get('/routing/rules', authGuard, permissionGuard(['gateway.routing']), routingValidators.list, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.listRoutingRules(req, res)));
gatewaysRouter.post('/routing/rules', authGuard, permissionGuard(['gateway.routing']), routingValidators.create, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.createRoutingRule(req, res)));
gatewaysRouter.put('/routing/rules/:ruleId', authGuard, permissionGuard(['gateway.routing']), routingValidators.update, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.updateRoutingRule(req, res)));
gatewaysRouter.delete('/routing/rules/:ruleId', authGuard, permissionGuard(['gateway.routing']), routingValidators.remove, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.removeRoutingRule(req, res)));

// Collection + item
gatewaysRouter.get('/', authGuard, permissionGuard(['gateway.view']), listGatewaysValidator, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.list(req, res)));
gatewaysRouter.post('/', authGuard, permissionGuard(['gateway.create']), createGatewayValidator, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.create(req, res)));
gatewaysRouter.get('/:id', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.get(req, res)));
gatewaysRouter.put('/:id', authGuard, permissionGuard(['gateway.update']), updateGatewayValidator, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.update(req, res)));
gatewaysRouter.patch('/:id/status', authGuard, permissionGuard(['gateway.activate', 'gateway.suspend']), statusPatchValidator, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.patchStatus(req, res)));
gatewaysRouter.delete('/:id', authGuard, permissionGuard(['gateway.delete']), asyncHandler((req: Request, res: Response) => gatewaysController.remove(req, res)));

// Sub-resources
gatewaysRouter.get('/:id/health', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.health(req, res)));
gatewaysRouter.get('/:id/analytics', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.analytics(req, res)));
gatewaysRouter.get('/:id/timeline', authGuard, permissionGuard(['gateway.view']), asyncHandler((req: Request, res: Response) => gatewaysController.timeline(req, res)));

gatewaysRouter.get('/:id/notes', authGuard, permissionGuard(['gateway.note']), notesValidators.list, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.listNotes(req, res)));
gatewaysRouter.post('/:id/notes', authGuard, permissionGuard(['gateway.note']), notesValidators.create, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.addNote(req, res)));
gatewaysRouter.put('/:id/notes/:noteId', authGuard, permissionGuard(['gateway.note']), notesValidators.update, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.updateNote(req, res)));
gatewaysRouter.delete('/:id/notes/:noteId', authGuard, permissionGuard(['gateway.note']), notesValidators.remove, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.removeNote(req, res)));

gatewaysRouter.get('/:id/terminals', authGuard, permissionGuard(['gateway.view']), terminalValidators.list, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.listTerminals(req, res)));
gatewaysRouter.post('/:id/terminals', authGuard, permissionGuard(['gateway.update']), terminalValidators.create, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.addTerminal(req, res)));
gatewaysRouter.put('/:id/terminals/:terminalId', authGuard, permissionGuard(['gateway.update']), terminalValidators.update, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.updateTerminal(req, res)));
gatewaysRouter.delete('/:id/terminals/:terminalId', authGuard, permissionGuard(['gateway.update']), terminalValidators.remove, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.removeTerminal(req, res)));

gatewaysRouter.get('/:id/settlement', authGuard, permissionGuard(['gateway.view']), settlementValidators.get, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.getSettlement(req, res)));
gatewaysRouter.put('/:id/settlement', authGuard, permissionGuard(['gateway.update']), settlementValidators.update, validateRequest, asyncHandler((req: Request, res: Response) => gatewaysController.updateSettlement(req, res)));

// Test Connection
gatewaysRouter.post('/:id/test-connection', authGuard, permissionGuard(['gateway.update']), asyncHandler((req: Request, res: Response) => gatewaysController.testConnection(req, res)));

// Operations Center (Mellat only today; modular for future providers)
gatewaysRouter.get('/:id/operations', authGuard, permissionGuard(['gateway.view']), operationsValidators.catalog, validateRequest, asyncHandler((req: Request, res: Response) => operationsController.catalog(req, res)));
gatewaysRouter.post('/:id/operations/:operation/execute', authGuard, permissionGuard(['gateway.update']), operationsValidators.execute, validateRequest, asyncHandler((req: Request, res: Response) => operationsController.execute(req, res)));
gatewaysRouter.get('/:id/operations/history', authGuard, permissionGuard(['gateway.view']), operationsValidators.history, validateRequest, asyncHandler((req: Request, res: Response) => operationsController.history(req, res)));
gatewaysRouter.get('/:id/operations/health', authGuard, permissionGuard(['gateway.view']), operationsValidators.health, validateRequest, asyncHandler((req: Request, res: Response) => operationsController.health(req, res)));
gatewaysRouter.get('/:id/operations/logs', authGuard, permissionGuard(['gateway.view']), operationsValidators.logs, validateRequest, asyncHandler((req: Request, res: Response) => operationsController.logs(req, res)));
