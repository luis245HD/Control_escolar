import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { RECURSOS, ROLES_ETIQUETA, ESTADOS, ICONOS, puedeEscribir, etiqueta, iniciales } from "./config.js";

const vacio = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

const CLASE_ESTADO = {
  presente: "i-ok",
  justificado: "i-info",
  retardo: "i-aviso",
  ausente: "i-mal",
};

function claseCalificacion(n) {
  const v = Number(n);
  if (v >= 8) return "i-ok";
  if (v >= 6) return "i-info";
  return "i-mal";
}

function colorBarraNota(n) {
  const v = Number(n);
  if (v >= 8) return "#194a38";
  if (v >= 6) return "#141517";
  return "#991b1b";
}

const ADMITE_TARJETAS = ["materias", "grupos", "docentes", "alumnos"];

export default function Recurso({ recurso, user, accionInicial, limpiarAccion }) {
  const def = RECURSOS[recurso];
  const escribe = puedeEscribir(user.rol, recurso);
  const [items, setItems] = useState(null);
  const [listas, setListas] = useState({});
  const [form, setForm] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [errorModal, setErrorModal] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRefVal, setFiltroRefVal] = useState("");
  const [filtroOpcVal, setFiltroOpcVal] = useState("");
  const [modoVista, setModoVista] = useState(
    recurso === "materias" || recurso === "grupos" ? "tarjetas" : "tabla"
  );

  // Estado para Pase de Lista Grupal (exclusivo de Asistencias)
  const [modoPase, setModoPase] = useState(false);
  const [paseMateria, setPaseMateria] = useState("");
  const [paseFecha, setPaseFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [paseEstados, setPaseEstados] = useState({});
  const [guardandoPase, setGuardandoPase] = useState(false);

  const nuevo = useCallback(() => {
    setErrorModal("");
    const base = Object.fromEntries(def.campos.map((c) => [c.n, c.multiple ? [] : ""]));
    if (recurso === "asistencias") {
      base.fecha = new Date().toISOString().slice(0, 10);
      base.estado = "presente";
    }
    if (recurso === "usuarios") base.rol = "alumno";
    setForm(base);
  }, [def.campos, recurso]);

  const cargar = useCallback(async () => {
    setError("");
    setItems(null);
    try {
      const datos = await api(`/${recurso}`);
      const refs = [...new Set(def.campos.filter((c) => c.ref).map((c) => c.ref))];
      const res = {};
      await Promise.all(
        refs.map(async (r) => {
          try {
            res[r] = await api(`/${r}`);
          } catch {
            res[r] = [];
          }
        })
      );
      if (user.rol === "docente" && res.materias && escribe) {
        res.materias = res.materias.filter((m) => m.docente === user.docente);
      }
      setListas(res);
      setItems(datos);
    } catch (e) {
      setError(e.message);
      setItems([]);
    }
  }, [recurso, def.campos, user.rol, user.docente, escribe]);

  useEffect(() => {
    setForm(null);
    setAEliminar(null);
    setAviso("");
    setBusqueda("");
    setFiltroRefVal("");
    setFiltroOpcVal("");
    setModoPase(false);
    setModoVista(recurso === "materias" || recurso === "grupos" ? "tarjetas" : "tabla");
    cargar();
  }, [recurso, cargar]);

  useEffect(() => {
    if (!accionInicial || items === null) return;
    if (accionInicial === "nuevo" && escribe) nuevo();
    if (accionInicial === "pase" && escribe && recurso === "asistencias") {
      setModoPase(true);
    }
    limpiarAccion?.();
  }, [accionInicial, escribe, items, nuevo, recurso, limpiarAccion]);

  // Inicializa materia por defecto y estados cuando se abre el Pase de Lista Grupal
  useEffect(() => {
    if (!modoPase || recurso !== "asistencias") return;
    const mats = listas.materias || [];
    const matId = paseMateria || mats[0]?._id || "";
    if (matId !== paseMateria) {
      setPaseMateria(matId);
      return;
    }
    const alus = listas.alumnos || [];
    const mapa = {};
    for (const a of alus) {
      const existente = (items || []).find(
        (it) => it.alumno === a._id && it.materia === matId && String(it.fecha).slice(0, 10) === paseFecha
      );
      mapa[a._id] = existente ? existente.estado : "presente";
    }
    setPaseEstados(mapa);
  }, [modoPase, recurso, listas.materias, listas.alumnos, paseMateria, paseFecha, items]);

  const guardarPaseGrupal = async () => {
    if (!paseMateria || !paseFecha) return;
    setError("");
    setAviso("");
    setGuardandoPase(true);
    try {
      const alus = listas.alumnos || [];
      await Promise.all(
        alus.map((a) => {
          const estado = paseEstados[a._id] || "presente";
          const existente = (items || []).find(
            (it) => it.alumno === a._id && it.materia === paseMateria && String(it.fecha).slice(0, 10) === paseFecha
          );
          return existente
            ? api(`/asistencias/${existente._id}`, { method: "PUT", body: { estado } })
            : api("/asistencias", {
                method: "POST",
                body: { alumno: a._id, materia: paseMateria, fecha: paseFecha, estado },
              });
        })
      );
      setModoPase(false);
      setAviso(`Pase de lista guardado correctamente para ${alus.length} alumno(s).`);
      await cargar();
    } catch (err) {
      setError(err.message);
    }
    setGuardandoPase(false);
  };

  const nombreDe = (ref, id) => etiqueta((listas[ref] || []).find((x) => x._id === id)) || "—";

  const textoPlano = (c, v) => {
    if (vacio(v)) return "";
    if (c.ref) return c.multiple ? v.map((id) => nombreDe(c.ref, id)).join("; ") : nombreDe(c.ref, v);
    if (c.t === "date") return String(v).slice(0, 10);
    return String(v);
  };

  const celda = (c, it) => {
    const v = it[c.n];
    if (vacio(v)) return <span className="texto-suave">—</span>;

    if (c.n === "nombre" && (recurso === "alumnos" || recurso === "docentes")) {
      const avClase = recurso === "alumnos" ? "av-alumno" : "av-docente";
      return (
        <div className="celda-persona">
          <span className={`avatar avatar-sm ${avClase}`}>{iniciales(v)}</span>
          <strong>{v}</strong>
        </div>
      );
    }
    if (c.n === "correo" && recurso === "usuarios") {
      return (
        <div className="celda-persona">
          <span className={`avatar avatar-sm av-${it.rol}`}>{iniciales(v)}</span>
          <strong>{v}</strong>
        </div>
      );
    }
    if (c.n === "clave" || (c.n === "nombre" && recurso === "grupos")) {
      return <span className="codigo-chip">{v}</span>;
    }
    if (c.n === "horas") {
      return <span className="insignia i-info">{v} h/sem</span>;
    }
    if (c.n === "estado") {
      return <span className={`insignia ${CLASE_ESTADO[v] || "i-info"}`}>{v}</span>;
    }
    if (c.n === "calificacion") {
      const num = Number(v);
      return (
        <div className="nota-celda">
          <span className={`insignia ${claseCalificacion(num)}`}>{num.toFixed(1)}</span>
          <div className="nota-barra" aria-hidden="true">
            <span style={{ width: `${Math.min(100, num * 10)}%`, background: colorBarraNota(num) }} />
          </div>
        </div>
      );
    }
    if (c.n === "rol") {
      return <span className={`rol-chip rol-${v}`}>{ROLES_ETIQUETA[v] || v}</span>;
    }
    if (c.ref) {
      if (c.multiple) {
        return (
          <div className="lista-chips">
            {v.map((id) => (
              <span key={id} className="codigo-chip">{nombreDe(c.ref, id)}</span>
            ))}
          </div>
        );
      }
      const txt = nombreDe(c.ref, v);
      return c.n === "grupo" && txt !== "—" ? <span className="codigo-chip">{txt}</span> : txt;
    }
    if (c.t === "date") return String(v).slice(0, 10);
    return String(v);
  };

  const editar = (it) => {
    setErrorModal("");
    const f = { _id: it._id };
    for (const c of def.campos) {
      if (c.soloEscritura) continue;
      f[c.n] = c.t === "date" ? String(it[c.n] || "").slice(0, 10) : it[c.n] ?? (c.multiple ? [] : "");
    }
    setForm(f);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setErrorModal("");
    setAviso("");
    setGuardando(true);
    const body = {};
    for (const c of def.campos) {
      if (c.soloRol && form.rol !== c.soloRol) {
        if (form._id) body[c.n] = null;
        continue;
      }
      const v = form[c.n];
      if (vacio(v)) {
        if (form._id && c.opcional && !c.soloEscritura) body[c.n] = c.multiple ? [] : null;
        continue;
      }
      body[c.n] = c.t === "number" ? Number(v) : v;
    }
    try {
      await api(form._id ? `/${recurso}/${form._id}` : `/${recurso}`, {
        method: form._id ? "PUT" : "POST",
        body,
      });
      setForm(null);
      await cargar();
    } catch (err) {
      setErrorModal(err.message);
    }
    setGuardando(false);
  };

  const confirmarBorrado = async () => {
    if (!aEliminar) return;
    setError("");
    setAviso("");
    try {
      await api(`/${recurso}/${aEliminar._id}`, { method: "DELETE" });
      setAEliminar(null);
      await cargar();
    } catch (err) {
      setError(err.message);
      setAEliminar(null);
    }
  };

  const cols = def.campos.filter((c) => !c.soloEscritura);

  const filtrados = (items || []).filter((it) => {
    if (filtroRefVal && def.filtroRef) {
      if (it[def.filtroRef.campo] !== filtroRefVal) return false;
    }
    if (filtroOpcVal && def.filtroOpcion) {
      if (it[def.filtroOpcion.campo] !== filtroOpcVal) return false;
    }
    if (busqueda.trim()) {
      const q = busqueda.trim().toLowerCase();
      const coincide = cols.some((c) => textoPlano(c, it[c.n]).toLowerCase().includes(q));
      if (!coincide) return false;
    }
    return true;
  });

  const exportarCSV = () => {
    const cab = cols.map((c) => `"${c.l.replace(/"/g, '""')}"`).join(",");
    const filas = filtrados.map((it) =>
      cols.map((c) => `"${textoPlano(c, it[c.n]).replace(/"/g, '""')}"`).join(",")
    );
    const csv = "\uFEFF" + [cab, ...filas].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `educontrol_${recurso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Cinta de métricas contextuales por módulo
  const metricasModulo = () => {
    if (!items) return [];
    if (recurso === "alumnos") {
      const conGrupo = items.filter((x) => x.grupo).length;
      const carreras = new Set(items.map((x) => x.carrera).filter(Boolean)).size;
      return [
        { l: "Total en Padrón", v: items.length },
        { l: "Con Grupo Asignado", v: `${conGrupo} de ${items.length}` },
        { l: "Programas Activos", v: carreras },
      ];
    }
    if (recurso === "docentes") {
      const conEsp = items.filter((x) => x.especialidad).length;
      return [
        { l: "Plantilla Docente", v: items.length },
        { l: "Con Academia / Especialidad", v: conEsp },
      ];
    }
    if (recurso === "materias") {
      const horas = items.reduce((s, x) => s + Number(x.horas || 0), 0);
      const conTitular = items.filter((x) => x.docente).length;
      return [
        { l: "Asignaturas", v: items.length },
        { l: "Carga Horaria Total", v: `${horas} h/sem` },
        { l: "Con Docente Titular", v: `${conTitular} de ${items.length}` },
      ];
    }
    if (recurso === "grupos") {
      const conTutor = items.filter((x) => x.tutor).length;
      return [
        { l: "Grupos Escolares", v: items.length },
        { l: "Con Tutor Asignado", v: `${conTutor} de ${items.length}` },
      ];
    }
    if (recurso === "calificaciones") {
      const prom = filtrados.length
        ? (filtrados.reduce((s, x) => s + Number(x.calificacion || 0), 0) / filtrados.length).toFixed(1)
        : "—";
      const aprob = filtrados.filter((x) => Number(x.calificacion) >= 6).length;
      const pct = filtrados.length ? `${Math.round((aprob / filtrados.length) * 100)}%` : "—";
      return [
        { l: "Evaluaciones en Vista", v: filtrados.length },
        { l: "Promedio Calculado", v: prom },
        { l: "Índice de Aprobación", v: pct },
      ];
    }
    if (recurso === "asistencias") {
      const pres = filtrados.filter((x) => x.estado !== "ausente").length;
      const pct = filtrados.length ? `${Math.round((pres / filtrados.length) * 100)}%` : "—";
      const faltas = filtrados.filter((x) => x.estado === "ausente").length;
      return [
        { l: "Registros en Vista", v: filtrados.length },
        { l: "Asistencia Efectiva", v: pct },
        { l: "Inasistencias", v: faltas },
      ];
    }
    if (recurso === "usuarios") {
      return [
        { l: "Cuentas Activas", v: items.length },
        { l: "Personal (Admin/Docente)", v: items.filter((x) => x.rol !== "alumno").length },
        { l: "Estudiantes con Acceso", v: items.filter((x) => x.rol === "alumno").length },
      ];
    }
    return [];
  };

  const campoInput = (c) => {
    const v = form[c.n] ?? "";
    const set = (val) => setForm({ ...form, [c.n]: val });
    const req = (!c.opcional || (c.soloRol && form.rol === c.soloRol)) && !(c.soloEscritura && form._id);

    if (c.ref) {
      const lista = listas[c.ref] || [];
      return c.multiple ? (
        <select
          multiple
          value={v}
          onChange={(e) => set([...e.target.selectedOptions].map((o) => o.value))}
        >
          {lista.map((o) => (
            <option key={o._id} value={o._id}>{etiqueta(o)}</option>
          ))}
        </select>
      ) : (
        <select value={v} required={req} onChange={(e) => set(e.target.value)}>
          <option value="">{req ? "Selecciona…" : "— Sin asignar —"}</option>
          {lista.map((o) => (
            <option key={o._id} value={o._id}>{etiqueta(o)}</option>
          ))}
        </select>
      );
    }
    if (c.opciones) {
      return (
        <select value={v} required={req} onChange={(e) => set(e.target.value)}>
          <option value="">Selecciona…</option>
          {c.opciones.map((o) => (
            <option key={o} value={o}>{ROLES_ETIQUETA[o] ? `${ROLES_ETIQUETA[o]} (${o})` : o}</option>
          ))}
        </select>
      );
    }
    return (
      <input
        type={c.t || "text"}
        value={v}
        required={req}
        min={c.min}
        max={c.max}
        step={c.step}
        minLength={c.t === "password" ? 8 : undefined}
        placeholder={c.soloEscritura && form._id ? "(dejar vacío para no cambiar)" : c.placeholder || ""}
        autoComplete={c.t === "password" ? "new-password" : undefined}
        onChange={(e) => set(e.target.value)}
      />
    );
  };

  const renderTarjetas = () => (
    <div className="grid-tarjetas-recurso anim-entrada anim-d1">
      {filtrados.map((it) => {
        return (
          <article key={it._id} className="card-academica">
            <div className="card-cuerpo">
              {recurso === "materias" && (
                <>
                  <div className="card-top">
                    <span className="codigo-chip">{it.clave}</span>
                    <span className="insignia i-info">{it.horas} h/sem</span>
                  </div>
                  <h4>{it.nombre}</h4>
                  <div className="card-meta">
                    <span>Docente titular: <strong>{it.docente ? nombreDe("docentes", it.docente) : "Sin asignar"}</strong></span>
                  </div>
                </>
              )}

              {recurso === "grupos" && (
                <>
                  <div className="card-top">
                    <span className="codigo-chip">{it.nombre}</span>
                    <span className="ciclo-pill">Ciclo {it.ciclo}</span>
                  </div>
                  <h4>Grupo {it.nombre}</h4>
                  <div className="card-meta">
                    <span>Tutor académico: <strong>{it.tutor ? nombreDe("docentes", it.tutor) : "Sin tutor"}</strong></span>
                    <div className="lista-chips" style={{ marginTop: "0.25rem" }}>
                      {(it.materias || []).length === 0 ? (
                        <span className="texto-suave">Sin carga de materias</span>
                      ) : (
                        it.materias.map((mId) => (
                          <span key={mId} className="codigo-chip">{nombreDe("materias", mId)}</span>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}

              {(recurso === "alumnos" || recurso === "docentes") && (
                <>
                  <div className="celda-persona">
                    <span className={`avatar ${recurso === "alumnos" ? "av-alumno" : "av-docente"}`}>
                      {iniciales(it.nombre)}
                    </span>
                    <div>
                      <h4>{it.nombre}</h4>
                      <span className="bloque-correo">{it.correo}</span>
                    </div>
                  </div>
                  <div className="card-meta">
                    {recurso === "alumnos" ? (
                      <>
                        <span>Programa: <strong>{it.carrera}</strong></span>
                        <span>Grupo: {it.grupo ? <span className="codigo-chip">{nombreDe("grupos", it.grupo)}</span> : "Sin grupo"}</span>
                      </>
                    ) : (
                      <span>Academia: <strong>{it.especialidad || "General"}</strong></span>
                    )}
                  </div>
                </>
              )}
            </div>

            {escribe && (
              <div className="card-pie">
                <button className="sec chico" onClick={() => editar(it)}>
                  {ICONOS.editar} Editar
                </button>
                <button className="peligro chico" onClick={() => setAEliminar(it)}>
                  {ICONOS.borrar} Eliminar
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );

  const campoFiltroRef = def.filtroRef ? def.campos.find((c) => c.n === def.filtroRef.campo) : null;
  const opcionesFiltroRef = campoFiltroRef ? listas[campoFiltroRef.ref] || [] : [];
  const metricas = metricasModulo();
  const puedeTarjetas = ADMITE_TARJETAS.includes(recurso);

  return (
    <section className="anim-entrada">
      <div className="modulo-cabecera">
        <div>
          <h2>{def.titulo}</h2>
          <p>{def.subtitulo}</p>
        </div>
        <div className="modulo-acciones">
          {items && items.length > 0 && (
            <>
              <button className="sec chico" onClick={exportarCSV} title="Descargar vista actual en CSV">
                {ICONOS.descargar} Exportar CSV
              </button>
              <button className="sec chico" onClick={() => window.print()} title="Imprimir reporte o acta">
                {ICONOS.imprimir} Imprimir
              </button>
            </>
          )}
          {escribe && recurso === "asistencias" && (
            <button className="sec" onClick={() => setModoPase((v) => !v)}>
              {ICONOS.lista} {modoPase ? "Cerrar pase grupal" : "Pase de lista grupal"}
            </button>
          )}
          {escribe && (
            <button onClick={nuevo}>
              {ICONOS.mas} Registrar {def.singular.toLowerCase()}
            </button>
          )}
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {aviso && <p className="exito" role="status">{aviso}</p>}

      {metricas.length > 0 && (
        <div className="cinta-metricas">
          {metricas.map((m) => (
            <div key={m.l} className="cinta-item">
              <span>{m.l}</span>
              <strong>{m.v}</strong>
            </div>
          ))}
        </div>
      )}

      {modoPase && escribe && recurso === "asistencias" && (
        <div className="pase-lista-panel">
          <div className="panel-cab">
            <div>
              <h3>Pase de Lista Grupal Rápido</h3>
              <small>Marca el estatus de cada estudiante con un clic y guarda toda la sesión</small>
            </div>
          </div>

          <div className="pase-controles">
            <label style={{ minWidth: 240 }}>
              Asignatura
              <select value={paseMateria} onChange={(e) => setPaseMateria(e.target.value)}>
                {(listas.materias || []).map((m) => (
                  <option key={m._id} value={m._id}>{etiqueta(m)}</option>
                ))}
              </select>
            </label>
            <label>
              Fecha de clase
              <input type="date" value={paseFecha} onChange={(e) => setPaseFecha(e.target.value)} />
            </label>
            <button
              type="button"
              disabled={guardandoPase || !paseMateria || !(listas.alumnos || []).length}
              onClick={guardarPaseGrupal}
            >
              {guardandoPase ? "Guardando sesión…" : "Guardar pase de lista"}
            </button>
          </div>

          {(listas.alumnos || []).length === 0 ? (
            <p className="texto-suave">No hay alumnos registrados para pasar lista.</p>
          ) : (
            <div>
              {(listas.alumnos || []).map((a) => {
                const sel = paseEstados[a._id] || "presente";
                return (
                  <div key={a._id} className="pase-fila">
                    <div className="celda-persona">
                      <span className="avatar avatar-sm av-alumno">{iniciales(a.nombre)}</span>
                      <div>
                        <strong>{a.nombre}</strong>
                        <span className="bloque-correo">{a.carrera}</span>
                      </div>
                    </div>
                    <div className="pase-opciones">
                      {ESTADOS.map((est) => (
                        <button
                          key={est}
                          type="button"
                          className={`pill-estado ${sel === est ? `sel-${est}` : ""}`}
                          onClick={() => setPaseEstados({ ...paseEstados, [a._id]: est })}
                        >
                          {est}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {items && items.length > 0 && (
        <div className="barra-filtros">
          <div className="filtros-izq">
            <div className="buscador-caja">
              {ICONOS.buscar}
              <input
                type="search"
                placeholder={`Buscar en ${def.titulo.toLowerCase()}…`}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
            {def.filtroRef && opcionesFiltroRef.length > 0 && (
              <select value={filtroRefVal} onChange={(e) => setFiltroRefVal(e.target.value)}>
                <option value="">{def.filtroRef.etiqueta}</option>
                {opcionesFiltroRef.map((o) => (
                  <option key={o._id} value={o._id}>{etiqueta(o)}</option>
                ))}
              </select>
            )}
            {def.filtroOpcion && (
              <select value={filtroOpcVal} onChange={(e) => setFiltroOpcVal(e.target.value)}>
                <option value="">{def.filtroOpcion.etiqueta}</option>
                {def.filtroOpcion.opciones.map((o) => (
                  <option key={o} value={o}>{ROLES_ETIQUETA[o] || o}</option>
                ))}
              </select>
            )}
          </div>

          <div className="filtros-der">
            <span className="conteo-pill">
              {filtrados.length} de {items.length} registro(s)
            </span>
            {puedeTarjetas && (
              <div className="switch-vista" role="group" aria-label="Modo de visualización">
                <button
                  type="button"
                  className={modoVista === "tarjetas" ? "activo" : ""}
                  onClick={() => setModoVista("tarjetas")}
                >
                  {ICONOS.tarjetas} Tarjetas
                </button>
                <button
                  type="button"
                  className={modoVista === "tabla" ? "activo" : ""}
                  onClick={() => setModoVista("tabla")}
                >
                  {ICONOS.tabla} Tabla
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {items === null ? (
        <p className="cargando-bloque">Consultando registros académicos…</p>
      ) : items.length === 0 ? (
        <div className="vacio-estado">
          <strong>No hay registros en {def.titulo.toLowerCase()}</strong>
          <span>
            {escribe
              ? `Usa el botón "Registrar ${def.singular.toLowerCase()}" para capturar el primer registro.`
              : "Todavía no hay información registrada para tu perfil."}
          </span>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="vacio-estado">
          <strong>Sin coincidencias con los filtros actuales</strong>
          <span>Limpia la búsqueda o cambia el filtro seleccionado para ver todos los registros.</span>
        </div>
      ) : puedeTarjetas && modoVista === "tarjetas" ? (
        renderTarjetas()
      ) : (
        <div className="tabla-wrap">
          <table>
            <thead>
              <tr>
                {cols.map((c) => <th key={c.n}>{c.l}</th>)}
                {escribe && <th className="col-acciones" style={{ textAlign: "right" }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((it) => (
                <tr key={it._id}>
                  {cols.map((c) => <td key={c.n}>{celda(c, it)}</td>)}
                  {escribe && (
                    <td className="acciones">
                      <button className="sec chico" onClick={() => editar(it)}>
                        {ICONOS.editar} Editar
                      </button>
                      <button className="peligro chico" onClick={() => setAEliminar(it)}>
                        {ICONOS.borrar} Eliminar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <div className="fondo-modal" onClick={(e) => e.target === e.currentTarget && setForm(null)}>
          <form className="modal" onSubmit={guardar}>
            <div className="modal-cab">
              <h3>{form._id ? `Editar ${def.singular.toLowerCase()}` : `Registrar ${def.singular.toLowerCase()}`}</h3>
              <button type="button" className="sec chico" onClick={() => setForm(null)}>Cerrar</button>
            </div>

            {errorModal && <p className="error" role="alert">{errorModal}</p>}

            <div className="campos">
              {def.campos
                .filter((c) => !c.soloRol || form.rol === c.soloRol)
                .map((c) => (
                  <label key={c.n} className={c.ancho || c.multiple ? "ancho" : ""}>
                    <span>{c.l}{c.ayuda ? <small className="texto-suave"> ({c.ayuda})</small> : ""}</span>
                    {campoInput(c)}
                  </label>
                ))}
            </div>

            <div className="modal-pie">
              <button type="button" className="sec" onClick={() => setForm(null)}>Cancelar</button>
              <button type="submit" disabled={guardando}>
                {guardando ? "Guardando…" : form._id ? "Guardar cambios" : "Guardar registro"}
              </button>
            </div>
          </form>
        </div>
      )}

      {aEliminar && (
        <div className="fondo-modal" onClick={(e) => e.target === e.currentTarget && setAEliminar(null)}>
          <div className="modal modal-chico" role="dialog" aria-modal="true">
            <div className="modal-cab">
              <h3>Confirmar baja de registro</h3>
            </div>
            <p style={{ margin: "0 0 0.5rem" }}>
              ¿Deseas eliminar <strong>{etiqueta(aEliminar)}</strong> de {def.titulo.toLowerCase()}?
            </p>
            <p className="texto-suave" style={{ margin: 0 }}>
              Esta acción también actualizará o dará de baja los registros académicos vinculados.
            </p>
            <div className="modal-pie">
              <button type="button" className="sec" onClick={() => setAEliminar(null)}>Cancelar</button>
              <button type="button" className="peligro-solido" onClick={confirmarBorrado}>Sí, eliminar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
