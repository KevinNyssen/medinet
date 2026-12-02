/* ==========================================================================
   Medinet · perfil.js  (perfil.html)
   Cada opción de la lista abre un modal con su información. La configuración
   guarda las preferencias en el estado y permite restablecer la demo.
   ========================================================================== */
(function () {
  'use strict';

  const { getState, setState, resetAll } = MedinetStorage;
  const { escapar, abrirModal, avisar } = MedinetUI;

  const usuario = MEDINET_DATA.usuario;

  /* ---------- Contenido de cada sección ---------- */

  function filaDato(etiqueta, valor) {
    return `<div class="resumen__fila"><dt>${etiqueta}</dt><dd>${escapar(valor)}</dd></div>`;
  }

  function contenidoDatos() {
    return `
      <dl class="resumen resumen--compacto">
        ${filaDato('Nombre', usuario.nombre)}
        ${filaDato('Correo', usuario.correo)}
        ${filaDato('Teléfono', usuario.telefono)}
        ${filaDato('Edad', `${usuario.edad} años`)}
      </dl>`;
  }

  function contenidoPacientes() {
    const elementos = MEDINET_DATA.pacientes
      .map((paciente) => {
        const necesidades = paciente.necesidades.length ? ` · ${paciente.necesidades.join(', ')}` : '';
        return `
          <li>
            <strong>${escapar(paciente.nombre)}</strong>
            <span>${escapar(`${paciente.parentesco} · ${paciente.edad} años${necesidades}`)}</span>
          </li>`;
      })
      .join('');
    return `<ul class="lista-simple" role="list">${elementos}</ul>`;
  }

  function contenidoPagos() {
    return `
      <ul class="lista-simple" role="list">
        <li>
          <strong>${escapar(MEDINET_DATA.metodoPago.etiqueta)}</strong>
          <span>Método predeterminado</span>
        </li>
      </ul>
      <p class="nota">En esta demostración no se guardan datos de tarjeta ni se hacen cargos reales.</p>`;
  }

  function contenidoSeguros() {
    const elementos = MEDINET_DATA.segurosGuardados
      .map(
        (seguro) => `
          <li>
            <strong>${escapar(seguro.aseguradora)}</strong>
            <span>Póliza terminación ${escapar(seguro.poliza.slice(-4))}</span>
          </li>`
      )
      .join('');
    return `<ul class="lista-simple" role="list">${elementos}</ul>`;
  }

  /* ---------- Configuración ---------- */

  function confirmarRestablecer() {
    abrirModal({
      titulo: '¿Restablecer los datos?',
      contenido: '<p>Se borrarán las solicitudes y los servicios guardados en este navegador y volverán los datos de ejemplo.</p>',
      acciones: [
        {
          texto: 'Restablecer datos',
          variante: 'peligro',
          alPulsar: () => {
            resetAll();
            avisar('Datos restablecidos.');
          },
        },
        { texto: 'Cancelar', variante: 'texto' },
      ],
    });
  }

  function contenidoConfiguracion() {
    const preferencias = getState().preferencias;
    const contenedor = document.createElement('div');
    contenedor.className = 'pila';
    contenedor.innerHTML = `
      <div>
        <label class="interruptor">
          <span>Notificaciones del servicio</span>
          <input type="checkbox" role="switch" data-preferencia="notificaciones"${preferencias.notificaciones ? ' checked' : ''}>
        </label>
        <label class="interruptor">
          <span>Compartir mi ubicación durante el traslado</span>
          <input type="checkbox" role="switch" data-preferencia="compartirUbicacion"${preferencias.compartirUbicacion ? ' checked' : ''}>
        </label>
      </div>
      <button type="button" class="boton boton--contorno boton--bloque" data-accion="restablecer">Restablecer datos de la demostración</button>`;

    /* Cada interruptor guarda su preferencia en cuanto cambia. */
    contenedor.addEventListener('change', (evento) => {
      const preferencia = evento.target.dataset.preferencia;
      if (!preferencia) return;
      setState((estado) => {
        estado.preferencias[preferencia] = evento.target.checked;
      });
    });

    contenedor.querySelector('[data-accion="restablecer"]').addEventListener('click', confirmarRestablecer);
    return contenedor;
  }

  /* ---------- Apertura de secciones ---------- */

  const SECCIONES = {
    datos: { titulo: 'Mis datos', contenido: contenidoDatos },
    pacientes: { titulo: 'Mis pacientes', contenido: contenidoPacientes },
    pagos: { titulo: 'Métodos de pago', contenido: contenidoPagos },
    seguros: { titulo: 'Seguros médicos', contenido: contenidoSeguros },
    configuracion: { titulo: 'Configuración', contenido: contenidoConfiguracion },
  };

  function abrirSeccion(nombre) {
    const seccion = SECCIONES[nombre];
    if (!seccion) return;
    abrirModal({ titulo: seccion.titulo, contenido: seccion.contenido() });
  }

  document.querySelectorAll('[data-seccion]').forEach((boton) => {
    boton.addEventListener('click', () => abrirSeccion(boton.dataset.seccion));
  });

  /* El encabezado con el usuario (creado por components.js) abre "Mis datos". */
  const botonUsuario = document.getElementById('perfil-usuario');
  if (botonUsuario) botonUsuario.addEventListener('click', () => abrirSeccion('datos'));
})();
