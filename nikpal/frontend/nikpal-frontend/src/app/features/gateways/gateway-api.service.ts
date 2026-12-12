import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';

import {
  GatewayAnalytics,
  GatewayAlert,
  GatewayDashboardSummary,
  GatewayDto,
  GatewayFilter,
  GatewayFormValue,
  GatewayHealthSnapshot,
  GatewayListResult,
  GatewayLogEntry,
  GatewayNote,
  GatewayTimelineEntry,
  GatewayType,
  RoutingRule,
  RoutingStrategy,
  GatewayTerminal
} from './gateway.models';
import {
  OperationDef,
  OperationExecutionResponse,
  OperationHealth,
  OperationHistoryEntry,
  OperationHistoryQuery,
  OperationKind,
  OperationLogEntry,
  OperationResult
} from './operations/operations.models';
import { OPERATION_DEFS } from './operations/operation-registry';

@Injectable({ providedIn: 'root' })
export class GatewayApiService {
  private readonly http = inject(HttpClient);
  private readonly translate = inject(TranslateService);
  private readonly base = '/api/gateways';

  /**
   * Extracts a human-readable error message from an HttpErrorResponse.
   * Prefers the server-provided `message` (e.g. validation errors in Persian),
   * falling back to a generic localized string.
   */
  serverError(error: unknown): string {
    const res = error as HttpErrorResponse | null;
    if (!res) return this.translate.instant('common.serverError');

    // If the server returned HTML instead of JSON (e.g. backend down, proxy issue),
    // Angular's HttpClient throws a SyntaxError during JSON parsing.
    // Detect this and show a meaningful message instead of the raw parse error.
    if (res.error instanceof SyntaxError) {
      return this.translate.instant('common.serverError');
    }

    const body = res.error as { message?: string } | null;
    if (body?.message) return body.message;
    return this.translate.instant('common.serverError');
  }

  list(filter: GatewayFilter = {}): Observable<{ data: GatewayListResult }> {
    let params = new HttpParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<{ data: GatewayListResult }>(this.base, { params });
  }

  get(id: string): Observable<{ data: { gateway: GatewayDto } }> {
    return this.http.get<{ data: { gateway: GatewayDto } }>(`${this.base}/${id}`);
  }

  create(payload: GatewayFormValue): Observable<{ data: { gateway: GatewayDto } }> {
    return this.http.post<{ data: { gateway: GatewayDto } }>(this.base, payload);
  }

  update(id: string, payload: Partial<GatewayFormValue>): Observable<{ data: { gateway: GatewayDto } }> {
    return this.http.put<{ data: { gateway: GatewayDto } }>(`${this.base}/${id}`, payload);
  }

  patchStatus(id: string, status: string, reason?: string): Observable<{ data: { gateway: GatewayDto } }> {
    return this.http.patch<{ data: { gateway: GatewayDto } }>(`${this.base}/${id}/status`, { status, reason });
  }

  remove(id: string): Observable<{ data: { gateway: GatewayDto } }> {
    return this.http.delete<{ data: { gateway: GatewayDto } }>(`${this.base}/${id}`);
  }

  dashboard(): Observable<{ data: GatewayDashboardSummary }> {
    return this.http.get<{ data: GatewayDashboardSummary }>(`${this.base}/dashboard/summary`);
  }

  health(id: string): Observable<{ data: GatewayHealthSnapshot }> {
    return this.http.get<{ data: GatewayHealthSnapshot }>(`${this.base}/${id}/health`);
  }

  analytics(id: string): Observable<{ data: GatewayAnalytics }> {
    return this.http.get<{ data: GatewayAnalytics }>(`${this.base}/${id}/analytics`);
  }

  logs(id: string): Observable<{ data: { logs: GatewayLogEntry[] } }> {
    return this.http.get<{ data: { logs: GatewayLogEntry[] } }>(`${this.base}/${id}/logs`);
  }

  timeline(id: string): Observable<{ data: { timeline: GatewayTimelineEntry[] } }> {
    return this.http.get<{ data: { timeline: GatewayTimelineEntry[] } }>(`${this.base}/${id}/timeline`);
  }

  notes(id: string): Observable<{ data: { notes: GatewayNote[] } }> {
    return this.http.get<{ data: { notes: GatewayNote[] } }>(`${this.base}/${id}/notes`);
  }

  addNote(id: string, payload: { title: string; content: string }): Observable<{ data: { id: string } }> {
    return this.http.post<{ data: { id: string } }>(`${this.base}/${id}/notes`, payload);
  }

