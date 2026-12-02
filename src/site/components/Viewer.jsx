import { useEffect, useRef, useState } from "react";
import { imageUrl } from "../../lib/supabase.js";

/** Visor de fotos em ecrã inteiro: teclado, gestos de deslizar e botões. */
export function useViewer(images, label) {
  const [index, setIndex] = useState(null);
  const open = i => setIndex(i);
  const node = index === null ? null : (
    <Viewer images={images} index={index} label={label} onIndex={setIndex} onClose={() => setIndex(null)} />
  );
  return { open, node };
}

function Viewer({ images, index, label, onIndex, onClose }) {
  const ref = useRef(null);
  const touch = useRef(null);
  const n = images.length;
  const go = d => onIndex((index + d + n) % n);

  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => {
    const onKey = e => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    // pré-carregar as vizinhas
    [index + 1, index - 1].forEach(i => { const im = images[(i + n) % n]; if (im) new Image().src = imageUrl(im.path); });
    return () => window.removeEventListener("keydown", onKey);
  }, [index]);

  const img = images[index];
  return (
    <dialog ref={ref} className="viewer" onClose={onClose} onCancel={onClose} aria-label={label}>
      <div className="bar top">
        <span className="count">{index + 1} de {n}</span>
        <button onClick={() => ref.current.close()} autoFocus>Fechar</button>
      </div>
      <figure
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => {
          const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        }}
        onClick={e => { if (e.target === e.currentTarget) ref.current.close(); }}
      >
        <img key={img.id} src={imageUrl(img.path)} alt={`${label}, foto ${index + 1}`} />
      </figure>
      {n > 1 && (
        <div className="bar bottom">
          <button onClick={() => go(-1)} aria-label="Foto anterior">Anterior</button>
          <button onClick={() => go(1)} aria-label="Foto seguinte">Seguinte</button>
        </div>
      )}
    </dialog>
  );
}
