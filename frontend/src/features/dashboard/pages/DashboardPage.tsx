import { useCustomers } from '../../customers/state/useCustomers';
import { useOpportunities } from '../../opportunities/state/useOpportunities';
import { isOpportunityOpen } from '../../opportunities/constants/opportunity.constants';
import { useAgenda } from '../../follow-ups/useAgenda';
import { contactTypes } from '../../follow-ups/agenda';
import {
  AlertTriangle,
  BriefcaseBusiness,
  CalendarCheck,
  Clock3,
} from 'lucide-react';

import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';
import { SummaryCard } from '../../../components/ui/SummaryCard/SummaryCard';

import {
  PriorityOpportunitiesList,
  type DashboardPriorityOpportunity,
} from '../components/PriorityOpportunitiesList';

import {
  TodayFollowUpsList,
  type DashboardTodayFollowUp,
} from '../components/TodayFollowUpsList';

import '../Dashboard.css';

const time = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' });

export function DashboardPage() {
  const { customers } = useCustomers();
  const { opportunities, dashboard } = useOpportunities();
  const agenda = useAgenda();
  const open = opportunities.filter(o => isOpportunityOpen(o.status));
  const names = new Map(customers.map(c => [c.id, c.companyName || c.name]));

  // Solo las pruebas aisladas calculan el resumen en memoria.
  const priorityOpportunities: DashboardPriorityOpportunity[] = dashboard ? dashboard.priorityOpportunities.map(o => ({
    id: o.opportunityId, title: o.title, customerName: o.customerName,
    priorityLevel: o.level, priorityScore: o.score,
  })) : open
    .flatMap(o => o.priorityLevel === null || o.priorityScore === null ? [] : [{
      id: o.id,
      title: o.title,
      customerName: names.get(o.customerId) ?? 'Cliente no disponible',
      priorityLevel: o.priorityLevel,
      priorityScore: o.priorityScore,
    }])
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 5);

  const todayFollowUps: DashboardTodayFollowUp[] = dashboard ? dashboard.todayFollowUps.map(item => ({
    ...item, title: contactTypes[item.type], scheduledTime: time.format(new Date(item.scheduledAt)),
  })) : agenda
    .filter(item => item.period === 'TODAY')
    .map(item => {
      const owner = opportunities.find(o => o.id === item.opportunityId);
      return {
        id: item.id,
        opportunityId: item.opportunityId,
        title: item.notes || contactTypes[item.type],
        opportunityTitle: owner?.title ?? 'Oportunidad no disponible',
        customerName: names.get(owner?.customerId ?? '') ?? 'Cliente no disponible',
        scheduledTime: time.format(new Date(item.scheduledAt)),
        type: item.type,
      };
    });

  const dashboardSummary = dashboard?.summary ?? {
    openOpportunities: open.length,
    pendingFollowUps: agenda.filter(item => item.status === 'PENDING').length,
    overdueFollowUps: agenda.filter(item => item.period === 'OVERDUE').length,
    todayFollowUps: todayFollowUps.length,
  };

  return (
    <section className="dashboard">
      <PageHeader
        title="Dashboard"
        description="Día comercial UTC · Horas locales"
      />

      {/*
       * ============================================================
       * RESUMEN NUMÉRICO
       * ============================================================
       */}
      <div className="dashboard__summary-grid">
        <SummaryCard
          label="Oportunidades abiertas"
          value={dashboardSummary.openOpportunities}
          icon={BriefcaseBusiness}
          tone="primary"
        />

        <SummaryCard
          label="Seguimientos pendientes"
          value={dashboardSummary.pendingFollowUps}
          icon={Clock3}
          tone="primary"
        />

        <SummaryCard
          label="Seguimientos vencidos"
          value={dashboardSummary.overdueFollowUps}
          icon={AlertTriangle}
          tone="danger"
        />

        <SummaryCard
          label="Para hoy"
          value={dashboardSummary.todayFollowUps}
          icon={CalendarCheck}
          tone="success"
        />
      </div>

      {/*
       * ============================================================
       * CONTENIDO OPERATIVO
       * ============================================================
       *
       * A la izquierda mostramos las oportunidades más prioritarias.
       *
       * A la derecha mostramos las acciones comerciales programadas
       * para el día actual.
       */}
      <div className="dashboard__main-grid">
        <PriorityOpportunitiesList
          opportunities={priorityOpportunities}
        />

        <TodayFollowUpsList
          followUps={todayFollowUps}
        />
      </div>
    </section>
  );
}