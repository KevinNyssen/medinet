/* ==========================================================================
   Medinet · paciente.js  (paciente.html · paso 2 de 5)
   Selector "Yo / Otra persona", nombre, edad, necesidades especiales y notas.
   Guarda los datos en solicitud.paciente.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, updateRequest, requireStep } = MedinetStorage;
  const { mostrarError, limpiarError } = MedinetUI;

  /* Sin datos del traslado, la guardia regresa a traslado.html. */
  if (!requireStep('paciente')) return;

  /* Letras (con acentos), espacios, puntos, apóstrofos y guiones; de 3 a 60 caracteres. */
  const PATRON_NOMBRE = /^\p{L}[\p{L}\s.'’-]{2,59}$/u;
  const EDAD_MAXIMA = 120;

  const usuario = MEDINET_DATA.usuario;
  const formulario = document.getElementById('form-paciente');
  const radiosQuien = Array.from(formulario.querySelectorAll('input[name="quien"]'));
  const casillasNecesidades = Array.from(formulario.querySelectorAll('input[name="necesidades"]'));
  const campoNombre = document.getElementById('nombre');
  const campoEdad = document.getElementById('edad');
  const campoNotas = document.getElementById('notas');
  const zonaGuardados = document.getElementById('pacientes-guardados');
  const listaGuardados = document.getElementById('lista-guardados');

  /* Lo escrito para "Otra persona" se conserva al alternar el selector. */
  let borradorOtraPersona = { nombre: '', edad: '' };

  function quienSeleccionado() {
    return radiosQuien.find((radio) => radio.checked).value;
  }

  function marcarNecesidades(necesidades) {
    casillasNecesidades.forEach((casilla) => {
      casilla.checked = necesidades.includes(casilla.value);
    });
  }

  /** Rellena nombre y edad según la opción elegida. */
  function aplicarQuien() {
    const esOtraPersona = quienSeleccionado() === 'otro';
    zonaGuardados.hidden = !esOtraPersona;
    campoNombre.value = esOtraPersona ? borradorOtraPersona.nombre : usuario.nombre;
    campoEdad.value = esOtraPersona ? borradorOtraPersona.edad : usuario.edad;
    limpiarError(campoNombre);
    limpiarError(campoEdad);
  }

  /* ---------- Pacientes guardados ---------- */
  function pintarPacientesGuardados() {
    MEDINET_DATA.pacientes
      .filter((paciente) => paciente.parentesco !== 'Titular')
      .forEach((paciente) => {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'chip';
        boton.textContent = paciente.nombre;
        boton.addEventListener('click', () => {
          campoNombre.value = paciente.nombre;
          campoEdad.value = paciente.edad;
          marcarNecesidades(paciente.necesidades);
          limpiarError(campoNombre);
          limpiarError(campoEdad);
        });
        listaGuardados.append(boton);
      });
  }

  /* ---------- Valores iniciales ---------- */
  function prepararFormulario() {
    pintarPacientesGuardados();

    const guardado = getState().solicitud.paciente;
    if (!guardado) {
      aplicarQuien();
      return;
    }

    radiosQuien.forEach((radio) => {
      radio.checked = radio.value === guardado.quien;
    });
    if (guardado.quien === 'otro') {
      borradorOtraPersona = { nombre: guardado.nombre, edad: guardado.edad };
    }
    aplicarQuien();
    campoNombre.value = guardado.nombre;
    campoEdad.value = guardado.edad;
    campoNotas.value = guardado.notas;
    marcarNecesidades(guardado.necesidades);
  }

  /* ---------- Validaciones (devuelven true si el campo es válido) ---------- */

  function nombreLimpio() {
    return campoNombre.value.trim().replace(/\s+/g, ' ');
  }

  function validarNombre() {
    const nombre = nombreLimpio();
    if (!nombre) {
      mostrarError(campoNombre, 'Escribe el nombre del paciente.');
      return false;
    }
    if (!PATRON_NOMBRE.test(nombre)) {
      mostrarError(campoNombre, 'Usa solo letras y espacios, con al menos 3 caracteres.');
      return false;
    }
    limpiarError(campoNombre);
    return true;
  }

  function validarEdad() {
    const texto = campoEdad.value.trim();
    const edad = Number(texto);
    if (texto === '') {
      mostrarError(campoEdad, 'Escribe la edad del paciente en años.');
      return false;
    }
    if (!Number.isInteger(edad) || edad < 0 || edad > EDAD_MAXIMA) {
      mostrarError(campoEdad, `Escribe una edad entre 0 y ${EDAD_MAXIMA} años, sin decimales.`);
      return false;
    }
    limpiarError(campoEdad);
    return true;
  }

  /* ---------- Eventos ---------- */

  radiosQuien.forEach((radio) => {
    radio.addEventListener('change', () => {
      /* Al volver a "Yo" se guarda lo capturado para la otra persona. */
      if (radio.value === 'yo') {
        borradorOtraPersona = { nombre: campoNombre.value, edad: campoEdad.value };
      }
      aplicarQuien();
    });
  });

  campoNombre.addEventListener('input', () => {
    if (campoNombre.getAttribute('aria-invalid') === 'true') validarNombre();
  });

  campoEdad.addEventListener('input', () => {
    if (campoEdad.getAttribute('aria-invalid') === 'true') validarEdad();
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const resultados = [validarNombre(), validarEdad()];
    if (resultados.includes(false)) {
      formulario.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    updateRequest({
      paciente: {
        quien: quienSeleccionado(),
        nombre: nombreLimpio(),
        edad: Number(campoEdad.value),
        necesidades: casillasNecesidades.filter((casilla) => casilla.checked).map((casilla) => casilla.value),
        notas: campoNotas.value.trim(),
      },
    });
    window.location.href = 'cotizaciones.html';
  });

  prepararFormulario();
})();
