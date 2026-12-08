import React, { useEffect, useState } from "react";
import { api, getToken, setToken, setOnUnauthorized } from "./api.js";
import { MENU, RECURSOS, SECCIONES_MENU, ICONOS, ROLES_ETIQUETA, EscudoEscolar, iniciales } from "./config.js";
import Recurso from "./Recurso.jsx";
import Inicio from "./Inicio.jsx";
import Bienvenida from "./Bienvenida.jsx";

function Login({ onLogin, onVolver }) {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      const r = await api("/auth/login", { method: "POST", body: { correo, password } });
      setToken(r.token);
      onLogin(r.usuario);
    } catch (err) {
      setError(err.message);
    }
    setEnviando(false);
  };

  return (
    <div className="pantalla-login-editorial">
      <header className="login-topbar">
        <div className="landing-marca">
          <EscudoEscolar size={24} />
          <strong>EduControl</strong>
          <span className="marca-divisor">/</span>
          <span className="marca-sub">Acceso Institucional</span>
        </div>
        {onVolver && (
          <button type="button" className="btn-volver-inicio" onClick={onVolver}>
            ← Volver a la presentación
          </button>
        )}
      </header>

      <div className="login-centro">
        <form className="login-card anim-entrada" onSubmit={enviar}>
          <div className="login-encabezado">
            <span className="ciclo-pill">CICLO 2026–2027</span>
            <h1>Iniciar sesión</h1>
            <p>Ingresa con tus credenciales institucionales para acceder a tu espacio académico.</p>
          </div>

          <label>
            Correo institucional
            <div className="input-icono">
              {ICONOS.correo}
              <input
                type="email"
                placeholder="nombre@institucion.edu"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
                autoFocus
              />
            </div>
          </label>

          <label>
            Contraseña
            <div className="input-icono campo-clave">
              {ICONOS.candado}
              <input
                type={verClave ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="btn-ojo"
                onClick={() => setVerClave((v) => !v)}
                aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {verClave ? "Ocultar" : "Ver"}
              </button>
            </div>
          </label>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="btn-ancho con-flecha" disabled={enviando}>
            {enviando ? "Verificando credenciales…" : "Continuar al portal"}
            {!enviando && ICONOS.flecha}
          </button>

          <p className="login-ayuda">
            Sesión cifrada con control de permisos por rol. Solicita altas o reposiciones en Control Escolar.
          </p>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [cargando, setCargando] = useState(!!getToken());
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [vista, setVista] = useState("inicio");
  const [accionInicial, setAccionInicial] = useState(null);

  const salir = () => {
    setToken(null);
    setUser(null);
    setMostrarLogin(false);
    setVista("inicio");
    setAccionInicial(null);
  };

  useEffect(() => {
    setOnUnauthorized(salir);
    if (getToken()) {
      api("/auth/me")
        .then(setUser)
        .catch(salir)
        .finally(() => setCargando(false));
    }
  }, []);

  if (cargando) return <p className="centro">Sincronizando expediente escolar…</p>;
  if (!user) {
    return mostrarLogin ? (
      <Login onLogin={setUser} onVolver={() => setMostrarLogin(false)} />
    ) : (
      <Bienvenida irALogin={() => setMostrarLogin(true)} />
    );
  }

  const permitidos = MENU[user.rol] || [];
  const actual = vista === "inicio" || permitidos.includes(vista) ? vista : "inicio";

  const navegar = (destino, accion = null) => {
    setAccionInicial(accion === true ? "nuevo" : accion);
    setVista(destino);
  };

  const fechaHoy = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const tituloActual = actual === "inicio" ? "Resumen General" : RECURSOS[actual]?.titulo;

  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca">
          <EscudoEscolar size={28} />
          <div>
            <strong>EduControl</strong>
            <small>Control Escolar</small>
          </div>
        </div>

        <nav aria-label="Menú principal">
          <div className="nav-grupo">
            <span className="nav-titulo">Panorama</span>
            <button
              className={actual === "inicio" ? "activo" : ""}
              onClick={() => navegar("inicio")}
            >
              {ICONOS.inicio}
              <span>Resumen General</span>
            </button>
          </div>

          {SECCIONES_MENU.map((sec) => {
            const visibles = sec.items.filter((i) => permitidos.includes(i));
            if (!visibles.length) return null;
            return (
              <div key={sec.titulo} className="nav-grupo">
                <span className="nav-titulo">{sec.titulo}</span>
                {visibles.map((m) => (
                  <button
                    key={m}
                    className={m === actual ? "activo" : ""}
                    onClick={() => navegar(m)}
                  >
                    {ICONOS[m]}
                    <span>{RECURSOS[m].titulo}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="usuario-panel">
          <div className="usuario-fila">
            <div className={`avatar av-${user.rol}`}>{iniciales(user.correo)}</div>
            <div className="usuario-info">
              <span className={`rol-chip rol-${user.rol}`}>{ROLES_ETIQUETA[user.rol]}</span>
              <span className="correo" title={user.correo}>{user.correo}</span>
            </div>
          </div>
          <button className="btn-salir" onClick={salir}>
            {ICONOS.salir}
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="area-principal">
        <header className="barra-superior">
          <div className="migas">
            <span className="miga-raiz">EduControl</span>
            <span className="miga-sep">/</span>
            <strong>{tituloActual}</strong>
          </div>
          <div className="barra-meta">
            <span className="estado-sistema">
              <span className="pulso" />
              Atlas conectado
            </span>
            <span className="ciclo-pill">2026–2027</span>
            <span className="fecha-hoy">{fechaHoy}</span>
          </div>
        </header>

        <main className="contenido">
          {actual === "inicio" ? (
            <Inicio key="inicio" user={user} ir={navegar} />
          ) : (
            <Recurso
              key={actual}
              recurso={actual}
              user={user}
              accionInicial={accionInicial}
              limpiarAccion={() => setAccionInicial(null)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
