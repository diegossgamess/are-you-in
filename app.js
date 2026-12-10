/* =========================================================
   Are You In? — Lógica de la aplicación (SPA sin framework)
   ========================================================= */

const $app = document.getElementById("app");
const $topbar = document.getElementById("topbar");
const $mobileNav = document.getElementById("mobileNav");
const $mainNav = document.getElementById("mainNav");

/* Estado de navegación del feed (filtros + IA) */
const feedState = { q: "", carrera: "", modalidad: "", soloRemuneradas: false, ordenarPorIA: true };

/* ---------- Utilidades ---------- */
const esc = (s) => (s || "").toString()
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function toast(msg, tipo = "") {
  const stack = document.getElementById("toastStack");
  const el = document.createElement("div");
  el.className = "toast " + tipo;
  el.innerHTML = (tipo === "ok" ? "✅ " : tipo === "err" ? "⚠️ " : "") + msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 300); }, 3000);
}

function fechaRelativa(ts) {
  const dias = Math.floor((Date.now() - ts) / 86400000);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 7) return `hace ${dias} días`;
  if (dias < 30) return `hace ${Math.floor(dias / 7)} sem.`;
  return `hace ${Math.floor(dias / 30)} mes(es)`;
}

function modalidadBadge(m) {
  const cls = m === "Remoto" ? "remote" : m === "Presencial" ? "onsite" : "hybrid";
  const ico = m === "Remoto" ? "🌍" : m === "Presencial" ? "🏢" : "🔀";
  return `<span class="badge ${cls}">${ico} ${esc(m)}</span>`;
}

function uid(p) { return p + Math.random().toString(36).slice(2, 9); }

/* ---------- Router ---------- */
let route = { name: "auth", params: {} };

function navigate(name, params = {}) {
  route = { name, params };
  render();
  window.scrollTo(0, 0);
}

function render() {
  const user = Session.get();

  if (!user) {
    $topbar.hidden = true;
    $mobileNav.hidden = true;
    renderAuth();
    return;
  }

  $topbar.hidden = false;
  $mobileNav.hidden = false;
  renderChrome(user);

  // Enrutado por rol
  if (route.name === "auth") route.name = (user.role === "empresa") ? "empresaPanel" : "feed";

  switch (route.name) {
    case "feed": renderFeed(user); break;
    case "misPostulaciones": renderMisPostulaciones(user); break;
    case "perfil": renderPerfil(user); break;
    case "empresaPanel": renderEmpresaPanel(user); break;
    case "nuevaVacante": renderNuevaVacante(user); break;
    case "postulantes": renderPostulantes(user, route.params.vacanteId); break;
    default: renderFeed(user);
  }
  updateActiveNav();
}

/* ---------- Barra superior + navegación ---------- */
function renderChrome(user) {
  document.getElementById("userName").textContent = user.nombre;
  document.getElementById("userAvatar").textContent =
    user.role === "empresa" ? (user.logo ? "🏢" : "🏢") : (user.avatar || "🙂");

  const itemsEstudiante = [
    { id: "feed", label: "Vacantes", ico: "🔍" },
    { id: "misPostulaciones", label: "Mis postulaciones", ico: "📋" },
    { id: "perfil", label: "Mi perfil", ico: "👤" },
  ];
  const itemsEmpresa = [
    { id: "empresaPanel", label: "Mis vacantes", ico: "📢" },
    { id: "perfil", label: "Perfil empresa", ico: "🏢" },
  ];
  const items = user.role === "empresa" ? itemsEmpresa : itemsEstudiante;

  $mainNav.innerHTML = items.map(i =>
    `<a href="#" data-nav="${i.id}">${i.ico} ${i.label}</a>`).join("");
  $mobileNav.innerHTML = items.map(i =>
    `<a href="#" data-nav="${i.id}"><span class="mn-ico">${i.ico}</span>${i.label}</a>`).join("");
}

function updateActiveNav() {
  document.querySelectorAll("[data-nav]").forEach(a => {
    a.classList.toggle("active", a.dataset.nav === route.name);
  });
}

/* ============================================================
   VISTA: AUTENTICACIÓN (login / registro)
   ============================================================ */
let authMode = "login";     // login | registro
let authRole = "estudiante"; // estudiante | empresa

