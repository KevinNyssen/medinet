/* ==========================================================================
   Medinet · cotizaciones.js  (cotizaciones.html · paso 3 de 5)
   Pinta los proveedores de data.js como tarjetas con radio button, el
   acordeón de detalles y guarda la elección en solicitud.proveedorId.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, updateRequest, requireStep } = MedinetStorage;
  const { escapar, icono, formatearPrecio, formatearFecha } = MedinetUI;

  /* Sin traslado o sin paciente, la guardia regresa al paso que falte. */
  if (!requireStep('cotizaciones')) return;

  const formulario = document.getElementById('form-cotizaciones');
  const listaCotizaciones = document.getElementById('lista-cotizaciones');
  const errorCotizaciones = document.getElementById('cotizaciones-error');
  const botonDetalles = document.getElementById('boton-detalles');
  const textoDetalles = document.getElementById('texto-detalles');
  const zonaDetalles = document.getElementById('detalles-proveedores');
  const trayecto = document.getElementById('trayecto');

  const solicitud = getState().solicitud;
  const proveedores = MEDINET_DATA.proveedores;

  /* ---------- Recordatorio del traslado ---------- */
  function pintarTrayecto() {
    const { origen, destino, fechaHora } = solicitud.traslado;
    const cuando = solicitud.esEmergencia ? 'Emergencia · lo antes posible' : formatearFecha(fechaHora);
    trayecto.innerHTML = `<strong>${escapar(origen)} a ${escapar(destino)}</strong>${escapar(cuando)}`;
  }

  /* ---------- Tarjetas con radio button ---------- */
  function tarjetaHTML(proveedor) {
    const monto = formatearPrecio(proveedor.precio).replace(' MXN', '');
    const marcado = proveedor.id === solicitud.proveedorId ? ' checked' : '';
    return `
      <label class="cotizacion" for="proveedor-${proveedor.id}">
        <img class="cotizacion__imagen" src="assets/ambulancia.svg" alt="" width="60" height="40">
        <span class="cotizacion__info">
          <span class="cotizacion__nombre">${escapar(proveedor.nombre)}</span>
          <span class="cotizacion__tipo">${escapar(proveedor.tipo)}</span>
          <span class="cotizacion__estado"><span class="punto" aria-hidden="true"></span>${escapar(proveedor.estado)}</span>
        </span>
        <span class="cotizacion__precio"><strong>${monto}</strong>MXN</span>
        <input class="cotizacion__radio" type="radio" name="proveedor" id="proveedor-${proveedor.id}"
               value="${proveedor.id}"${marcado}>
      </label>`;
  }

  /* ---------- Acordeón de detalles ---------- */
  function detalleHTML(proveedor) {
    return `
      <details class="acordeon__item" name="detalle-proveedor">
        <summary>
          <span class="acordeon__titulo">${escapar(proveedor.nombre)}</span>
          <span class="acordeon__dato">${proveedor.calificacion} de 5</span>
          ${icono('chevron-abajo', 'icono--s acordeon__flecha')}
        </summary>
        <div class="acordeon__contenido">
          <ul class="lista-detalle" role="list">
            <li><strong>Nivel:</strong> ${escapar(proveedor.nivel)}</li>
            <li><strong>Llegada estimada:</strong> ${proveedor.etaMin} min</li>
            <li><strong>Tripulación:</strong> ${escapar(proveedor.tripulacion)}</li>
            <li><strong>Equipo:</strong> ${escapar(proveedor.equipo.join(', '))}</li>
            <li><strong>Opiniones:</strong> ${new Intl.NumberFormat('es-MX').format(proveedor.opiniones)} servicios calificados</li>
          </ul>
          <p class="intro">${escapar(proveedor.extra)}</p>
        </div>
      </details>`;
  }

  listaCotizaciones.innerHTML = proveedores.map(tarjetaHTML).join('');
  zonaDetalles.innerHTML = proveedores.map(detalleHTML).join('');
  pintarTrayecto();

  /* ---------- Eventos ---------- */

  botonDetalles.addEventListener('click', () => {
    const abrir = botonDetalles.getAttribute('aria-expanded') !== 'true';
    botonDetalles.setAttribute('aria-expanded', String(abrir));
    textoDetalles.textContent = abrir ? 'Ocultar detalles de los proveedores' : 'Ver detalles de cada proveedor';
    zonaDetalles.hidden = !abrir;
  });

  listaCotizaciones.addEventListener('change', () => {
    errorCotizaciones.textContent = '';
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const elegido = formulario.querySelector('input[name="proveedor"]:checked');
    if (!elegido) {
      errorCotizaciones.textContent = 'Elige un proveedor para continuar.';
      formulario.querySelector('input[name="proveedor"]').focus();
      return;
    }

    updateRequest({ proveedorId: elegido.value });
    window.location.href = 'seguro.html';
  });
})();
