const path = require("path");
const fs = require("fs");
const express = require("express");
const helmet = require("helmet");

const app = express();

// Necesario detrás del proxy de Render/Railway para que express-rate-limit lea la IP real del cliente.
app.set("trust proxy", 1);

app.use(helmet());

// Soporte opcional de CORS si el frontend se despliega en un dominio separado (CORS_ORIGIN).
app.use((req, res, next) => {
  const origen = process.env.CORS_ORIGIN;
  if (origen) {
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes"));

// Si existe frontend/dist compilado, el mismo servidor entrega la interfaz React.
const distPath = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.use((req, res) => res.status(404).json({ mensaje: "Ruta no encontrada" }));

// Manejador final: no filtra detalles internos.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ mensaje: "JSON inválido" });
  console.error(err);
  res.status(500).json({ mensaje: "Error interno del servidor" });
});

module.exports = app;
