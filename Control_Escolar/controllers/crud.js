const mongoose = require("mongoose");

// Fabrica de controladores CRUD. refs: { campo: Modelo } valida que las referencias existan.
module.exports = function crud(Model, refs = {}) {
  const manejarError = (res, e) => {
    if (e.name === "ValidationError") return res.status(400).json({ mensaje: e.message });
    if (e.name === "CastError") return res.status(400).json({ mensaje: "Identificador o valor inválido" });
    if (e.code === 11000) return res.status(409).json({ mensaje: "Registro duplicado", campos: e.keyValue });
    console.error(e);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  };

  async function validarRefs(body) {
    for (const [campo, Ref] of Object.entries(refs)) {
      const valores = [].concat(body[campo] ?? []);
      for (const v of valores) {
        if (!mongoose.isValidObjectId(v) || !(await Ref.exists({ _id: v }))) {
          return `${campo} no existe o es inválido`;
        }
      }
    }
    return null;
  }

  return {
    listar: async (req, res) => {
      try { res.json(await Model.find({ ...filtrar(Model, req.query), ...req.filtroExtra })); }
      catch (e) { manejarError(res, e); }
    },
    obtener: async (req, res) => {
      try {
        const doc = await Model.findOne({ $and: [{ _id: req.params.id }, req.filtroExtra || {}] });
        if (!doc) return res.status(404).json({ mensaje: "No encontrado" });
        res.json(doc);
      } catch (e) { manejarError(res, e); }
    },
    crear: async (req, res) => {
      try {
        const err = await validarRefs(req.body);
        if (err) return res.status(400).json({ mensaje: err });
        res.status(201).json(await Model.create(req.body));
      } catch (e) { manejarError(res, e); }
    },
    actualizar: async (req, res) => {
      try {
        const err = await validarRefs(req.body);
        if (err) return res.status(400).json({ mensaje: err });
        const doc = await Model.findOneAndUpdate({ $and: [{ _id: req.params.id }, req.filtroExtra || {}] }, req.body, { returnDocument: "after", runValidators: true });
        if (!doc) return res.status(404).json({ mensaje: "No encontrado" });
        res.json(doc);
      } catch (e) { manejarError(res, e); }
    },
    eliminar: async (req, res) => {
      try {
        const doc = await Model.findOneAndDelete({ $and: [{ _id: req.params.id }, req.filtroExtra || {}] });
        if (!doc) return res.status(404).json({ mensaje: "No encontrado" });
        res.json({ mensaje: "Eliminado" });
      } catch (e) { manejarError(res, e); }
    },
  };
};

// Filtra solo por campos existentes en el esquema (evita inyeccion de operadores).
function filtrar(Model, query) {
  const f = {};
  for (const [k, v] of Object.entries(query)) {
    if (Model.schema.path(k) && typeof v === "string") f[k] = v;
  }
  return f;
}
