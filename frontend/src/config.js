export { ICONOS, EscudoEscolar, AnilloProgreso } from "./Iconos.jsx";

export const ESTADOS = ["presente", "ausente", "retardo", "justificado"];

export const ROLES_ETIQUETA = {
  admin: "Control Escolar",
  docente: "Docente",
  alumno: "Estudiante",
};

export const RECURSOS = {
  alumnos: {
    titulo: "Alumnos",
    singular: "Alumno",
    subtitulo: "Padrón de estudiantes inscritos, programa educativo y asignación de grupo",
    filtroRef: { campo: "grupo", etiqueta: "Todos los grupos" },
    campos: [
      { n: "nombre", l: "Nombre completo", placeholder: "Ej. Ana Sofía Ramírez López", ancho: true },
      { n: "correo", l: "Correo institucional", t: "email", placeholder: "alumno@institucion.edu" },
      { n: "carrera", l: "Carrera o nivel", placeholder: "Ej. Ingeniería en Sistemas" },
      { n: "grupo", l: "Grupo asignado", ref: "grupos", opcional: true },
    ],
  },
  docentes: {
    titulo: "Docentes",
    singular: "Docente",
    subtitulo: "Plantilla académica, datos de contacto y área de especialidad",
    campos: [
      { n: "nombre", l: "Nombre completo", placeholder: "Ej. Mtro. Roberto Sánchez Vega", ancho: true },
      { n: "correo", l: "Correo institucional", t: "email", placeholder: "docente@institucion.edu" },
      { n: "especialidad", l: "Especialidad / Academia", opcional: true, placeholder: "Ej. Ciencias Exactas" },
    ],
  },
  grupos: {
    titulo: "Grupos",
    singular: "Grupo",
    subtitulo: "Organización de grupos por ciclo escolar, tutor académico y carga de materias",
    campos: [
      { n: "nombre", l: "Clave del grupo", placeholder: "Ej. 1A-TI" },
      { n: "ciclo", l: "Ciclo escolar", placeholder: "Ej. 2026-2027" },
      { n: "tutor", l: "Docente tutor", ref: "docentes", opcional: true, ancho: true },
      { n: "materias", l: "Carga de materias", ayuda: "Ctrl+clic para varias", ref: "materias", multiple: true, opcional: true, ancho: true },
    ],
  },
  materias: {
    titulo: "Materias",
    singular: "Materia",
    subtitulo: "Catálogo de asignaturas, clave curricular, horas semanales y titular",
    filtroRef: { campo: "docente", etiqueta: "Todos los docentes" },
    campos: [
      { n: "nombre", l: "Nombre de la asignatura", placeholder: "Ej. Cálculo Diferencial", ancho: true },
      { n: "clave", l: "Clave curricular", placeholder: "Ej. MAT-101" },
      { n: "horas", l: "Horas por semana", t: "number", min: 1, max: 40, placeholder: "4" },
      { n: "docente", l: "Docente titular", ref: "docentes", opcional: true, ancho: true },
    ],
  },
  asistencias: {
    titulo: "Asistencias",
    singular: "Pase de lista",
    subtitulo: "Control diario de asistencia, retardos y justificantes por asignatura",
    filtroRef: { campo: "materia", etiqueta: "Todas las materias" },
    filtroOpcion: { campo: "estado", etiqueta: "Todos los estados", opciones: ESTADOS },
    campos: [
      { n: "alumno", l: "Alumno", ref: "alumnos" },
      { n: "materia", l: "Materia", ref: "materias" },
      { n: "fecha", l: "Fecha de sesión", t: "date" },
      { n: "estado", l: "Estatus de asistencia", opciones: ESTADOS },
    ],
  },
  calificaciones: {
    titulo: "Calificaciones",
    singular: "Calificación",
    subtitulo: "Actas de evaluación y kárdex de calificaciones por periodo parcial o final",
    filtroRef: { campo: "materia", etiqueta: "Todas las materias" },
    campos: [
      { n: "alumno", l: "Alumno", ref: "alumnos" },
      { n: "materia", l: "Materia", ref: "materias" },
      { n: "periodo", l: "Periodo / Parcial", placeholder: "Ej. Parcial 1, Ordinario" },
      { n: "calificacion", l: "Calificación (0 a 10)", t: "number", min: 0, max: 10, step: "0.1", placeholder: "8.5" },
    ],
  },
  usuarios: {
    titulo: "Usuarios y Accesos",
    singular: "Cuenta de acceso",
    subtitulo: "Administración de credenciales institucionales y permisos por perfil",
    filtroOpcion: { campo: "rol", etiqueta: "Todos los roles", opciones: ["admin", "docente", "alumno"] },
    campos: [
      { n: "correo", l: "Correo de acceso", t: "email", placeholder: "usuario@institucion.edu" },
      { n: "password", l: "Contraseña (mín. 8 caracteres)", t: "password", soloEscritura: true },
      { n: "rol", l: "Perfil en el sistema", opciones: ["admin", "docente", "alumno"] },
      { n: "docente", l: "Expediente docente vinculado", ref: "docentes", opcional: true, soloRol: "docente" },
      { n: "alumno", l: "Expediente alumno vinculado", ref: "alumnos", opcional: true, soloRol: "alumno" },
    ],
  },
};

// Agrupación de navegación tipo sistema de control escolar
export const SECCIONES_MENU = [
  { titulo: "Comunidad Escolar", items: ["alumnos", "docentes"] },
  { titulo: "Oferta Académica", items: ["grupos", "materias"] },
  { titulo: "Control Académico", items: ["asistencias", "calificaciones"] },
  { titulo: "Administración", items: ["usuarios"] },
];

export const MENU = {
  admin: ["alumnos", "docentes", "grupos", "materias", "asistencias", "calificaciones", "usuarios"],
  docente: ["alumnos", "grupos", "materias", "asistencias", "calificaciones"],
  alumno: ["alumnos", "materias", "asistencias", "calificaciones"],
};

export const puedeEscribir = (rol, recurso) =>
  rol === "admin" || (rol === "docente" && ["asistencias", "calificaciones"].includes(recurso));

export const etiqueta = (o) => (o?.clave ? `${o.nombre} (${o.clave})` : o?.nombre || o?.correo || o?._id);

export const iniciales = (texto = "") =>
  texto
    .trim()
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "EC";
