import { useTitle, useReviews, LoadError } from "../components/common.jsx";
import ReviewForm from "../components/ReviewForm.jsx";
import { ReviewItem } from "./Home.jsx";
import { plural } from "../../lib/text.js";

export default function Reviews() {
  useTitle("Avaliações");
  const { data, error, reload } = useReviews();
  const avg = data?.length ? data.reduce((s, r) => s + r.rating, 0) / data.length : null;
  return (
    <>
      <div className="ply">
        <div className="wrap page-head">
          <h1>Avaliações</h1>
          {avg !== null && (
            <p className="lead">
              {avg.toLocaleString("pt-PT", { maximumFractionDigits: 1 })} de 5, em {plural(data.length, "avaliação", "avaliações")} de clientes.
            </p>
          )}
        </div>
      </div>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap reviews-layout">
          <div>
            {error && <LoadError error={error} />}
            {data && !data.length && <p className="empty">Ainda não há avaliações. A sua pode ser a primeira.</p>}
            <ul className="review-list">{data?.map(r => <ReviewItem key={r.id} r={r} />)}</ul>
          </div>
          <ReviewForm onDone={reload} />
        </div>
      </section>
    </>
  );
}
