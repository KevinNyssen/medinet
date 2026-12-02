# Medinet

**Tu salud, en buenas manos.**

Medinet es el prototipo de una aplicación web móvil para solicitar ambulancias privadas, pensada para pacientes, familiares y cuidadores. Permite pedir un traslado, comparar cotizaciones de proveedores, consultar la cobertura del seguro médico, pagar y seguir la llegada de la ambulancia en un mapa.

Es una demostración de front-end: no tiene backend, no procesa pagos reales y no guarda datos de tarjeta. Todo lo que se ve sale de datos de ejemplo y del `localStorage` del navegador.

## Tecnologías

- HTML5, CSS3 y JavaScript vanilla.
- Sin frameworks, sin dependencias y sin paso de compilación.
- Única dependencia externa: Google Fonts (Poppins e Inter).

## Pantallas

| Página | Archivo | Qué hace |
| --- | --- | --- |
| 1. Inicio | `index.html` | Solicitar ambulancia, botón de emergencia y próximo servicio. |
| 2. Solicitar traslado | `traslado.html` | Recogida, destino, fecha y hora, con mapa simulado. |
| 3. Datos del paciente | `paciente.html` | Yo u otra persona, nombre, edad, necesidades especiales y notas. |
| 4. Cotizaciones | `cotizaciones.html` | Tres proveedores con precio y acordeón de detalles. |
| 5. Seguro médico | `seguro.html` | Verificación simulada de la póliza, con opción de omitir. |
| 6. Pago y confirmación | `pago.html` | Resumen del servicio y pago simulado. |
| 7. Seguimiento | `seguimiento.html` | Ambulancia animada, contador, llamada, chat y calificación final. |
| 8. Mis servicios | `servicios.html` | Pestañas Próximos e Historial, cancelar y ver detalle. |
| Ayuda | `ayuda.html` | Guía de primeros auxilios y contacto de soporte. |
| 9. Perfil | `perfil.html` | Datos, pacientes, pagos, seguros y configuración. |

Flujo principal:

```
index → traslado → paciente → cotizaciones → seguro → pago → seguimiento → servicio finalizado
```

Cada página valida sus datos antes de continuar. Si se abre una página del flujo sin los datos de los pasos anteriores, la app redirige al paso que falta.

## Estructura

```
medinet/
├── index.html
├── traslado.html
├── paciente.html
├── cotizaciones.html
├── seguro.html
├── pago.html
├── seguimiento.html
├── servicios.html
├── ayuda.html
├── perfil.html
├── css/
│   └── styles.css        Estilos compartidos por todas las páginas
├── js/
│   ├── data.js           Datos de ejemplo: usuario, proveedores, servicios
│   ├── storage.js        Estado en localStorage (getState, setState, resetRequest…)
│   ├── components.js     Encabezado, barra inferior, modal, avisos y utilidades
│   ├── inicio.js         Script de index.html
│   ├── traslado.js
│   ├── paciente.js
│   ├── cotizaciones.js
│   ├── seguro.js
│   ├── pago.js
│   ├── seguimiento.js
│   ├── servicios.js
│   └── perfil.js
├── assets/
│   ├── logo.svg          Cruz médica con línea de pulso
│   ├── icons.svg         Sprite con todos los iconos
│   └── ambulancia.svg    Ilustración de las tarjetas y del mapa
├── README.md
└── .gitignore
```

`ayuda.html` no tiene script propio porque sus acordeones son elementos `<details>` nativos.

### Cómo se organiza el código

- **Orden de los scripts.** Todas las páginas cargan, al final del `<body>`: `data.js`, `storage.js`, `components.js` y el script de la página.
- **Estado.** Un único objeto guardado en `localStorage` con la clave `medinet_state`. Solo `storage.js` lo lee y lo escribe:

  ```js
  {
    version: 1,
    solicitud: { esEmergencia, traslado, paciente, proveedorId, seguro }, // traslado en captura
    servicioActivoId: null,   // servicio que se está siguiendo en el mapa
    servicios: [],            // próximos e historial
    preferencias: {}          // ajustes de Configuración
  }
  ```

- **Encabezado y navegación.** `components.js` los inserta según los atributos `data-pagina`, `data-encabezado`, `data-titulo` y `data-paso` del `<body>` de cada página. La barra inferior aparece en Inicio, Mis servicios, Ayuda y Perfil; las pantallas del flujo usan en su lugar el botón de continuar.
- **Rutas.** Todas son relativas, sin `/` inicial, para que funcionen en GitHub Pages.

## Cómo ejecutarla

La app debe abrirse desde un servidor local. Si se abre el archivo con doble clic (`file://`), el navegador bloquea el sprite de iconos.

**Con Live Server (Visual Studio Code)**

1. Instala la extensión *Live Server*.
2. Abre la carpeta del proyecto en VS Code.
3. Clic derecho sobre `index.html` y elige **Open with Live Server**.

**Con Python**, desde la carpeta del proyecto:

```bash
python -m http.server 5500
```

Después abre `http://localhost:5500`.

### Notas sobre la demostración

- En el seguimiento, cada minuto del contador dura 2.5 segundos (se ajusta en `simulacion.msPorMinuto` de `js/data.js`).
- Para volver a los datos de ejemplo: **Perfil → Configuración → Restablecer datos de la demostración**.

## Cómo publicarla en GitHub Pages

1. Crea un repositorio en GitHub y sube el proyecto:

   ```bash
   git add .
   git commit -m "Medinet: prototipo inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/medinet.git
   git push -u origin main
   ```

2. En GitHub entra a **Settings → Pages**.
3. En **Build and deployment** elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guarda.
4. En uno o dos minutos la app queda en `https://TU_USUARIO.github.io/medinet/`.

La carpeta `References/` está en `.gitignore` porque contiene documentos de trabajo con datos personales; no se publica.

## Accesibilidad

- HTML semántico, enlace para saltar al contenido y un `<h1>` por página.
- Foco visible en todos los controles y navegación completa con teclado, incluidos pestañas, modal y estrellas.
- Mensajes de error asociados a su campo (`aria-describedby`, `aria-invalid`, `role="alert"`).
- Contraste AA en textos y botones, y respeto a `prefers-reduced-motion`.

## Aviso

Prototipo académico con fines de demostración. Los nombres de proveedores, aseguradoras y hospitales se usan solo como ejemplo y no implican relación alguna con ellos. La guía de primeros auxilios es informativa y no sustituye la atención médica profesional. En una emergencia real, llama al 911.
