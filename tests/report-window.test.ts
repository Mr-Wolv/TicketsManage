import { describe, expect, it } from 'vitest';
import { filterTicketsByWindow } from '../server/reports.js';
import type { TicketRecord } from '../server/types.js';

function ticket(id: string, lastActivityAt: string | null, openedAt: string | null): TicketRecord {
  return { ticketId: id, lastActivityAt, openedAt } as unknown as TicketRecord;
}

describe('filterTicketsByWindow', () => {
  const tickets = [
    ticket('1', '2026-11-06T21:59:59.000Z', '2026-11-01T10:00:00.000Z'),
    ticket('2', '2026-11-06T22:00:00.000Z', '2026-11-05T10:00:00.000Z'),
    ticket('3', '2026-11-13T21:59:59.000Z', '2026-11-12T10:00:00.000Z'),
    ticket('4', '2026-11-13T22:00:00.000Z', '2026-11-10T10:00:00.000Z'),
    ticket('5', null, '2026-11-08T10:00:00.000Z'),
  ];

  it('keeps [from, to) on last activity, by default', () => {
    const kept = filterTicketsByWindow(tickets, '2026-11-06T22:00:00.000Z', '2026-11-13T22:00:00.000Z');
    expect(kept.map((t) => t.ticketId)).toEqual(['2', '3']);
  });

  it('drops tickets without a timestamp on the chosen basis', () => {
    const kept = filterTicketsByWindow(tickets, '2026-11-01T00:00:00.000Z', '2026-11-30T00:00:00.000Z');
    expect(kept.map((t) => t.ticketId)).not.toContain('5');
  });

  it('can filter on opening time instead', () => {
    const kept = filterTicketsByWindow(
      tickets,
      '2026-11-06T00:00:00.000Z',
      '2026-11-10T00:00:00.000Z',
      'opened',
    );
    expect(kept.map((t) => t.ticketId)).toEqual(['5']);
  });

  it('is a no-op when no bounds are supplied', () => {
    expect(filterTicketsByWindow(tickets)).toHaveLength(5);
  });
});
