/* =========================================================
   Are You In? — Datos y almacenamiento
   Guarda todo en el navegador (localStorage). No necesita servidor.
   ========================================================= */

const DB_KEY = "areYouIn_db_v1";
const SESSION_KEY = "areYouIn_session_v1";

/* ---------- Catálogos reutilizables ---------- */
const CARRERAS = [
  "Ingeniería de Software", "Ciencia de Datos", "Diseño Gráfico", "Marketing",
  "Administración de Empresas", "Contabilidad", "Psicología", "Comunicación",
  "Ingeniería Industrial", "Derecho", "Arquitectura", "Medicina",
  "Recursos Humanos", "Ingeniería Electrónica", "Ventas"
];

const MODALIDADES = ["Remoto", "Presencial", "Híbrido"];
const JORNADAS = ["Medio tiempo", "Tiempo completo", "Por proyecto"];

/* ---------- Datos semilla (solo la primera vez) ---------- */
function seedData() {
  const empresas = [
    { id: "e1", role: "empresa", email: "rrhh@technova.com", password: "demo1234",
      nombre: "TechNova", sector: "Tecnología", logo: "TN",
      descripcion: "Startup de software en crecimiento. Construimos herramientas para equipos remotos." },
    { id: "e2", role: "empresa", email: "talento@datalab.com", password: "demo1234",
      nombre: "DataLab", sector: "Análisis de datos", logo: "DL",
      descripcion: "Consultora de datos e inteligencia artificial para empresas de la región." },
    { id: "e3", role: "empresa", email: "hola@creativa.com", password: "demo1234",
      nombre: "Creativa Studio", sector: "Diseño y publicidad", logo: "CS",
      descripcion: "Estudio creativo full-service: branding, campañas y contenido digital." },
  ];

  const estudiantes = [
    { id: "s1", role: "estudiante", email: "ana@uni.edu", password: "demo1234",
      nombre: "Ana Martínez", avatar: "👩‍🎓", carrera: "Ingeniería de Software",
      universidad: "Universidad Nacional", anio: "4° año", ciudad: "Lima",
      habilidades: ["JavaScript", "React", "Python", "Git", "SQL"],
      bio: "Estudiante de ingeniería apasionada por el desarrollo web. Busco mi primera práctica profesional.",
      cv: "" },
  ];

  const vacantes = [
    { id: "v1", empresaId: "e1", titulo: "Práctica en Desarrollo Frontend",
      carrera: "Ingeniería de Software", modalidad: "Remoto", jornada: "Medio tiempo",
      ciudad: "Remoto", remunerada: true,
      descripcion: "Únete a nuestro equipo de producto para construir interfaces con React. Aprenderás de desarrolladores senior en un ambiente ágil.",
      habilidades: ["JavaScript", "React", "HTML", "CSS", "Git"],
      fecha: Date.now() - 86400000 * 2 },
    { id: "v2", empresaId: "e2", titulo: "Pasantía en Ciencia de Datos",
      carrera: "Ciencia de Datos", modalidad: "Híbrido", jornada: "Tiempo completo",
      ciudad: "Bogotá", remunerada: true,
      descripcion: "Analiza datos reales de clientes, crea modelos y dashboards. Ideal para quienes quieran iniciar en machine learning.",
      habilidades: ["Python", "SQL", "Estadística", "Pandas", "Machine Learning"],
      fecha: Date.now() - 86400000 * 5 },
    { id: "v3", empresaId: "e3", titulo: "Práctica en Diseño Gráfico",
      carrera: "Diseño Gráfico", modalidad: "Presencial", jornada: "Medio tiempo",
      ciudad: "Ciudad de México", remunerada: false,
      descripcion: "Apoya al equipo creativo en piezas para redes sociales, branding y campañas publicitarias.",
      habilidades: ["Figma", "Illustrator", "Photoshop", "Creatividad", "Branding"],
      fecha: Date.now() - 86400000 * 1 },
    { id: "v4", empresaId: "e1", titulo: "Pasantía en Marketing Digital",
      carrera: "Marketing", modalidad: "Remoto", jornada: "Medio tiempo",
      ciudad: "Remoto", remunerada: true,
      descripcion: "Gestiona redes sociales, crea contenido y mide campañas. Buscamos a alguien curioso y creativo.",
      habilidades: ["Redes sociales", "SEO", "Contenido", "Analítica", "Comunicación"],
      fecha: Date.now() - 86400000 * 3 },
    { id: "v5", empresaId: "e2", titulo: "Práctica en Desarrollo Backend",
      carrera: "Ingeniería de Software", modalidad: "Híbrido", jornada: "Tiempo completo",
      ciudad: "Santiago", remunerada: true,
      descripcion: "Desarrolla APIs y servicios con Python. Trabajarás con bases de datos y despliegues en la nube.",
      habilidades: ["Python", "SQL", "APIs", "Git", "Docker"],
      fecha: Date.now() - 86400000 * 4 },
  ];

  return {
    usuarios: [...empresas, ...estudiantes],
    vacantes,
    postulaciones: [] // { id, vacanteId, estudianteId, fecha, estado }
  };
}

