/** "1 link" / "2 links": singular só para 1 (0 vai no plural: "0 links"), sem "(s)". */
export function plural(n, singular, pluralForma) {
  return `${n} ${n === 1 ? singular : pluralForma}`;
}
