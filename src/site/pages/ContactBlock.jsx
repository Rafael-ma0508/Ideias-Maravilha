import { SECTIONS } from "../../lib/config.js";

export default function ContactBlock({ heading = "h2" }) {
  const H = heading;
  return (
    <section className="section" id="contacto" aria-labelledby="ct">
      <div className="wrap">
        <H className={heading === "h1" ? "display" : "h2"} id="ct" style={heading === "h1" ? { fontSize: "clamp(56px, 11vw, 128px)" } : undefined}>Contacto</H>
        <p className="lead" style={{ margin: "16px 0 36px" }}>
          Diga-nos o que quer, para quando, e o nome ou a data a gravar. Respondemos com o preço e o prazo.
        </p>
        <div className="contact-grid">
          {Object.values(SECTIONS).map(sec => (
            <div key={sec.id}>
              <h3><span className={`mark ${sec.id}`} aria-hidden="true" />{sec.name}, com {sec.who === "Gi" ? "a" : "o"} {sec.who}</h3>
              <ul className="contact-list">
                {sec.contacts.map(c => (
                  <li key={c.href}>
                    <a href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      <span>{c.kind}</span><span>{c.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
