/* ==========================================================================
   Medinet · storage.js
   Todo el estado de la app vive en un único objeto guardado en localStorage
   con la clave "medinet_state". Este archivo es el único que lo lee o escribe.

   Forma del estado:
   {
     version: 1,
     solicitud: {            // traslado que el usuario está armando (flujo)
       esEmergencia, traslado, paciente, proveedorId, seguro
     },
     servicioActivoId,       // servicio pagado que se está siguiendo en el mapa
     servicios: [...],       // próximos + historial
     preferencias: {...}     // ajustes de la pantalla de configuración
   }
   ========================================================================== */
'use strict';

const MedinetStorage = (function () {
  const CLAVE_ESTADO = 'medinet_state';
  const VERSION_ESTADO = 1;

  /* Datos que cada página del flujo deja guardados, en orden. */
  const PASOS_FLUJO = [
    { id: 'traslado', pagina: 'traslado.html', completo: (s) => Boolean(s.traslado) },
    { id: 'paciente', pagina: 'paciente.html', completo: (s) => Boolean(s.paciente) },
    { id: 'cotizaciones', pagina: 'cotizaciones.html', completo: (s) => Boolean(s.proveedorId) },
    { id: 'seguro', pagina: 'seguro.html', completo: (s) => Boolean(s.seguro) },
  ];

  /* Respaldo en memoria por si localStorage no está disponible (modo privado, etc.). */
  let respaldoEnMemoria = null;

  /* ---------- Utilidades internas ---------- */

  function clonar(valor) {
    return JSON.parse(JSON.stringify(valor));
  }

  function crearSolicitudVacia() {
    return { esEmergencia: false, traslado: null, paciente: null, proveedorId: null, seguro: null };
  }

  function crearEstadoInicial() {
    return {
      version: VERSION_ESTADO,
      solicitud: crearSolicitudVacia(),
      servicioActivoId: null,
      servicios: clonar(MEDINET_DATA.serviciosIniciales),
      preferencias: { notificaciones: true, compartirUbicacion: true },
    };
  }

  function leerTexto() {
    try {
      return window.localStorage.getItem(CLAVE_ESTADO);
    } catch (error) {
      return respaldoEnMemoria;
    }
  }

  function guardar(estado) {
    const texto = JSON.stringify(estado);
    respaldoEnMemoria = texto;
    try {
      window.localStorage.setItem(CLAVE_ESTADO, texto);
    } catch (error) {
      /* Sin localStorage la app sigue funcionando con el respaldo en memoria. */
    }
  }

  /** Completa las claves que falten para que el resto del código no tenga que comprobarlas. */
  function normalizar(estado) {
    const base = crearEstadoInicial();
    return {
      version: VERSION_ESTADO,
      solicitud: Object.assign(base.solicitud, estado.solicitud),
      servicioActivoId: estado.servicioActivoId || null,
      servicios: estado.servicios,
      preferencias: Object.assign(base.preferencias, estado.preferencias),
    };
  }

  function esEstadoValido(estado) {
    return Boolean(estado) && estado.version === VERSION_ESTADO && Array.isArray(estado.servicios);
  }

  /* ---------- API principal ---------- */

  /** Lee el estado completo. Si no existe o está dañado, crea uno nuevo. */
  function getState() {
    const texto = leerTexto();
    if (texto) {
      try {
        const estado = JSON.parse(texto);
        if (esEstadoValido(estado)) return normalizar(estado);
      } catch (error) {
        /* JSON dañado: se regenera abajo. */
      }
    }
    const inicial = crearEstadoInicial();
    guardar(inicial);
    return inicial;
  }

  /**
   * Actualiza y guarda el estado.
   * - Con un objeto: mezcla sus claves en el primer nivel del estado.
   * - Con una función: recibe el estado para modificarlo directamente.
   */
  function setState(cambios) {
    const estado = getState();
    if (typeof cambios === 'function') cambios(estado);
    else Object.assign(estado, cambios);
    guardar(estado);
    return estado;
  }

  /** Vacía la solicitud en curso (se usa al pagar o al iniciar una emergencia). */
  function resetRequest() {
    return setState({ solicitud: crearSolicitudVacia() });
  }

  /** Mezcla cambios dentro de la solicitud en curso. */
  function updateRequest(cambios) {
    return setState((estado) => {
      Object.assign(estado.solicitud, cambios);
    });
  }

  /** Borra todo y vuelve a los datos de ejemplo. */
  function resetAll() {
    const inicial = crearEstadoInicial();
    guardar(inicial);
    return inicial;
  }

  /* ---------- Servicios (próximos, activo e historial) ---------- */

  function findService(id) {
    return getState().servicios.find((servicio) => servicio.id === id) || null;
  }

  function addService(servicio) {
    setState((estado) => {
      estado.servicios.unshift(servicio);
    });
    return servicio;
  }

  /** Aplica cambios a un servicio y devuelve su versión actualizada (o null si no existe). */
  function updateService(id, cambios) {
    let actualizado = null;
    setState((estado) => {
      const servicio = estado.servicios.find((item) => item.id === id);
      if (servicio) actualizado = Object.assign(servicio, cambios);
    });
    return actualizado;
  }

  /** Milisegundos que faltan para que llegue la ambulancia de un servicio en curso. */
  function remainingMs(servicio) {
    const duracion = servicio.etaMin * MEDINET_DATA.simulacion.msPorMinuto;
    /* El contador arranca cuando se abre el seguimiento por primera vez. */
    const inicio = servicio.seguimientoInicio || Date.now();
    return Math.max(0, inicio + duracion - Date.now());
  }

  /**
   * Devuelve el servicio que se está siguiendo, o null.
   * Si su tiempo ya se agotó lo marca como finalizado, de modo que todas las
   * páginas vean lo mismo aunque el usuario no tenga abierto el seguimiento.
   */
  function getActiveService() {
    const estado = getState();
    if (!estado.servicioActivoId) return null;

    const servicio = estado.servicios.find((item) => item.id === estado.servicioActivoId);
    if (!servicio) {
      setState({ servicioActivoId: null });
      return null;
    }
    if (servicio.estado === 'en_curso' && remainingMs(servicio) <= 0) {
      return updateService(servicio.id, { estado: 'finalizado', finalizadoEn: new Date().toISOString() });
    }
    return servicio;
  }

  /** Deja de seguir el servicio activo (ya está guardado en el historial). */
  function releaseActiveService() {
    return setState({ servicioActivoId: null });
  }

  /* ---------- Guardia del flujo ---------- */

  /**
   * Comprueba que existan los datos de las páginas anteriores a `idPagina`.
   * Si falta alguno redirige a la página donde se captura y devuelve false,
   * para que el script de la página no siga ejecutándose.
   */
  function requireStep(idPagina) {
    const estado = getState();
    const activo = getActiveService();

    /* El seguimiento solo necesita un servicio activo. */
    if (idPagina === 'seguimiento' && activo) return true;

    /* "pago" y "seguimiento" no están en PASOS_FLUJO: necesitan todos los pasos. */
    const indice = PASOS_FLUJO.findIndex((paso) => paso.id === idPagina);
    const previos = indice === -1 ? PASOS_FLUJO : PASOS_FLUJO.slice(0, indice);
    const faltante = previos.find((paso) => !paso.completo(estado.solicitud));

    let destino = null;
    if (faltante) destino = faltante.pagina;
    else if (idPagina === 'seguimiento') destino = 'pago.html';
    if (!destino) return true;

    /* Tras pagar, la solicitud queda vacía: si el usuario retrocede con un
       servicio en curso, lo correcto es devolverlo al seguimiento. */
    const solicitudVacia = !estado.solicitud.traslado;
    if (idPagina !== 'seguimiento' && solicitudVacia && activo && activo.estado === 'en_curso') {
      destino = 'seguimiento.html';
    }

    /* replace() evita que el botón "atrás" regrese a una página sin datos. */
    window.location.replace(destino);
    return false;
  }

  return {
    getState,
    setState,
    resetRequest,
    updateRequest,
    resetAll,
    findService,
    addService,
    updateService,
    remainingMs,
    getActiveService,
    releaseActiveService,
    requireStep,
  };
})();
