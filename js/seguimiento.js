/* ==========================================================================
   Medinet · seguimiento.js  (seguimiento.html)
   - Mueve la ambulancia por la ruta del mapa y descuenta los minutos.
   - Al llegar a 0 marca el servicio como finalizado (queda en el historial)
     y muestra la calificación con estrellas.
   - Botones de llamada y chat (simulado) con la unidad.
   ========================================================================== */
(function () {
  'use strict';

  const { requireStep, getActiveService, updateService, remainingMs, releaseActiveService } = MedinetStorage;
  const { escapar, icono, formatearPrecio, obtenerProveedor, abrirModal, anunciar } = MedinetUI;

  /* Sin un servicio activo, la guardia regresa al paso del flujo que falte. */
  if (!requireStep('seguimiento')) return;

  const MS_POR_MINUTO = MEDINET_DATA.simulacion.msPorMinuto;
  const INICIO_RUTA = 0.08; // la ambulancia arranca un poco después del pin de destino
  const MINUTOS_POR_LLEGAR = 3;
  const MINUTOS_ANUNCIADOS = [5, 1]; // avisos para lectores de pantalla
  const DEMORA_RESPUESTA_CHAT_MS = 900;

  let servicio = getActiveService();
  const proveedor = obtenerProveedor(servicio.proveedorId);
  const duracionTotal = servicio.etaMin * MS_POR_MINUTO;
  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const vistaSeguimiento = document.getElementById('vista-seguimiento');
  const vistaFinalizado = document.getElementById('vista-finalizado');
  const textoMinutos = document.getElementById('eta-minutos');
  const textoEstado = document.getElementById('eta-estado');
  const ruta = document.getElementById('ruta');
  const rutaRestante = document.getElementById('ruta-restante');
  const ambulancia = document.getElementById('ambulancia');
  const botonLlamar = document.getElementById('boton-llamar');
  const botonChat = document.getElementById('boton-chat');

  const longitudRuta = ruta.getTotalLength();
  let minutosMostrados = null;
  let intervalo = null;
  let terminado = false;

  /* ======================================================================
     Vista 1: ambulancia en camino
     ====================================================================== */

  function pintarUnidad() {
    document.getElementById('unidad-nombre').textContent = proveedor.nombre;
    document.getElementById('unidad-detalle').textContent = `Unidad ${proveedor.unidad}`;
    botonLlamar.href = `tel:${proveedor.telefono}`;
    botonLlamar.setAttribute('aria-label', `Llamar a ${proveedor.nombre}`);
    botonChat.setAttribute('aria-label', `Abrir chat con ${proveedor.nombre}`);
  }

  /** Coloca la ambulancia según el progreso (0 = recién salió, 1 = llegó). */
  function moverAmbulancia(progreso) {
    const avance = INICIO_RUTA + (1 - INICIO_RUTA) * Math.min(1, Math.max(0, progreso));
    const punto = ruta.getPointAtLength(avance * longitudRuta);
    ambulancia.setAttribute('transform', `translate(${punto.x.toFixed(1)} ${punto.y.toFixed(1)})`);
    /* El tramo ya recorrido se "apaga" desplazando el trazo azul. */
    rutaRestante.style.strokeDashoffset = String(-avance * 100);
  }

  function pintarMinutos(minutos) {
    if (minutos === minutosMostrados) return;
    minutosMostrados = minutos;
    textoMinutos.textContent = minutos;
    textoEstado.textContent = minutos <= MINUTOS_POR_LLEGAR ? 'Está por llegar' : 'En camino';
    if (MINUTOS_ANUNCIADOS.includes(minutos)) {
      anunciar(`Tu ambulancia llega en ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`);
    }
  }

  /** Actualiza mapa y contador a partir del tiempo real transcurrido. */
  function actualizar() {
    if (terminado) return;
    const restante = remainingMs(servicio);
    moverAmbulancia(1 - restante / duracionTotal);
    pintarMinutos(Math.ceil(restante / MS_POR_MINUTO));
    if (restante <= 0) finalizarServicio();
  }

  function cicloAnimacion() {
    if (terminado) return;
    actualizar();
    window.requestAnimationFrame(cicloAnimacion);
  }

  function iniciarSeguimiento() {
    /* El contador arranca la primera vez que se abre esta pantalla;
       si se recarga la página, continúa donde iba. */
    if (!servicio.seguimientoInicio) {
      servicio = updateService(servicio.id, { seguimientoInicio: Date.now() });
    }
    pintarUnidad();
    actualizar();

    /* El intervalo mantiene el contador aunque la pestaña esté en segundo plano;
       la animación fluida solo se usa si el usuario no pidió reducir el movimiento. */
    intervalo = window.setInterval(actualizar, 500);
    if (!movimientoReducido) window.requestAnimationFrame(cicloAnimacion);
  }

  /* ======================================================================
     Vista 2: servicio finalizado y calificación
     ====================================================================== */

  const formularioCalificacion = document.getElementById('form-calificacion');
  const zonaEstrellas = document.getElementById('estrellas');
  const errorCalificacion = document.getElementById('calificacion-error');
  const campoComentario = document.getElementById('comentario');
  const zonaGracias = document.getElementById('gracias');

  function pintarEstrellas() {
    let html = '';
    for (let valor = 1; valor <= 5; valor += 1) {
      html += `
        <input class="solo-lectores" type="radio" name="calificacion" id="estrella-${valor}" value="${valor}">
        <label class="calificacion__estrella" for="estrella-${valor}">
          <span class="solo-lectores">${valor} ${valor === 1 ? 'estrella' : 'estrellas'}</span>
          ${icono('estrella')}
        </label>`;
    }
    zonaEstrellas.innerHTML = html;
  }

  /** Rellena las estrellas hasta la elegida. */
  function resaltarEstrellas(calificacion) {
    zonaEstrellas.querySelectorAll('.calificacion__estrella').forEach((estrella, indice) => {
      estrella.classList.toggle('es-activa', indice < calificacion);
    });
  }

  function mostrarFinalizado() {
    document.getElementById('finalizado-texto').innerHTML =
      `${escapar(proveedor.nombre)}, unidad ${escapar(proveedor.unidad)}, completó tu traslado a ` +
      `${escapar(servicio.destino)}. Total pagado: ${formatearPrecio(servicio.total)}.`;

    pintarEstrellas();
    vistaSeguimiento.hidden = true;
    vistaFinalizado.hidden = false;
    document.getElementById('finalizado-cabecera').focus();
    anunciar('Servicio finalizado. Ya puedes calificarlo.');
  }

  function finalizarServicio() {
    if (terminado) return;
    terminado = true;
    window.clearInterval(intervalo);

    /* getActiveService() marca el servicio como finalizado y lo deja en el historial. */
    servicio = getActiveService() || servicio;
    mostrarFinalizado();
  }

  zonaEstrellas.addEventListener('change', (evento) => {
    resaltarEstrellas(Number(evento.target.value));
    errorCalificacion.textContent = '';
  });

  formularioCalificacion.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const elegida = formularioCalificacion.querySelector('input[name="calificacion"]:checked');
    if (!elegida) {
      errorCalificacion.textContent = 'Elige de 1 a 5 estrellas para enviar tu calificación.';
      document.getElementById('estrella-1').focus();
      return;
    }

    updateService(servicio.id, {
      calificacion: Number(elegida.value),
      comentario: campoComentario.value.trim(),
    });
    releaseActiveService(); // el servicio ya solo vive en el historial

    formularioCalificacion.hidden = true;
    zonaGracias.hidden = false;
    zonaGracias.focus();
    anunciar('Calificación enviada.');
  });

  document.getElementById('omitir-calificacion').addEventListener('click', () => {
    releaseActiveService();
  });

  /* ======================================================================
     Chat simulado con la unidad
     ====================================================================== */

  const mensajesChat = [{ propio: false, texto: `Hola, somos la unidad ${proveedor.unidad}. Ya vamos en camino.` }];

  function abrirChat() {
    const contenedor = document.createElement('div');
    contenedor.className = 'chat';
    contenedor.innerHTML = `
      <div class="chat__mensajes" role="log" aria-live="polite" aria-label="Mensajes"></div>
      <form class="chat__form" novalidate>
        <label class="solo-lectores" for="chat-texto">Mensaje para la unidad</label>
        <input class="campo__control" type="text" id="chat-texto" placeholder="Escribe un mensaje"
               maxlength="140" autocomplete="off">
        <button type="submit" class="boton-icono boton-icono--primario" aria-label="Enviar mensaje">${icono('enviar')}</button>
      </form>`;

    const lista = contenedor.querySelector('.chat__mensajes');
    const formulario = contenedor.querySelector('.chat__form');
    const campoTexto = contenedor.querySelector('#chat-texto');

    function pintarMensajes() {
      lista.innerHTML = mensajesChat
        .map((mensaje) => `<p class="chat__mensaje${mensaje.propio ? ' chat__mensaje--propio' : ''}">${escapar(mensaje.texto)}</p>`)
        .join('');
      lista.scrollTop = lista.scrollHeight;
    }

    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const texto = campoTexto.value.trim();
      if (!texto) return;

      mensajesChat.push({ propio: true, texto });
      campoTexto.value = '';
      pintarMensajes();

      /* Respuesta automática de la unidad. */
      window.setTimeout(() => {
        const minutos = Math.ceil(remainingMs(servicio) / MS_POR_MINUTO);
        mensajesChat.push({
          propio: false,
          texto: minutos > 0 ? `Recibido. Llegamos en unos ${minutos} min.` : 'Recibido. Ya estamos contigo.',
        });
        if (document.contains(lista)) pintarMensajes();
      }, DEMORA_RESPUESTA_CHAT_MS);
    });

    pintarMensajes();
    abrirModal({ titulo: `Chat con ${proveedor.nombre}`, contenido: contenedor });
    campoTexto.focus();
  }

  botonChat.addEventListener('click', abrirChat);

  /* ======================================================================
     Arranque
     ====================================================================== */

  if (servicio.estado === 'finalizado') {
    /* El tiempo se agotó con la pantalla cerrada: se pasa directo a la calificación. */
    terminado = true;
    mostrarFinalizado();
  } else {
    iniciarSeguimiento();
  }
})();
