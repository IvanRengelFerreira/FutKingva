import { Link } from 'react-router';

// Ficha pedida con una temporada que no existe (?season=1999 o ?season=abc): el equipo, jugador o árbitro sí
// existe, así que se ofrece verlo en la temporada actual en vez de decir «no encontrado».
// Uso: if (isSeasonError(error)) return <SeasonNotFound to={`/equipos/${teamId}`} />;
export default function SeasonNotFound({ to }) {
  return (
    <section className="placeholder">
      <h1>No tenemos datos de esa temporada</h1>
      <p>
        La dirección pide una temporada que no está en FutKingva. <Link to={to}>Ver la temporada actual</Link>
      </p>
    </section>
  );
}
