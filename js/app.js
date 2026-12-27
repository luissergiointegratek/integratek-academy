/* ============================================
   INTEGRA TEK ACADEMY — App.js
   v1.0 | SPA + HLS Video Player
   ============================================ */

const app = {
  data: null,
  courses: [],
  completed: {},
  currentView: 'home',
  currentCourseIdx: -1,
  currentLessonId: null,
  navOpenIdx: -1,
  hls: null,

  // === INIT ===
  init() {
    this.loadProgress();
    this.loadData();
  },

  async loadData() {
    try {
      const res = await fetch('data/courses.json');
      this.data = await res.json();
      this.courses = this.data.courses;
      
      // Set platform info
      const p = this.data.platform;
      if (p.name) document.getElementById('platformName').textContent = p.name;
      if (p.tagline) document.getElementById('platformTagline').textContent = p.tagline;
      if (p.logo) {
        const logo = document.querySelector('.topbar-logo');
        if (logo) logo.src = p.logo;
      }
      document.title = `${p.name} | ${p.tagline}`;
      
      this.buildNav();
      this.updateGlobalProgress();
      this.bindEvents();
      this.routeFromHash();
    } catch (e) {
      console.error('Erro ao carregar dados:', e);
      document.getElementById('mainContent').innerHTML = `
        <div style="text-align:center;padding:60px;color:var(--muted)">
          <p>⚠️ Erro ao carregar dados do curso.</p>
          <p style="font-size:12px;margin-top:8px;">Verifique se <code>data/courses.json</code> existe.</p>
        </div>`;
    }
  },

  bindEvents() {
    document.getElementById('overlay').addEventListener('click', () => this.closeDrawer());
    document.getElementById('menuBtn').addEventListener('click', () => this.toggleDrawer());
    document.getElementById('searchInput').addEventListener('input', (e) => this.doSearch(e.target.value));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeDrawer(); });
    window.addEventListener('hashchange', () => this.routeFromHash());
  },

  // === NAVIGATION ===
  setHash(hash) {
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname);
  },
  routeFromHash() {
    const m = location.hash.match(/^#\/(aula|curso)\/([^/]+)/);
    if (!m) { this.goHome(); return; }
    if (m[1] === 'curso') {
      const ci = this.courses.findIndex(c => c.id === decodeURIComponent(m[2]));
      if (ci >= 0) { this.openCourse(ci); return; }
    } else {
      for (let ci = 0; ci < this.courses.length; ci++) {
        const li = this.courses[ci].lessons.findIndex(l => l.id === decodeURIComponent(m[2]));
        if (li >= 0) { this.openLesson(ci, li); return; }
      }
    }
    this.goHome();
  },
  copyLessonLink() {
    const url = `${location.origin}${location.pathname}#/aula/${encodeURIComponent(this.currentLessonId)}`;
    const done = () => alert('Link da aula copiado!');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done).catch(() => prompt('Copie o link:', url));
    else prompt('Copie o link:', url);
  },
  goHome() {
    this.setHash('');
    this.currentView = 'home';
    this.currentCourseIdx = -1;
    this.currentLessonId = null;
    this.destroyHls();
    this.buildNav();
    
    const totalLessons = this.courses.flatMap(c => c.lessons).length;
    const doneCount = Object.keys(this.completed).length;
    const pctGlobal = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;
    
    // "Continue learning" — última aula acessada
    let continueHtml = '';
    if (this._lastLesson) {
      const [ci, li] = this._lastLesson;
      const lc = this.courses[ci]?.lessons[li];
      if (lc) {
        continueHtml = `
          <div class="continue-row" onclick="app.openLesson(${ci},${li})">
            <div class="cr-icon">▶️</div>
            <div class="cr-info">
              <span class="cr-label">Continuar de onde parou</span>
              <span class="cr-title">${lc.title}</span>
            </div>
            <span class="cr-arrow">→</span>
          </div>`;
      }
    }
    
    let html = `
      <div class="home-banner">
        <div class="hb-content">
          <div class="hb-badge">🎓 Integratek Academy</div>
          <h1>Bem-vindo de volta</h1>
          <p>Pronto para continuar seus estudos? Selecione uma trilha abaixo.</p>
          <div class="hb-stats">
            <div class="hsb"><span class="hsb-val">${this.courses.length}</span><span class="hsb-lbl">Trilhas</span></div>
            <div class="hsb"><span class="hsb-val">${totalLessons}</span><span class="hsb-lbl">Aulas</span></div>
            <div class="hsb"><span class="hsb-val">${pctGlobal}%</span><span class="hsb-lbl">Concluído</span></div>
          </div>
        </div>
      </div>
      
      ${continueHtml}
      
      <section class="courses-section">
        <div class="cs-header">
          <h2>📚 Suas Trilhas</h2>
        </div>
        <div class="cs-grid">`;
    
    this.courses.forEach((c, i) => {
      const d = c.lessons.filter(l => this.completed[l.id]).length;
      const pct = Math.round((d / c.lessons.length) * 100);
      const withVideo = c.lessons.filter(l => l.video || l.videoLocal).length;
      html += `
        <div class="cs-card" style="--cc:${c.color || '#4fb3ff'}" onclick="app.openCourse(${i})">
          <div class="cs-card-top">
            <span class="ccs-emoji">${c.emoji || '📚'}</span>
            <div class="ccs-progress-mini"><div style="width:${pct}%;background:#fff"></div></div>
          </div>
          <div class="cs-card-body">
            <h3>${c.title}</h3>
            <p>${c.description || ''}</p>
            <div class="ccs-meta">
              <span>📖 ${c.lessons.length} aulas</span>
              ${withVideo ? `<span>🎬 ${withVideo} vídeos</span>` : ''}
              ${pct === 100 ? '<span class="meta-done">✅ Completo</span>' : ''}
            </div>
            <div class="ccs-bar">
              <div class="ccs-bar-track"><div class="ccs-bar-fill" style="width:${pct}%"></div></div>
              <span>${pct}%</span>
            </div>
          </div>
        </div>`;
    });
    
    html += '</div></section>';
    document.getElementById('mainContent').innerHTML = html;
    document.getElementById('mainEl').scrollTop = 0;
    if (window.innerWidth <= 900) this.closeDrawer();
  },

  openCourse(idx) {
    this.setHash('#/curso/' + encodeURIComponent(this.courses[idx].id));
    this.currentView = 'course';
    this.currentCourseIdx = idx;
    this.currentLessonId = null;
    this.destroyHls();
    this.buildNav();
    
    const c = this.courses[idx];
    const d = c.lessons.filter(l => this.completed[l.id]).length;
    const pct = Math.round((d / c.lessons.length) * 100);
    
    let html = `
      <div class="hero" style="padding-top:20px;padding-bottom:16px;">
        <div class="hero-badge" style="border-color:${c.color}30;background:${c.color}15;color:${c.color}">${c.emoji || '📚'} Curso</div>
        <h1>${c.title}</h1>
        <p>${c.description || ''}</p>
        <div class="hero-stats" style="margin-top:20px;">
          <div class="hstat"><div class="val">${c.lessons.length}</div><div class="lbl">Aulas</div></div>
          <div class="hstat"><div class="val">${d}</div><div class="lbl">Feitas</div></div>
          <div class="hstat"><div class="val">${pct}%</div><div class="lbl">Progresso</div></div>
        </div>
      </div>
      <div class="course-detail">`;
    
    // Agrupa por módulo na ordem real, preservando o índice global da aula
    const groups = [];
    c.lessons.forEach((l, i) => {
      const mod = l.module || 'Sem módulo';
      const last = groups[groups.length - 1];
      if (!last || last.module !== mod) groups.push({ module: mod, items: [] });
      groups[groups.length - 1].items.push([l, i]);
    });
    const anchor = (name) => 'mod-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const gmeta = (g) => {
      const done = g.items.filter(([l]) => this.completed[l.id]).length;
      return { done, total: g.items.length, pct: g.items.length ? Math.round((done / g.items.length) * 100) : 0 };
    };

    if (groups.length > 1) {
      html += '<div class="module-index">';
      groups.forEach(g => {
        const m = gmeta(g);
        html += `<button class="module-chip" onclick="document.getElementById('${anchor(g.module)}')?.scrollIntoView({behavior:'smooth',block:'start'})">${g.module} <span>${m.done}/${m.total}</span></button>`;
      });
      html += '</div>';
    }

    groups.forEach(g => {
      const m = gmeta(g);
      html += `<div class="ld-section">
        <div class="ld-module" id="${anchor(g.module)}">${g.module}
          <span class="ld-module-meta">${m.done}/${m.total} feitas · ${m.pct}%</span>
          <span class="ld-module-bar"><span style="width:${m.pct}%"></span></span>
        </div>`;
      g.items.forEach(([l, i]) => {
        const hasT = !!l.transcription;
        const hasV = !!l.video;
        const icon = this.completed[l.id] ? '✅' : (hasV ? '▶️' : (hasT ? '📖' : '📄'));
        const mins = hasT ? Math.max(1, Math.ceil(l.transcription.length / 500)) : 0;
        html += `
        <div class="ld-item" onclick="app.openLesson(${idx}, ${i})">
          <span class="ld-icon">${icon}</span>
          <div class="ld-info">
            <div class="ld-title">${i + 1}. ${l.title}</div>
            <div class="ld-meta">${hasV ? '🎥 Vídeo · ' : ''}${mins ? `~${mins} min leitura` : (hasT ? 'Leitura' : 'Sem conteúdo')}</div>
          </div>
          <span class="ld-arrow">→</span>
        </div>`;
      });
      html += '</div>';
    });

    html += '</div>';
    document.getElementById('mainContent').innerHTML = html;
    document.getElementById('mainEl').scrollTop = 0;
    if (window.innerWidth <= 768) this.closeDrawer();
  },

  openLesson(courseIdx, lessonIdx) {
    this.setHash('#/aula/' + encodeURIComponent(this.courses[courseIdx].lessons[lessonIdx].id));
    this.currentView = 'lesson';
    this.currentCourseIdx = courseIdx;
    const c = this.courses[courseIdx];
    const l = c.lessons[lessonIdx];
    this.currentLessonId = l.id;
    this._lastLesson = [courseIdx, lessonIdx];
    
    this.buildNav();
    this.destroyHls();
    
    const prev = lessonIdx > 0 ? c.lessons[lessonIdx - 1] : null;
    const next = lessonIdx < c.lessons.length - 1 ? c.lessons[lessonIdx + 1] : null;
    const mins = l.transcription ? Math.max(1, Math.ceil(l.transcription.length / 500)) : 0;
    const isDone = !!this.completed[l.id];
    
    let html = `
      <div class="lesson-view active">
        <div class="breadcrumb">
          <a onclick="app.openCourse(${courseIdx})">${c.emoji || '📚'} ${c.title}</a>
          <span>›</span>
          <span>Aula ${lessonIdx + 1}/${c.lessons.length}</span>
        </div>
        <div class="lesson-header">
          <h1>${l.title}</h1>
          <div class="tag-row">
            <span class="tag tag-accent">Aula ${lessonIdx + 1}</span>
            ${l.video ? '<span class="tag tag-orange">🎬 Vídeo</span>' : ''}
            ${mins ? `<span class="tag tag-accent">~${mins} min</span>` : ''}
            ${isDone ? '<span class="tag tag-green">✅ Concluída</span>' : ''}
          </div>
        </div>
        
        <div class="player-wrap">
          ${l.video 
            ? '<video id="videoPlayer" controls playsinline></video>'
            : `<div class="player-placeholder"><span class="pp-icon">📺</span><span class="pp-text">Sem vídeo disponível para esta aula</span></div>`
          }
        </div>
        
        <div class="trans-section">
          <div class="trans-header">
            <div class="trans-title">📝 Transcrição</div>
            ${l.transcription ? '<button class="trans-copy-btn" onclick="app.copyTrans()">📋 Copiar</button>' : ''}
          </div>
          ${l.transcription
            ? `<div class="trans-text">${this.escapeHtml(l.transcription)}</div>`
            : '<div class="trans-empty">Esta aula não possui transcrição disponível.</div>'
          }
        </div>
        
        ${this.renderFiles(l.files)}

        <div class="action-row">
          <button class="act-btn" onclick="app.copyLessonLink()">Copiar link da aula</button>
          <button class="act-btn btn-done ${isDone ? 'is-done' : ''}" onclick="app.toggleDone('${l.id}', ${courseIdx}, ${lessonIdx})">
            ${isDone ? '✅ Concluída' : '○ Marcar como concluída'}
          </button>
        </div>
        
        <div class="lesson-nav">
          <button class="lnav-btn" onclick="app.openLesson(${courseIdx}, ${lessonIdx - 1})" ${!prev ? 'disabled' : ''}>
            ← ${prev ? prev.title.slice(0, 35) : ''}
          </button>
          <button class="lnav-btn" onclick="app.openLesson(${courseIdx}, ${lessonIdx + 1})" ${!next ? 'disabled' : ''}>
            ${next ? next.title.slice(0, 35) : 'Voltar ao curso'} →
          </button>
        </div>
      </div>`;
    
    // Fix: next button should go back to course if no next lesson
    if (!next) {
      html = html.replace(`onclick="app.openLesson(${courseIdx}, ${lessonIdx + 1})"`, `onclick="app.openCourse(${courseIdx})"`);
      html = html.replace(' disabled', '');
    }
    
    document.getElementById('mainContent').innerHTML = html;
    document.getElementById('mainEl').scrollTop = 0;
    this.closeDrawer();
    this.setupVideo(l);
  },

  // === VIDEO PLAYER (MP4 local / HLS / Vimeo / YouTube) ===
  parseVideoSrc(url) {
    if (!url) return null;
    if (/pandavideo\.com\.br\/embed\//.test(url)) return { kind: 'pandavideo', embed: url };
    let m = url.match(/vimeo\.com\/(?:video\/|player\.vimeo\.com\/video\/)?(\d+)/);
    if (m) return { kind: 'vimeo', embed: 'https://player.vimeo.com/video/' + m[1] };
    m = url.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/) ||
      url.match(/youtube\.com\/(?:shorts\/|embed\/)([A-Za-z0-9_-]{6,})/) ||
      url.match(/youtube\.com\/watch\?[^\"]*[?&]v=([A-Za-z0-9_-]{6,})/);
    if (m) return { kind: 'youtube', embed: 'https://www.youtube.com/embed/' + m[1] };
    return { kind: 'file' };
  },

  setupVideo(lesson) {
    this.destroyHls();
    if (!lesson || (!lesson.video && !lesson.videoLocal)) return;
    const info = this.parseVideoSrc(lesson.video);

    const startHls = (url) => {
      const video = document.getElementById('videoPlayer');
      if (!video) return;
      if (window.Hls && Hls.isSupported()) {
        this.hls = new Hls({ enableWorker: true, lowLatencyMode: false, backBufferLength: 90 });
        this.hls.loadSource(url);
        this.hls.attachMedia(video);
        this.hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
        this.hls.on(Hls.Events.ERROR, (evt, data) => {
          if (data.fatal) console.error('[HLS] erro fatal:', data.type, data.details);
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
        video.addEventListener('loadedmetadata', () => video.play().catch(() => {}));
      }
    };

    const useLocal = (url) => {
      const video = document.getElementById('videoPlayer');
      if (!video) return;
      video.src = url;
      video.addEventListener('loadedmetadata', () => video.play().catch(() => {}));
    };

    // Sem MP4 offline -> player remoto (Vimeo / YouTube) ou streaming
    const remote = () => {
      if (info && (info.kind === 'vimeo' || info.kind === 'youtube' || info.kind === 'pandavideo')) {
        const wrap = document.querySelector('.player-wrap');
        if (wrap) {
          wrap.innerHTML = '<div class="player-iframe"><iframe src="' + info.embed +
            '" title="Aula" loading="lazy" allowfullscreen ' +
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"></iframe></div>';
        }
        return;
      }
      if (lesson.video) startHls(lesson.video);
    };

    // MP4 público é usado quando o arquivo local não está disponível no site.
    const usePublic = (url) => {
      const video = document.getElementById('videoPlayer');
      if (!video) return;
      video.src = url;
      video.addEventListener('loadedmetadata', () => video.play().catch(() => {}));
      video.addEventListener('error', remote, { once: true });
    };

    const remoteOrPublic = () => {
      if (lesson.videoPublic) usePublic(lesson.videoPublic);
      else remote();
    };

    // Prefere MP4 local (offline); depois MP4 público; por último, player remoto.
    if (lesson.videoLocal) {
      fetch(lesson.videoLocal, { method: 'HEAD' })
        .then(r => (r.ok ? useLocal(lesson.videoLocal) : remoteOrPublic()))
        .catch(remoteOrPublic);
    } else {
      remoteOrPublic();
    }
  },


  destroyHls() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  },

  renderFiles(files) {
    if (!files || !files.length) return '';
    const items = files.map(file => {
      const url = file.local_url || file.local || file.url || '';
      const name = this.escapeHtml(file.name || 'Arquivo');
      const size = Number(file.local_size || file.size || 0);
      const label = size ? ` <span>${(size / 1048576).toFixed(1)} MB</span>` : '';
      if (!url) return `<span class="file-item">${name}${label}</span>`;
      const safeUrl = this.escapeHtml(url).replace(/"/g, '&quot;');
      return `<a class="file-item" href="${safeUrl}" target="_blank" rel="noopener" download>${name}${label}</a>`;
    }).join('');
    return `<div class="files-section">
      <div class="trans-header"><div class="trans-title">📎 Anexos</div></div>
      <div class="files-list">${items}</div>
    </div>`;
  },

  // === PROGRESS ===
  loadProgress() {
    try {
      this.completed = JSON.parse(localStorage.getItem('integratek_academy_v1') || '{}');
    } catch { this.completed = {}; }
  },

  saveProgress() {
    localStorage.setItem('integratek_academy_v1', JSON.stringify(this.completed));
    this.updateGlobalProgress();
  },

  updateGlobalProgress() {
    const total = this.courses.flatMap(c => c.lessons).length;
    if (total === 0) return;
    const pct = Math.round((Object.keys(this.completed).length / total) * 100);
    document.getElementById('globalPct').textContent = pct + '%';
    document.getElementById('globalBar').style.width = pct + '%';
  },

  toggleDone(lessonId, courseIdx, lessonIdx) {
    this.completed[lessonId] = !this.completed[lessonId];
    if (!this.completed[lessonId]) delete this.completed[lessonId];
    this.saveProgress();
    this.openLesson(courseIdx, lessonIdx);
  },

  copyTrans() {
    const textEl = document.querySelector('.trans-text');
    if (textEl) {
      navigator.clipboard.writeText(textEl.textContent).then(() => {
        const btn = document.querySelector('.trans-copy-btn');
        btn.textContent = '✅ Copiado!';
        setTimeout(() => btn.textContent = '📋 Copiar', 1500);
      });
    }
  },

  // === SIDEBAR NAV ===
  buildNav() {
    const nav = document.getElementById('courseNav');
    nav.innerHTML = '';
    
    this.courses.forEach((c, i) => {
      const d = c.lessons.filter(l => this.completed[l.id]).length;
      const isOpen = this.navOpenIdx === i;
      
      const el = document.createElement('div');
      el.className = 'nav-course' + (isOpen ? ' open' : '');
      
      let lessonsHtml = '';
      let lastModule = null;
      c.lessons.forEach((l, li) => {
        if (l.module && l.module !== lastModule) {
          lastModule = l.module;
          lessonsHtml += `<div class="nl-module">${l.module}</div>`;
        } else if (!l.module && lastModule) {
          lastModule = null;
        }
        const active = this.currentLessonId === l.id && this.currentView === 'lesson';
        const hasContent = !!l.transcription;
        lessonsHtml += `
          <div class="nav-lesson ${hasContent ? 'has-content' : ''} ${active ? 'active' : ''}" 
               onclick="app.openLesson(${i}, ${li})">
            <span class="nl-chk">${this.completed[l.id] ? '✅' : ''}</span>
            <span class="nl-title">${l.title}</span>
            <span class="nl-dot"></span>
          </div>`;
      });
      
      el.innerHTML = `
        <div class="nc-hdr" onclick="app.navHdr(${i})">
          <span class="color-dot" style="background:${c.color || 'var(--accent)'}"></span>
          <div class="nc-info">
            <div class="nc-title">${c.title}</div>
            <div class="nc-meta"><span class="done-count">${d}/${c.lessons.length}</span> concluídas</div>
          </div>
          <span class="nc-chev">▶</span>
        </div>
        <div class="nav-lessons">${lessonsHtml}</div>`;
      
      nav.appendChild(el);
    });
  },

  navHdr(idx) {
    if (this.currentView === 'course' && this.currentCourseIdx === idx) {
      // já está neste curso: só alterna abrir/fechar o acordeão
      this.navOpenIdx = (this.navOpenIdx === idx) ? -1 : idx;
      const el = document.querySelectorAll('.nav-course')[idx];
      if (el) el.classList.toggle('open', this.navOpenIdx === idx);
    } else {
      this.navOpenIdx = idx;
      this.openCourse(idx);
    }
  },

  openDrawer() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('overlay').classList.add('show');
    document.getElementById('menuBtn').textContent = '✕';
  },

  closeDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('overlay').classList.remove('show');
    document.getElementById('menuBtn').textContent = '☰';
  },

  toggleDrawer() {
    if (document.getElementById('sidebar').classList.contains('open')) this.closeDrawer();
    else this.openDrawer();
  },

  // === SEARCH ===
  doSearch(q) {
    q = q.toLowerCase().trim();
    document.querySelectorAll('.nav-course').forEach((el, i) => {
      const hasMatch = this.courses[i].lessons.some(l => l.title.toLowerCase().includes(q));
      el.style.display = (!q || hasMatch) ? '' : 'none';
      if (q) el.classList.toggle('open', hasMatch);
      else el.classList.toggle('open', this.navOpenIdx === i);
    });
  },

  // === UTILS ===
  escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
};

// === BOOT ===
document.addEventListener('DOMContentLoaded', () => app.init());
