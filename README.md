# 🎓 Are You In?

**La red para que estudiantes encuentren prácticas y pasantías.** Tipo LinkedIn, pero simple y enfocado en estudiantes, con una **IA que recomienda las mejores vacantes para cada perfil**.

Funciona en **computadora y celular** (diseño responsive), está **100% en español** y **no necesita instalación ni internet**: se abre en el navegador y guarda los datos localmente.

---

## 🚀 Cómo abrir la app

Tenés dos formas:

### Opción A — Doble clic (lo más fácil)
Abrí el archivo **`index.html`** con tu navegador (Chrome, Edge, Firefox…). Listo.

### Opción B — Con un servidor local (recomendado para desarrollo)
```bash
cd are-you-in
python3 -m http.server 8000
```
Después entrá a `http://localhost:8000` en tu navegador.

---

## 🔑 Cuentas de prueba

En la pantalla de inicio hay botones que las cargan con un clic:

| Rol        | Correo               | Contraseña |
|------------|----------------------|------------|
| Estudiante | `ana@uni.edu`        | `demo1234` |
| Empresa    | `rrhh@technova.com`  | `demo1234` |

También podés **crear tu propia cuenta** (estudiante o empresa) desde "Registrate gratis".

---

## ✨ Qué puede hacer

### Como estudiante 🎓
- Crear tu perfil (carrera, universidad, habilidades, bio, CV)
- Ver todas las vacantes, **ordenadas por compatibilidad según la IA**
- Buscar y filtrar por carrera, modalidad (remoto/presencial/híbrido) y si son remuneradas
- Ver **por qué** te recomiendan cada vacante y qué habilidades te faltan
- Postularte en un clic y seguir tus postulaciones

### Como empresa 🏢
- Publicar prácticas y pasantías
- Ver los postulantes de cada vacante, **ordenados por compatibilidad con la IA**
- Revisar el perfil completo de cada estudiante

---

## 🤖 Sobre la IA

La app incluye un **motor de recomendación** que corre dentro del navegador (sin costo, sin clave, sin internet). Compara el perfil del estudiante con cada vacante usando:

- **Coincidencia de carrera** (45%)
- **Habilidades en común** (45%)
- **Modalidad** (10%, favorece lo remoto por ser más accesible)

Devuelve un **porcentaje de compatibilidad**, una **explicación en lenguaje natural** y **consejos** sobre qué habilidades sumar.

### ¿Querés conectar una IA más potente?
El archivo `ai.js` tiene una sección `AI_CONFIG` lista para enchufar un servicio externo (como el de OpenAI). Si lo activás y ponés tu clave, la app lo usa; si falla o no hay clave, vuelve automáticamente al motor local. **Nunca subas tu clave a un repositorio público.**

---

## 🗂️ Estructura del proyecto

```
are-you-in/
├── index.html   → Estructura de la página
├── styles.css   → Diseño responsive (computadora + celular)
├── data.js      → Datos y almacenamiento (localStorage)
├── ai.js        → Motor de recomendación con IA
├── app.js       → Lógica de la app, vistas y navegación
└── README.md    → Este archivo
```

## 🧰 Tecnología
HTML + CSS + JavaScript puro (sin frameworks ni dependencias). Elegido así para que funcione al instante, sin instalar nada.

## 🔄 ¿Reiniciar los datos?
Los datos se guardan en tu navegador. Para empezar de cero, abrí la consola del navegador (F12) y ejecutá: `DB.reset()` y recargá la página.
