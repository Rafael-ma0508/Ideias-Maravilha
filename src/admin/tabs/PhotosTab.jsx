import { useEffect, useRef, useState } from "react";
import { SECTIONS } from "../../lib/config.js";
import { imageUrl } from "../../lib/supabase.js";
import { uploadImage, deleteImage, patchImage, patchCategory, saveOrder } from "../../lib/api.js";
import { processImage } from "../imageProcessing.js";
import { plural } from "../../lib/text.js";

const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
};

export default function PhotosTab({ catalog, reload }) {
  const [section, setSection] = useState(() => store.get("adm.section") || "madeira");
  const [catId, setCatId] = useState(() => store.get("adm.cat") || "");
  const [selected, setSelected] = useState(null);

  const cats = catalog?.categories.filter(c => c.section === section) ?? [];
  const cat = cats.find(c => c.id === catId) || cats[0];
  useEffect(() => { store.set("adm.section", section); }, [section]);
  useEffect(() => { if (cat) store.set("adm.cat", cat.id); }, [cat?.id]);

  if (!catalog) return <p className="muted">A carregar…</p>;
  const selImg = cat?.images.find(i => i.id === selected);

  return (
    <div className="stack">
      <div>
        <h1 className="h">Fotos</h1>
        <p className="sub">Escolha a categoria, depois adicione fotos ou toque numa foto para a mudar de lugar, pôr na página inicial ou apagar.</p>
      </div>

      <div className="row">
        <div className="seg" role="group" aria-label="Secção">
          {Object.values(SECTIONS).map(s => (
            <button key={s.id} aria-pressed={section === s.id} onClick={() => { setSection(s.id); setCatId(""); }}>{s.name}</button>
          ))}
        </div>
      </div>

      {cats.length === 0 ? (
        <p className="msg info">Ainda não há categorias em {SECTIONS[section].name}. Crie uma no separador Categorias, ou importe as fotos do site antigo no separador Importar.</p>
      ) : (
        <>
          <div className="f">
            <label htmlFor="cat">Categoria</label>
            <select id="cat" value={cat.id} onChange={e => setCatId(e.target.value)}>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name} ({c.images.length}){c.visible ? "" : " · escondida"}</option>)}
            </select>
          </div>

          <Uploader cat={cat} onDone={reload} />

          <p className="muted">{plural(cat.images.length, "foto", "fotos")} nesta categoria, pela ordem em que aparecem no site.</p>
          <div className="g">
            {cat.images.map((img, i) => (
              <button key={img.id} className="tile" onClick={() => setSelected(img.id)} aria-label={`Foto ${i + 1}`}>
                <img src={imageUrl(img.thumb_path)} alt="" loading="lazy" />
                <span className="tags">
                  {cat.cover?.id === img.id && <span>Capa</span>}
                  {img.featured && <span>Início</span>}
                </span>
                <span className="pos">{i + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {selImg && (
        <PhotoSheet
          key={selImg.id} img={selImg} cat={cat} cats={catalog.categories}
          onClose={() => setSelected(null)} reload={reload}
        />
      )}
    </div>
  );
}

function Uploader({ cat, onDone }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [job, setJob] = useState(null); // { done, total, current, errors[] }

  async function run(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith("image/") || /\.(hei[cf]|jpe?g|png|webp)$/i.test(f.name));
    if (!files.length) return;
    const errors = [];
    setJob({ done: 0, total: files.length, errors, current: "" });
    // As fotos novas aparecem primeiro, pela ordem em que foram escolhidas.
    const minSort = cat.images.reduce((m, i) => Math.min(m, i.sort), 0);
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setJob(j => ({ ...j, current: `A preparar e enviar ${f.name}` }));
      try {
        const p = await processImage(f);
        await uploadImage(cat, p, { sort: minSort - files.length + i });
      } catch (e) {
        errors.push(`${f.name}: ${e.message}`);
      }
      setJob(j => ({ ...j, done: i + 1 }));
    }
    setJob(j => ({ ...j, current: "", finished: true }));
    if (input.current) input.current.value = "";
    onDone();
  }

  const busy = job && !job.finished;
  return (
    <div
      className={`drop${over ? " over" : ""}`}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); if (!busy) run(e.dataTransfer.files); }}
    >
      <input ref={input} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={e => run(e.target.files)} />
      <button className="b primary wide" disabled={busy} onClick={() => input.current.click()}>
        {busy ? `A enviar ${job.done + 1} de ${job.total}…` : `Adicionar fotos a ${cat.name}`}
      </button>
      <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>Pode escolher várias fotos de uma vez, incluindo fotos de iPhone (HEIC). São reduzidas automaticamente.</p>
      {job && (
        <div className="stack" style={{ marginTop: 12, textAlign: "left", gap: 8 }}>
          <div className="progress" aria-hidden="true"><i style={{ width: `${(job.done / job.total) * 100}%` }} /></div>
          {job.current && <p className="muted" style={{ fontSize: 14 }}>{job.current}</p>}
          {job.finished && job.errors.length === 0 && <p className="msg ok" role="status">{plural(job.total, "foto adicionada", "fotos adicionadas")}. Já estão no site.</p>}
          {job.finished && job.errors.length > 0 && (
            <div className="msg err" role="alert">
              {job.total - job.errors.length} de {job.total} fotos adicionadas. Estas falharam:
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{job.errors.map(e => <li key={e}>{e}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PhotoSheet({ img, cat, cats, onClose, reload }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [moveTo, setMoveTo] = useState("");
  useEffect(() => { ref.current.showModal(); }, []);

  const idx = cat.images.findIndex(i => i.id === img.id);
  const isCover = cat.cover?.id === img.id;

  async function act(fn, close = false) {
    setBusy(true); setErr("");
    try { await fn(); await reload(); if (close) ref.current.close(); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  async function move(delta) {
    const list = [...cat.images];
    const [it] = list.splice(idx, 1);
    list.splice(idx + delta, 0, it);
    const changed = list.map((im, i) => ({ id: im.id, sort: i })).filter((r, i) => list[i].sort !== r.sort);
    await saveOrder("images", changed);
  }

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} aria-label="Foto selecionada">
      <div className="in">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong>Foto {idx + 1} de {cat.images.length}</strong>
          <button className="b small" onClick={() => ref.current.close()}>Fechar</button>
        </div>
        <img className="preview" src={imageUrl(img.path)} alt="" />

        <div className="acts">
          <button className="b" disabled={busy || idx === 0} onClick={() => act(() => move(-1))}>Mover para antes</button>
          <button className="b" disabled={busy || idx === cat.images.length - 1} onClick={() => act(() => move(1))}>Mover para depois</button>
          <button className="b" disabled={busy || idx === 0} onClick={() => act(() => move(-idx))}>Pôr em primeiro</button>
          <button className="b" disabled={busy || isCover} onClick={() => act(() => patchCategory(cat.id, { cover_image_id: img.id }))}>
            {isCover ? "É a capa" : "Usar como capa"}
          </button>
        </div>
        <button className="b" disabled={busy} onClick={() => act(() => patchImage(img.id, { featured: !img.featured }))}>
          {img.featured ? "Tirar da página inicial" : "Mostrar na página inicial"}
        </button>

        <div className="row" style={{ alignItems: "end" }}>
          <div className="f" style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="mv">Mudar para outra categoria</label>
            <select id="mv" value={moveTo} onChange={e => setMoveTo(e.target.value)}>
              <option value="">Escolher…</option>
              {cats.filter(c => c.id !== cat.id).map(c => <option key={c.id} value={c.id}>{SECTIONS[c.section].name}: {c.name}</option>)}
            </select>
          </div>
          <button className="b" disabled={busy || !moveTo} onClick={() => act(async () => {
            const target = cats.find(c => c.id === moveTo);
            const minSort = target.images.reduce((m, i) => Math.min(m, i.sort), 0);
            await patchImage(img.id, { category_id: moveTo, sort: minSort - 1 });
            if (isCover) await patchCategory(cat.id, { cover_image_id: null });
          }, true)}>Mudar</button>
        </div>

        {!confirmDel ? (
          <button className="b danger" disabled={busy} onClick={() => setConfirmDel(true)}>Apagar foto</button>
        ) : (
          <div className="msg err stack" style={{ gap: 10 }}>
            <span>A foto é apagada do site e não pode ser recuperada.</span>
            <div className="acts">
              <button className="b" onClick={() => setConfirmDel(false)}>Cancelar</button>
              <button className="b danger solid" disabled={busy} onClick={() => act(() => deleteImage(img), true)}>Apagar foto</button>
            </div>
          </div>
        )}
        {err && <p className="msg err" role="alert">{err}</p>}
      </div>
    </dialog>
  );
}
