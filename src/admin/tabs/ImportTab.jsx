import { useRef, useState } from "react";
import manifest from "../legacy-manifest.json";
import { MOCK } from "../../lib/config.js";
import { saveCategory, uploadImage, existingLegacyPaths, getCatalog } from "../../lib/api.js";
import { processImage } from "../imageProcessing.js";

/* Importação única das fotos do site antigo (repositório público no GitHub).
   As avaliações antigas são copiadas pelo script SQL. Pode ser repetida sem criar duplicados. */
const RAW = "https://raw.githubusercontent.com/Rafael-ma0508/Ideias-Maravilha/master/";
const TOTAL = manifest.reduce((n, c) => n + c.files.length, 0);
const WORKERS = 3;

export default function ImportTab({ reloadCatalog }) {
  return (
    <div className="stack">
      <div>
        <h1 className="h">Importar do site antigo</h1>
        <p className="sub">Só é preciso fazer isto uma vez. Se parar a meio ou alguma foto falhar, carregue outra vez: o que já foi importado é saltado.</p>
      </div>
      <ImportPhotos onDone={reloadCatalog} />
    </div>
  );
}

function ImportPhotos({ onDone }) {
  const [st, setSt] = useState(null);
  const stop = useRef(false);

  async function run() {
    stop.current = false;
    const errors = [];
    setSt({ phase: "A preparar…", done: 0, skipped: 0, total: TOTAL, errors });
    try {
      const have = await existingLegacyPaths();
      let catalog = await getCatalog({ fresh: true });
      const jobs = [];
      for (const [ci, m] of manifest.entries()) {
        let cat = catalog.categories.find(c => c.section === m.section && c.slug === m.slug);
        if (!cat) {
          cat = await saveCategory({ section: m.section, slug: m.slug, name: m.name, sort: ci });
        }
        m.files.forEach((file, i) => { if (!have.has(file)) jobs.push({ cat, file, sort: i }); });
      }
      const skipped = TOTAL - jobs.length;
      setSt(s => ({ ...s, phase: "A importar fotos…", skipped, done: skipped }));

      let next = 0;
      const worker = async () => {
        while (next < jobs.length && !stop.current) {
          const j = jobs[next++];
          try {
            const res = await fetch((MOCK ? "/legacy/" : RAW) + j.file.split("/").map(encodeURIComponent).join("/"));
            if (!res.ok) throw new Error(`não encontrada (${res.status})`);
            const p = await processImage(await res.blob());
            await uploadImage(j.cat, p, { sort: j.sort, legacyPath: j.file });
          } catch (e) {
            errors.push(`${j.file}: ${e.message}`);
          }
          setSt(s => ({ ...s, done: s.done + 1 }));
        }
      };
      await Promise.all(Array.from({ length: WORKERS }, worker));
      setSt(s => ({ ...s, phase: stop.current ? "Parado. Carregue em Importar fotos para continuar." : "Concluído.", finished: true }));
    } catch (e) {
      setSt(s => ({ ...s, phase: "", fatal: e.message, finished: true }));
    }
    onDone();
  }

  const running = st && !st.finished;
  return (
    <section className="card stack">
      <h2 style={{ fontSize: 20 }}>Fotos ({TOTAL})</h2>
      <p className="muted">Cria as {manifest.length} categorias antigas e importa as fotos reduzidas. Demora alguns minutos: deixe esta página aberta.</p>
      <div className="row">
        <button className="b primary" disabled={running} onClick={run}>Importar fotos</button>
        {running && <button className="b" onClick={() => { stop.current = true; }}>Parar</button>}
      </div>
      {st && (
        <>
          <div className="progress" aria-hidden="true"><i style={{ width: `${(st.done / st.total) * 100}%` }} /></div>
          <p role="status">{st.phase} {st.done} de {st.total}{st.skipped ? ` (${st.skipped} já existiam)` : ""}.</p>
          {st.fatal && <p className="msg err">{st.fatal}</p>}
          {st.errors.length > 0 && (
            <details className="msg err"><summary>{st.errors.length} fotos falharam</summary>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{st.errors.map(e => <li key={e}>{e}</li>)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
