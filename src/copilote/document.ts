export type DocBlock = {
  id: string;
  title: string;
  body: string;
};

/** Contrat d'exemple, rendu comme un PDF à fort contraste. */
export const SAMPLE_CONTRACT: readonly DocBlock[] = Object.freeze([
  Object.freeze({
    id: 'titre',
    title: 'Contrat de prestation',
    body: 'Document local, lisible au volant. Aucun envoi réseau.',
  }),
  Object.freeze({
    id: 'parties',
    title: 'Parties',
    body: 'Le conducteur et le client conviennent d’une intervention sur site.',
  }),
  Object.freeze({
    id: 'nom',
    title: 'Champ Nom',
    body: 'Nom : à dicter.',
  }),
  Object.freeze({
    id: 'date',
    title: 'Champ Date',
    body: 'Date : à dicter.',
  }),
  Object.freeze({
    id: 'clauses',
    title: 'Clauses',
    body: 'Le travail est décrit à l’oral. Le conducteur ne touche pas l’écran pour lire, zoomer ou descendre dans le document.',
  }),
  Object.freeze({
    id: 'signature',
    title: 'Section signature',
    body: 'Zone de signature. La confirmation vocale viendra avant toute apposition.',
  }),
]);

const ANCHORS = new Map<string, number>();
const last = SAMPLE_CONTRACT.length - 1;
for (let i = 0; i < SAMPLE_CONTRACT.length; i++) {
  ANCHORS.set(SAMPLE_CONTRACT[i].id, last === 0 ? 0 : i / last);
}

/** Position 0–1 d'une section. Null si l'identifiant n'existe pas. */
export function scrollAnchor(id: string): number | null {
  const value = ANCHORS.get(id);
  return value == null ? null : value;
}

const SAMPLE_SPEECH = SAMPLE_CONTRACT.map((block) => block.title + '. ' + block.body).join(' ');

export function documentSpeech(blocks: readonly DocBlock[] = SAMPLE_CONTRACT): string {
  if (blocks === SAMPLE_CONTRACT) return SAMPLE_SPEECH;
  return blocks.map((block) => block.title + '. ' + block.body).join(' ');
}
