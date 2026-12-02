import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SECTIONS } from "../../lib/config.js";
import { formatDate, plural } from "../../lib/text.js";
import { Thumb, Stars, useCatalog, useReviews, useTitle, LoadError } from "../components/common.jsx";
import { useViewer } from "../components/Viewer.jsx";
import Contact from "./ContactBlock.jsx";

export default function Home() {
  useTitle(null);
  const { data, error } = useCatalog();
  const reviews = useReviews();
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    // O corte a laser do título só acontece uma vez por visita.
    if (!sessionStorageGet("cut")) { setAnimate(true); sessionStorageSet("cut", "1"); }
  }, []);

  const featured = data ? (data.featured.length ? data.featured : data.categories.filter(c => c.visible && c.cover).map(c => c.cover)).slice(0, 12) : [];
  const viewer = useViewer(featured, "Trabalhos escolhidos");

  return (
    <>
      <section className={`hero ply${animate ? " animate" : ""}`}>
        <div className="wrap">
          <div>
            <h1>
              <span className="sr-only">Prendas com nome.</span>
              <svg className="hero-title" viewBox="-2 2 832 334" aria-hidden="true">
                <text className="cut" x="0" y="150">Prendas</text>
                <text className="cut" x="0" y="328">com nome.</text>
              </svg>
            </h1>
            <p className="lead">
              Peças em madeira cortadas e gravadas a laser pelo Marco, e peças em resina epóxi feitas pela Gi.
              Cada uma leva o nome, a data ou o desenho que nos pedir.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-solid" to="/contacto">Fazer um pedido</Link>
              <a className="btn" href="#ocasioes">Ver trabalhos</a>
            </div>
          </div>
          <figure className="hero-photo">
            <img src="/hero.webp" alt="Candeeiro de presença em acrílico com o nome Francisca gravado e estrelas iluminadas" width="937" height="1250" fetchpriority="high" />
            <figcaption>Candeeiro de presença em acrílico, gravado com o nome da criança.</figcaption>
          </figure>
        </div>
      </section>

      <section className="section" id="ocasioes">
        <div className="wrap">
          {error && <LoadError error={error} />}
          <div className="sections-grid">
            {Object.values(SECTIONS).map(sec => {
              const cats = data?.categories.filter(c => c.section === sec.id && c.visible && c.images.length) ?? [];
              return (
                <div key={sec.id}>
                  <div className="section-head">
                    <h2 className="h2"><span className={`mark ${sec.id}`} aria-hidden="true" />{sec.name}</h2>
                    <Link to={`/${sec.id}`}>Ver tudo</Link>
                  </div>
                  <p className="section-blurb">{sec.blurb}</p>
                  <ul className="occasions">
                    {!data && !error && Array.from({ length: 6 }, (_, i) => <li key={i}><div className="skeleton" style={{ aspectRatio: "auto", height: 56, margin: "10px 0" }} /></li>)}
                    {cats.map(c => (
                      <li key={c.id}>
                        <Link to={`/${sec.id}/${c.slug}`}>
                          <Thumb img={c.cover} alt="" width="56" height="56" />
                          <span className="name">{c.name}</span>
                          <span className="count">{c.images.length}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section ply" aria-labelledby="escolhidos">
          <div className="wrap">
            <h2 className="h2" id="escolhidos" style={{ marginBottom: 28 }}>Alguns trabalhos</h2>
            <div className="photo-grid strip">
              {featured.map((img, i) => (
                <button key={img.id} onClick={() => viewer.open(i)} aria-label={`Ver foto ${i + 1} em grande`}>
                  <Thumb img={img} alt="" />
                </button>
              ))}
            </div>
          </div>
          {viewer.node}
        </section>
      )}

      <section className="section">
        <div className="wrap workshop">
          <img src="/maquina1.webp" alt="Máquina de corte a laser instalada num reboque" loading="lazy" width="1400" height="1050" />
          <div>
            <h2 className="h2" style={{ marginBottom: 18 }}>A oficina</h2>
            <p className="lead">A madeira é cortada e gravada numa máquina laser, o que permite fazer letras finas, nomes e desenhos com muito detalhe, em pequenas ou grandes quantidades.</p>
            <p className="muted">As peças em resina são vazadas à mão, uma a uma, com flores, brilhantes, fotografias ou recordações que nos entregar.</p>
          </div>
        </div>
      </section>

      <section className="section ply" aria-labelledby="av">
        <div className="wrap">
          <div className="section-head">
            <h2 className="h2" id="av">Avaliações</h2>
            <Link to="/avaliacoes">Ler todas e avaliar</Link>
          </div>
          <ReviewSummary {...reviews} />
        </div>
      </section>

      <Contact />
    </>
  );
}

function ReviewSummary({ data, error }) {
  if (error) return <LoadError error={error} />;
  if (!data) return null;
  if (!data.length) return <p className="empty">Ainda não há avaliações. <Link to="/avaliacoes">Seja o primeiro a avaliar.</Link></p>;
  const avg = data.reduce((s, r) => s + r.rating, 0) / data.length;
  return (
    <>
      <div className="score">
        <strong>{avg.toLocaleString("pt-PT", { maximumFractionDigits: 1 })}</strong>
        <span>de 5, em {plural(data.length, "avaliação", "avaliações")}</span>
      </div>
      <ul className="review-list">
        {data.slice(0, 3).map(r => <ReviewItem key={r.id} r={r} />)}
      </ul>
    </>
  );
}

export function ReviewItem({ r }) {
  return (
    <li className="review">
      <header>
        <span className="who">{r.name}</span>
        <Stars value={r.rating} />
        <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
      </header>
      <p>{r.comment}</p>
      {r.reply && <div className="reply"><b>Resposta da Ideias Maravilha</b>{r.reply}</div>}
    </li>
  );
}

function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }
function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch { /* sem armazenamento */ } }
