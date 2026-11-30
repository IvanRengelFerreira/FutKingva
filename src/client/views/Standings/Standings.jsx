import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import StandingsTable from '../../components/StandingsTable/StandingsTable.jsx';
import Select from '../../components/Select/Select.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import { useApi } from '../../services/useApi.js';
import { getStandings } from '../../services/standings.js';
import { timeAgo } from '../../services/format.js';
import { onEvent } from '../../services/realtime.js';
import { isSeasonError } from '../../utils/season.js';
import clockIcon from '../../assets/icon-clock.svg';
import './Standings.css';

// 05 · Clasificaciones (RF6): tabla de LaLiga con zonas de color, forma y leyenda.
// Los chips cambian de liga; solo hay datos de LaLiga, así que las demás enseñan un aviso de «Próximamente».
// Datos de la API (GET /api/standings): la temporada se elige en el desplegable (todas las de la BD) y va en la
// dirección (?season=2018): se puede recargar o compartir, y la ficha de equipo de una temporada pasada enlaza aquí.
// La actual se actualiza sola: el servidor sincroniza los partidos cada pocos minutos (sync/scheduler.js).
// Diseño: Figma › Mockups › 05 · Clasificaciones
// https://www.figma.com/design/jxq2ktu8XWk06sm5n6F8CP?node-id=48-288

// label: texto del chip en escritorio · short: en móvil
const LEAGUES = [
  { id: 'laliga', label: 'LaLiga', short: 'LaLiga' },
  { id: 'premier', label: 'Premier League', short: 'Premier' },
  { id: 'serie-a', label: 'Serie A', short: 'Serie A' },
  { id: 'bundesliga', label: 'Bundesliga', short: 'Bundesliga' },
  { id: 'ligue-1', label: 'Ligue 1', short: 'Ligue 1' },
];

// Solo esta liga tiene datos
const DEFAULT_LEAGUE = 'laliga';

export default function Standings() {
  const [league, setLeague] = useState(DEFAULT_LEAGUE);
  const current = LEAGUES.find((item) => item.id === league);
  // Sin ?season = la temporada actual (la elige el servidor)
  const [searchParams, setSearchParams] = useSearchParams();
  const season = searchParams.get('season') || undefined;
  const setSeason = (year) => setSearchParams({ season: year }, { replace: true });
  const { data, error, loading, reload } = useApi((signal) => getStandings(season, { signal }), [season]);
  const info = data?.season;
  const matchday = info?.matchday;

  // En directo: si la sincronización cambia la clasificación de la temporada que se está viendo, se vuelve a pedir
  const seasonId = info?.id;
  useEffect(() => onEvent('standings:update', (event) => event.seasonId === seasonId && reload()), [seasonId, reload]);

  return (
    <section className="page standings">
      <header className="page-header">
        <div className="page-header__text">
          <p className="page-header__eyebrow">
            {info ? (
              <>
                <span className="standings__desktop">
                  Temporada {info.label}
                  {matchday ? ` · Jornada ${matchday}` : ''}
                </span>
                <span className="standings__mobile">
                  {info.label}
                  {matchday ? ` · Jornada ${matchday}` : ''}
                </span>
              </>
            ) : (
              'LaLiga'
            )}
          </p>
          <h1 className="page-header__title">Clasificaciones</h1>
          <p className="page-header__subtitle standings__desktop">
            Tablas actualizadas automáticamente tras cada jornada.
          </p>
        </div>
        {info?.isCurrent && matchday && (
          <p className="standings__live">
            <span className="standings__live-dot" aria-hidden="true" />
            Jornada {matchday} · se actualiza automáticamente
          </p>
        )}
      </header>

      <div className="standings__toolbar">
        <LeagueChips activeId={league} onChange={setLeague} />

        <div className="standings__filters">
          <Select
            className="standings__filter standings__filter--season"
            size="sm"
            label="Temporada"
            hideLabel
            options={
              data
                ? data.seasons.map((item) => ({ value: item.year, label: `Temporada ${item.label}` }))
                : [{ value: '', label: 'Temporada' }]
            }
            value={info?.year ?? ''}
            onChange={(e) => setSeason(Number(e.target.value))}
            disabled={!data}
          />
        </div>
      </div>

      {league === DEFAULT_LEAGUE ? (
        <LaLigaTable data={data} error={error} loading={loading} reload={reload} />
      ) : (
        <ComingSoon leagueName={current.label} onBack={() => setLeague(DEFAULT_LEAGUE)} />
      )}
    </section>
  );
}

// Chips para cambiar de liga
function LeagueChips({ activeId, onChange }) {
  return (
    <div className="standings__chips" role="group" aria-label="Elegir liga">
      {LEAGUES.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`standings__chip${item.id === activeId ? ' standings__chip--active' : ''}`}
          aria-pressed={item.id === activeId}
          onClick={() => onChange(item.id)}
        >
          <span className="standings__desktop">{item.label}</span>
          <span className="standings__mobile">{item.short}</span>
        </button>
      ))}
    </div>
  );
}

// Aviso de las ligas de las que todavía no hay datos
function ComingSoon({ leagueName, onBack }) {
  return (
    <div className="standings__empty">
      <p className="standings__empty-title">Próximamente</p>
      <p className="standings__empty-text">
        Todavía no tenemos la clasificación de la {leagueName}: en esta primera versión, FutKingva solo tiene los datos
        de LaLiga.
      </p>
      <button type="button" className="standings__empty-link" onClick={onBack}>
        Ver la clasificación de LaLiga →
      </button>
    </div>
  );
}

// Tabla de LaLiga: cargando, error, sin datos o la clasificación de la temporada elegida
function LaLigaTable({ data, error, loading, reload }) {
  if (loading && !data) return <LoadingState label="Cargando clasificación…" />;
  // ?season=1999 o ?season=abc: lo mismo que en las fichas, con un enlace a la temporada actual
  if (isSeasonError(error)) {
    return (
      <div className="standings__empty">
        <p className="standings__empty-title">No tenemos datos de esa temporada</p>
        <p className="standings__empty-text">
          La dirección pide una temporada que no está en FutKingva. <Link to="/clasificaciones">Ver la actual</Link>
        </p>
      </div>
    );
  }
  if (error) return <ErrorState error={error} title="No se ha podido cargar la clasificación" onRetry={reload} />;
  if (!data.table.length) {
    return (
      <div className="standings__empty">
        <p className="standings__empty-title">Sin clasificación</p>
        <p className="standings__empty-text">
          Todavía no tenemos la clasificación de la temporada {data.season.label}.
        </p>
      </div>
    );
  }

  return (
    <StandingsTable
      standings={data.table}
      caption={`Clasificación de LaLiga ${data.season.label}`}
      seasonYear={data.season.year}
      legendExtra={
        <>
          {/* En temporadas pasadas no tiene sentido «hace X días»: es cuándo se cargaron los datos */}
          {data.season.isCurrent && data.updatedAt && (
            <p className="standings__updated">
              <img src={clockIcon} alt="" width="14" height="14" />
              Actualizada automáticamente · {timeAgo(data.updatedAt)}
            </p>
          )}
          <p className="standings__tiebreak">
            Con los mismos puntos, decide el enfrentamiento directo (reglamento de LaLiga), no la diferencia de goles.
          </p>
        </>
      }
    />
  );
}
