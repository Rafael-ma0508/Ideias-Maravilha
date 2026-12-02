import { useCallback, useEffect, useState } from "react";
import { getSession, onAuthChange, signIn, signOut, checkIsAdmin, getCatalog, getReviews } from "../lib/api.js";
import { MOCK } from "../lib/config.js";
import PhotosTab from "./tabs/PhotosTab.jsx";
import ReviewsTab from "./tabs/ReviewsTab.jsx";
import CategoriesTab from "./tabs/CategoriesTab.jsx";
import ImportTab from "./tabs/ImportTab.jsx";

export default function AdminApp() {
  const [session, setSession] = useState(undefined);
  const [allowed, setAllowed] = useState(null);

  useEffect(() => {
    getSession().then(setSession);
    return onAuthChange(setSession);
  }, []);

  useEffect(() => {
    if (!session) { setAllowed(null); return; }
    checkIsAdmin().then(setAllowed).catch(() => setAllowed(false));
  }, [session]);

  if (session === undefined) return null;
  if (!session) return <Login onIn={setSession} />;
  if (allowed === null) return <p className="a-wrap" style={{ paddingTop: 40 }}>A verificar o acesso…</p>;
  if (!allowed) return (
    <div className="login"><div className="card">
      <p className="msg err">A conta {session.user.email} não tem acesso à gestão do site.</p>
      <button className="b" onClick={async () => { await signOut(); setSession(null); }}>Sair</button>
    </div></div>
  );
  return <Dashboard onOut={async () => { await signOut(); setSession(null); }} />;
}

function Login({ onIn }) {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { onIn(await signIn(email, pwd)); }
    catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <img src="/logo.png" alt="Ideias Maravilha" />
        <h1 className="h" style={{ textAlign: "center" }}>Gestão do site</h1>
        {MOCK && <p className="msg info">Modo de demonstração: qualquer email e palavra-passe servem.</p>}
        <div className="f"><label htmlFor="em">Email</label><input id="em" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="f"><label htmlFor="pw">Palavra-passe</label><input id="pw" type="password" autoComplete="current-password" value={pwd} onChange={e => setPwd(e.target.value)} required /></div>
        <button className="b primary wide" disabled={busy}>{busy ? "A entrar…" : "Entrar"}</button>
        {err && <p className="msg err" role="alert">{err}</p>}
      </form>
    </div>
  );
}

const TABS = [
  { id: "fotos", label: "Fotos" },
  { id: "avaliacoes", label: "Avaliações" },
  { id: "categorias", label: "Categorias" },
  { id: "importar", label: "Importar" },
];

function Dashboard({ onOut }) {
  const [tab, setTab] = useState(() => location.hash.slice(1) || "fotos");
  const [catalog, setCatalog] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [loadErr, setLoadErr] = useState("");

  const reloadCatalog = useCallback(() => getCatalog({ fresh: true }).then(setCatalog).catch(e => setLoadErr(e.message)), []);
  const reloadReviews = useCallback(() => getReviews().then(setReviews).catch(e => setLoadErr(e.message)), []);
  useEffect(() => { reloadCatalog(); reloadReviews(); }, []);
  useEffect(() => { history.replaceState(null, "", "#" + tab); }, [tab]);

  const unanswered = reviews?.filter(r => !r.reply).length ?? 0;

  return (
    <>
      <header className="a-top">
        <div className="a-wrap">
          <img src="/logo.png" alt="" />
          <span className="title">Gestão</span>
          <a href="/" target="_blank" rel="noopener">Ver site</a>
          <button className="link" onClick={onOut}>Sair</button>
        </div>
      </header>
      <nav className="a-tabs" role="tablist" aria-label="Secções da gestão">
        {TABS.map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}{t.id === "avaliacoes" && unanswered > 0 && <span className="badge" aria-label={`${unanswered} sem resposta`}>{unanswered}</span>}
          </button>
        ))}
      </nav>
      <main className="a-main">
        <div className="a-wrap">
          {loadErr && <p className="msg err" style={{ marginBottom: 16 }}>Erro ao carregar: {loadErr}</p>}
          {tab === "fotos" && <PhotosTab catalog={catalog} reload={reloadCatalog} />}
          {tab === "avaliacoes" && <ReviewsTab reviews={reviews} reload={reloadReviews} />}
          {tab === "categorias" && <CategoriesTab catalog={catalog} reload={reloadCatalog} />}
          {tab === "importar" && <ImportTab reloadCatalog={reloadCatalog} />}
        </div>
      </main>
    </>
  );
}
