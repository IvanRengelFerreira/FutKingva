import { useEffect } from 'react';

// Avisa antes de perder cambios sin guardar (18 · Editor de artículo, 19 · Actualizar datos):
//   useUnsavedChanges(hayCambios);
// - Recargar o cerrar la pestaña: el aviso del navegador (beforeunload).
// - Pulsar un enlace de la web (menú, migas de pan…): «¿Salir sin guardar?». La web usa HashRouter, que no
//   tiene useBlocker, así que se escuchan los clics en enlaces internos (#/…) antes de que naveguen.
// No cubre (límite conocido): el botón Atrás/Adelante del navegador, navigate() desde código (buscador de la
// navbar, «Cerrar sesión») ni la salida a invitado al caducar la sesión. Con HashRouter no se pueden frenar:
// cuando se enteran, la página ya ha cambiado.
const MESSAGE = 'Tienes cambios sin guardar. ¿Salir de todas formas? Se perderán.';

export default function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;

    function onBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = ''; // Chrome pide returnValue para enseñar su aviso
    }

    function onClick(event) {
      const link = event.target.closest?.('a[href]');
      const href = link?.getAttribute('href') ?? '';
      // Solo los enlaces internos que cambian de página; los que abren otra pestaña no pierden nada
      if (!href.startsWith('#/') || link.target === '_blank' || event.ctrlKey || event.metaKey) return;
      if (href === window.location.hash) return;
      if (!window.confirm(MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true); // En captura: antes que el Link de React Router
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);
}
