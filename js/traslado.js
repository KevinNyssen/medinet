/* ==========================================================================
   Medinet · traslado.js  (traslado.html · paso 1 de 5)
   Captura recogida, destino y fecha/hora; actualiza el mapa simulado y
   guarda los datos en solicitud.traslado.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, updateRequest, requireStep } = MedinetStorage;
  const { mostrarError, limpiarError, fechaParaInput } = MedinetUI;

  /* Primer paso: no depende de datos previos, pero se mantiene la misma guardia. */
  if (!requireStep('traslado')) return;

  const TOLERANCIA_MS = 5 * 60 * 1000; // margen para no rechazar "ahora mismo"
  const MAX_TEXTO_MAPA = 22;

  const formulario = document.getElementById('form-traslado');
  const campoOrigen = document.getElementById('origen');
  const campoDestino = document.getElementById('destino');
  const campoFecha = document.getElementById('fecha');
  const listaDestinos = document.getElementById('lista-destinos');
  const avisoEmergencia = document.getElementById('aviso-emergencia');
  const ayudaFecha = document.getElementById('fecha-ayuda');
  const rutaMapa = document.getElementById('mapa-ruta');
  const textoOrigenMapa = document.getElementById('mapa-origen-texto');
  const textoDestinoMapa = document.getElementById('mapa-destino-texto');

  const solicitud = getState().solicitud;
  const esEmergencia = solicitud.esEmergencia;

  /* ---------- Valores iniciales ---------- */

  /** Sugiere una fecha dentro de 30 minutos, redondeada a múltiplos de 5. */
  function fechaSugerida() {
    const fecha = new Date(Date.now() + 30 * 60 * 1000);
    fecha.setMinutes(Math.ceil(fecha.getMinutes() / 5) * 5, 0, 0);
    return fechaParaInput(fecha);
  }

  function prepararFormulario() {
    MEDINET_DATA.destinosSugeridos.forEach((destino) => {
      const opcion = document.createElement('option');
      opcion.value = destino;
      listaDestinos.append(opcion);
    });

    const traslado = solicitud.traslado;
    campoOrigen.value = traslado ? traslado.origen : '';
    campoDestino.value = traslado ? traslado.destino : '';
    campoFecha.min = fechaParaInput(new Date());
    campoFecha.value = traslado ? traslado.fechaHora : fechaSugerida();

    if (esEmergencia) {
      avisoEmergencia.hidden = false;
      ayudaFecha.hidden = false;
      campoFecha.value = fechaParaInput(new Date());
      campoFecha.readOnly = true;
    }
  }

  /* ---------- Mapa ---------- */

  function recortar(texto) {
    return texto.length > MAX_TEXTO_MAPA ? `${texto.slice(0, MAX_TEXTO_MAPA - 1).trimEnd()}…` : texto;
  }

  function actualizarMapa() {
    const origen = campoOrigen.value.trim();
    const destino = campoDestino.value.trim();
    textoOrigenMapa.textContent = origen ? recortar(origen) : 'Recogida';
    textoDestinoMapa.textContent = destino ? recortar(destino) : 'Destino';
    rutaMapa.classList.toggle('es-activa', origen.length >= 5 && destino.length >= 3);
  }

  /* ---------- Validaciones (devuelven true si el campo es válido) ---------- */

  function validarOrigen() {
    const origen = campoOrigen.value.trim();
    if (origen.length < 5) {
      mostrarError(campoOrigen, 'Escribe la dirección de recogida con calle y número.');
      return false;
    }
    limpiarError(campoOrigen);
    return true;
  }

  function validarDestino() {
    const destino = campoDestino.value.trim();
    if (destino.length < 3) {
      mostrarError(campoDestino, 'Escribe el hospital o la dirección de destino.');
      return false;
    }
    if (destino.toLowerCase() === campoOrigen.value.trim().toLowerCase()) {
      mostrarError(campoDestino, 'El destino debe ser distinto del punto de recogida.');
      return false;
    }
    limpiarError(campoDestino);
    return true;
  }

  function validarFecha() {
    /* En una emergencia la fecha siempre es "ahora". */
    if (esEmergencia) {
      campoFecha.value = fechaParaInput(new Date());
      limpiarError(campoFecha);
      return true;
    }
    if (!campoFecha.value) {
      mostrarError(campoFecha, 'Elige la fecha y la hora del traslado.');
      return false;
    }
    const fecha = new Date(campoFecha.value);
    if (Number.isNaN(fecha.getTime())) {
      mostrarError(campoFecha, 'La fecha no es válida. Elige otra.');
      return false;
    }
    if (fecha.getTime() < Date.now() - TOLERANCIA_MS) {
      mostrarError(campoFecha, 'Esa fecha ya pasó. Elige una fecha y hora futuras.');
      return false;
    }
    limpiarError(campoFecha);
    return true;
  }

  /* ---------- Eventos ---------- */

  [campoOrigen, campoDestino].forEach((campo) => {
    campo.addEventListener('input', () => {
      actualizarMapa();
      /* Si el campo ya mostraba un error, se revalida mientras se corrige. */
      if (campo.getAttribute('aria-invalid') === 'true') {
        if (campo === campoOrigen) validarOrigen();
        else validarDestino();
      }
    });
  });

  campoFecha.addEventListener('change', () => {
    if (campoFecha.getAttribute('aria-invalid') === 'true') validarFecha();
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const resultados = [validarOrigen(), validarDestino(), validarFecha()];
    if (resultados.includes(false)) {
      formulario.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    updateRequest({
      traslado: {
        origen: campoOrigen.value.trim(),
        destino: campoDestino.value.trim(),
        fechaHora: campoFecha.value,
      },
    });
    window.location.href = 'paciente.html';
  });

  prepararFormulario();
  actualizarMapa();
})();
