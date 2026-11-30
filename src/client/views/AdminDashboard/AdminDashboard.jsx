import { useState } from 'react';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import RoleNotice from '../../components/RoleNotice/RoleNotice.jsx';
import StatCard from '../../components/StatCard/StatCard.jsx';
import Tabs from '../../components/Tabs/Tabs.jsx';
import { getAdminStats } from '../../services/admin.js';
import useErrorNotice from '../../hooks/useErrorNotice.js';
import { useApi } from '../../services/useApi.js';
import UsersPanel from './UsersPanel.jsx';
import ReportsPanel from './ReportsPanel.jsx';
import HiddenArticlesPanel from './HiddenArticlesPanel.jsx';
import MessagesPanel from './MessagesPanel.jsx';
import SyncPanel from './SyncPanel.jsx';
import SimulatorPanel from './SimulatorPanel.jsx';
import './AdminDashboard.css';

// 20 · Panel de administración (RF8): gestión de usuarios, moderación de contenido y mensajes de Contacto.
// Datos y acciones conectados a la API (/api/admin/*).
// Diseño: Figma › Mockups › 20 · Panel de administración
// https://www.figma.com/design/jxq2ktu8XWk06sm5n6F8CP?node-id=64-1365
function AdminStats({ stats }) {
  return (
    <div className="admin__stats">
      <StatCard
        value={stats.users.toLocaleString('es-ES', { useGrouping: 'always' })}
        label={
          <>
            Usuarios<span className="admin__more"> registrados</span>
          </>
        }
      />
      <StatCard value={stats.editors} label="Editores" tone="info" />
      <StatCard
        value={stats.blockedAccounts}
        label={
          <>
            {/* En móvil, solo «Bloqueadas» */}
            <span className="admin__more">Cuentas </span>bloqueadas
          </>
        }
      />
      <StatCard
        value={stats.pendingReports}
        label={
          <>
            Reportes<span className="admin__more"> pendientes</span>
          </>
        }
        tone="loss"
      />
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const { data, error, loading, reload: reloadStats } = useApi((signal) => getAdminStats({ signal }), []);
  // Si falla la recarga tras una acción se siguen viendo los indicadores de antes (y los paneles no se desmontan)
  const [lastStats, setLastStats] = useState(null);
  if (data && data !== lastStats) setLastStats(data);
  const stats = data ?? lastStats;
  useErrorNotice(error && lastStats ? error : null, 'No se han podido actualizar los indicadores');

  const pendingReports = stats?.pendingReports ?? 0;
  const messages = stats?.messages ?? 0;
  const tabs = [
    { id: 'users', label: 'Usuarios' },
    {
      id: 'moderation',
      label: (
        <>
          Moderación
          {pendingReports > 0 && (
            <span className="admin__badge" aria-label={`${pendingReports} pendientes`}>
              {pendingReports}
            </span>
          )}
        </>
      ),
    },
    { id: 'hidden', label: 'Ocultos' },
    {
      id: 'messages',
      label: (
        <>
          Mensajes
          {messages > 0 && (
            <span className="admin__badge" aria-label={`${messages} mensajes`}>
              {messages}
            </span>
          )}
        </>
      ),
    },
  ];
  const panels = {
    users: <UsersPanel onStatsChange={reloadStats} />,
    moderation: <ReportsPanel onStatsChange={reloadStats} />,
    hidden: <HiddenArticlesPanel onStatsChange={reloadStats} />,
    messages: <MessagesPanel onStatsChange={reloadStats} />,
  };

  return (
    <section className="page admin">
      <RoleNotice role="admin" />

      <header className="page-header">
        <div className="page-header__text">
          <p className="page-header__eyebrow">Zona de administración</p>
          <h1 className="page-header__title">Panel de administración</h1>
          <p className="page-header__subtitle">Gestión de usuarios, moderación de contenido y mensajes de Contacto.</p>
        </div>
      </header>

      {/* Solo mostramos LoadingState en la carga inicial: reloadStats() tras una acción mantiene los indicadores
          anteriores mientras refresca para no desmontar los paneles ni perder sus filtros, página y avisos */}
      {loading && !stats ? (
        <LoadingState label="Cargando panel de administración…" />
      ) : error && !stats ? (
        <ErrorState error={error} title="No se ha podido cargar el panel de administración" onRetry={reloadStats} />
      ) : (
        <>
          <AdminStats stats={stats} />
          <Tabs label="Secciones del panel" tabs={tabs} active={tab} onChange={setTab} />
          {panels[tab]}
          <SyncPanel />
          <SimulatorPanel />
        </>
      )}
    </section>
  );
}
