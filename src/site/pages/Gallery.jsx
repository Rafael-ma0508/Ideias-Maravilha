import { Link, useParams } from "react-router-dom";
import { SECTIONS } from "../../lib/config.js";
import { plural } from "../../lib/text.js";
import { Thumb, useCatalog, useTitle, LoadError } from "../components/common.jsx";
import { useViewer } from "../components/Viewer.jsx";
import NotFound from "./NotFound.jsx";

export function SectionPage({ section }) {
  const sec = SECTIONS[section];
  useTitle(sec.name);
  const { data, error } = useCatalog();
  const cats = data?.categories.filter(c => c.section === section && c.visible && c.images.length) ?? [];
  return (
    <>
      <div className={section === "epoxi" ? "resin-band" : "ply"}>
        <div className="wrap page-head">
          <h1><span className={`mark ${section}`} aria-hidden="true" />{sec.name}</h1>
          <p className="lead">{sec.blurb}</p>
        </div>
      </div>
      <section className="section" style={{ paddingTop: 44 }}>
        <div className="wrap">
          {error && <LoadError error={error} />}
          <div className="cat-tiles">
            {!data && !error && Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: "4/3" }} />)}
            {cats.map(c => (
              <Link key={c.id} to={`/${section}/${c.slug}`}>
                <Thumb img={c.cover} alt="" />
                <h2>{c.name}</h2>
                <p>{plural(c.images.length, "foto", "fotos")}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function CategoryPage({ section }) {
  const { slug } = useParams();
  const sec = SECTIONS[section];
  const { data, error } = useCatalog();
  const cat = data?.categories.find(c => c.section === section && c.slug === slug && c.visible);
  useTitle(cat ? `${cat.name} em ${sec.name.toLowerCase()}` : sec.name);
  const viewer = useViewer(cat?.images ?? [], cat?.name ?? "");

  if (data && !cat) return <NotFound />;
  return (
    <>
      <div className={section === "epoxi" ? "resin-band" : "ply"}>
        <div className="wrap page-head">
          <p className="crumbs"><Link to={`/${section}`}>{sec.name}</Link></p>
          <h1>{cat?.name ?? " "}</h1>
          {cat && <p className="lead">{plural(cat.images.length, "foto", "fotos")}. Toque numa foto para a ver em grande.</p>}
        </div>
      </div>
      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          {error && <LoadError error={error} />}
          <div className="photo-grid">
            {!data && !error && Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton" />)}
            {cat?.images.map((img, i) => (
              <button key={img.id} onClick={() => viewer.open(i)} aria-label={`Ver foto ${i + 1} em grande`}>
                <Thumb img={img} alt="" />
              </button>
            ))}
          </div>
          {cat && cat.images.length === 0 && <p className="empty">Ainda não há fotos nesta categoria.</p>}
          <p style={{ marginTop: 40 }}>
            Gostou de alguma? <Link to="/contacto">Peça a sua versão personalizada.</Link>
          </p>
        </div>
      </section>
      {viewer.node}
    </>
  );
}
