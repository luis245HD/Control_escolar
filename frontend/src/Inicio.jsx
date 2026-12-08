import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import { MENU, ICONOS, ROLES_ETIQUETA, AnilloProgreso, iniciales } from "./config.js";

function claseNota(n) {
  if (n >= 8) return "i-ok";
  if (n >= 6) return "i-info";
  return "i-mal";
}

export default function Inicio({ user, ir }) {
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    (async () => {
      const rutas = new Set([...MENU[user.rol], "grupos"]);
      const r = {};
      await Promise.all(
        [...rutas].map(async (m) => {
          try {
            r[m] = await api(`/${m}`);
          } catch {
            r[m] = [];
          }
        })
      );
      setDatos(r);
    })();
  }, [user.rol]);

  if (!datos) return <p className="cargando-bloque">Cargando indicadores académicos…</p>;

  const alumnos = datos.alumnos || [];
  const docentes = datos.docentes || [];
  const grupos = datos.grupos || [];
  const materias = datos.materias || [];
  const cal = datos.calificaciones || [];
  const asis = datos.asistencias || [];

  const promedioNum = cal.length
    ? cal.reduce((s, c) => s + Number(c.calificacion || 0), 0) / cal.length
    : null;
  const promedio = promedioNum !== null ? promedioNum.toFixed(1) : null;
  const aprobadas = cal.filter((c) => Number(c.calificacion) >= 6).length;
  const tasaAprobacion = cal.length ? Math.round((aprobadas / cal.length) * 100) : 0;

  const conteoAsis = {
    presente: asis.filter((a) => a.estado === "presente").length,
    retardo: asis.filter((a) => a.estado === "retardo").length,
    justificado: asis.filter((a) => a.estado === "justificado").length,
    ausente: asis.filter((a) => a.estado === "ausente").length,
  };
  const efectivas = conteoAsis.presente + conteoAsis.justificado + conteoAsis.retardo;
  const porcentajeAsis = asis.length ? Math.round((efectivas / asis.length) * 100) : null;

  const porCarreraMap = {};
  for (const a of alumnos) {
    const k = a.carrera || "Sin especificar";
    porCarreraMap[k] = (porCarreraMap[k] || 0) + 1;
  }
  const porCarrera = Object.entries(porCarreraMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxCarrera = porCarrera[0]?.[1] || 1;
  const conGrupo = alumnos.filter((a) => a.grupo).length;
  const horasTotales = materias.reduce((s, m) => s + Number(m.horas || 0), 0);

  const nombreMateria = (id) => materias.find((m) => m._id === id)?.nombre || "Asignatura";
  const claveMateria = (id) => materias.find((m) => m._id === id)?.clave || "";
  const nombreGrupo = (id) => {
    const g = grupos.find((x) => x._id === id);
    return g ? `${g.nombre} (${g.ciclo})` : "Sin grupo asignado";
  };

  // ====== VISTA ESTUDIANTE ======
  if (user.rol === "alumno") {
    const ficha = alumnos[0];
    return (
      <div className="tablero anim-entrada">
        <div className="cabecera-editorial">
          <div>
            <span className="cabecera-kicker">Portal del Estudiante · Kárdex</span>
            <h1>Expediente de {ficha?.nombre?.split(" ")[0] || "Estudiante"}</h1>
            <p>Situación académica, boleta por parcial y registro acumulado de asistencia.</p>
          </div>
          <div className="cabecera-acciones">
            <button className="sec" onClick={() => window.print()}>
              {ICONOS.imprimir} Imprimir kárdex
            </button>
            <button className="con-flecha" onClick={() => ir("calificaciones")}>
              Ver boleta completa {ICONOS.flecha}
            </button>
          </div>
        </div>

        <div className="credencial-escolar anim-entrada anim-d1">
          <div className="ficha-identidad">
            <div className="avatar avatar-xl av-alumno">
              {iniciales(ficha?.nombre || user.correo)}
            </div>
            <div>
              <span className="rol-chip rol-alumno">{ROLES_ETIQUETA.alumno}</span>
              <h2>{ficha?.nombre || user.correo}</h2>
              <p>{ficha?.carrera || "Programa académico"} · <strong>Grupo: {nombreGrupo(ficha?.grupo)}</strong></p>
              <small>{ficha?.correo || user.correo}</small>
            </div>
          </div>

          <div className="anillos-doble" style={{ minWidth: 310 }}>
            <div className="anillo-card">
              <AnilloProgreso
                porcentaje={promedioNum !== null ? promedioNum * 10 : 0}
                valorTexto={promedio ?? "—"}
                subtitulo="Promedio"
                color="#141517"
                size={84}
              />
              <div className="anillo-meta">
                <h4>Aprovechamiento</h4>
                <p>{cal.length ? `${aprobadas} de ${cal.length} aprobadas` : "Sin evaluaciones aún"}</p>
              </div>
            </div>
            <div className="anillo-card">
              <AnilloProgreso
                porcentaje={porcentajeAsis ?? 0}
                valorTexto={porcentajeAsis === null ? "—" : `${porcentajeAsis}%`}
                subtitulo="Asistencia"
                color="#194a38"
                size={84}
              />
              <div className="anillo-meta">
                <h4>Asistencia</h4>
                <p>{asis.length ? `${asis.length} pases registrados` : "Sin pases registrados"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-dos anim-entrada anim-d2">
          <section className="panel">
            <div className="panel-cab">
              <div>
                <h3>Boleta de Calificaciones</h3>
                <small>Últimas evaluaciones asentadas en acta</small>
              </div>
              <button className="sec chico" onClick={() => ir("calificaciones")}>Ver todas</button>
            </div>
            {cal.length === 0 ? (
              <div className="vacio-estado">
                <strong>Sin calificaciones registradas</strong>
                <span>Tus evaluaciones aparecerán aquí en cuanto tus docentes las capturen.</span>
              </div>
            ) : (
              <table className="tabla-compacta">
                <thead>
                  <tr><th>Asignatura</th><th>Periodo</th><th>Calificación</th></tr>
                </thead>
                <tbody>
                  {cal.slice(0, 6).map((c) => (
                    <tr key={c._id}>
                      <td>
                        <strong>{nombreMateria(c.materia)}</strong>
                        {claveMateria(c.materia) && <span className="codigo-chip ml">{claveMateria(c.materia)}</span>}
                      </td>
                      <td>{c.periodo}</td>
                      <td><span className={`insignia ${claseNota(c.calificacion)}`}>{Number(c.calificacion).toFixed(1)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="panel">
            <div className="panel-cab">
              <div>
                <h3>Desglose de Asistencia</h3>
                <small>Sesiones acumuladas en el ciclo lectivo</small>
              </div>
              <button className="sec chico" onClick={() => ir("asistencias")}>Historial</button>
            </div>
            <div className="barras-lista">
              {[
                { l: "Asistencias puntuales", v: conteoAsis.presente, cls: "bosque" },
                { l: "Retardos registrados", v: conteoAsis.retardo, cls: "grafito" },
                { l: "Inasistencias justificadas", v: conteoAsis.justificado, cls: "" },
                { l: "Faltas sin justificar", v: conteoAsis.ausente, cls: "alerta" },
              ].map((b) => (
                <div key={b.l} className="barra-item">
                  <div className="barra-item-cab">
                    <span>{b.l}</span>
                    <span>{b.v} sesión(es)</span>
                  </div>
                  <div className="barra-pista">
                    <div
                      className={`barra-relleno ${b.cls}`}
                      style={{ width: `${asis.length ? Math.round((b.v / asis.length) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ====== VISTA DOCENTE ======
  if (user.rol === "docente") {
    const misMaterias = materias.filter((m) => m.docente === user.docente);
    const misHoras = misMaterias.reduce((s, m) => s + Number(m.horas || 0), 0);
    return (
      <div className="tablero anim-entrada">
        <div className="cabecera-editorial">
          <div>
            <span className="cabecera-kicker">Portal Docente · Operación de Aula</span>
            <h1>Carga Académica y Evaluación</h1>
            <p>Pase de lista grupal, consulta de padrón estudiantil y captura de actas parciales.</p>
          </div>
          <div className="cabecera-acciones">
            <button className="sec" onClick={() => ir("asistencias", "pase")}>
              {ICONOS.lista} Pase de lista grupal
            </button>
            <button onClick={() => ir("calificaciones", "nuevo")}>
              {ICONOS.mas} Capturar calificación
            </button>
          </div>
        </div>

        <div className="banda-kpis anim-entrada anim-d1">
          <button className="celda-kpi" onClick={() => ir("materias")}>
            <div className="kpi-fila-sup">
              <span className="kpi-etq-sup">Asignaturas titulares</span>
              {ICONOS.materias}
            </div>
            <div>
              <span className="kpi-num">{misMaterias.length}</span>
              <span className="kpi-nota">{misHoras} h/semana</span>
            </div>
          </button>

          <button className="celda-kpi" onClick={() => ir("alumnos")}>
            <div className="kpi-fila-sup">
              <span className="kpi-etq-sup">Alumnos en padrón</span>
              {ICONOS.alumnos}
            </div>
            <div>
              <span className="kpi-num">{alumnos.length}</span>
              <span className="kpi-nota">{grupos.length} grupo(s) activos</span>
            </div>
          </button>

          <button className="celda-kpi" onClick={() => ir("calificaciones")}>
            <div className="kpi-fila-sup">
              <span className="kpi-etq-sup">Promedio en actas</span>
              {ICONOS.calificaciones}
            </div>
            <div>
              <span className="kpi-num">{promedio ?? "—"}</span>
              <span className="kpi-nota">{cal.length} evaluaciones</span>
            </div>
          </button>

          <button className="celda-kpi" onClick={() => ir("asistencias")}>
            <div className="kpi-fila-sup">
              <span className="kpi-etq-sup">Asistencia efectiva</span>
              {ICONOS.asistencias}
            </div>
            <div>
              <span className="kpi-num">{porcentajeAsis === null ? "—" : `${porcentajeAsis}%`}</span>
              <span className="kpi-nota">{asis.length} registros</span>
            </div>
          </button>
        </div>

        <section className="panel anim-entrada anim-d2">
          <div className="panel-cab">
            <div>
              <h3>Mis Asignaturas en Curso</h3>
              <small>Selecciona una acción directa para registrar asistencia o asentar calificaciones</small>
            </div>
            <span className="ciclo-pill">{misMaterias.length} ACTIVA(S)</span>
          </div>
          {misMaterias.length === 0 ? (
            <div className="vacio-estado">
              <strong>Sin carga académica asignada</strong>
              <span>Solicita a Control Escolar la asignación de tus materias titulares.</span>
            </div>
          ) : (
            <div className="grid-tarjetas-recurso">
              {misMaterias.map((m) => (
                <div key={m._id} className="card-academica">
                  <div className="card-cuerpo">
                    <div className="card-top">
                      <span className="codigo-chip">{m.clave}</span>
                      <span className="ciclo-pill">{m.horas} H/SEM</span>
                    </div>
                    <h4>{m.nombre}</h4>
                    <div className="card-meta">
                      <span>Titular asignado · Ciclo 2026–2027</span>
                    </div>
                  </div>
                  <div className="card-pie">
                    <button className="sec chico" onClick={() => ir("asistencias", "pase")}>
                      {ICONOS.lista} Pasar lista
                    </button>
                    <button className="chico" onClick={() => ir("calificaciones", "nuevo")}>
                      {ICONOS.mas} Evaluar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ====== VISTA DIRECCIÓN / CONTROL ESCOLAR (ADMIN) ======
  return (
    <div className="tablero anim-entrada">
      <div className="cabecera-editorial">
        <div>
          <span className="cabecera-kicker">Dirección Académica · Ciclo Lectivo 2026–2027</span>
          <h1>Resumen de Control Escolar</h1>
          <p>Estado actual de matrícula, cuerpo docente, oferta curricular y seguimiento de evaluaciones.</p>
        </div>
        <div className="cabecera-acciones">
          <button className="sec" onClick={() => ir("grupos", "nuevo")}>
            {ICONOS.grupos} Nuevo grupo
          </button>
          <button onClick={() => ir("alumnos", "nuevo")}>
            {ICONOS.mas} Inscribir alumno
          </button>
        </div>
      </div>

      <div className="banda-kpis anim-entrada anim-d1">
        <button className="celda-kpi" onClick={() => ir("alumnos")}>
          <div className="kpi-fila-sup">
            <span className="kpi-etq-sup">Matrícula estudiantil</span>
            {ICONOS.alumnos}
          </div>
          <div>
            <span className="kpi-num">{alumnos.length}</span>
            <span className="kpi-nota">{conGrupo}/{alumnos.length} ADSCRITOS A GRUPO</span>
          </div>
        </button>

        <button className="celda-kpi" onClick={() => ir("docentes")}>
          <div className="kpi-fila-sup">
            <span className="kpi-etq-sup">Plantilla docente</span>
            {ICONOS.docentes}
          </div>
          <div>
            <span className="kpi-num">{docentes.length}</span>
            <span className="kpi-nota">CUERPO ACADÉMICO ACTIVO</span>
          </div>
        </button>

        <button className="celda-kpi" onClick={() => ir("grupos")}>
          <div className="kpi-fila-sup">
            <span className="kpi-etq-sup">Grupos escolares</span>
            {ICONOS.grupos}
          </div>
          <div>
            <span className="kpi-num">{grupos.length}</span>
            <span className="kpi-nota">CON TUTORÍA Y CARGA</span>
          </div>
        </button>

        <button className="celda-kpi" onClick={() => ir("materias")}>
          <div className="kpi-fila-sup">
            <span className="kpi-etq-sup">Plan de asignaturas</span>
            {ICONOS.materias}
          </div>
          <div>
            <span className="kpi-num">{materias.length}</span>
            <span className="kpi-nota">{horasTotales} HORAS SEMANALES</span>
          </div>
        </button>
      </div>

      <div className="grid-tablero anim-entrada anim-d2">
        <section className="panel">
          <div className="panel-cab">
            <div>
              <h3>Aprovechamiento y Asistencia</h3>
              <small>Indicadores consolidados sobre actas y pases de lista</small>
            </div>
            <span className="ciclo-pill">TIEMPO REAL</span>
          </div>

          <div className="anillos-doble">
            <div className="anillo-card">
              <AnilloProgreso
                porcentaje={promedioNum !== null ? promedioNum * 10 : 0}
                valorTexto={promedio ?? "—"}
                subtitulo={cal.length ? "Escala 10" : "Sin actas"}
                color="#141517"
                size={92}
              />
              <div className="anillo-meta">
                <h4>Promedio Institucional</h4>
                <p>
                  {cal.length
                    ? `${tasaAprobacion}% de aprobación en ${cal.length} evaluaciones.`
                    : "Pendiente de captura de actas de calificación."}
                </p>
              </div>
            </div>

            <div className="anillo-card">
              <AnilloProgreso
                porcentaje={porcentajeAsis ?? 0}
                valorTexto={porcentajeAsis === null ? "—" : `${porcentajeAsis}%`}
                subtitulo={asis.length ? "Efectiva" : "Sin pases"}
                color="#194a38"
                size={92}
              />
              <div className="anillo-meta">
                <h4>Asistencia Global</h4>
                <p>
                  {asis.length
                    ? `${conteoAsis.presente} presentes, ${conteoAsis.retardo} retardos, ${conteoAsis.ausente} faltas.`
                    : "Pendiente de registro de sesiones en aula."}
                </p>
              </div>
            </div>
          </div>

          <div className="bento-atajos">
            <button className="atajo-tile" onClick={() => ir("asistencias", "pase")}>
              <span>Pase de lista grupal</span>
              {ICONOS.flecha}
            </button>
            <button className="atajo-tile" onClick={() => ir("calificaciones", "nuevo")}>
              <span>Capturar acta de calificación</span>
              {ICONOS.flecha}
            </button>
            <button className="atajo-tile" onClick={() => ir("materias", "nuevo")}>
              <span>Registrar asignatura</span>
              {ICONOS.flecha}
            </button>
            <button className="atajo-tile" onClick={() => ir("usuarios", "nuevo")}>
              <span>Emitir cuenta de acceso</span>
              {ICONOS.flecha}
            </button>
          </div>
        </section>

        <section className="panel">
          <div className="panel-cab">
            <div>
              <h3>Distribución por Programa</h3>
              <small>Inscritos por carrera en el padrón actual ({alumnos.length})</small>
            </div>
            <button className="sec chico" onClick={() => ir("alumnos")}>Ver padrón</button>
          </div>

          {porCarrera.length === 0 ? (
            <div className="vacio-estado">
              <strong>Sin matrícula registrada</strong>
              <span>Inscribe alumnos para visualizar la proporción por carrera.</span>
            </div>
          ) : (
            <div className="barras-lista">
              {porCarrera.map(([carrera, total], i) => {
                const pct = Math.round((total / alumnos.length) * 100);
                const tono = i === 0 ? "" : i === 1 ? "bosque" : "grafito";
                return (
                  <div key={carrera} className="barra-item">
                    <div className="barra-item-cab">
                      <span>{carrera}</span>
                      <span>{total} · {pct}%</span>
                    </div>
                    <div className="barra-pista">
                      <div
                        className={`barra-relleno ${tono}`}
                        style={{ width: `${Math.max(8, Math.round((total / maxCarrera) * 100))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="panel anim-entrada anim-d3">
        <div className="panel-cab">
          <div>
            <h3>Padrón Estudiantil Reciente</h3>
            <small>Últimos expedientes registrados en la institución</small>
          </div>
          <button className="sec chico con-flecha" onClick={() => ir("alumnos")}>
            Gestionar padrón ({alumnos.length}) {ICONOS.flecha}
          </button>
        </div>
        {alumnos.length === 0 ? (
          <div className="vacio-estado">
            <strong>No hay alumnos inscritos</strong>
            <span>Utiliza "+ Inscribir alumno" para abrir el primer expediente.</span>
          </div>
        ) : (
          <div className="tabla-wrap" style={{ border: 0, boxShadow: "none" }}>
            <table className="tabla-compacta">
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th>Correo institucional</th>
                  <th>Programa educativo</th>
                  <th>Grupo</th>
                </tr>
              </thead>
              <tbody>
                {alumnos.slice(0, 6).map((a) => {
                  const gr = grupos.find((g) => g._id === a.grupo);
                  return (
                    <tr key={a._id}>
                      <td>
                        <div className="celda-persona">
                          <span className="avatar avatar-sm av-alumno">{iniciales(a.nombre)}</span>
                          <strong>{a.nombre}</strong>
                        </div>
                      </td>
                      <td className="texto-suave">{a.correo}</td>
                      <td>{a.carrera}</td>
                      <td>
                        {gr ? (
                          <span className="codigo-chip">{gr.nombre}</span>
                        ) : (
                          <span className="texto-suave">Sin asignar</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