/* ---------- Capa de acceso a datos ---------- */
const DB = {
  load() {
    let raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seeded = seedData();
      localStorage.setItem(DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw);
  },
  save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); },

  /* Usuarios */
  findUserByEmail(email) {
    return this.load().usuarios.find(u => u.email.toLowerCase() === email.toLowerCase());
  },
  getUser(id) { return this.load().usuarios.find(u => u.id === id); },
  addUser(user) {
    const db = this.load();
    db.usuarios.push(user);
    this.save(db);
    return user;
  },
  updateUser(id, patch) {
    const db = this.load();
    const u = db.usuarios.find(x => x.id === id);
    if (u) Object.assign(u, patch);
    this.save(db);
    return u;
  },

  /* Vacantes */
  getVacantes() { return this.load().vacantes.slice().sort((a, b) => b.fecha - a.fecha); },
  getVacante(id) { return this.load().vacantes.find(v => v.id === id); },
  getVacantesByEmpresa(empresaId) {
    return this.getVacantes().filter(v => v.empresaId === empresaId);
  },
  addVacante(vac) {
    const db = this.load();
    db.vacantes.push(vac);
    this.save(db);
    return vac;
  },
  deleteVacante(id) {
    const db = this.load();
    db.vacantes = db.vacantes.filter(v => v.id !== id);
    db.postulaciones = db.postulaciones.filter(p => p.vacanteId !== id);
    this.save(db);
  },

  /* Postulaciones */
  getPostulaciones() { return this.load().postulaciones; },
  addPostulacion(vacanteId, estudianteId) {
    const db = this.load();
    const yaExiste = db.postulaciones.some(p => p.vacanteId === vacanteId && p.estudianteId === estudianteId);
    if (yaExiste) return null;
    const p = { id: "p" + Date.now(), vacanteId, estudianteId, fecha: Date.now(), estado: "Enviada" };
    db.postulaciones.push(p);
    this.save(db);
    return p;
  },
  removePostulacion(vacanteId, estudianteId) {
    const db = this.load();
    db.postulaciones = db.postulaciones.filter(
      p => !(p.vacanteId === vacanteId && p.estudianteId === estudianteId)
    );
    this.save(db);
  },
  hasPostulado(vacanteId, estudianteId) {
    return this.load().postulaciones.some(p => p.vacanteId === vacanteId && p.estudianteId === estudianteId);
  },
  getPostulantesDe(vacanteId) {
    const db = this.load();
    return db.postulaciones
      .filter(p => p.vacanteId === vacanteId)
      .map(p => ({ ...p, estudiante: db.usuarios.find(u => u.id === p.estudianteId) }))
      .filter(p => p.estudiante);
  },
  getPostulacionesDe(estudianteId) {
    const db = this.load();
    return db.postulaciones
      .filter(p => p.estudianteId === estudianteId)
      .map(p => ({ ...p, vacante: db.vacantes.find(v => v.id === p.vacanteId) }))
      .filter(p => p.vacante);
  },

  reset() { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); }
};

/* ---------- Sesión ---------- */
const Session = {
  get() {
    const id = localStorage.getItem(SESSION_KEY);
    return id ? DB.getUser(id) : null;
  },
  set(userId) { localStorage.setItem(SESSION_KEY, userId); },
  clear() { localStorage.removeItem(SESSION_KEY); }
};
