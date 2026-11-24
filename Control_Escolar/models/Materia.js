const mongoose = require("mongoose");

const MateriaSchema = new mongoose.Schema({
    nombre: String,
    clave: String,
    horas: Number
});

module.exports = mongoose.model("Materia", MateriaSchema);
