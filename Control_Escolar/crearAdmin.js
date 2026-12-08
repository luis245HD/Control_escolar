// Crea el primer administrador: ADMIN_CORREO=... ADMIN_PASSWORD=... node crearAdmin.js
require("dotenv").config();
const mongoose = require("mongoose");
const Usuario = require("./models/Usuario");

(async () => {
  const { ADMIN_CORREO, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_CORREO || !ADMIN_PASSWORD) {
    console.error("Define ADMIN_CORREO y ADMIN_PASSWORD (mínimo 8 caracteres)");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  if (await Usuario.exists({ correo: ADMIN_CORREO.toLowerCase() })) {
    console.log("El usuario ya existe");
  } else {
    await Usuario.create({ correo: ADMIN_CORREO, password: ADMIN_PASSWORD, rol: "admin" });
    console.log("Administrador creado");
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
