# Integratek Academy

Plataforma de estudos da **Integratek Solutions** — cursos, transcrições e vídeos em um único lugar.

## 🌐 Online (GitHub Pages)

**URL:** https://luissergiointegratek.github.io/integratek-academy/

- Streaming HLS (requer internet)
- Transcrições completas
- Progresso salvo no navegador
- Sem instalação

## 💻 Offline (Modo Local)

### 1ª vez: Baixar vídeos

```bash
python ..\baixar_videos.py
```

Baixa os 71 vídeos como MP4 para `integratek-academy/videos/` (~5h48min de conteúdo).
Resumível — roda de novo e pula os que já existem.

### Usar diariamente

**Opção A** (recomendado) — duplo clique em `iniciar.bat`:
```
iniciar.bat
```

**Opção B** — terminal:
```bash
python servidor.py
```

Abre automaticamente em `http://localhost:8899`.

O player detecta automaticamente:
- **MP4 local existe?** → toca direto (offline)
- **Não existe?** → usa streaming HLS (online)

## 📁 Estrutura

```
integratek-academy/
├── index.html          # SPA (página única)
├── css/styles.css      # Tema Integratek (dark, #0A1628 + #4fb3ff)
├── js/app.js           # Lógica SPA (navegação, player, progresso)
├── js/hls.min.js       # hls.js (streaming HLS no browser)
├── data/courses.json   # TODOS os dados (cursos, aulas, transcrições, vídeos)
├── images/logo.webp    # Logo Integratek
├── videos/             # MP4 baixados (excluído do git)
├── servidor.py         # Servidor local com Range requests
├── iniciar.bat         # Launcher Windows (duplo clique)
└── README.md
```

## ➕ Adicionar um Curso Novo

### Curso Pythonando (automático)
```bash
python ..\scrape_pythonando.py   # raspa (edite a lista COURSES no script)
python ..\merge_pythonando.py    # mescla no courses.json
python ..\baixar_videos.py       # baixa os MP4s que faltam
cd integratek-academy
git add -A & git commit -m "novo curso" & git push origin master
```

### Curso manual

Edite `data/courses.json` e adicione um novo objeto no array `"courses"`:

```json
{
  "id": "meu-novo-curso",
  "title": "Título do Curso",
  "description": "Descrição curta.",
  "color": "#4fb3ff",
  "lessons": [
    {
      "id": "slug-da-aula-1",
      "title": "Nome da Aula",
      "transcription": "Texto completo da transcrição...",
      "video": "https://exemplo.com/playlist.m3u8",
      "videoLocal": "videos/slug-da-aula-1.mp4"
    }
  ]
}
```

### Campos da aula:
| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `id` | string | ✅ | Slug único (sem espaços) |
| `title` | string | ✅ | Nome da aula |
| `transcription` | string | ❌ | Texto da transcrição |
| `video` | string | ❌ | URL m3u8 (HLS streaming) |
| `videoLocal` | string | ❌ | Caminho MP4 local |
| `module` | string | ❌ | Nome do módulo (agrupa aulas na UI — usado nos cursos Pythonando) |

### Depois de editar:
1. Salve o JSON
2. `git add . && git commit -m "Novo curso" && git push`
3. Aguarde ~1min → GitHub Pages atualiza automaticamente

## 🎨 Identidade Visual

| Elemento | Valor |
|----------|-------|
| Fundo principal | `#0A1628` |
| Superfície | `#0f1d32` |
| Cartões | `#14243a` |
| Accent (azul) | `#4fb3ff` |
| Laranja | `#f28c28` |
| Verde (sucesso) | `#10b981` |
| Fonte | Inter (system fallback) |

## 🔧 Stack Técnica

- **Frontend:** HTML/CSS/JS puro (SPA sem framework)
- **Vídeo:** hls.js (HLS streaming) + `<video>` nativo (MP4 local)
- **Dados:** JSON estático (`courses.json`)
- **Progresso:** `localStorage` no navegador
- **Hosting online:** GitHub Pages (estático, gratuito)
- **Servidor local:** Python 3 (http.server com Range requests)
- **Download vídeos:** ffmpeg (via imageio_ffmpeg)

## 📊 Catálogo Atual (8 cursos / 229 aulas)

**Trilha Asimov — Webdesign com IA** (76 aulas)
| Curso | Aulas |
|-------|-------|
| Comece por aqui — AI Designer | 2 |
| Sites Profissionais com Astro | 28 |
| Sites Estáticos com IA | 14 |
| Método: Designs Absurdos com IA | 13 |
| Projeto: Relógio Veneziano | 6 |
| Eletivos | 13 |

**Pythonando** (153 aulas, agrupadas por módulo)
| Curso | Aulas |
|-------|-------|
| Desenvolvimento assistido por IA | 56 |
| INIT - Web e Agentes de IA | 97 |

- 224 aulas com vídeo (HLS + MP4 offline)
- 229 aulas com transcrição/descrição oficial

## ⚙️ Scripts de Apoio (em `..\`)

| Script | Função |
|--------|--------|
| `scrape_pythonando.py` | Raspador Pythonando (Playwright, resumível) → `pythonando_raw.json` |
| `merge_pythonando.py` | Mescla Pythonando → courses.json |
| `baixar_videos.py` | Baixa todos os MP4 (HLS→MP4, resumível) |
| `validar_spw.py` | Smoke test visual (Playwright headless) |
| `gen_courses_data.py` | Regenera courses.json a partir dos dados Asimov |
| `_arquivo/` | Scripts de exploração antigos (cookies, CDP, VTT, scrapers obsoletos) — não fazem parte do pipeline |

## 🔒 Segurança do repositório

- Repositório **público** de propósito (GitHub Pages gratuito exige público): só vai para cá
  o que é público — HTML/CSS/JS, `courses.json`, logo.
- **Nenhum segredo versionado**: sem chaves Supabase, tokens de access/refresh, senhas ou
  cookies. Tokens ficam apenas em `loja_token.json` (fora do repo).
- **Vídeos ficam fora do git** (`videos/*.mp4` ignorado): o site online faz streaming
  (HLS/Vimeo/YouTube) e o MP4 existe só na máquina local.
- Sem workflows do GitHub Actions e sem scripts com poder de escrita no repo — nada roda
  com credencial no CI.
- Scripts de scraping/downloader vivem fora do repo (pasta `..\`) e não tocam o código da SPA.
- `master` com proteção básica: sem force-push e sem deleção acidental da branch.
- `.gitattributes` define fim de linha LF para todo mundo (evita ruído de CRLF no diff).

## 🛠 Fluxo de publicação

- Código (privado): `integratek-academy-src` → pasta `D:\webdesign-ia\integratek-academy`.
- Site estático (público, Pages exige público): `integratek-academy` → pasta `D:\webdesign-ia\site_pub`.
- Depois de mudar código/dados: `git commit && git push` no repo de código e depois `python ..\publicar_site.py` para sincronizar o site.
- Os MP4 não vão para o git: online usa streaming (HLS/Vimeo/YouTube); offline usa os MP4 locais.
