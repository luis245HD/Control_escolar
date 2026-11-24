require("dotenv").config();
const mongoose = require("mongoose");
const Alumno = require("./models/Alumno");

const ejemplos = [
  { nombre: "Luis Angel Hernandez Duarte", correo: "luis@ejemplo.com", carrera: "Tecnologías de la Información e Innovación Digital" },
  { nombre: "Milton Julian Lira Espinosa", correo: "milton@ejemplo.com", carrera: "Tecnologías de la Información e Innovación Digital" },
  { nombre: "Ana Sofía Ramírez López", correo: "ana@ejemplo.com", carrera: "Administración" },
  { nombre: "Carlos Mendoza Cruz", correo: "carlos@ejemplo.com", carrera: "Mecatrónica" },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Conexión exitosa a MongoDB Atlas");

  for (const a of ejemplos) {
    const existe = await Alumno.findOne({ correo: a.correo });
    if (!existe) await Alumno.create(a);
  }

  const todos = await Alumno.find();
  console.log("find():", todos);

  const uno = await Alumno.findOne({ correo: "ana@ejemplo.com" });
  console.log("findOne():", uno);

  const ultimo = todos[todos.length - 1];
  const porId = await Alumno.findById(ultimo._id);
  console.log("findById():", porId);

  await mongoose.disconnect();
}
main().catch(console.error);