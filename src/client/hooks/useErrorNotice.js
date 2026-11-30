import { useEffect } from 'react';
import { showNotice } from '../services/notice.js';

// Para peticiones secundarias que no tienen sitio propio para un ErrorState (sugerencias de un buscador,
// opciones de un filtro): si fallan, se avisa abajo (GlobalNotice) en vez de enseñar «sin resultados».
//   const { data, error } = useApi(…);
//   useErrorNotice(error, 'No se han podido cargar las sugerencias');
export default function useErrorNotice(error, prefix) {
  useEffect(() => {
    if (error && error.status !== 401) showNotice(`${prefix}: ${error.message}`);
  }, [error, prefix]);
}
