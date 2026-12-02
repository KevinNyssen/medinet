/* ==========================================================================
   Medinet · inicio.js  (index.html)
   - Muestra el próximo servicio programado.
   - Avisa si hay un servicio en curso o pendiente de calificar.
   - Confirma la solicitud de emergencia en un modal.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, resetRequest, updateRequest, getActiveService } = MedinetStorage;
  const { formatearFecha, obtenerProveedor, escapar, icono, abrirModal, avisar } = MedinetUI;

  const botonSolicitar = document.getElementById('boton-solicitar');
  const botonEmergencia = document.getElementById('boton-emergencia');
  const botonNotificaciones = document.getElementById('boton-notificaciones');
  const fechaProximo = document.getElementById('proximo-fecha');
  const zonaServicioActivo = document.getElementById('servicio-activo');

  /* ---------- Tarjeta "Tu próximo servicio" ---------- */
  function pintarProximoServicio() {
    const ahora = Date.now();
    const proximos = getState()
      .servicios.filter((servicio) => servicio.estado === 'programado' && new Date(servicio.fechaHora).getTime() > ahora)
      .sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora));

    fechaProximo.textContent = proximos.length
      ? formatearFecha(proximos[0].fechaHora, { anio: false })
      : 'No tienes servicios programados';
  }

  /* ---------- Aviso del servicio que se está siguiendo ---------- */
  function pintarServicioActivo() {
    const servicio = getActiveService();
    if (!servicio) return;

    const proveedor = obtenerProveedor(servicio.proveedorId);
    const nombre = proveedor ? escapar(proveedor.nombre) : 'Tu proveedor';
    const enCurso = servicio.estado === 'en_curso';

    zonaServicioActivo.innerHTML = `
      <a class="alerta ${enCurso ? 'alerta--info' : 'alerta--exito'} alerta--enlace" href="seguimiento.html">
        ${icono(enCurso ? 'ambulancia' : 'check-circulo')}
        <span class="alerta__texto">
          <strong>${enCurso ? 'Tu ambulancia va en camino' : 'Servicio finalizado'}</strong>
          ${enCurso ? `${nombre} · Ver seguimiento` : 'Califica tu experiencia'}
        </span>
        ${icono('chevron')}
      </a>`;
    zonaServicioActivo.hidden = false;
  }

  /* ---------- Solicitud normal ---------- */
  botonSolicitar.addEventListener('click', () => {
    /* Conserva lo que ya se hubiera capturado, pero sin la marca de emergencia. */
    updateRequest({ esEmergencia: false });
  });

  /* ---------- Emergencia ---------- */
  function iniciarEmergencia() {
    resetRequest();
    updateRequest({ esEmergencia: true });
    window.location.href = 'traslado.html';
  }

  botonEmergencia.addEventListener('click', () => {
    abrirModal({
      titulo: '¿Solicitar una ambulancia de emergencia?',
      contenido: `
        <p>Buscaremos la unidad disponible más cercana para enviarla lo antes posible.</p>
        <p><strong>Si la vida de alguien corre peligro, llama al 911.</strong></p>`,
      acciones: [
        { texto: 'Solicitar ambulancia ahora', variante: 'peligro', alPulsar: iniciarEmergencia },
        { texto: 'Llamar al 911', variante: 'contorno', href: 'tel:911' },
        { texto: 'Cancelar', variante: 'texto' },
      ],
    });
  });

  /* ---------- Notificaciones (simuladas) ---------- */
  if (botonNotificaciones) {
    botonNotificaciones.addEventListener('click', () => {
      avisar('No tienes notificaciones nuevas.');
    });
  }

  pintarProximoServicio();
  pintarServicioActivo();
})();
