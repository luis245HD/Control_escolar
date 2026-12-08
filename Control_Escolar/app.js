const express = require("express");
const helmet = require("helmet");

const app = express();
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes"));
app.use((req, res) => res.status(404).json({ mensaje: "Ruta no encontrada" }));
// Manejador final: no filtra detalles internos.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ mensaje: "JSON inválido" });
  console.error(err);
  res.status(500).json({ mensaje: "Error interno del servidor" });
});

module.exports = app;
