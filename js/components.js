/* ==========================================================================
   Medinet · components.js
   Piezas de interfaz compartidas por todas las páginas:
   - Inyecta el encabezado y la barra de navegación inferior.
   - Ofrece utilidades de formato, validación, modal y avisos (MedinetUI).

   Cada página se describe con atributos en <body>:
     data-pagina="traslado"        identificador de la página
     data-encabezado="flujo"       marca | flujo | titulo | salida | perfil | ninguno
     data-titulo="Solicitar…"      texto del encabezado
     data-paso="1"                 paso dentro del flujo (1 a 5)
     data-anterior="index.html"    a dónde volver si no hay historial
   ========================================================================== */
'use strict';

const MedinetUI = (function () {
  const RUTA_ICONOS = 'assets/icons.svg';
  const TOTAL_PASOS = 5;
  const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

  /* Pestañas de la barra inferior. El id coincide con data-pagina. */
  const PESTANAS = [
    { id: 'inicio', etiqueta: 'Inicio', href: 'index.html', icono: 'inicio' },
    { id: 'servicios', etiqueta: 'Mis servicios', href: 'servicios.html', icono: 'servicios' },
    { id: 'ayuda', etiqueta: 'Ayuda', href: 'ayuda.html', icono: 'ayuda' },
    { id: 'perfil', etiqueta: 'Perfil', href: 'perfil.html', icono: 'perfil' },
  ];

  const app = document.querySelector('.app');
  let modalActual = null;

  /* ======================================================================
     Utilidades de texto y formato
     ====================================================================== */

  /** Escapa texto escrito por el usuario antes de insertarlo como HTML. */
  function escapar(texto) {
    return String(texto == null ? '' : texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Devuelve el marcado de un icono del sprite assets/icons.svg. */
  function icono(nombre, claseExtra) {
    const clases = claseExtra ? `icono ${claseExtra}` : 'icono';
    return `<svg class="${clases}" aria-hidden="true" focusable="false"><use href="${RUTA_ICONOS}#i-${nombre}"></use></svg>`;
  }

  /** 1850 → "$1,850 MXN" */
  function formatearPrecio(cantidad) {
    return `$${new Intl.NumberFormat('es-MX').format(cantidad)} MXN`;
  }

  function dosDigitos(numero) {
    return String(numero).padStart(2, '0');
  }

  /** "25 abr. 2027 · 10:30 h". Con { anio: false } omite el año. */
  function formatearFecha(valor, opciones) {
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return '';
    const conAnio = !opciones || opciones.anio !== false;
    const dia = `${fecha.getDate()} ${MESES[fecha.getMonth()]}`;
    const hora = `${fecha.getHours()}:${dosDigitos(fecha.getMinutes())} h`;
    return `${dia}${conAnio ? ` ${fecha.getFullYear()}` : ''} · ${hora}`;
  }

  /** Convierte una fecha al formato que usa <input type="datetime-local">. */
  function fechaParaInput(fecha) {
    return (
      `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
      `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`
    );
  }

  function obtenerProveedor(id) {
    return MEDINET_DATA.proveedores.find((proveedor) => proveedor.id === id) || null;
  }

  /** Estrellas de solo lectura para mostrar una calificación de 1 a 5. */
  function estrellasHTML(calificacion) {
    let estrellas = '';
    for (let i = 1; i <= 5; i += 1) {
      estrellas += icono('estrella', i <= calificacion ? 'icono--s icono--relleno' : 'icono--s');
    }
    return `<span class="estrellas" role="img" aria-label="Calificación: ${calificacion} de 5">${estrellas}</span>`;
  }

  /* ======================================================================
     Encabezado
     ====================================================================== */

  function encabezadoMarca() {
    return `
      <a class="marca" href="index.html" aria-label="Medinet. Tu salud, en buenas manos. Ir al inicio">
        <img class="marca__logo" src="assets/logo.svg" alt="" width="44" height="44">
        <span class="marca__texto">
          <span class="marca__nombre">Medinet</span>
          <span class="marca__slogan">Tu salud, en buenas manos</span>
        </span>
      </a>
      <button type="button" class="boton-icono" id="boton-notificaciones" aria-label="Notificaciones">
        ${icono('campana')}
      </button>`;
  }

  function encabezadoFlujo(titulo, paso) {
    const porcentaje = Math.round((paso / TOTAL_PASOS) * 100);
    return `
      <button type="button" class="boton-icono" data-accion="atras" aria-label="Volver a la pantalla anterior">
        ${icono('atras')}
      </button>
      <h1 class="encabezado__titulo">${titulo}</h1>
      <span class="encabezado__paso" aria-hidden="true">${paso}/${TOTAL_PASOS}</span>
      <div class="progreso" role="progressbar" aria-label="Progreso de la solicitud"
           aria-valuemin="1" aria-valuemax="${TOTAL_PASOS}" aria-valuenow="${paso}"
           aria-valuetext="Paso ${paso} de ${TOTAL_PASOS}">
        <span class="progreso__barra" style="width:${porcentaje}%"></span>
      </div>`;
  }

  function encabezadoSalida(titulo) {
    return `
      <a class="boton-icono" href="index.html" aria-label="Ir al inicio">${icono('inicio')}</a>
      <h1 class="encabezado__titulo">${titulo}</h1>
      <span class="encabezado__hueco" aria-hidden="true"></span>`;
  }

  function encabezadoPerfil() {
    const usuario = MEDINET_DATA.usuario;
    return `
      <h1 class="solo-lectores">Perfil</h1>
      <button type="button" class="perfil-usuario" id="perfil-usuario"
              aria-label="${escapar(usuario.nombre)}, ver mis datos">
        <span class="avatar" aria-hidden="true">${escapar(usuario.iniciales)}</span>
        <span class="perfil-usuario__texto">
          <span class="perfil-usuario__nombre">${escapar(usuario.nombre)}</span>
          <span class="perfil-usuario__correo">${escapar(usuario.correo)}</span>
        </span>
        ${icono('chevron')}
      </button>`;
  }

  function crearEncabezado() {
    const datos = document.body.dataset;
    const tipo = datos.encabezado;
    if (!app || !tipo || tipo === 'ninguno') return;

    const encabezado = document.createElement('header');
    encabezado.className = `encabezado encabezado--${tipo}`;
    const titulo = escapar(datos.titulo || '');

    if (tipo === 'marca') encabezado.innerHTML = encabezadoMarca();
    else if (tipo === 'flujo') encabezado.innerHTML = encabezadoFlujo(titulo, Number(datos.paso) || 1);
    else if (tipo === 'salida') encabezado.innerHTML = encabezadoSalida(titulo);
    else if (tipo === 'perfil') encabezado.innerHTML = encabezadoPerfil();
    else encabezado.innerHTML = `<h1 class="encabezado__titulo">${titulo}</h1>`;

    /* Va después del enlace "Saltar al contenido" para conservar el orden de tabulación. */
    const salto = app.querySelector('.salto');
    if (salto) salto.after(encabezado);
    else app.prepend(encabezado);

    const botonAtras = encabezado.querySelector('[data-accion="atras"]');
    if (botonAtras) {
      botonAtras.addEventListener('click', () => {
        if (window.history.length > 1) window.history.back();
        else window.location.href = datos.anterior || 'index.html';
      });
    }
  }

  /* ======================================================================
     Barra de navegación inferior
     ====================================================================== */

  function crearNavegacion() {
    const paginaActual = document.body.dataset.pagina;
    /* Solo las cuatro páginas principales llevan barra; el flujo usa su botón de acción. */
    if (!app || !PESTANAS.some((pestana) => pestana.id === paginaActual)) return;

    const nav = document.createElement('nav');
    nav.className = 'nav-inferior';
    nav.setAttribute('aria-label', 'Navegación principal');

    const enlaces = PESTANAS.map((pestana) => {
      const activa = pestana.id === paginaActual;
      return `
        <li>
          <a class="nav-inferior__enlace${activa ? ' es-activa' : ''}" href="${pestana.href}"${activa ? ' aria-current="page"' : ''}>
            ${icono(pestana.icono)}
            <span>${pestana.etiqueta}</span>
          </a>
        </li>`;
    }).join('');

    nav.innerHTML = `<ul class="nav-inferior__lista" role="list">${enlaces}</ul>`;
    app.append(nav);
  }

  /* ======================================================================
     Validación de formularios
     ====================================================================== */

  /**
   * Marca un campo como inválido y escribe el mensaje en su contenedor de error.
   * Convención: el contenedor tiene el id "<id-del-campo>-error" y role="alert".
   */
  function mostrarError(campo, mensaje) {
    const contenedor = document.getElementById(`${campo.id}-error`);
    campo.setAttribute('aria-invalid', 'true');
    if (contenedor) contenedor.textContent = mensaje;
  }

  function limpiarError(campo) {
    const contenedor = document.getElementById(`${campo.id}-error`);
    campo.removeAttribute('aria-invalid');
    if (contenedor) contenedor.textContent = '';
  }

  /* ======================================================================
     Avisos
     ====================================================================== */

  /** Mensaje solo para lectores de pantalla (cambios de estado sin texto visible nuevo). */
  function anunciar(mensaje) {
    if (!app) return;
    let region = app.querySelector('.region-anuncios');
    if (!region) {
      region = document.createElement('div');
      region.className = 'region-anuncios solo-lectores';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      app.append(region);
    }
    region.textContent = '';
    /* El pequeño retraso asegura que el lector detecte el cambio aunque el texto se repita. */
    window.setTimeout(() => {
      region.textContent = mensaje;
    }, 60);
  }

  /** Aviso breve y visible en la parte baja de la pantalla. */
  function avisar(mensaje) {
    if (!app) return;
    let zona = app.querySelector('.avisos');
    if (!zona) {
      zona = document.createElement('div');
      zona.className = 'avisos';
      zona.setAttribute('role', 'status');
      zona.setAttribute('aria-live', 'polite');
      app.append(zona);
    }
    const aviso = document.createElement('p');
    aviso.className = 'aviso';
    aviso.textContent = mensaje;
    zona.append(aviso);
    window.setTimeout(() => aviso.remove(), 3500);
  }

  /* ======================================================================
     Botones con estado de carga
     ====================================================================== */

  function ponerCargando(boton, texto) {
    boton.dataset.contenidoOriginal = boton.innerHTML;
    boton.disabled = true;
    boton.setAttribute('aria-busy', 'true');
    boton.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapar(texto)}</span>`;
    anunciar(texto);
  }

  function quitarCargando(boton) {
    if (boton.dataset.contenidoOriginal !== undefined) {
      boton.innerHTML = boton.dataset.contenidoOriginal;
      delete boton.dataset.contenidoOriginal;
    }
    boton.disabled = false;
    boton.removeAttribute('aria-busy');
  }

  /* ======================================================================
     Modal (hoja inferior dentro del marco de la app)
     ====================================================================== */

  function elementosEnfocables(contenedor) {
    const selector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
      'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(contenedor.querySelectorAll(selector));
  }

  function cerrarModal() {
    if (!modalActual) return;
    const { capa, inertes, focoPrevio, alCerrar } = modalActual;
    modalActual = null;
    capa.remove();
    inertes.forEach((elemento) => {
      elemento.inert = false;
    });
    if (focoPrevio && document.contains(focoPrevio)) focoPrevio.focus();
    if (typeof alCerrar === 'function') alCerrar();
  }

  /**
   * Abre un modal accesible.
   * @param {Object} opciones
   * @param {string} opciones.titulo
   * @param {string|Node} opciones.contenido  HTML (ya escapado) o un nodo.
   * @param {Array} [opciones.acciones]  [{ texto, variante, href, alPulsar }]
   *        variante: primario | peligro | contorno | texto
   * @param {Function} [opciones.alCerrar]
   */
  function abrirModal(opciones) {
    if (!app) return null;
    cerrarModal();

    const focoPrevio = document.activeElement;
    const capa = document.createElement('div');
    capa.className = 'modal';
    capa.innerHTML = `
      <div class="modal__fondo" data-cerrar-modal></div>
      <div class="modal__panel" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" tabindex="-1">
        <div class="modal__cabecera">
          <h2 class="modal__titulo" id="modal-titulo"></h2>
          <button type="button" class="boton-icono" data-cerrar-modal aria-label="Cerrar">${icono('cerrar')}</button>
        </div>
        <div class="modal__cuerpo"></div>
        <div class="modal__acciones"></div>
      </div>`;

    const panel = capa.querySelector('.modal__panel');
    const cuerpo = capa.querySelector('.modal__cuerpo');
    const zonaAcciones = capa.querySelector('.modal__acciones');
    capa.querySelector('.modal__titulo').textContent = opciones.titulo;

    if (typeof opciones.contenido === 'string') cuerpo.innerHTML = opciones.contenido;
    else if (opciones.contenido) cuerpo.append(opciones.contenido);

    (opciones.acciones || []).forEach((accion) => {
      const control = document.createElement(accion.href ? 'a' : 'button');
      control.className = `boton boton--${accion.variante || 'primario'} boton--bloque`;
      control.textContent = accion.texto;
      if (accion.href) control.href = accion.href;
      else control.type = 'button';
      control.addEventListener('click', () => {
        cerrarModal();
        if (typeof accion.alPulsar === 'function') accion.alPulsar();
      });
      zonaAcciones.append(control);
    });

    /* El resto de la app queda inerte mientras el modal está abierto. */
    const inertes = Array.from(app.children).filter((elemento) => !elemento.inert);
    inertes.forEach((elemento) => {
      elemento.inert = true;
    });

    capa.addEventListener('click', (evento) => {
      if (evento.target.closest('[data-cerrar-modal]')) cerrarModal();
    });

    capa.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        cerrarModal();
        return;
      }
      if (evento.key !== 'Tab') return;

      /* Mantiene el foco dentro del modal. */
      const enfocables = elementosEnfocables(panel);
      if (!enfocables.length) {
        evento.preventDefault();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const actual = document.activeElement;
      if (evento.shiftKey && (actual === primero || actual === panel)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && actual === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    });

    app.append(capa);
    modalActual = { capa, inertes, focoPrevio, alCerrar: opciones.alCerrar };
    panel.focus();
    return { cuerpo, cerrar: cerrarModal };
  }

  /* ======================================================================
     Arranque
     ====================================================================== */

  crearEncabezado();
  crearNavegacion();

  /* Si el navegador restaura la página desde su caché (botón "atrás"),
     se recarga para volver a leer el estado y aplicar la guardia del flujo. */
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) window.location.reload();
  });

  return {
    escapar,
    icono,
    formatearPrecio,
    formatearFecha,
    fechaParaInput,
    obtenerProveedor,
    estrellasHTML,
    mostrarError,
    limpiarError,
    anunciar,
    avisar,
    ponerCargando,
    quitarCargando,
    abrirModal,
    cerrarModal,
  };
})();
