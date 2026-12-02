import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getCatalog, getReviews } from "../../lib/api.js";
import { imageUrl } from "../../lib/supabase.js";

export function Header() {
  return (
    <header className="site-header ply">
      <div className="wrap">
        <Link to="/" aria-label="Ideias Maravilha, página inicial">
          <img className="brand" src="/logo.png" alt="Ideias Maravilha" width="520" height="344" />
        </Link>
        <nav className="nav" aria-label="Principal">
          <NavLink to="/madeira">Madeira</NavLink>
          <NavLink to="/epoxi">Epóxi</NavLink>
          <NavLink to="/avaliacoes">Avaliações</NavLink>
          <NavLink to="/contacto">Contacto</NavLink>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span>© {new Date().getFullYear()} Ideias Maravilha</span>
        <span>Site feito por Rafael Maia</span>
      </div>
    </footer>
  );
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Ideias Maravilha` : "Ideias Maravilha · Prendas personalizadas em madeira e resina epóxi";
  }, [title]);
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/** Carrega dados com estado de carregamento/erro. */
function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let alive = true;
    setState(s => ({ ...s, loading: true }));
    fn().then(data => alive && setState({ data, error: null, loading: false }))
        .catch(error => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
  }, deps);
  return state;
}

export const useCatalog = () => useAsync(() => getCatalog(), []);
export function useReviews() {
  const [n, setN] = useState(0);
  const s = useAsync(() => getReviews(), [n]);
  return { ...s, reload: () => setN(x => x + 1) };
}

export function Thumb({ img, alt, ...rest }) {
  return <img src={imageUrl(img?.thumb_path)} alt={alt} loading="lazy" decoding="async" {...rest} />;
}

export function Stars({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} de 5 estrelas`}>
      {"★".repeat(value)}<span className="off">{"★".repeat(5 - value)}</span>
    </span>
  );
}

export function LoadError({ error }) {
  return <p className="empty">Não foi possível carregar o conteúdo ({error?.message}). Recarregue a página daqui a pouco.</p>;
}
