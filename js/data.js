/* ==========================================================================
   Medinet · data.js
   Datos de ejemplo de la aplicación. No hay backend: todo lo que se muestra
   sale de este archivo o del estado guardado en localStorage (ver storage.js).
   ========================================================================== */
'use strict';

const MEDINET_DATA = (function () {
  /* ---------- Utilidades de fecha para los ejemplos ---------- */

  /** Devuelve (en formato ISO) la próxima vez que ocurra el día y mes indicados. */
  function proximaFecha(mes, dia, hora, minuto) {
    const ahora = new Date();
    const fecha = new Date(ahora.getFullYear(), mes - 1, dia, hora, minuto);
    if (fecha <= ahora) fecha.setFullYear(fecha.getFullYear() + 1);
    return fecha.toISOString();
  }

  /** Devuelve (en formato ISO) una fecha de hace `dias` días a la hora indicada. */
  function haceDias(dias, hora, minuto) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - dias);
    fecha.setHours(hora, minuto, 0, 0);
    return fecha.toISOString();
  }

  /* ---------- Usuario de la sesión ---------- */
  const usuario = {
    nombre: 'María López',
    correo: 'maria.lopez@email.com',
    telefono: '55 5550 0142',
    edad: 72,
    iniciales: 'ML',
  };

  /* ---------- Pacientes guardados en el perfil ---------- */
  const pacientes = [
    { id: 'pac-1', nombre: 'María López', parentesco: 'Titular', edad: 72, necesidades: [] },
    { id: 'pac-2', nombre: 'Jorge López', parentesco: 'Esposo', edad: 75, necesidades: ['Silla de ruedas'] },
    { id: 'pac-3', nombre: 'Elena Ramírez', parentesco: 'Hermana', edad: 68, necesidades: ['Asistencia'] },
  ];

  /* ---------- Proveedores de ambulancias (cotizaciones) ---------- */
  const proveedores = [
    {
      id: 'saludexpress',
      nombre: 'SaludExpress',
      precio: 1850,
      tipo: 'Ambulancia Tipo B',
      nivel: 'Urgencias básicas',
      estado: 'Disponible ahora',
      etaMin: 12,
      unidad: 'AE-124',
      telefono: '+525555500124',
      calificacion: 4.8,
      opiniones: 1240,
      tripulacion: 'Paramédico y operador',
      equipo: ['Camilla', 'Oxígeno', 'Desfibrilador (DEA)', 'Silla de ruedas plegable'],
      extra: 'Incluye un acompañante sin costo.',
    },
    {
      id: 'redambulancias',
      nombre: 'RedAmbulancias',
      precio: 2100,
      tipo: 'Ambulancia Tipo B',
      nivel: 'Urgencias básicas',
      estado: 'Disponible ahora',
      etaMin: 15,
      unidad: 'RA-208',
      telefono: '+525555500208',
      calificacion: 4.6,
      opiniones: 980,
      tripulacion: 'Dos paramédicos y operador',
      equipo: ['Camilla', 'Oxígeno', 'Desfibrilador (DEA)', 'Monitor de signos vitales'],
      extra: 'Incluye hasta dos acompañantes.',
    },
    {
      id: 'ambuexpress',
      nombre: 'Ambuexpress',
      precio: 2450,
      tipo: 'Ambulancia Tipo C',
      nivel: 'Cuidados intensivos',
      estado: 'Disponible ahora',
      etaMin: 10,
      unidad: 'AX-031',
      telefono: '+525555500031',
      calificacion: 4.9,
      opiniones: 1575,
      tripulacion: 'Médico, paramédico y operador',
      equipo: ['Camilla', 'Ventilador mecánico', 'Monitor y desfibrilador', 'Bomba de infusión'],
      extra: 'Atención médica avanzada durante el traslado.',
    },
  ];

  /* ---------- Catálogos de formularios ---------- */
  const aseguradoras = [
    'GNP Seguros',
    'AXA Seguros',
    'Qualitas',
    'MetLife',
    'Seguros Monterrey New York Life',
    'Mapfre',
    'BUPA',
    'Allianz',
  ];

  const destinosSugeridos = [
    'Hospital General de México',
    'Hospital Juárez de México',
    'Instituto Nacional de Cardiología',
    'Centro Médico ABC Observatorio',
    'Hospital Ángeles Pedregal',
    'Hospital Español',
    'Médica Sur',
  ];

  /* ---------- Datos guardados en el perfil ---------- */
  /* Solo se guarda la terminación de la tarjeta: la app nunca maneja datos reales de pago. */
  const metodoPago = { tipo: 'Tarjeta', terminacion: '4621', etiqueta: 'Tarjeta terminación 4621' };

  const segurosGuardados = [{ aseguradora: 'GNP Seguros', poliza: '1234567890' }];

  /* ---------- Simulación del seguimiento ---------- */
  /* Cada "minuto" del contador dura 2.5 s reales para que la demo sea ágil. */
  const simulacion = { msPorMinuto: 2500 };

  /* ---------- Servicios con los que arranca la app ---------- */
  const serviciosIniciales = [
    {
      id: 'srv-1001',
      folio: 'MED-1001',
      estado: 'programado',
      esEmergencia: false,
      origen: 'Av. Insurgentes 123, CDMX',
      destino: 'Hospital General de México',
      fechaHora: proximaFecha(4, 25, 10, 30),
      paciente: { quien: 'yo', nombre: 'María López', edad: 72, necesidades: ['Silla de ruedas'], notas: '' },
      proveedorId: 'saludexpress',
      total: 1850,
      metodoPago: metodoPago.etiqueta,
      seguro: { omitido: false, aseguradora: 'GNP Seguros', poliza: '1234567890', cobertura: 100 },
      calificacion: null,
    },
    {
      id: 'srv-0994',
      folio: 'MED-0994',
      estado: 'finalizado',
      esEmergencia: false,
      origen: 'Calle Durango 45, Roma Norte, CDMX',
      destino: 'Instituto Nacional de Cardiología',
      fechaHora: haceDias(21, 9, 0),
      paciente: { quien: 'otro', nombre: 'Jorge López', edad: 75, necesidades: ['Silla de ruedas'], notas: '' },
      proveedorId: 'redambulancias',
      total: 2100,
      metodoPago: metodoPago.etiqueta,
      seguro: { omitido: true },
      calificacion: 5,
    },
    {
      id: 'srv-0987',
      folio: 'MED-0987',
      estado: 'finalizado',
      esEmergencia: false,
      origen: 'Av. Insurgentes 123, CDMX',
      destino: 'Hospital General de México',
      fechaHora: haceDias(58, 16, 15),
      paciente: { quien: 'yo', nombre: 'María López', edad: 72, necesidades: [], notas: '' },
      proveedorId: 'saludexpress',
      total: 1850,
      metodoPago: metodoPago.etiqueta,
      seguro: { omitido: false, aseguradora: 'GNP Seguros', poliza: '1234567890', cobertura: 100 },
      calificacion: 4,
    },
    {
      id: 'srv-0975',
      folio: 'MED-0975',
      estado: 'cancelado',
      esEmergencia: false,
      origen: 'Av. Insurgentes 123, CDMX',
      destino: 'Médica Sur',
      fechaHora: haceDias(83, 11, 45),
      paciente: { quien: 'yo', nombre: 'María López', edad: 72, necesidades: [], notas: '' },
      proveedorId: 'ambuexpress',
      total: 2450,
      metodoPago: metodoPago.etiqueta,
      seguro: { omitido: true },
      calificacion: null,
    },
  ];

  return {
    usuario,
    pacientes,
    proveedores,
    aseguradoras,
    destinosSugeridos,
    metodoPago,
    segurosGuardados,
    simulacion,
    serviciosIniciales,
  };
})();
