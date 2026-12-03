# Draft: Supporting Information

The paper's note says: tables with the metric applied to the 44 selected
articles, complementary figures, and the whole creation process of the Python
program plus the code.

## S1. BIOGREEN scoring of the selected articles
- Table S1. Per-article scores for the 44 articles: id, reference, material,
  Criteria 1-12 level (or N/A / A-NC), S_global. Template: S1_article_scores_template.csv
- Table S2. Scores for the 12 natively quantified studies next to their
  author-reported E-factor / PMI / LCA values (the head-to-head comparison in 2.2).
- Table S3. Frequency of N/A and A-NC per criterion (shows which data are
  omitted most; supports the "reporting omissions" claim).
- State per row who scored it and the data source (paper section/SI page), so
  scores can be audited.

## S2. Complementary figures
- Figure S1. Pictograms of representative routes (best, median, worst).
- Figure S2. Distribution of S_global across the articles.
- Figure S3. Heatmap of criterion scores by article.
- Figure S4. Screenshots of the web and desktop tool.

## S3. Software development and code
- S3.1 Design: rubric v2.0 -> fixed levels, weights, N/A and A-NC handling,
  Criterion 2 (distance + water) and Criterion 8 (E-factor/PMI/masses) inputs.
- S3.2 Implementation: web app (Astro, React), desktop app (Tauri), Python
  reference engine used to cross-check the calculator.
- S3.3 Verification: 19 unit tests; 30,000-route parity test between the
  web calculator, the Python engine and an independent implementation of the
  rubric tables (0 mismatches).
- S3.4 Worked example reproducing one article's score step by step.
- S3.5 Availability: repository URL, Zenodo DOI, licence, version tag (v2.0.0),
  how to run the Python engine.

## S4. Full rubric
- Complete level tables for the 12 criteria exactly as in the app (useful if
  the main-text table is condensed).

## Things to fix in the main paper because of this
1. Data Availability Statement currently says "no new datasets were generated".
   That contradicts S1-S3 and the software. Replace with: data and code are in
   the Supporting Information and at [Zenodo DOI].
2. Sec 2.1 counts disagree (14/42 vs 12/44, total 56). Settle before building S1.
3. Sec 3.4 says criteria use a "continuous or stepwise scale". The tool now
   allows only the fixed table levels; change to "fixed levels".
4. Replace "Alex" in Author Contributions with the full name as on the ORCID.