  updateNote(id: string, noteId: string, payload: { title?: string; content?: string }): Observable<{ data: unknown }> {
    return this.http.put<{ data: unknown }>(`${this.base}/${id}/notes/${noteId}`, payload);
  }

  removeNote(id: string, noteId: string): Observable<{ data: unknown }> {
    return this.http.delete<{ data: unknown }>(`${this.base}/${id}/notes/${noteId}`);
  }

  // Terminals
  terminals(id: string): Observable<{ data: { terminals: GatewayTerminal[] } }> {
    return this.http.get<{ data: { terminals: GatewayTerminal[] } }>(`${this.base}/${id}/terminals`);
  }

  addTerminal(id: string, payload: Partial<GatewayTerminal>): Observable<{ data: { terminal: GatewayTerminal } }> {
    return this.http.post<{ data: { terminal: GatewayTerminal } }>(`${this.base}/${id}/terminals`, payload);
  }

  updateTerminal(id: string, terminalId: string, payload: Partial<GatewayTerminal>): Observable<{ data: { terminal: GatewayTerminal } }> {
    return this.http.put<{ data: { terminal: GatewayTerminal } }>(`${this.base}/${id}/terminals/${terminalId}`, payload);
  }

  removeTerminal(id: string, terminalId: string): Observable<{ data: unknown }> {
    return this.http.delete<{ data: unknown }>(`${this.base}/${id}/terminals/${terminalId}`);
  }

  // Routing rules
  routingRules(): Observable<{ data: { rules: RoutingRule[] } }> {
    return this.http.get<{ data: { rules: RoutingRule[] } }>(`${this.base}/routing/rules`);
  }

  createRoutingRule(payload: RoutingRule): Observable<{ data: { rule: RoutingRule } }> {
    return this.http.post<{ data: { rule: RoutingRule } }>(`${this.base}/routing/rules`, payload);
  }

  updateRoutingRule(ruleId: string, payload: Partial<RoutingRule>): Observable<{ data: { rule: RoutingRule } }> {
    return this.http.put<{ data: { rule: RoutingRule } }>(`${this.base}/routing/rules/${ruleId}`, payload);
  }

  removeRoutingRule(ruleId: string): Observable<{ data: unknown }> {
    return this.http.delete<{ data: unknown }>(`${this.base}/routing/rules/${ruleId}`);
  }

  // Settlement configuration
  settlementConfig(id: string): Observable<{ data: Record<string, unknown> }> {
    return this.http.get<{ data: Record<string, unknown> }>(`${this.base}/${id}/settlement`);
  }

  updateSettlementConfig(id: string, payload: Record<string, unknown>): Observable<{ data: Record<string, unknown> }> {
    return this.http.put<{ data: Record<string, unknown> }>(`${this.base}/${id}/settlement`, payload);
  }

  // Test Connection
  testConnection(id: string): Observable<{ data: { mode: string; provider: string; driver: string; error?: string } }> {
    return this.http.post<{ data: { mode: string; provider: string; driver: string; error?: string } }>(`${this.base}/${id}/test-connection`, {});
  }

  // ---- Operations Center (provider-aware; backend performs provider calls) ----

  /** Returns the operation catalog for a provider (backend decides support). */
  operationsCatalog(gatewayId: string): Observable<{ data: { operations: OperationDef[] } }> {
    return this.http.get<{ data: { operations: OperationDef[] } }>(`${this.base}/${gatewayId}/operations`);
  }

  /** Executes an operation. Backend communicates with the provider. */
  executeOperation(
    gatewayId: string,
    operation: OperationKind,
    payload: Record<string, unknown>
  ): Observable<{ data: OperationExecutionResponse }> {
    return this.http.post<{ data: OperationExecutionResponse }>(
      `${this.base}/${gatewayId}/operations/${operation}/execute`,
      payload
    );
  }

  operationHistory(query: OperationHistoryQuery): Observable<{ data: { items: OperationHistoryEntry[]; total: number; page: number; pageSize: number } }> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<{ data: { items: OperationHistoryEntry[]; total: number; page: number; pageSize: number } }>(
      `${this.base}/${query.gatewayId}/operations/history`,
      { params }
    );
  }

  operationHealth(gatewayId: string): Observable<{ data: OperationHealth }> {
    return this.http.get<{ data: OperationHealth }>(`${this.base}/${gatewayId}/operations/health`);
  }

  operationLogs(gatewayId: string): Observable<{ data: { logs: OperationLogEntry[] } }> {
    return this.http.get<{ data: { logs: OperationLogEntry[] } }>(`${this.base}/${gatewayId}/operations/logs`);
  }
}

export type { GatewayType, RoutingStrategy };
