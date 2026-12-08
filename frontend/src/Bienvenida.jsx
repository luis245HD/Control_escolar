import React from "react";
import { EscudoEscolar, ICONOS } from "./config.js";

const MODULOS = [
  {
    num: "01",
    icono: "alumnos",
    titulo: "Padrón Estudiantil",
    desc: "Expediente individual con matrícula, correo institucional, programa académico y adscripción a grupo.",
  },
  {
    num: "02",
    icono: "docentes",
    titulo: "Cuerpo Docente",
    desc: "Registro de profesores, área de especialidad, titularidad de asignaturas y acompañamiento tutorial.",
  },
  {
    num: "03",
    icono: "grupos",
    titulo: "Grupos y Ciclos",
    desc: "Organización por cohorte y periodo lectivo, asignación de docente tutor y carga curricular común.",
  },
  {
    num: "04",
    icono: "materias",
    titulo: "Plan de Asignaturas",
    desc: "Catálogo con clave curricular única, horas semanales frente a grupo y responsable académico.",
  },
  {
    num: "05",
    icono: "asistencias",
    titulo: "Registro de Asistencia",
    desc: "Pase de lista grupal en una sola vista con control de asistencias, retardos, faltas y justificantes.",
  },
  {
    num: "06",
    icono: "calificaciones",
    titulo: "Actas y Kárdex",
    desc: "Evaluaciones validadas en escala 0–10 por parcial, cálculo de promedios, exportación CSV e impresión.",
  },
];

const PERFILES = [
  {
    romano: "I.",
    rol: "Control Escolar",
    titulo: "Dirección y administración institucional",
    puntos: [
      "Gobierno completo sobre padrón de alumnos, plantilla docente, grupos y plan de materias.",
      "Supervisión en tiempo real de promedios, distribución por carrera e índices de asistencia.",
      "Administración de cuentas institucionales y asignación de permisos verificados en servidor.",
    ],
  },
  {
    romano: "II.",
    rol: "Personal Docente",
    titulo: "Operación académica en el aula",
    puntos: [
      "Acceso focalizado en sus asignaturas titulares y consulta del padrón de estudiantes.",
      "Captura ágil de asistencia grupal por fecha sin formularios repetitivos.",
      "Asentamiento y corrección de actas de calificación restringido estrictamente a sus materias.",
    ],
  },
  {
    romano: "III.",
    rol: "Estudiante",
    titulo: "Consulta privada de trayectoria escolar",
    puntos: [
      "Ficha académica personal con programa educativo, grupo vigente y tutoría.",
      "Revisión de boleta de calificaciones por periodo parcial u ordinario.",
      "Seguimiento puntual de asistencia acumulada y formato limpio de kárdex para impresión.",
    ],
  },
];

