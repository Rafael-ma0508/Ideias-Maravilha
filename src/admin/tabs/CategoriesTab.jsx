import { useState } from "react";
import { SECTIONS } from "../../lib/config.js";
import { imageUrl } from "../../lib/supabase.js";
import { saveCategory, patchCategory, deleteCategory, saveOrder } from "../../lib/api.js";
import { slugify, plural } from "../../lib/text.js";

export default function CategoriesTab({ catalog, reload }) {
  const [section, setSection] = useState("madeira");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (!catalog) return <p className="muted">A carregar…</p>;
  const cats = catalog.categories.filter(c => c.section === section);

  async function act(fn) {
    setBusy(true); setErr("");
    try { await fn(); await reload(); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  async function move(i, d) {
    const list = [...cats];
    const [it] = list.splice(i, 1);
    list.splice(i + d, 0, it);
    await saveOrder("categories", list.map((c, k) => ({ id: c.id, sort: k })).filter((r, k) => list[k].sort !== r.sort));
  }

  return (
    <div className="stack">
      <div>
        <h1 className="h">Categorias</h1>
        <p className="sub">Crie, mude o nome, esconda ou ordene as categorias. A ordem aqui é a ordem no site.</p>
      </div>
      <div className="seg" role="group" aria-label="Secção">
        {Object.values(SECTIONS).map(s => <button key={s.id} aria-pressed={section === s.id} onClick={() => setSection(s.id)}>{s.name}</button>)}
      </div>

      <NewCategory section={section} count={cats.length} existing={cats} onSave={row => act(() => saveCategory(row))} busy={busy} />

      {err && <p className="msg err" role="alert">{err}</p>}
      <div className="card" style={{ padding: "4px 16px" }}>
        {cats.length === 0 && <p className="muted" style={{ padding: "12px 0" }}>Sem categorias nesta secção.</p>}
        {cats.map((c, i) => (
          <CatRow key={c.id} c={c} first={i === 0} last={i === cats.length - 1} busy={busy}
            onUp={() => act(() => move(i, -1))} onDown={() => act(() => move(i, 1))}
            onRename={name => act(() => patchCategory(c.id, { name: name.trim() }))}
            onToggle={() => act(() => patchCategory(c.id, { visible: !c.visible }))}
            onDelete={() => act(() => deleteCategory(c))} />
        ))}
      </div>
      <p className="muted" style={{ fontSize: 14 }}>O endereço de cada categoria no site não muda quando lhe muda o nome, para não estragar ligações já partilhadas.</p>
    </div>
  );
}

function NewCategory({ section, count, existing, onSave, busy }) {
  const [name, setName] = useState("");
  const slug = slugify(name);
  const clash = existing.some(c => c.slug === slug);
  return (
    <form className="card row" style={{ alignItems: "end" }} onSubmit={e => { e.preventDefault(); if (name.trim() && !clash) { onSave({ section, name, slug, sort: count }); setName(""); } }}>
      <div className="f" style={{ flex: 1, minWidth: 200 }}>
        <label htmlFor="nc">Nova categoria em {SECTIONS[section].name}</label>
        <input id="nc" value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Dia da Mãe" maxLength={80} />
      </div>
      <button className="b primary" disabled={busy || !name.trim() || clash}>Criar categoria</button>
      {clash && <p className="msg err" style={{ width: "100%" }}>Já existe uma categoria com este nome.</p>}
    </form>
  );
}

function CatRow({ c, first, last, busy, onUp, onDown, onRename, onToggle, onDelete }) {
  const [mode, setMode] = useState(null); // "rename" | "delete"
  const [name, setName] = useState(c.name);
  return (
    <div style={{ borderBottom: "1px solid var(--ply-line)" }}>
      <div className="cat-row" style={{ borderBottom: 0 }}>
        {c.cover ? <img src={imageUrl(c.cover.thumb_path)} alt="" /> : <span className="ph" />}
        <div>
          <span className="nm">{c.name}</span>{!c.visible && <span className="hidden-tag">escondida</span>}
          <div className="muted" style={{ fontSize: 14 }}>{plural(c.images.length, "foto", "fotos")}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-b" disabled={busy || first} onClick={onUp} aria-label={`Subir ${c.name}`}>↑</button>
          <button className="icon-b" disabled={busy || last} onClick={onDown} aria-label={`Descer ${c.name}`}>↓</button>
        </div>
      </div>
      {mode === null && (
        <div className="row" style={{ paddingBottom: 12, gap: 8 }}>
          <button className="b small" onClick={() => setMode("rename")}>Mudar nome</button>
          <button className="b small" disabled={busy} onClick={onToggle}>{c.visible ? "Esconder do site" : "Mostrar no site"}</button>
          <button className="b small danger" onClick={() => setMode("delete")}>Apagar</button>
        </div>
      )}
      {mode === "rename" && (
        <form className="row" style={{ paddingBottom: 12, alignItems: "end" }} onSubmit={e => { e.preventDefault(); if (name.trim()) { onRename(name); setMode(null); } }}>
          <div className="f" style={{ flex: 1, minWidth: 180 }}><label htmlFor={`rn-${c.id}`}>Novo nome</label><input id={`rn-${c.id}`} value={name} onChange={e => setName(e.target.value)} maxLength={80} autoFocus /></div>
          <button className="b primary small" disabled={!name.trim()}>Guardar nome</button>
          <button type="button" className="b small" onClick={() => { setMode(null); setName(c.name); }}>Cancelar</button>
        </form>
      )}
      {mode === "delete" && (
        <div className="msg err stack" style={{ gap: 10, marginBottom: 12 }}>
          <span>
            Apagar a categoria {c.name}
            {c.images.length > 0 ? ` e as suas ${plural(c.images.length, "foto", "fotos")}` : ""}? Não pode ser recuperado.
            {c.images.length > 0 && " Se quiser guardar as fotos, mude-as primeiro para outra categoria, ou esconda a categoria em vez de a apagar."}
          </span>
          <div className="row">
            <button className="b" onClick={() => setMode(null)}>Cancelar</button>
            <button className="b danger solid" disabled={busy} onClick={onDelete}>Apagar categoria</button>
          </div>
        </div>
      )}
    </div>
  );
}