function renderAuth() {
  $app.innerHTML = `
  <div class="auth-wrap">
    <aside class="auth-hero">
      <a class="brand" href="#"><span class="brand-logo">🎓</span><span class="brand-name" style="font-size:22px">Are You In?</span></a>
      <h1>Tu primera práctica empieza acá.</h1>
      <p>La red donde los estudiantes encuentran prácticas y pasantías, y las empresas encuentran talento joven. Simple, rápido y con IA que te recomienda lo mejor para vos.</p>
      <div class="auth-points">
        <div class="auth-point"><span class="ico">🤖</span><div><strong>Recomendaciones con IA</strong><br>Te decimos qué vacantes encajan con tu perfil y por qué.</div></div>
        <div class="auth-point"><span class="ico">⚡</span><div><strong>Postúlate en un clic</strong><br>Sin currículums eternos ni formularios interminables.</div></div>
        <div class="auth-point"><span class="ico">🏢</span><div><strong>Empresas reales</strong><br>Publican sus vacantes y ven tu perfil al instante.</div></div>
      </div>
    </aside>

    <div class="auth-form-side">
      <div class="auth-box">
        <div class="card">
          <div class="center" style="margin-bottom:18px">
            <div class="brand" style="justify-content:center"><span class="brand-logo" style="font-size:30px">🎓</span></div>
            <h2 style="margin:10px 0 2px">${authMode === "login" ? "Iniciar sesión" : "Crear cuenta"}</h2>
            <p class="muted small">${authMode === "login" ? "Bienvenido de nuevo 👋" : "Únete en menos de un minuto"}</p>
          </div>

          <div class="role-toggle">
            <button class="${authRole === "estudiante" ? "active" : ""}" data-role="estudiante">🎓 Soy estudiante</button>
            <button class="${authRole === "empresa" ? "active" : ""}" data-role="empresa">🏢 Soy empresa</button>
          </div>

          <form id="authForm">
            ${authMode === "registro" ? `
              <div class="field">
                <label>${authRole === "empresa" ? "Nombre de la empresa" : "Nombre completo"}</label>
                <input name="nombre" required placeholder="${authRole === "empresa" ? "Ej: TechNova" : "Ej: Ana Martínez"}" />
              </div>
              ${authRole === "estudiante" ? `
                <div class="field">
                  <label>Carrera</label>
                  <select name="carrera" required>
                    <option value="">Elegí tu carrera…</option>
                    ${CARRERAS.map(c => `<option>${c}</option>`).join("")}
                  </select>
                </div>` : `
                <div class="field">
                  <label>Sector</label>
                  <input name="sector" placeholder="Ej: Tecnología, Diseño, Finanzas…" />
                </div>`}
            ` : ""}

            <div class="field">
              <label>Correo electrónico</label>
              <input name="email" type="email" required placeholder="tu@correo.com" />
            </div>
            <div class="field">
              <label>Contraseña</label>
              <input name="password" type="password" required minlength="4" placeholder="Mínimo 4 caracteres" />
            </div>

            <button class="btn btn-block btn-lg" type="submit">
              ${authMode === "login" ? "Entrar" : "Crear mi cuenta"}
            </button>
          </form>

          ${authMode === "login" ? `
            <div class="divider"></div>
            <p class="small muted center" style="margin:0 0 8px">Cuentas de prueba (clic para usar):</p>
            <div class="chips" style="justify-content:center">
              <span class="chip brand" data-demo="ana@uni.edu">🎓 Estudiante demo</span>
              <span class="chip accent" data-demo="rrhh@technova.com">🏢 Empresa demo</span>
            </div>
          ` : ""}

          <p class="auth-switch">
            ${authMode === "login"
              ? `¿No tenés cuenta? <a data-switch="registro">Registrate gratis</a>`
              : `¿Ya tenés cuenta? <a data-switch="login">Iniciá sesión</a>`}
          </p>
        </div>
      </div>
    </div>
  </div>`;

  // Eventos de auth
  $app.querySelectorAll("[data-role]").forEach(b =>
    b.onclick = () => { authRole = b.dataset.role; renderAuth(); });
  $app.querySelectorAll("[data-switch]").forEach(a =>
    a.onclick = () => { authMode = a.dataset.switch; renderAuth(); });
  $app.querySelectorAll("[data-demo]").forEach(c =>
    c.onclick = () => {
      $app.querySelector('[name=email]').value = c.dataset.demo;
      $app.querySelector('[name=password]').value = "demo1234";
    });

  document.getElementById("authForm").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const email = f.get("email").trim();
    const password = f.get("password");

    if (authMode === "login") {
      const u = DB.findUserByEmail(email);
      if (!u || u.password !== password) { toast("Correo o contraseña incorrectos.", "err"); return; }
      Session.set(u.id);
      toast(`¡Hola de nuevo, ${u.nombre.split(" ")[0]}!`, "ok");
      navigate(u.role === "empresa" ? "empresaPanel" : "feed");
    } else {
      if (DB.findUserByEmail(email)) { toast("Ya existe una cuenta con ese correo.", "err"); return; }
      let nuevo;
      if (authRole === "estudiante") {
        nuevo = {
          id: uid("s"), role: "estudiante", email, password,
          nombre: f.get("nombre"), avatar: "🎓", carrera: f.get("carrera"),
          universidad: "", anio: "", ciudad: "", habilidades: [], bio: "", cv: ""
        };
      } else {
        nuevo = {
          id: uid("e"), role: "empresa", email, password,
          nombre: f.get("nombre"), sector: f.get("sector") || "",
          logo: (f.get("nombre") || "?").slice(0, 2).toUpperCase(), descripcion: ""
        };
      }
      DB.addUser(nuevo);
      Session.set(nuevo.id);
      toast("¡Cuenta creada! 🎉", "ok");
      navigate(nuevo.role === "empresa" ? "empresaPanel" : "perfil");
    }
  };
}

