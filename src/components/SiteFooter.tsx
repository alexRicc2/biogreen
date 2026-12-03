import { useState } from 'react';
import {
  AFFILIATIONS,
  AUTHORS,
  PUBLICATION,
  authorFullName,
  buildCitation,
  type Author,
} from '../data/publication';
import { GITHUB_REPO } from '../utils/githubReleases';

const AVATAR_COLORS = ['#0F766E', '#15803D', '#1D4ED8', '#C2410C', '#7C3AED', '#BE185D'];

function Avatar({ author, index }: { author: Author; index: number }) {
  const name = authorFullName(author);
  if (author.photo) {
    return (
      <img
        src={author.photo}
        alt={name}
        width={56}
        height={56}
        loading="lazy"
        className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white/30"
      />
    );
  }
  const initials = `${author.given[0]}${author.family.replace(/^de /, '')[0]}`;
  return (
    <span
      aria-hidden
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white ring-2 ring-white/30"
      style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
    >
      {initials}
    </span>
  );
}

function OrcidLink({ orcid, name }: { orcid: string; name: string }) {
  return (
    <a
      href={`https://orcid.org/${orcid}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`ORCID of ${name}`}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-100 hover:text-white"
    >
      <span
        aria-hidden
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#A6CE39] text-[8px] font-bold text-white"
      >
        iD
      </span>
      {orcid}
    </a>
  );
}

export default function SiteFooter() {
  const [copied, setCopied] = useState(false);
  const citation = buildCitation();
  const doi = PUBLICATION.doi.trim();
  const usedAffiliations = (['a', 'b', 'c'] as const).filter((k) =>
    AUTHORS.some((a) => a.affiliations.includes(k)),
  );

  const copy = async () => {
    if (!citation) return;
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy the reference:', citation);
    }
  };

  return (
    <footer className="mt-10 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-emerald-50">
      <div className="h-1 bg-gradient-to-r from-lime-400 via-emerald-400 to-teal-400" />
      <div className="mx-auto max-w-[1400px] space-y-8 px-3 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="min-w-0 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              <span className="text-lime-300">BIO</span>mass <span className="text-lime-300">GREEN</span>ness
            </h2>
            <p className="text-sm leading-relaxed text-emerald-100">{PUBLICATION.title}</p>
            {doi ? (
              <p className="text-sm">
                DOI:{' '}
                <a
                  href={`https://doi.org/${doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-lime-300 underline underline-offset-2 hover:text-white"
                >
                  {doi}
                </a>
              </p>
            ) : (
              <p className="text-xs text-emerald-200">DOI will be shown here once the article is published.</p>
            )}
            <div>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-lime-300">
                How to cite
              </h3>
              {citation ? (
                <>
                  <p className="rounded-md bg-black/20 p-3 text-xs leading-relaxed break-words text-emerald-50">
                    {citation}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copy()}
                    className="mt-2 rounded-md bg-lime-300 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-lime-200"
                  >
                    {copied ? 'Copied' : 'Copy reference'}
                  </button>
                </>
              ) : (
                <p className="text-xs text-emerald-200">
                  The citation will be available once the article is published.
                </p>
              )}
            </div>
            <p className="pt-1 text-xs text-emerald-200">
              Source code:{' '}
              <a
                href={`https://github.com/${GITHUB_REPO}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white"
              >
                github.com/{GITHUB_REPO}
              </a>
            </p>
          </section>

          <section className="min-w-0">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-lime-300">Authors</h3>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {AUTHORS.map((a, i) => {
                const name = authorFullName(a);
                return (
                  <li key={name} className="flex min-w-0 items-center gap-3">
                    <Avatar author={a} index={i} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold break-words text-white">
                        {name}
                        <sup className="ml-0.5 text-[10px] font-medium text-emerald-200">
                          {a.affiliations.join(',')}
                          {a.equalContribution ? ' †' : ''}
                          {a.corresponding ? ' *' : ''}
                        </sup>
                      </p>
                      {a.orcid && <OrcidLink orcid={a.orcid} name={name} />}
                    </div>
                  </li>
                );
              })}
            </ul>
            <ul className="mt-4 space-y-1 text-[11px] text-emerald-200">
              {usedAffiliations.map((k) => (
                <li key={k}>
                  <sup>{k}</sup> {AFFILIATIONS[k]}
                </li>
              ))}
              <li>† Equal contribution · * Corresponding author</li>
            </ul>
          </section>
        </div>
      </div>
    </footer>
  );
}
