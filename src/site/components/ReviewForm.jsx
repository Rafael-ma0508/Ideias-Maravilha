import { useState } from "react";
import { addReview } from "../../lib/api.js";

export default function ReviewForm({ onDone }) {
  const [f, setF] = useState({ name: "", rating: 0, comment: "", website: "" });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = k => e => setF(s => ({ ...s, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (f.website) return; // armadilha para robôs
    if (f.name.trim().length < 2) return setStatus({ err: "Escreva o seu nome." });
    if (!f.rating) return setStatus({ err: "Escolha uma nota de 1 a 5 estrelas." });
    if (f.comment.trim().length < 3) return setStatus({ err: "Escreva um comentário." });
    setBusy(true); setStatus(null);
    try {
      await addReview(f);
      setF({ name: "", rating: 0, comment: "", website: "" });
      setStatus({ ok: "Obrigado! A sua avaliação já está publicada." });
      onDone?.();
    } catch (err) {
      setStatus({ err: err.message });
    } finally { setBusy(false); }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h2>Deixe a sua avaliação</h2>
      <div className="field">
        <label htmlFor="rv-name">Nome</label>
        <input id="rv-name" value={f.name} onChange={set("name")} maxLength={80} autoComplete="name" />
      </div>
      <fieldset className="field">
        <legend>Nota</legend>
        <div className="star-input">
          {[1, 2, 3, 4, 5].map(n => (
            <span key={n}>
              <input type="radio" name="rating" id={`rv-s${n}`} value={n} checked={f.rating === n} onChange={() => setF(s => ({ ...s, rating: n }))} />
              <label htmlFor={`rv-s${n}`} className={n <= f.rating ? "on" : ""} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}>★</label>
            </span>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="rv-comment">Comentário</label>
        <textarea id="rv-comment" value={f.comment} onChange={set("comment")} maxLength={2000} />
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="rv-web">Não preencher</label>
        <input id="rv-web" tabIndex={-1} value={f.website} onChange={set("website")} autoComplete="off" />
      </div>
      <button className="btn btn-solid" disabled={busy}>{busy ? "A publicar…" : "Publicar avaliação"}</button>
      {status?.ok && <p className="note ok" role="status">{status.ok}</p>}
      {status?.err && <p className="note err" role="alert">{status.err}</p>}
    </form>
  );
}
