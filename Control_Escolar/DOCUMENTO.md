# Práctica: Modelos Mongoose y colecciones en MongoDB Atlas

## 1. Colecciones identificadas

| Colección (MongoDB) | Modelo            | Campos                         |
|---------------------|-------------------|--------------------------------|
| alumnos             | `Alumno.js`       | nombre, correo, carrera        |
| materias            | `Materia.js`      | nombre, clave, creditos        |
| calificacions       | `Calificacion.js` | alumno, materia, calificacion  |

Mongoose pluraliza y pone en minúsculas el nombre del modelo para nombrar la colección (por eso `Calificacion` genera `calificacions`).

## 2. Modelos creados

```
Control_Escolar/
└── models/
    ├── Alumno.js
    ├── Materia.js
    └── Calificacion.js
```

(Insertar aquí la captura de pantalla de la carpeta `models/` en el editor.)

## 3. Diagrama de integración

```mermaid
flowchart LR
    A["Frontend<br/>(HTML / JS)"] -->|"HTTP (fetch)"| B["Backend<br/>Node.js + routes/controllers"]
    B --> C["Modelos Mongoose<br/>Alumno, Materia, Calificacion"]
    C -->|"mongoose.connect(MONGO_URI)"| D[("MongoDB Atlas<br/>alumnos, materias, calificacions")]
```

Relación entre colecciones: `Calificacion.alumno` referencia a un Alumno y `Calificacion.materia` a una Materia.
