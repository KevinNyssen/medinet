/* ==========================================================================
   Medinet · seguro.js  (seguro.html · paso 4 de 5)
   Verificación simulada de la póliza. El botón principal primero verifica la
   cobertura y después continúa. También se puede omitir el paso.
   Guarda el resultado en solicitud.seguro.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, updateRequest, requireStep } = MedinetStorage;
  const { mostrarError, limpiarError, ponerCargando, quitarCargando, icono } = MedinetUI;

  /* Sin traslado, paciente o proveedor, la guardia regresa al paso que falte. */
  if (!requireStep('seguro')) return;

  const PATRON_POLIZA = /^[A-Za-z0-9-]{6,15}$/;
  const DEMORA_VERIFICACION_MS = 1300;
  const TEXTO_VERIFICAR = 'Verificar cobertura';
  const TEXTO_CONTINUAR = 'Continuar';

  const formulario = document.getElementById('form-seguro');
  const campoAseguradora = document.getElementById('aseguradora');
  const campoPoliza = document.getElementById('poliza');
  const resultado = document.getElementById('resultado-seguro');
  const botonPrincipal = document.getElementById('boton-seguro');
  const botonOmitir = document.getElementById('boton-omitir');

  let coberturaVerificada = false;

  /* ---------- Estado de la verificación ---------- */

  function mostrarCobertura() {
    coberturaVerificada = true;
    resultado.innerHTML = `
      <div class="alerta alerta--exito">
        ${icono('check-circulo')}
        <span class="alerta__texto">Tu seguro cubre el servicio hasta el 100%.</span>
      </div>`;
    botonPrincipal.textContent = TEXTO_CONTINUAR;
  }

  /** Si cambia la aseguradora o la póliza hay que verificar de nuevo. */
  function reiniciarVerificacion() {
    if (!coberturaVerificada) return;
    coberturaVerificada = false;
    resultado.innerHTML = '';
    botonPrincipal.textContent = TEXTO_VERIFICAR;
  }

  /* ---------- Valores iniciales ---------- */
  function prepararFormulario() {
    MEDINET_DATA.aseguradoras.forEach((nombre) => {
      const opcion = document.createElement('option');
      opcion.value = nombre;
      opcion.textContent = nombre;
      campoAseguradora.append(opcion);
    });

    /* Si el usuario regresa a esta página, se conserva lo ya verificado. */
    const guardado = getState().solicitud.seguro;
    if (guardado && !guardado.omitido) {
      campoAseguradora.value = guardado.aseguradora;
      campoPoliza.value = guardado.poliza;
      mostrarCobertura();
    }
  }

  /* ---------- Validaciones (devuelven true si el campo es válido) ---------- */

  function validarAseguradora() {
    if (!campoAseguradora.value) {
      mostrarError(campoAseguradora, 'Elige tu aseguradora.');
      return false;
    }
    limpiarError(campoAseguradora);
    return true;
  }

  function validarPoliza() {
    const poliza = campoPoliza.value.trim();
    if (!poliza) {
      mostrarError(campoPoliza, 'Escribe tu número de póliza.');
      return false;
    }
    if (!PATRON_POLIZA.test(poliza)) {
      mostrarError(campoPoliza, 'La póliza debe tener de 6 a 15 letras o números, sin espacios.');
      return false;
    }
    limpiarError(campoPoliza);
    return true;
  }

  /* ---------- Eventos ---------- */

  campoAseguradora.addEventListener('change', () => {
    reiniciarVerificacion();
    if (campoAseguradora.getAttribute('aria-invalid') === 'true') validarAseguradora();
  });

  campoPoliza.addEventListener('input', () => {
    reiniciarVerificacion();
    if (campoPoliza.getAttribute('aria-invalid') === 'true') validarPoliza();
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    /* Segundo clic: la cobertura ya está verificada y guardada. */
    if (coberturaVerificada) {
      window.location.href = 'pago.html';
      return;
    }

    const resultados = [validarAseguradora(), validarPoliza()];
    if (resultados.includes(false)) {
      formulario.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    /* Verificación simulada: no se consulta a ninguna aseguradora real. */
    ponerCargando(botonPrincipal, 'Verificando póliza…');
    botonOmitir.disabled = true;
    window.setTimeout(() => {
      quitarCargando(botonPrincipal);
      botonOmitir.disabled = false;
      updateRequest({
        seguro: {
          omitido: false,
          aseguradora: campoAseguradora.value,
          poliza: campoPoliza.value.trim(),
          cobertura: 100,
        },
      });
      mostrarCobertura();
      botonPrincipal.focus();
    }, DEMORA_VERIFICACION_MS);
  });

  botonOmitir.addEventListener('click', () => {
    updateRequest({ seguro: { omitido: true } });
    window.location.href = 'pago.html';
  });

  prepararFormulario();
})();
