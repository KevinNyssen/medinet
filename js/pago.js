/* ==========================================================================
   Medinet · pago.js  (pago.html · paso 5 de 5)
   Muestra el resumen leído desde localStorage y simula el pago.
   IMPORTANTE: no se procesa ningún pago real ni se guardan datos de tarjeta;
   solo se registra la etiqueta "Tarjeta terminación 4621".
   ========================================================================== */
(function () {
  'use strict';

  const { getState, setState, resetRequest, addService, requireStep } = MedinetStorage;
  const { escapar, icono, formatearPrecio, formatearFecha, obtenerProveedor, ponerCargando, avisar, anunciar } = MedinetUI;

  /* Si falta cualquier dato previo, la guardia regresa al paso correspondiente. */
  if (!requireStep('pago')) return;

  const DEMORA_PAGO_MS = 2000;
  const DEMORA_REDIRECCION_MS = 2200;

  const solicitud = getState().solicitud;
  const proveedor = obtenerProveedor(solicitud.proveedorId);
  const metodoPago = MEDINET_DATA.metodoPago;

  const vistaResumen = document.getElementById('vista-resumen');
  const vistaConfirmacion = document.getElementById('vista-confirmacion');
  const listaResumen = document.getElementById('resumen');
  const total = document.getElementById('total');
  const notaSeguro = document.getElementById('nota-seguro');
  const botonMetodo = document.getElementById('metodo-pago');
  const barraPago = document.getElementById('barra-pago');
  const botonPagar = document.getElementById('boton-pagar');

  /* ---------- Resumen ---------- */

  function filaHTML(nombreIcono, etiqueta, valor) {
    return `
      <div class="resumen__fila">
        <dt>${icono(nombreIcono)}${etiqueta}</dt>
        <dd>${escapar(valor)}</dd>
      </div>`;
  }

  function textoPaciente(paciente) {
    const necesidades = paciente.necesidades.length ? ` · ${paciente.necesidades.join(', ')}` : '';
    return `${paciente.nombre}, ${paciente.edad} años${necesidades}`;
  }

  function pintarResumen() {
    const { traslado, paciente, seguro, esEmergencia } = solicitud;
    const cuando = esEmergencia ? 'Emergencia · lo antes posible' : formatearFecha(traslado.fechaHora);

    listaResumen.innerHTML =
      filaHTML('pin', 'Origen', traslado.origen) +
      filaHTML('bandera', 'Destino', traslado.destino) +
      filaHTML('calendario', 'Fecha y hora', cuando) +
      filaHTML('perfil', 'Paciente', textoPaciente(paciente)) +
      filaHTML('ambulancia', 'Proveedor', `${proveedor.nombre} · ${proveedor.tipo}`);

    total.textContent = formatearPrecio(proveedor.precio);
    document.getElementById('metodo-pago-texto').textContent = metodoPago.etiqueta;

    if (!seguro.omitido) {
      notaSeguro.innerHTML = `
        ${icono('escudo')}
        <span class="alerta__texto">
          <strong>${escapar(seguro.aseguradora)} cubre hasta el ${seguro.cobertura}%</strong>
          Tu aseguradora valida el reembolso al terminar el servicio.
        </span>`;
      notaSeguro.hidden = false;
    }
  }

  /* ---------- Pago simulado ---------- */

  /** Convierte la solicitud en un servicio y lo deja como servicio activo. */
  function crearServicio() {
    const servicio = {
      id: `srv-${Date.now()}`,
      folio: `MED-${Math.floor(1000 + Math.random() * 9000)}`,
      estado: 'en_curso',
      esEmergencia: solicitud.esEmergencia,
      origen: solicitud.traslado.origen,
      destino: solicitud.traslado.destino,
      fechaHora: solicitud.traslado.fechaHora,
      paciente: solicitud.paciente,
      proveedorId: proveedor.id,
      total: proveedor.precio,
      metodoPago: metodoPago.etiqueta,
      seguro: solicitud.seguro,
      calificacion: null,
      etaMin: proveedor.etaMin,
      seguimientoInicio: null, // se fija al abrir el seguimiento por primera vez
    };

    addService(servicio);
    setState({ servicioActivoId: servicio.id });
    resetRequest(); // la solicitud ya se convirtió en servicio
    return servicio;
  }

  function mostrarConfirmacion(servicio) {
    document.getElementById('confirmacion-texto').textContent =
      `Tu ambulancia de ${proveedor.nombre} ya va en camino.`;
    document.getElementById('confirmacion-folio').textContent = `Folio ${servicio.folio}`;

    vistaResumen.hidden = true;
    barraPago.hidden = true;
    vistaConfirmacion.hidden = false;
    vistaConfirmacion.focus();
    anunciar(`Pago confirmado. Folio ${servicio.folio}.`);
  }

  botonMetodo.addEventListener('click', () => {
    avisar('En esta demostración solo está disponible esta tarjeta.');
  });

  botonPagar.addEventListener('click', () => {
    ponerCargando(botonPagar, 'Procesando pago…');
    botonMetodo.disabled = true;

    window.setTimeout(() => {
      const servicio = crearServicio();
      mostrarConfirmacion(servicio);
      window.setTimeout(() => {
        window.location.href = 'seguimiento.html';
      }, DEMORA_REDIRECCION_MS);
    }, DEMORA_PAGO_MS);
  });

  pintarResumen();
})();
