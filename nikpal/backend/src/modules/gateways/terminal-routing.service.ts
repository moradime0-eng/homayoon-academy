// ============================================================================
// TERMINAL ROUTING SERVICE
// ----------------------------------------------------------------------------
// Selects the best terminal within a gateway based on the gateway's
// routingStrategy. Supports: priority, weighted, round_robin,
// least_response_time, least_loaded, failover.
//
// In-memory round-robin counter is used (resets on server restart, which is
// acceptable for dev/small deployments). For production, persist to Redis.
// ============================================================================

import { GatewayTerminalDocument, GatewayTerminalAttrs, RoutingStrategy } from './gateway.model';

type TerminalDoc = GatewayTerminalDocument | (GatewayTerminalAttrs & { _id: any });

// In-memory round-robin counters per gateway
const rrCounters = new Map<string, number>();

function pickByPriority(terminals: TerminalDoc[]): TerminalDoc {
  // Highest priority first, then lowest response time as tiebreaker
  const sorted = [...terminals].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return (a.responseTime || 9999) - (b.responseTime || 9999);
  });
  return sorted[0];
}

function pickByWeighted(terminals: TerminalDoc[]): TerminalDoc {
  const totalWeight = terminals.reduce((sum, t) => sum + (t.weight || 1), 0);
  let random = Math.random() * totalWeight;
  for (const t of terminals) {
    random -= (t.weight || 1);
    if (random <= 0) return t;
  }
  return terminals[terminals.length - 1];
}

function pickByRoundRobin(terminals: TerminalDoc[], gatewayId: string): TerminalDoc {
  const sorted = [...terminals].sort((a, b) => {
    const aName = (a as any).terminalName || (a as any).terminalId || '';
    const bName = (b as any).terminalName || (b as any).terminalId || '';
    return aName.localeCompare(bName);
  });
  const counter = rrCounters.get(gatewayId) ?? 0;
  const index = counter % sorted.length;
  rrCounters.set(gatewayId, counter + 1);
  return sorted[index];
}

function pickByLeastResponseTime(terminals: TerminalDoc[]): TerminalDoc {
  const sorted = [...terminals].sort((a, b) => (a.responseTime || 9999) - (b.responseTime || 9999));
  return sorted[0];
}

function pickByLeastLoaded(terminals: TerminalDoc[]): TerminalDoc {
  // "Least loaded" = highest success rate (fewer failures = less load/waste)
  const sorted = [...terminals].sort((a, b) => (b.successRate || 0) - (a.successRate || 0));
  return sorted[0];
}

function pickByFailover(terminals: TerminalDoc[]): TerminalDoc {
  // Failover: pick highest priority terminal; if it has 0% success rate, skip to next
  const sorted = [...terminals].sort((a, b) => b.priority - a.priority);
  for (const t of sorted) {
    if ((t.successRate || 0) > 0 || t.successRate === undefined) return t;
  }
  return sorted[0]; // All failed — return highest priority anyway
}

/**
 * Selects the best terminal from a list of active terminals using the
 * gateway's routing strategy.
 *
 * @param terminals - All active terminals for the gateway
 * @param strategy - The routing strategy to use
 * @param gatewayId - Gateway ID (used for round-robin counter)
 * @returns The selected terminal
 */
export function selectTerminal(
  terminals: TerminalDoc[],
  strategy: RoutingStrategy,
  gatewayId: string
): TerminalDoc {
  if (terminals.length === 0) {
    throw new Error('NO_TERMINALS_AVAILABLE');
  }
  if (terminals.length === 1) return terminals[0];

  switch (strategy) {
    case 'weighted':
      return pickByWeighted(terminals);
    case 'round_robin':
      return pickByRoundRobin(terminals, gatewayId);
    case 'least_response_time':
      return pickByLeastResponseTime(terminals);
    case 'least_loaded':
      return pickByLeastLoaded(terminals);
    case 'failover':
      return pickByFailover(terminals);
    case 'priority':
    default:
      return pickByPriority(terminals);
  }
}

/**
 * Resets the round-robin counter for a gateway (useful for testing).
 */
export function resetRoundRobin(gatewayId: string): void {
  rrCounters.delete(gatewayId);
}

export const _terminalRoutingService = { selectTerminal, resetRoundRobin };