export default function Bienvenida({ irALogin }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-marca">
            <EscudoEscolar size={26} />
            <strong>EduControl</strong>
            <span className="marca-divisor">/</span>
            <span className="marca-sub">Sistema Académico</span>
          </div>

          <nav className="landing-links" aria-label="Navegación de presentación">
            <a href="#panorama">Panorama</a>
            <a href="#modulos">Módulos</a>
            <a href="#perfiles">Perfiles</a>
            <a href="#acceso">Arquitectura</a>
          </nav>

          <button className="con-flecha" onClick={irALogin}>
            Iniciar sesión {ICONOS.flecha}
          </button>
        </div>
      </header>

      <section className="landing-hero" id="panorama">
        <div className="landing-contenedor landing-hero-grid">
          <div className="anim-entrada">
            <span className="indice-etiqueta">
              <span className="indice-punto" />
              Plataforma de administración escolar · Ciclo 2026–2027
            </span>
            <h1>
              Gestión académica con <em>claridad y rigor</em> institucional.
            </h1>
            <p className="landing-lead">
              EduControl centraliza la operación escolar —matrícula, docencia, grupos, asignaturas,
              asistencias y actas de evaluación— sobre una arquitectura web segura con permisos
              definidos para cada perfil.
            </p>

            <div className="landing-cta-fila">
              <button className="btn-editorial-lg con-flecha" onClick={irALogin}>
                Iniciar sesión en el portal {ICONOS.flecha}
              </button>
              <a href="#modulos" className="link-editorial">
                Revisar estructura modular
              </a>
            </div>

            <div className="landing-metricas-pie">
              <div>
                <strong>06</strong>
                <span>Módulos integrados</span>
              </div>
              <div>
                <strong>03</strong>
                <span>Perfiles de autorización</span>
              </div>
              <div>
                <strong>Atlas</strong>
                <span>Base de datos en la nube</span>
              </div>
            </div>
          </div>

          <div className="especimen anim-entrada anim-d2" aria-hidden="true">
            <div className="especimen-cab">
              <span className="especimen-folio">ACTA · FOLIO EC-2026/ORD</span>
              <span className="especimen-estado">
                <span className="pulso" /> Sincronizado
              </span>
            </div>

            <div className="especimen-kpis">
              <div className="especimen-kpi">
                <span>Promedio general</span>
                <strong>9.14</strong>
                <small>Índice de aprobación 96.4%</small>
              </div>
              <div className="especimen-kpi">
                <span>Asistencia lectiva</span>
                <strong>94.2%</strong>
                <small>Sesiones ordinarias registradas</small>
              </div>
            </div>

            <div className="especimen-filas">
              <div className="especimen-fila">
                <span className="codigo-chip">MAT-101</span>
                <div>
                  <strong>Cálculo Diferencial</strong>
                  <small>Evaluación Parcial I · Acta cerrada</small>
                </div>
                <span className="insignia i-ok">9.5</span>
              </div>
              <div className="especimen-fila">
                <span className="codigo-chip">BDN-204</span>
                <div>
                  <strong>Bases de Datos en la Nube</strong>
                  <small>Pase de asistencia grupal · 28 alumnos</small>
                </div>
                <span className="insignia i-info">Presente</span>
              </div>
              <div className="especimen-fila">
                <span className="codigo-chip">ING-302</span>
                <div>
                  <strong>Ingeniería de Software</strong>
                  <small>Control por rol · Docente titular</small>
                </div>
                <span className="insignia i-ok">8.9</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-seccion" id="modulos">
        <div className="landing-contenedor">
          <div className="seccion-cab-editorial">
            <span className="indice-etiqueta">01 / Alcance Funcional</span>
            <div>
              <h2>Seis áreas operativas conectadas sobre un solo registro escolar.</h2>
              <p>
                Cada entidad valida integridad referencial en el servidor para mantener coherencia
                entre grupos, titulares, alumnos inscritos y evaluaciones.
              </p>
            </div>
          </div>

          <div className="matriz-modulos">
            {MODULOS.map((m) => (
              <article key={m.num} className="matriz-celda">
                <div className="matriz-top">
                  <span className="matriz-num">{m.num}</span>
                  {ICONOS[m.icono]}
                </div>
                <h3>{m.titulo}</h3>
                <p>{m.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-seccion" id="perfiles">
        <div className="landing-contenedor perfiles-split">
          <div className="perfiles-intro">
            <span className="indice-etiqueta">02 / Perfiles y Seguridad</span>
            <h2>Autorización estricta según la función académica.</h2>
            <p>
              Las sesiones se autentican mediante tokens firmados (JWT) y contraseñas cifradas con
              Bcrypt, garantizando que cada usuario opere únicamente dentro de su ámbito.
            </p>
          </div>

          <div className="perfiles-lista-editorial">
            {PERFILES.map((p) => (
              <article key={p.rol} className="perfil-fila-editorial">
                <div>
                  <span className="perfil-romano">{p.romano}</span>
                  <span className="perfil-nombre-rol">{p.rol}</span>
                </div>
                <div>
                  <h3>{p.titulo}</h3>
                  <ul>
                    {p.puntos.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
                <button className="sec chico con-flecha" onClick={irALogin}>
                  Acceder {ICONOS.flecha}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-seccion" id="acceso" style={{ borderBottom: 0 }}>
        <div className="landing-contenedor">
          <div className="cierre-editorial">
            <div>
              <span className="indice-etiqueta" style={{ marginBottom: "0.4rem" }}>
                03 / Acceso Institucional · React + Node.js + MongoDB Atlas
              </span>
              <h2>Ingresa al portal de EduControl</h2>
              <p>
                Inicia sesión con tus credenciales de Control Escolar, Docente o Estudiante para
                operar sobre la base de datos activa.
              </p>
            </div>
            <button className="btn-editorial-lg con-flecha" onClick={irALogin}>
              Ir a iniciar sesión {ICONOS.flecha}
            </button>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-contenedor landing-footer-inner">
          <div className="landing-marca">
            <EscudoEscolar size={20} />
            <span>EduControl — Administración y Control Escolar</span>
          </div>
          <span className="mono" style={{ fontSize: "0.74rem" }}>
            REACT · EXPRESS REST · MONGODB ATLAS
          </span>
        </div>
      </footer>
    </div>
  );
}