/* ============================================================
   VISTA: FEED DE VACANTES (estudiante) con IA
   ============================================================ */
function renderFeed(user) {
  const vacantes = DB.getVacantes();
  let recomendadas = AI.recomendar(user, vacantes);

  // Aplicar filtros
  recomendadas = recomendadas.filter(r => {
    const v = r.vacante;
    const emp = DB.getUser(v.empresaId);
    const texto = (v.titulo + " " + v.descripcion + " " + (emp?.nombre || "") + " " + v.habilidades.join(" ")).toLowerCase();
    if (feedState.q && !texto.includes(feedState.q.toLowerCase())) return false;
    if (feedState.carrera && v.carrera !== feedState.carrera) return false;
    if (feedState.modalidad && v.modalidad !== feedState.modalidad) return false;
    if (feedState.soloRemuneradas && !v.remunerada) return false;
    return true;
  });

  if (!feedState.ordenarPorIA) recomendadas.sort((a, b) => b.vacante.fecha - a.vacante.fecha);

  const mejor = AI.mejorRecomendacion(user, vacantes);

  $app.innerHTML = `
    <div class="page-head">
      <h1>Encontrá tu práctica 🔍</h1>
      <p>${vacantes.length} oportunidades disponibles. Ordenadas por compatibilidad con tu perfil.</p>
    </div>

    <div class="grid-2">
      <aside class="filters">
        <div class="card">
          <h3>Filtros</h3>
          <div class="field">
            <label>Buscar</label>
            <input id="fq" placeholder="Título, empresa, habilidad…" value="${esc(feedState.q)}" />
          </div>
          <div class="field">
            <label>Carrera</label>
            <select id="fcarrera">
              <option value="">Todas</option>
              ${CARRERAS.map(c => `<option ${feedState.carrera === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Modalidad</label>
            <select id="fmodalidad">
              <option value="">Todas</option>
              ${MODALIDADES.map(m => `<option ${feedState.modalidad === m ? "selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
          <label class="flex items-center gap" style="font-size:14px;cursor:pointer">
            <input type="checkbox" id="fremu" style="width:auto" ${feedState.soloRemuneradas ? "checked" : ""}/>
            Solo remuneradas
          </label>
          <div class="divider"></div>
          <label class="flex items-center gap" style="font-size:14px;cursor:pointer">
            <input type="checkbox" id="fia" style="width:auto" ${feedState.ordenarPorIA ? "checked" : ""}/>
            🤖 Ordenar por compatibilidad (IA)
          </label>
          <button class="btn btn-ghost btn-sm btn-block mt-2" id="fclear">Limpiar filtros</button>
        </div>
      </aside>

      <section>
        ${mejor && feedState.ordenarPorIA ? `
          <div class="ai-banner">
            <span class="ai-ico">🤖</span>
            <div class="ai-text">
              <strong>La IA te recomienda: ${esc(mejor.vacante.titulo)}</strong>
              <span>${mejor.score}% de compatibilidad con tu perfil · ${esc(DB.getUser(mejor.vacante.empresaId)?.nombre || "")}</span>
            </div>
          </div>` : ""}

        <div class="job-list" id="jobList">
          ${recomendadas.length ? recomendadas.map(r => jobCard(r, user)).join("") : emptyState("No encontramos vacantes", "Probá quitar algún filtro o ampliar tu búsqueda.")}
        </div>
      </section>
    </div>`;

  // Eventos de filtros
  const bind = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
  bind("fq", "input", (e) => { feedState.q = e.target.value; refreshJobList(user); });
  bind("fcarrera", "change", (e) => { feedState.carrera = e.target.value; renderFeed(user); });
  bind("fmodalidad", "change", (e) => { feedState.modalidad = e.target.value; renderFeed(user); });
  bind("fremu", "change", (e) => { feedState.soloRemuneradas = e.target.checked; renderFeed(user); });
  bind("fia", "change", (e) => { feedState.ordenarPorIA = e.target.checked; renderFeed(user); });
  bind("fclear", "click", () => {
    Object.assign(feedState, { q: "", carrera: "", modalidad: "", soloRemuneradas: false, ordenarPorIA: true });
    renderFeed(user);
  });

  bindJobActions(user);
}

function refreshJobList(user) {
  // Solo re-renderiza la lista (para búsqueda en vivo sin perder foco)
  const vacantes = DB.getVacantes();
  let recomendadas = AI.recomendar(user, vacantes).filter(r => {
    const v = r.vacante;
    const emp = DB.getUser(v.empresaId);
    const texto = (v.titulo + " " + v.descripcion + " " + (emp?.nombre || "") + " " + v.habilidades.join(" ")).toLowerCase();
    if (feedState.q && !texto.includes(feedState.q.toLowerCase())) return false;
    if (feedState.carrera && v.carrera !== feedState.carrera) return false;
    if (feedState.modalidad && v.modalidad !== feedState.modalidad) return false;
    if (feedState.soloRemuneradas && !v.remunerada) return false;
    return true;
  });
  if (!feedState.ordenarPorIA) recomendadas.sort((a, b) => b.vacante.fecha - a.vacante.fecha);
  const list = document.getElementById("jobList");
  if (list) {
    list.innerHTML = recomendadas.length ? recomendadas.map(r => jobCard(r, user)).join("")
      : emptyState("No encontramos vacantes", "Probá quitar algún filtro o ampliar tu búsqueda.");
    bindJobActions(user);
  }
}

function jobCard(r, user) {
  const v = r.vacante;
  const emp = DB.getUser(v.empresaId);
  const yaPostulado = DB.hasPostulado(v.id, user.id);
  const ringColor = r.nivel === "high" ? "#10b981" : r.nivel === "mid" ? "#f59e0b" : "#94a3b8";

  return `
    <article class="job-card" data-job="${v.id}">
      <div class="job-card-top">
        <div class="company-logo">${esc(emp?.logo || "🏢")}</div>
        <div class="job-title-area">
          <h3>${esc(v.titulo)}</h3>
          <div class="job-company">${esc(emp?.nombre || "Empresa")} · ${esc(emp?.sector || "")}</div>
          <div class="job-meta">
            ${modalidadBadge(v.modalidad)}
            <span class="dot">📍 ${esc(v.ciudad)}</span>
            <span class="dot">⏰ ${esc(v.jornada)}</span>
            <span class="dot">${v.remunerada ? "💰 Remunerada" : "🎓 No remunerada"}</span>
            <span class="dot">🗓️ ${fechaRelativa(v.fecha)}</span>
          </div>
        </div>
        <div class="match ${r.nivel}" title="Compatibilidad calculada por IA">
          <div class="match-ring" style="--p:${r.score}; color:${ringColor}"><span>${r.score}%</span></div>
        </div>
      </div>

      <p class="job-desc">${esc(v.descripcion)}</p>

      <div class="chips mt-1">
        ${v.habilidades.map(h => {
          const tengo = r.skillsComunes.map(x => x.toLowerCase()).includes(h.toLowerCase());
          return `<span class="chip ${tengo ? "accent" : ""}">${tengo ? "✓ " : ""}${esc(h)}</span>`;
        }).join("")}
      </div>

      <div class="ai-reason">🤖 ${r.explicacion}</div>

      <div class="job-actions">
        ${yaPostulado
          ? `<button class="btn btn-ghost" disabled>✓ Ya te postulaste</button>
             <button class="btn btn-danger-ghost btn-sm" data-retirar="${v.id}">Retirar postulación</button>`
          : `<button class="btn btn-accent" data-postular="${v.id}">Postularme</button>`}
      </div>
    </article>`;
}

function bindJobActions(user) {
  $app.querySelectorAll("[data-postular]").forEach(b => b.onclick = () => {
    DB.addPostulacion(b.dataset.postular, user.id);
    toast("¡Postulación enviada! 🎉 La empresa ya puede ver tu perfil.", "ok");
    refreshJobList(user);
  });
  $app.querySelectorAll("[data-retirar]").forEach(b => b.onclick = () => {
    DB.removePostulacion(b.dataset.retirar, user.id);
    toast("Retiraste tu postulación.");
    refreshJobList(user);
  });
}

/* ============================================================
   VISTA: MIS POSTULACIONES (estudiante)
   ============================================================ */
function renderMisPostulaciones(user) {
  const posts = DB.getPostulacionesDe(user.id).sort((a, b) => b.fecha - a.fecha);
  $app.innerHTML = `
    <div class="page-head">
      <h1>Mis postulaciones 📋</h1>
      <p>Seguí el estado de las prácticas a las que te postulaste.</p>
    </div>
    ${posts.length ? `<div class="job-list">${posts.map(p => {
      const v = p.vacante; const emp = DB.getUser(v.empresaId);
      return `
      <article class="job-card">
        <div class="job-card-top">
          <div class="company-logo">${esc(emp?.logo || "🏢")}</div>
          <div class="job-title-area">
            <h3>${esc(v.titulo)}</h3>
            <div class="job-company">${esc(emp?.nombre || "")}</div>
            <div class="job-meta">
              ${modalidadBadge(v.modalidad)}
              <span class="dot">📍 ${esc(v.ciudad)}</span>
              <span class="dot">🗓️ Postulado ${fechaRelativa(p.fecha)}</span>
            </div>
          </div>
          <span class="chip brand">${esc(p.estado)}</span>
        </div>
        <div class="job-actions">
          <button class="btn btn-danger-ghost btn-sm" data-retirar2="${v.id}">Retirar postulación</button>
        </div>
      </article>`;
    }).join("")}</div>`
    : emptyState("Todavía no te postulaste a nada", "Explorá las vacantes y postulate en un clic.", "feed", "Ver vacantes")}
  `;
  $app.querySelectorAll("[data-retirar2]").forEach(b => b.onclick = () => {
    DB.removePostulacion(b.dataset.retirar2, user.id);
    toast("Retiraste tu postulación.");
    renderMisPostulaciones(user);
  });
  bindEmptyAction();
}

/* ============================================================
   VISTA: PERFIL (estudiante y empresa)
   ============================================================ */
function renderPerfil(user) {
  if (user.role === "empresa") return renderPerfilEmpresa(user);

  const posts = DB.getPostulacionesDe(user.id);
  $app.innerHTML = `
    <div class="page-head"><h1>Mi perfil 👤</h1><p>Mantené tu perfil completo para recibir mejores recomendaciones de la IA.</p></div>
    <div class="grid-2">
      <div>
        <div class="card center">
          <div class="profile-avatar" style="margin:0 auto">${esc(user.avatar || "🎓")}</div>
          <h2 style="margin:14px 0 2px">${esc(user.nombre)}</h2>
          <p class="muted">${esc(user.carrera || "Carrera no definida")}</p>
          <div class="divider"></div>
          <div class="flex between small"><span class="faint">Postulaciones</span><strong>${posts.length}</strong></div>
          <div class="flex between small mt-1"><span class="faint">Habilidades</span><strong>${(user.habilidades || []).length}</strong></div>
          <div class="flex between small mt-1"><span class="faint">Perfil completo</span><strong>${completitud(user)}%</strong></div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2>Datos personales</h2>
          <form id="perfilForm">
            <div class="field"><label>Nombre completo</label><input name="nombre" value="${esc(user.nombre)}" required/></div>
            <div class="field-row">
              <div class="field"><label>Carrera</label>
                <select name="carrera" required>
                  <option value="">Elegí…</option>
                  ${CARRERAS.map(c => `<option ${user.carrera === c ? "selected" : ""}>${c}</option>`).join("")}
                </select></div>
              <div class="field"><label>Año / Semestre</label><input name="anio" value="${esc(user.anio)}" placeholder="Ej: 4° año"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Universidad</label><input name="universidad" value="${esc(user.universidad)}" placeholder="Tu universidad"/></div>
              <div class="field"><label>Ciudad</label><input name="ciudad" value="${esc(user.ciudad)}" placeholder="Tu ciudad"/></div>
            </div>
            <div class="field"><label>Sobre mí <span class="hint">(una breve presentación)</span></label>
              <textarea name="bio" placeholder="Contá quién sos y qué buscás…">${esc(user.bio)}</textarea></div>
            <div class="field"><label>CV / Enlace a portafolio <span class="hint">(opcional)</span></label>
              <input name="cv" value="${esc(user.cv)}" placeholder="https://…"/></div>
            <button class="btn" type="submit">Guardar cambios</button>
          </form>
        </div>

        <div class="card">
          <h2>Mis habilidades 🧠</h2>
          <p class="muted small mt-0">Agregá tus habilidades: la IA las usa para recomendarte las mejores vacantes.</p>
          <div class="chips mt-2" id="skillChips">
            ${(user.habilidades || []).map(h => `<span class="chip brand">${esc(h)} <span class="x" data-del-skill="${esc(h)}">✕</span></span>`).join("") || '<span class="faint small">Aún no agregaste habilidades.</span>'}
          </div>
          <div class="flex gap mt-2">
            <input id="newSkill" placeholder="Ej: Python, Figma, Inglés…" />
            <button class="btn btn-sm" id="addSkill" type="button">Agregar</button>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById("perfilForm").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    DB.updateUser(user.id, {
      nombre: f.get("nombre"), carrera: f.get("carrera"), anio: f.get("anio"),
      universidad: f.get("universidad"), ciudad: f.get("ciudad"),
      bio: f.get("bio"), cv: f.get("cv")
    });
    toast("Perfil actualizado ✅", "ok");
    renderChrome(Session.get());
  };

  const addSkill = () => {
    const inp = document.getElementById("newSkill");
    const val = inp.value.trim();
    if (!val) return;
    const u = Session.get();
    const skills = u.habilidades || [];
    if (!skills.map(s => s.toLowerCase()).includes(val.toLowerCase())) {
      skills.push(val);
      DB.updateUser(u.id, { habilidades: skills });
      toast("Habilidad agregada 🧠", "ok");
      renderPerfil(Session.get());
    } else { inp.value = ""; }
  };
  document.getElementById("addSkill").onclick = addSkill;
  document.getElementById("newSkill").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } };
  $app.querySelectorAll("[data-del-skill]").forEach(x => x.onclick = () => {
    const u = Session.get();
    DB.updateUser(u.id, { habilidades: (u.habilidades || []).filter(s => s !== x.dataset.delSkill) });
    renderPerfil(Session.get());
  });
}

function completitud(u) {
  const campos = [u.nombre, u.carrera, u.anio, u.universidad, u.ciudad, u.bio, (u.habilidades || []).length ? "x" : ""];
  const llenos = campos.filter(Boolean).length;
  return Math.round((llenos / campos.length) * 100);
}

function renderPerfilEmpresa(user) {
  $app.innerHTML = `
    <div class="page-head"><h1>Perfil de la empresa 🏢</h1><p>Esta información la ven los estudiantes en tus vacantes.</p></div>
    <div class="card" style="max-width:620px">
      <form id="empForm">
        <div class="field"><label>Nombre de la empresa</label><input name="nombre" value="${esc(user.nombre)}" required/></div>
        <div class="field"><label>Sector</label><input name="sector" value="${esc(user.sector)}" placeholder="Ej: Tecnología"/></div>
        <div class="field"><label>Iniciales del logo <span class="hint">(2 letras)</span></label><input name="logo" value="${esc(user.logo)}" maxlength="2"/></div>
        <div class="field"><label>Descripción</label><textarea name="descripcion" placeholder="Contá a qué se dedica tu empresa…">${esc(user.descripcion)}</textarea></div>
        <button class="btn" type="submit">Guardar</button>
      </form>
    </div>`;
  document.getElementById("empForm").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    DB.updateUser(user.id, {
      nombre: f.get("nombre"), sector: f.get("sector"),
      logo: (f.get("logo") || "?").toUpperCase(), descripcion: f.get("descripcion")
    });
    toast("Perfil de empresa actualizado ✅", "ok");
    renderChrome(Session.get());
  };
}

/* ============================================================
   VISTA: PANEL EMPRESA (lista de vacantes propias)
   ============================================================ */
function renderEmpresaPanel(user) {
  const vacantes = DB.getVacantesByEmpresa(user.id);
  $app.innerHTML = `
    <div class="page-head flex between items-center wrap gap">
      <div><h1>Mis vacantes 📢</h1><p>Publicá oportunidades y mirá quién se postula.</p></div>
      <button class="btn" data-nav="nuevaVacante">➕ Publicar vacante</button>
    </div>
    ${vacantes.length ? `<div class="job-list">${vacantes.map(v => {
      const n = DB.getPostulantesDe(v.id).length;
      return `
      <article class="job-card">
        <div class="job-card-top">
          <div class="company-logo">${esc(user.logo || "🏢")}</div>
          <div class="job-title-area">
            <h3>${esc(v.titulo)}</h3>
            <div class="job-company">${esc(v.carrera)}</div>
            <div class="job-meta">
              ${modalidadBadge(v.modalidad)}
              <span class="dot">📍 ${esc(v.ciudad)}</span>
              <span class="dot">🗓️ ${fechaRelativa(v.fecha)}</span>
            </div>
          </div>
          <span class="match ${n ? "high" : "low"}" title="Postulantes">
            <span style="font-size:20px">👥</span> ${n}
          </span>
        </div>
        <div class="job-actions">
          <button class="btn btn-sm" data-ver-postulantes="${v.id}">Ver postulantes (${n})</button>
          <button class="btn btn-danger-ghost btn-sm" data-borrar-vac="${v.id}">Eliminar</button>
        </div>
      </article>`;
    }).join("")}</div>`
    : emptyState("Aún no publicaste vacantes", "Publicá tu primera oportunidad y empezá a recibir postulantes.", "nuevaVacante", "➕ Publicar vacante")}
  `;
  $app.querySelectorAll("[data-ver-postulantes]").forEach(b =>
    b.onclick = () => navigate("postulantes", { vacanteId: b.dataset.verPostulantes }));
  $app.querySelectorAll("[data-borrar-vac]").forEach(b =>
    b.onclick = () => confirmarModal("¿Eliminar esta vacante?", "Se borrará junto con sus postulaciones.", () => {
      DB.deleteVacante(b.dataset.borrarVac);
      toast("Vacante eliminada.");
      renderEmpresaPanel(Session.get());
    }));
  bindEmptyAction();
}

/* ============================================================
   VISTA: NUEVA VACANTE (empresa)
   ============================================================ */
function renderNuevaVacante(user) {
  let skills = [];
  $app.innerHTML = `
    <div class="page-head"><h1>Publicar vacante ➕</h1><p>Completá los datos de la práctica o pasantía.</p></div>
    <div class="card" style="max-width:680px">
      <form id="vacForm">
        <div class="field"><label>Título</label><input name="titulo" required placeholder="Ej: Práctica en Desarrollo Frontend"/></div>
        <div class="field-row">
          <div class="field"><label>Carrera buscada</label>
            <select name="carrera" required><option value="">Elegí…</option>${CARRERAS.map(c => `<option>${c}</option>`).join("")}</select></div>
          <div class="field"><label>Ciudad</label><input name="ciudad" placeholder="Ej: Lima o Remoto" required/></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Modalidad</label><select name="modalidad">${MODALIDADES.map(m => `<option>${m}</option>`).join("")}</select></div>
          <div class="field"><label>Jornada</label><select name="jornada">${JORNADAS.map(j => `<option>${j}</option>`).join("")}</select></div>
        </div>
        <label class="flex items-center gap" style="font-size:14px;cursor:pointer;margin-bottom:12px">
          <input type="checkbox" name="remunerada" style="width:auto" checked/> Es remunerada
        </label>
        <div class="field"><label>Descripción</label><textarea name="descripcion" required placeholder="Describí las tareas, lo que ofrecés y los requisitos…"></textarea></div>
        <div class="field">
          <label>Habilidades requeridas <span class="hint">(la IA las usa para recomendar la vacante)</span></label>
          <div class="chips mt-1" id="vacSkills"><span class="faint small">Agregá al menos una.</span></div>
          <div class="flex gap mt-1">
            <input id="vacNewSkill" placeholder="Ej: JavaScript"/>
            <button class="btn btn-sm" type="button" id="vacAddSkill">Agregar</button>
          </div>
        </div>
        <div class="flex gap mt-2">
          <button class="btn" type="submit">Publicar vacante</button>
          <button class="btn btn-ghost" type="button" data-nav="empresaPanel">Cancelar</button>
        </div>
      </form>
    </div>`;

  const renderSkills = () => {
    const box = document.getElementById("vacSkills");
    box.innerHTML = skills.length
      ? skills.map(s => `<span class="chip brand">${esc(s)} <span class="x" data-rm="${esc(s)}">✕</span></span>`).join("")
      : '<span class="faint small">Agregá al menos una.</span>';
    box.querySelectorAll("[data-rm]").forEach(x => x.onclick = () => { skills = skills.filter(s => s !== x.dataset.rm); renderSkills(); });
  };
  const addVacSkill = () => {
    const inp = document.getElementById("vacNewSkill");
    const v = inp.value.trim();
    if (v && !skills.map(s => s.toLowerCase()).includes(v.toLowerCase())) skills.push(v);
    inp.value = ""; renderSkills();
  };
  document.getElementById("vacAddSkill").onclick = addVacSkill;
  document.getElementById("vacNewSkill").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); addVacSkill(); } };

  document.getElementById("vacForm").onsubmit = (e) => {
    e.preventDefault();
    if (!skills.length) { toast("Agregá al menos una habilidad requerida.", "err"); return; }
    const f = new FormData(e.target);
    DB.addVacante({
      id: uid("v"), empresaId: user.id, titulo: f.get("titulo"), carrera: f.get("carrera"),
      modalidad: f.get("modalidad"), jornada: f.get("jornada"), ciudad: f.get("ciudad"),
      remunerada: f.get("remunerada") === "on", descripcion: f.get("descripcion"),
      habilidades: skills, fecha: Date.now()
    });
    toast("¡Vacante publicada! 🎉", "ok");
    navigate("empresaPanel");
  };
}

/* ============================================================
   VISTA: POSTULANTES DE UNA VACANTE (empresa)
   ============================================================ */
function renderPostulantes(user, vacanteId) {
  const v = DB.getVacante(vacanteId);
  if (!v) { navigate("empresaPanel"); return; }
  const postulantes = DB.getPostulantesDe(vacanteId);

  $app.innerHTML = `
    <div class="page-head">
      <a class="small muted" href="#" data-nav="empresaPanel">← Volver a mis vacantes</a>
      <h1 style="margin-top:8px">Postulantes · ${esc(v.titulo)}</h1>
      <p>${postulantes.length} estudiante(s) se postularon. Ordenados por compatibilidad con la vacante.</p>
    </div>
    ${postulantes.length ? `<div class="card">${
      postulantes
        .map(p => ({ ...p, match: AI.scoreVacante(p.estudiante, v) }))
        .sort((a, b) => b.match.score - a.match.score)
        .map(p => {
          const s = p.estudiante;
          return `
          <div class="applicant">
            <span class="avatar">${esc(s.avatar || "🎓")}</span>
            <div class="applicant-info">
              <strong>${esc(s.nombre)}</strong>
              <small>${esc(s.carrera || "")} ${s.universidad ? "· " + esc(s.universidad) : ""} ${s.anio ? "· " + esc(s.anio) : ""}</small>
              <div class="chips mt-1">${(s.habilidades || []).slice(0, 6).map(h => `<span class="chip">${esc(h)}</span>`).join("") || '<span class="faint small">Sin habilidades cargadas</span>'}</div>
            </div>
            <div class="match ${p.match.nivel}" title="Compatibilidad con la vacante">${p.match.score}%</div>
            <button class="btn btn-sm" data-ver-estudiante="${s.id}">Ver perfil</button>
          </div>`;
        }).join("")
    }</div>` : emptyState("Todavía no hay postulantes", "Cuando alguien se postule, aparecerá acá ordenado por compatibilidad.")}
  `;
  $app.querySelectorAll("[data-ver-estudiante]").forEach(b =>
    b.onclick = () => verEstudianteModal(b.dataset.verEstudiante, v));
}

function verEstudianteModal(id, vacante) {
  const s = DB.getUser(id);
  if (!s) return;
  const m = AI.scoreVacante(s, vacante);
  modal(`${s.avatar || "🎓"} ${esc(s.nombre)}`, `
    <div class="flex between items-center mt-0">
      <span class="muted">${esc(s.carrera || "")}</span>
      <span class="match ${m.nivel}">🤖 ${m.score}% compatible</span>
    </div>
    <div class="divider"></div>
    ${s.bio ? `<p class="muted">${esc(s.bio)}</p><div class="divider"></div>` : ""}
    <div class="detail-row"><span class="k">Universidad</span><span class="v">${esc(s.universidad) || "—"}</span></div>
    <div class="detail-row"><span class="k">Año</span><span class="v">${esc(s.anio) || "—"}</span></div>
    <div class="detail-row"><span class="k">Ciudad</span><span class="v">${esc(s.ciudad) || "—"}</span></div>
    <div class="detail-row"><span class="k">Correo</span><span class="v">${esc(s.email)}</span></div>
    ${s.cv ? `<div class="detail-row"><span class="k">CV / Portafolio</span><span class="v"><a href="${esc(s.cv)}" target="_blank" style="color:var(--brand)">Ver enlace ↗</a></span></div>` : ""}
    <h3 class="mt-3">Habilidades</h3>
    <div class="chips">${(s.habilidades || []).map(h => {
      const tengo = m.skillsComunes.map(x => x.toLowerCase()).includes(h.toLowerCase());
      return `<span class="chip ${tengo ? "accent" : ""}">${tengo ? "✓ " : ""}${esc(h)}</span>`;
    }).join("") || '<span class="faint small">Sin habilidades cargadas</span>'}</div>
    <div class="ai-reason mt-2">🤖 ${AI.explicar(s, vacante, m)}</div>
  `, [{ label: "Cerrar", class: "btn-ghost", onClick: closeModal }]);
}

/* ============================================================
   COMPONENTES: estado vacío, modal, confirmación
   ============================================================ */
function emptyState(titulo, texto, navTo, navLabel) {
  return `<div class="card empty">
    <span class="emoji">🗂️</span>
    <h3>${esc(titulo)}</h3>
    <p>${esc(texto)}</p>
    ${navTo ? `<button class="btn mt-2" data-empty-nav="${navTo}">${esc(navLabel || "Ir")}</button>` : ""}
  </div>`;
}
function bindEmptyAction() {
  $app.querySelectorAll("[data-empty-nav]").forEach(b => b.onclick = () => navigate(b.dataset.emptyNav));
}

function modal(titulo, bodyHTML, botones = []) {
  closeModal();
  const back = document.createElement("div");
  back.className = "modal-backdrop";
  back.id = "modalBack";
  back.innerHTML = `
    <div class="modal">
      <div class="modal-head"><h2>${titulo}</h2><button class="close" id="modalClose">×</button></div>
      <div class="modal-body">${bodyHTML}</div>
      ${botones.length ? `<div class="modal-foot" id="modalFoot"></div>` : ""}
    </div>`;
  document.body.appendChild(back);
  back.onclick = (e) => { if (e.target === back) closeModal(); };
  document.getElementById("modalClose").onclick = closeModal;
  const foot = document.getElementById("modalFoot");
  if (foot) botones.forEach(b => {
    const btn = document.createElement("button");
    btn.className = "btn " + (b.class || "");
    btn.textContent = b.label;
    btn.onclick = b.onClick;
    foot.appendChild(btn);
  });
}
function closeModal() { const m = document.getElementById("modalBack"); if (m) m.remove(); }
function confirmarModal(titulo, texto, onOk) {
  modal(titulo, `<p class="muted mt-0">${esc(texto)}</p>`, [
    { label: "Cancelar", class: "btn-ghost", onClick: closeModal },
    { label: "Eliminar", class: "btn-danger-ghost", onClick: () => { closeModal(); onOk(); } }
  ]);
}

/* ============================================================
   NAVEGACIÓN GLOBAL (delegación de eventos)
   ============================================================ */
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-nav]");
  if (nav) { e.preventDefault(); navigate(nav.dataset.nav); }
});
document.getElementById("logoutBtn").onclick = () => {
  Session.clear();
  toast("Sesión cerrada. ¡Hasta pronto! 👋");
  authMode = "login";
  navigate("auth");
};
document.getElementById("userChip").onclick = () => navigate("perfil");

/* ---------- Arranque ---------- */
DB.load(); // inicializa datos semilla si hace falta
render();
