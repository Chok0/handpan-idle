// Formatage des nombres et des durées pour l'interface V2 (français).

/** Le symbole Pancoin (₱ dessiné par l'artisan), en ligne dans le texte : il prend la couleur
 *  du texte (masque CSS, css/v2/jeu.css `.pancoin`). Décoratif : la somme se lit sans lui. */
export const PANCOIN = '<i class="pancoin" aria-hidden="true"></i>';

const SUFFIXES = [
  [1e15, ' Bd'], [1e12, ' Bn'], [1e9, ' Md'], [1e6, ' M'], [1e3, ' k'],
];

/** 1234 → « 1,23 k » ; 5 600 000 → « 5,6 M ». Toujours lisible, jamais « Infinity ». */
export function pans(v) {
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs < 1000) return abs < 10 && !Number.isInteger(v) ? v.toFixed(1).replace('.', ',') : Math.floor(v).toLocaleString('fr-FR');
  if (abs >= 1e18) return v.toExponential(2).replace('.', ',');
  for (const [seuil, s] of SUFFIXES) {
    if (abs >= seuil) {
      const x = v / seuil;
      const chiffres = x >= 100 ? 0 : x >= 10 ? 1 : 2;
      return `${x.toFixed(chiffres).replace('.', ',')}${s}`;
    }
  }
  return String(v);
}

export function duree(s) {
  if (!Number.isFinite(s)) return '—';
  const t = Math.max(0, Math.round(s));
  if (t < 60) return `${t} s`;
  if (t < 3600) return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`;
  const h = Math.floor(t / 3600);
  const m = Math.round((t % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
