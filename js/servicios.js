/* ==========================================================================
   Medinet · servicios.js  (servicios.html)
   Pestañas Próximos / Historial con tarjetas de servicio.
   Acciones: cancelar (con confirmación) y ver detalle (modal).
   ========================================================================== */
(function () {
  'use strict';

  const { getState, findService, updateService, getActiveService } = MedinetStorage;
  const { escapar, icono, formatearPrecio, formatearFecha, obtenerProveedor, estrellasHTML, abrirModal, avisar } = MedinetUI;

  const ESTADOS = {
    programado: { texto: 'Programado', clase: 'etiqueta--azul' },
    en_curso: { texto: 'En curso', clase: 'etiqueta--verde' },
    finalizado: { texto: 'Finalizado', clase: 'etiqueta--verde' },
    cancelado: { texto: 'Cancelado', clase: 'etiqueta--gris' },
  };

  const pestanas = Array.from(document.querySelectorAll('.pestanas__tab'));
  const paneles = {
    proximos: document.getElementById('panel-proximos'),
    historial: document.getElementById('panel-historial'),
  };

  /* Si el servicio activo ya terminó, se pasa al historial antes de pintar. */
  getActiveService();

  /* ======================================================================
     Tarjetas
     ====================================================================== */

  function accionesHTML(servicio) {
    const detalle = (clase) =>
      `<button type="button" class="boton ${clase}" data-accion="detalle" data-id="${servicio.id}">Ver detalle</button>`;

    if (servicio.estado === 'programado') {
      return `<button type="button" class="boton boton--contorno" data-accion="cancelar" data-id="${servicio.id}">Cancelar</button>${detalle('boton--primario')}`;
    }
    if (servicio.estado === 'en_curso') {
      return `<a class="boton boton--contorno" href="seguimiento.html">Ver seguimiento</a>${detalle('boton--primario')}`;
    }
    return detalle('boton--contorno');
  }

  function tarjetaHTML(servicio) {
    const proveedor = obtenerProveedor(servicio.proveedorId);
    const estado = ESTADOS[servicio.estado];
    const fecha = formatearFecha(servicio.fechaHora);
    const calificacion = servicio.calificacion ? estrellasHTML(servicio.calificacion) : '';

    return `
      <li>
        <article class="tarjeta servicio" aria-label="Servicio del ${escapar(fecha)}">
          <div class="servicio__cabecera">
            <span class="servicio__fecha">${icono('calendario')}${escapar(fecha)}</span>
            <span class="etiqueta ${estado.clase}">${estado.texto}</span>
          </div>
          <p class="servicio__ruta">
            ${escapar(servicio.origen)} <span aria-hidden="true">→</span><span class="solo-lectores">a</span>
            ${escapar(servicio.destino)}
          </p>
          <p class="servicio__meta">
            <span>${escapar(proveedor.nombre)} · ${formatearPrecio(servicio.total)}</span>
            ${calificacion}
          </p>
          <div class="servicio__acciones">${accionesHTML(servicio)}</div>
        </article>
      </li>`;
  }

  function vacioHTML(titulo, texto, conBoton) {
    return `
      <div class="vacio">
        ${icono('servicios')}
        <strong>${titulo}</strong>
        <p>${texto}</p>
        ${conBoton ? '<a class="boton boton--primario" href="traslado.html">Solicitar ambulancia</a>' : ''}
      </div>`;
  }

  function pintarListas() {
    const servicios = getState().servicios;
    const porFecha = (a, b) => new Date(a.fechaHora) - new Date(b.fechaHora);

    /* Próximos: primero el que está en curso, luego los programados por fecha. */
    const proximos = servicios
      .filter((servicio) => servicio.estado === 'programado' || servicio.estado === 'en_curso')
      .sort((a, b) => (a.estado === b.estado ? porFecha(a, b) : a.estado === 'en_curso' ? -1 : 1));

    /* Historial: del más reciente al más antiguo. */
    const historial = servicios
      .filter((servicio) => servicio.estado === 'finalizado' || servicio.estado === 'cancelado')
      .sort((a, b) => porFecha(b, a));

    paneles.proximos.innerHTML = proximos.length
      ? `<ul class="lista-servicios" role="list">${proximos.map(tarjetaHTML).join('')}</ul>`
      : vacioHTML('No tienes servicios próximos', 'Cuando programes un traslado lo verás aquí.', true);

    paneles.historial.innerHTML = historial.length
      ? `<ul class="lista-servicios" role="list">${historial.map(tarjetaHTML).join('')}</ul>`
      : vacioHTML('Tu historial está vacío', 'Aquí aparecerán tus servicios finalizados o cancelados.', false);
  }

  /* ======================================================================
     Acciones: detalle y cancelación
     ====================================================================== */

  function filaDetalle(etiqueta, valorHTML) {
    return `<div class="resumen__fila"><dt>${etiqueta}</dt><dd>${valorHTML}</dd></div>`;
  }

  function verDetalle(servicio) {
    const proveedor = obtenerProveedor(servicio.proveedorId);
    const paciente = servicio.paciente;
    const seguro = servicio.seguro && !servicio.seguro.omitido
      ? `${servicio.seguro.aseguradora} · póliza terminación ${servicio.seguro.poliza.slice(-4)}`
      : 'Sin seguro';
    const cuando = servicio.esEmergencia
      ? `${formatearFecha(servicio.fechaHora)} (emergencia)`
      : formatearFecha(servicio.fechaHora);

    let filas =
      filaDetalle('Folio', escapar(servicio.folio)) +
      filaDetalle('Estado', ESTADOS[servicio.estado].texto) +
      filaDetalle('Fecha y hora', escapar(cuando)) +
      filaDetalle('Origen', escapar(servicio.origen)) +
      filaDetalle('Destino', escapar(servicio.destino)) +
      filaDetalle('Paciente', `${escapar(paciente.nombre)}, ${paciente.edad} años`);

    if (paciente.necesidades.length) filas += filaDetalle('Necesidades especiales', escapar(paciente.necesidades.join(', ')));
    if (paciente.notas) filas += filaDetalle('Notas', escapar(paciente.notas));

    filas +=
      filaDetalle('Proveedor', `${escapar(proveedor.nombre)} · ${escapar(proveedor.tipo)} · unidad ${escapar(proveedor.unidad)}`) +
      filaDetalle('Seguro', escapar(seguro)) +
      filaDetalle('Total', `${formatearPrecio(servicio.total)} · ${escapar(servicio.metodoPago)}`);

    if (servicio.calificacion) filas += filaDetalle('Tu calificación', estrellasHTML(servicio.calificacion));

    abrirModal({
      titulo: 'Detalle del servicio',
      contenido: `<dl class="resumen resumen--compacto">${filas}</dl>`,
      acciones: [{ texto: 'Cerrar', variante: 'contorno' }],
    });
  }

  function confirmarCancelacion(servicio) {
    abrirModal({
      titulo: '¿Cancelar este servicio?',
      contenido: `
        <p>Se cancelará el traslado del <strong>${escapar(formatearFecha(servicio.fechaHora))}</strong>
        a ${escapar(servicio.destino)}. Esta acción no se puede deshacer.</p>`,
      acciones: [
        {
          texto: 'Cancelar servicio',
          variante: 'peligro',
          alPulsar: () => {
            updateService(servicio.id, { estado: 'cancelado' });
            pintarListas();
            paneles.proximos.focus();
            avisar('Servicio cancelado. Lo encuentras en el historial.');
          },
        },
        { texto: 'Conservar servicio', variante: 'texto' },
      ],
    });
  }

  /* Un solo listener para todos los botones de las tarjetas. */
  document.getElementById('contenido').addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-accion]');
    if (!boton) return;
    const servicio = findService(boton.dataset.id);
    if (!servicio) return;

    if (boton.dataset.accion === 'detalle') verDetalle(servicio);
    else if (boton.dataset.accion === 'cancelar') confirmarCancelacion(servicio);
  });

  /* ======================================================================
     Pestañas
     ====================================================================== */

  function seleccionarPestana(nombre, enfocar) {
    pestanas.forEach((pestana) => {
      const activa = pestana.id === `tab-${nombre}`;
      pestana.setAttribute('aria-selected', String(activa));
      pestana.tabIndex = activa ? 0 : -1;
      if (activa && enfocar) pestana.focus();
    });
    Object.keys(paneles).forEach((clave) => {
      paneles[clave].hidden = clave !== nombre;
    });
    /* El hash permite enlazar directo a una pestaña: servicios.html#historial */
    window.history.replaceState(null, '', `#${nombre}`);
  }

  pestanas.forEach((pestana, indice) => {
    pestana.addEventListener('click', () => seleccionarPestana(pestana.id.replace('tab-', ''), false));

    /* Flechas izquierda/derecha para moverse entre pestañas. */
    pestana.addEventListener('keydown', (evento) => {
      if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
      evento.preventDefault();
      const paso = evento.key === 'ArrowRight' ? 1 : -1;
      const siguiente = pestanas[(indice + paso + pestanas.length) % pestanas.length];
      seleccionarPestana(siguiente.id.replace('tab-', ''), true);
    });
  });

  pintarListas();
  seleccionarPestana(window.location.hash === '#historial' ? 'historial' : 'proximos', false);
})();
