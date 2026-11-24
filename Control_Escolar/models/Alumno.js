const mongoose = require("mongoose");

const AlumnoSchema = new mongoose.Schema({
    nombre: String,
    correo: String,
    carrera: String
});

module.exports = mongoose.model("Alumno", AlumnoSchema);
