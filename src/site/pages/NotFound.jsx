import { Link } from "react-router-dom";
import { useTitle } from "../components/common.jsx";

export default function NotFound() {
  useTitle("Página não encontrada");
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="display" style={{ fontSize: "clamp(56px, 11vw, 128px)" }}>Página não encontrada</h1>
        <p className="lead" style={{ marginTop: 16 }}>Esta página não existe ou foi mudada de sítio.</p>
        <p style={{ marginTop: 24 }}><Link className="btn btn-solid" to="/">Ir para a página inicial</Link></p>
      </div>
    </section>
  );
}
