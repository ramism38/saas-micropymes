import { api } from '../../api/client';
import type { Activity } from '../activities/history';
import type { CustomerListItem } from '../customers/types/customer.types';
import type { FollowUp } from '../follow-ups/agenda';
import { isOpportunityOpen } from '../opportunities/constants/opportunity.constants';
import type { OpportunityListItem, OpportunityPriority } from '../opportunities/types/opportunity.types';
import type { Quote } from '../quotes/quotes';

interface Assignee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface Page<T> { items: T[]; totalPages: number }
interface CustomerResponse {
  id: string;
  name: string;
  companyName: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  archivedAt: string | null;
}

interface OpportunityResponse {
  id: string;
  title: string;
  status: OpportunityListItem['status'];
  customerId: string;
  estimatedValue: number | null;
  currency: string | null;
  description: string | null;
  archivedAt: string | null;
}

interface Priority {
  opportunityId: string;
  level: OpportunityPriority;
  score: number;
  title: string;
  customerName: string;
}

interface Dashboard {
  summary: {
    openOpportunities: number;
    pendingFollowUps: number;
    overdueFollowUps: number;
    todayFollowUps: number;
  };
  priorityOpportunities: Priority[];
  todayFollowUps: {
    id: string;
    opportunityId: string;
    opportunityTitle: string;
    customerName: string;
    type: FollowUp['type'];
    scheduledAt: string;
  }[];
}

// Las tablas actuales filtran en el navegador. Recorrer todas las páginas evita
// perder filas al calcular los contadores de clientes y al elegir oportunidades.
async function allPages<T>(path: string, archived = false) {
  const values: T[] = [];
  for (let page = 0; ; page++) {
    const suffix = archived ? '&archived=true' : '';
    const separator = path.includes('?') ? '&' : '?';
    const data = await api<Page<T>>(`${path}${separator}size=100&page=${page}${suffix}`);
    values.push(...data.items);
    if (page + 1 >= data.totalPages) return values;
  }
}

export async function loadCommercial(organizationId: string, pathname: string) {
  // React Router también admite las rutas con barra final.
  pathname = pathname.replace(/\/$/, '').toLowerCase();
  const base = '/organizations/' + organizationId;
  const detail = pathname.match(/^\/opportunities\/([a-f0-9-]{36})\/?$/i)?.[1];
  const item = base + '/opportunities/' + detail;
  const agenda = base + '/follow-ups' + (detail ? '?opportunityId=' + detail : '');
  const dashboardOnly = pathname === '/dashboard';
  const needAgenda = pathname === '/follow-ups' || !!detail;
  const needRows = !dashboardOnly && pathname !== '/organization';
  const [active, archived, current, history, scores, followUps, quotes, activities, dashboard, org, members] =
    await Promise.all([
      needRows ? allPages<CustomerResponse>(base + '/customers') : [],
      needRows ? allPages<CustomerResponse>(base + '/customers', true) : [],
      needRows ? allPages<OpportunityResponse>(base + '/opportunities') : [],
      needRows ? allPages<OpportunityResponse>(base + '/opportunities', true) : [],
      pathname.startsWith('/opportunities') ? api<Priority[]>(base + '/opportunity-priorities?limit=100') : [],
      needAgenda ? allPages<FollowUp>(agenda) : [],
      detail ? api<Quote[]>(item + '/quotes') : [],
      detail ? api<Activity[]>(item + '/activities') : [],
      dashboardOnly ? api<Dashboard>(base + '/dashboard/today') : null,
      needRows ? api<{ defaultCurrency: string }>(base) : null,
      needAgenda ? api<Assignee[]>(base + '/members') : [],
    ]);

  const priorities = new Map(scores.map(p => [p.opportunityId, p]));
  const counts = new Map<string, { total: number; open: number }>();
  const opportunities: OpportunityListItem[] = [...current, ...history].map(o => {
    const count = counts.get(o.customerId) ?? { total: 0, open: 0 };
    count.total++;
    if (!o.archivedAt && isOpportunityOpen(o.status)) count.open++;
    counts.set(o.customerId, count);
    const priority = priorities.get(o.id);
    return {
      id: o.id, title: o.title, customerId: o.customerId, status: o.status,
      description: o.description ?? undefined, estimatedValue: o.estimatedValue ?? undefined,
      currency: o.currency ?? undefined, archived: !!o.archivedAt,
      priorityLevel: priority?.level ?? null, priorityScore: priority?.score ?? null,
    };
  });

  const customers: CustomerListItem[] = [...active, ...archived].map(c => ({
    id: c.id, name: c.name, companyName: c.companyName ?? undefined, email: c.email ?? undefined,
    notes: c.notes ?? undefined, phone: c.phone ?? undefined, archived: !!c.archivedAt,
    opportunityCount: counts.get(c.id)?.total ?? 0,
    openOpportunityCount: counts.get(c.id)?.open ?? 0,
  }));
  return {
    base, members, customers, opportunities, followUps, quotes, activities, dashboard,
    defaultCurrency: org?.defaultCurrency,
  };
}

export type CommercialData = Awaited<ReturnType<typeof loadCommercial>>;
