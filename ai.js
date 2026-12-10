/* =========================================================
   Are You In? — Motor de recomendación con IA
   ---------------------------------------------------------
   Analiza el perfil del estudiante (carrera + habilidades)
   y lo compara con cada vacante para dar:
     - un % de compatibilidad
     - una explicación en lenguaje natural
     - consejos para mejorar sus posibilidades

   Funciona 100% dentro del navegador: sin costo, sin API key,
   sin internet. Usa un modelo de puntuación por similitud
   (coincidencia de carrera + habilidades + modalidad).

   👉 CÓMO CONECTAR UNA IA EXTERNA MÁS POTENTE (opcional):
   Si en el futuro querés usar un modelo como el de OpenAI,
   completá AI_CONFIG más abajo y la app usará ese servicio
   automáticamente; si falla o no hay clave, vuelve al motor local.
   ========================================================= */

const AI_CONFIG = {
  // Dejá habilitado el motor local (recomendado para probar sin internet).
  usarServicioExterno: false,
  endpoint: "",   // p.ej. "https://api.openai.com/v1/chat/completions"
  apiKey: "",     // tu clave (NUNCA la subas a un repositorio público)
  modelo: "gpt-4o-mini"
};

const AI = {
  /* Normaliza texto para comparar sin acentos ni mayúsculas */
  _norm(s) {
    return (s || "").toString().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  },

  /* Similitud entre dos listas de habilidades (índice de coincidencia) */
  _skillOverlap(a = [], b = []) {
    const A = a.map(x => this._norm(x));
    const B = b.map(x => this._norm(x));
    if (!A.length || !B.length) return { comunes: [], faltantes: B, ratio: 0 };
    const comunes = [];
    const faltantes = [];
    B.forEach((skill, i) => {
      const hit = A.some(s => s === skill || s.includes(skill) || skill.includes(s));
      if (hit) comunes.push(b[i]); else faltantes.push(b[i]);
    });
    return { comunes, faltantes, ratio: comunes.length / B.length };
  },

  /* ---------- Puntuación principal de una vacante ---------- */
  scoreVacante(estudiante, vacante) {
    let score = 0;

    // 1) Coincidencia de carrera (peso alto: 45%)
    const carreraMatch = this._norm(estudiante.carrera) === this._norm(vacante.carrera);
    const carreraRelacionada = !carreraMatch &&
      (this._norm(vacante.carrera).includes(this._norm(estudiante.carrera).split(" ")[0]) ||
       this._norm(estudiante.carrera).includes(this._norm(vacante.carrera).split(" ")[0]));
    if (carreraMatch) score += 45;
    else if (carreraRelacionada) score += 22;

    // 2) Coincidencia de habilidades (peso 45%)
    const skills = this._skillOverlap(estudiante.habilidades, vacante.habilidades);
    score += Math.round(skills.ratio * 45);

    // 3) Pequeño bono por modalidad remota (más accesible) (10%)
    if (this._norm(vacante.modalidad) === "remoto") score += 10;
    else if (this._norm(vacante.modalidad) === "hibrido") score += 6;
    else score += 3;

    score = Math.max(4, Math.min(99, score));

    return {
      score,
      nivel: score >= 70 ? "high" : score >= 45 ? "mid" : "low",
      carreraMatch,
      carreraRelacionada,
      skillsComunes: skills.comunes,
      skillsFaltantes: skills.faltantes
    };
  },

  /* ---------- Explicación en lenguaje natural ---------- */
  explicar(estudiante, vacante, r) {
    const partes = [];

    if (r.carreraMatch) {
      partes.push(`tu carrera (<strong>${estudiante.carrera}</strong>) coincide exactamente con lo que buscan`);
    } else if (r.carreraRelacionada) {
      partes.push(`tu carrera está relacionada con el área de la vacante`);
    } else {
      partes.push(`la vacante es de otra área (<strong>${vacante.carrera}</strong>), pero podés aportar igual`);
    }

    if (r.skillsComunes.length) {
      partes.push(`dominás ${r.skillsComunes.length} de ${vacante.habilidades.length} habilidades pedidas (<strong>${r.skillsComunes.join(", ")}</strong>)`);
    } else {
      partes.push(`aún no coincidís con las habilidades técnicas listadas`);
    }

    let consejo = "";
    if (r.skillsFaltantes.length && r.score < 85) {
      consejo = ` 💡 Para subir tu compatibilidad, suma a tu perfil: <strong>${r.skillsFaltantes.slice(0, 3).join(", ")}</strong>.`;
    }

    const frase = r.score >= 70 ? "¡Muy buena opción para vos!"
                : r.score >= 45 ? "Podría ser una buena oportunidad."
                : "Es un poco distante a tu perfil, pero nada te impide postularte.";

    return `<strong>${frase}</strong> Según tu perfil, ${partes.join("; ")}.${consejo}`;
  },

  /* ---------- Recomienda y ordena todas las vacantes ---------- */
  recomendar(estudiante, vacantes) {
    return vacantes
      .map(v => {
        const r = this.scoreVacante(estudiante, v);
        return { vacante: v, ...r, explicacion: this.explicar(estudiante, v, r) };
      })
      .sort((a, b) => b.score - a.score);
  },

  /* ---------- Mejor vacante (para el banner de inicio) ---------- */
  mejorRecomendacion(estudiante, vacantes) {
    const lista = this.recomendar(estudiante, vacantes);
    return lista.length ? lista[0] : null;
  },

  /* ---------- "Enchufe" para IA externa (opcional, no requerido) ----------
     Si configurás AI_CONFIG, esta función pediría al servicio externo
     una explicación más rica. Si no hay clave o falla, usa el motor local.
  */
  async explicarConServicioExterno(estudiante, vacante, rLocal) {
    if (!AI_CONFIG.usarServicioExterno || !AI_CONFIG.apiKey) {
      return this.explicar(estudiante, vacante, rLocal); // fallback local
    }
    try {
      const prompt = `Eres un orientador de carreras. Explica en 2 frases y en español por qué esta pasantía encaja (o no) con el estudiante. 
Estudiante: carrera ${estudiante.carrera}, habilidades ${(estudiante.habilidades||[]).join(", ")}.
Vacante: ${vacante.titulo}, carrera ${vacante.carrera}, habilidades ${(vacante.habilidades||[]).join(", ")}.`;
      const res = await fetch(AI_CONFIG.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + AI_CONFIG.apiKey },
        body: JSON.stringify({
          model: AI_CONFIG.modelo,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 160
        })
      });
      const data = await res.json();
      const texto = data?.choices?.[0]?.message?.content;
      return texto || this.explicar(estudiante, vacante, rLocal);
    } catch (e) {
      return this.explicar(estudiante, vacante, rLocal); // fallback si falla
    }
  }
};
