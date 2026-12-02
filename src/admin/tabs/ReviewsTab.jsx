import { useState } from "react";
import { replyReview, deleteReview } from "../../lib/api.js";
import { formatDate, plural } from "../../lib/text.js";

export default function ReviewsTab({ reviews, reload }) {
  const [onlyOpen, setOnlyOpen] = useState(false);
  if (!reviews) return <p className="muted">A carregar…</p>;
  const open = reviews.filter(r => !r.reply).length;
  const list = onlyOpen ? reviews.filter(r => !r.reply) : reviews;

  return (
    <div className="stack">
      <div>
        <h1 className="h">Avaliações</h1>
        <p className="sub">As avaliações aparecem no site logo que são publicadas. Aqui pode responder ou apagar.</p>
      </div>
      <div className="seg" role="group" aria-label="Filtrar">
        <button aria-pressed={!onlyOpen} onClick={() => setOnlyOpen(false)}>Todas ({reviews.length})</button>
        <button aria-pressed={onlyOpen} onClick={() => setOnlyOpen(true)}>Sem resposta ({open})</button>
      </div>
      {list.length === 0 && <p className="msg info">{onlyOpen ? "Todas as avaliações já têm resposta." : "Ainda não há avaliações."}</p>}
      {list.map(r => <Review key={r.id} r={r} reload={reload} />)}
      {reviews.length > 0 && <p className="muted" style={{ fontSize: 14 }}>{plural(reviews.length, "avaliação", "avaliações")} no total.</p>}
    </div>
  );
}

function Review({ r, reload }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(r.reply || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  async function act(fn) {
    setBusy(true); setErr("");
    try { await fn(); await reload(); setEditing(false); setConfirmDel(false); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <article className="card rv">
      <div className="head">
        <strong>{r.name}</strong>
        <span className="stars" aria-label={`${r.rating} de 5 estrelas`}>{"★".repeat(r.rating)}<span className="off">{"★".repeat(Math.max(0, 5 - r.rating))}</span></span>
        <span className="muted" style={{ fontSize: 14 }}>{formatDate(r.created_at)}</span>
      </div>
      <p style={{ whiteSpace: "pre-wrap" }}>{r.comment}</p>
      {r.reply && !editing && <div className="reply"><strong style={{ fontSize: 14 }}>A sua resposta</strong><p style={{ whiteSpace: "pre-wrap" }}>{r.reply}</p></div>}

      {editing ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="f">
            <label htmlFor={`rp-${r.id}`}>Resposta</label>
            <textarea id={`rp-${r.id}`} value={text} onChange={e => setText(e.target.value)} maxLength={2000} autoFocus />
          </div>
          <div className="row">
            <button className="b primary" disabled={busy || !text.trim()} onClick={() => act(() => replyReview(r.id, text))}>Publicar resposta</button>
            <button className="b" disabled={busy} onClick={() => { setEditing(false); setText(r.reply || ""); }}>Cancelar</button>
            {r.reply && <button className="b danger" disabled={busy} onClick={() => act(() => replyReview(r.id, ""))}>Remover resposta</button>}
          </div>
        </div>
      ) : confirmDel ? (
        <div className="msg err stack" style={{ gap: 10 }}>
          <span>A avaliação de {r.name} é apagada do site e não pode ser recuperada.</span>
          <div className="row">
            <button className="b" onClick={() => setConfirmDel(false)}>Cancelar</button>
            <button className="b danger solid" disabled={busy} onClick={() => act(() => deleteReview(r.id))}>Apagar avaliação</button>
          </div>
        </div>
      ) : (
        <div className="row">
          <button className="b small" onClick={() => setEditing(true)}>{r.reply ? "Editar resposta" : "Responder"}</button>
          <button className="b small danger" onClick={() => setConfirmDel(true)}>Apagar</button>
        </div>
      )}
      {err && <p className="msg err" role="alert">{err}</p>}
    </article>
  );
}
