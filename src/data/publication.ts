/**
 * Publication metadata shown in the site footer.
 *
 * To fill in once available:
 *  - `PUBLICATION.doi`     → e.g. '10.1000/xyz123' (enables the DOI link and "How to cite")
 *  - `PUBLICATION.journal` / `PUBLICATION.year`
 *  - per author `orcid`    → the 16-digit iD, e.g. '0000-0002-1825-0097'
 *  - per author `photo`    → drop the image in `public/authors/` and use '/authors/<file>.jpg'
 * Anything left empty is simply not rendered (initials replace a missing photo).
 */

export interface Author {
  given: string;
  family: string;
  /** Affiliation keys into AFFILIATIONS */
  affiliations: ('a' | 'b' | 'c')[];
  orcid?: string;
  photo?: string;
  equalContribution?: boolean;
  corresponding?: boolean;
}

export const PUBLICATION = {
  title:
    'From waste to resource: BIOGREEN, the new metric for strengthening the biomass-based circular economy',
  journal: '' as string,
  year: '' as string,
  doi: '' as string,
};

export const AFFILIATIONS: Record<'a' | 'b' | 'c', string> = {
  a: 'São Paulo State University (UNESP), IBILCE — Department of Chemistry, São José do Rio Preto, Brazil',
  b: 'São Paulo State University (UNESP), IBILCE — Department of Computer Science, São José do Rio Preto, Brazil',
  c: 'University of Porto (UP), Faculty of Pharmacy — LAQV-REQUIMTE, Porto, Portugal',
};

export const AUTHORS: Author[] = [
  { given: 'Suelen A.', family: 'Mondek', affiliations: ['a'], equalContribution: true },
  { given: 'Gabriela A.', family: 'Nogueira', affiliations: ['a'], equalContribution: true },
  { given: 'Tais A.', family: 'de Souza', affiliations: ['a'] },
  { given: 'Thamily L.', family: 'Uzan', affiliations: ['a'] },
  { given: 'Alex R. R.', family: 'Sant’Anna', affiliations: ['b'] },
  { given: 'Rafaela S.', family: 'Lamarca', affiliations: ['a'] },
  { given: 'Sara C.', family: 'Cunha', affiliations: ['c'] },
  { given: 'José O.', family: 'Fernandes', affiliations: ['c'] },
  { given: 'Mario H.', family: 'Gonzalez', affiliations: ['a'], corresponding: true },
];

export function authorFullName(a: Author): string {
  return `${a.given} ${a.family}`;
}

function initialsOf(given: string): string {
  return given
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w[0]}.`)
    .join(' ');
}

/** "Family, G. I." */
export function authorCitationName(a: Author): string {
  return `${a.family}, ${initialsOf(a.given)}`;
}

/** Plain-text reference; null until a DOI exists (a citation without one would be incomplete). */
export function buildCitation(): string | null {
  if (!PUBLICATION.doi.trim()) return null;
  const names = AUTHORS.map(authorCitationName).join('; ');
  const venue = [PUBLICATION.journal.trim(), PUBLICATION.year.trim()].filter(Boolean).join(', ');
  return `${names}. ${PUBLICATION.title}.${venue ? ` ${venue}.` : ''} https://doi.org/${PUBLICATION.doi.trim()}`;
}
