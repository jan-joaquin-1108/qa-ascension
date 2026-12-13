# ISTQB reference documents

These are the official ISTQB documents that QA Ascension's educational content is built from. `manifest.json` pins every document by URL, version and SHA-256. The PDFs themselves are not committed (see [Copyright](#copyright)), so after cloning, restore them:

```sh
npm run references:restore
```

## Certifications

| Id | Certification | Pinned syllabus | Latest official (checked 2026-12-13) | Content status |
|---|---|---|---|---|
| `ctfl` | Certified Tester Foundation Level | v4.0.1 | v4.0.1 | ready |
| `ct-ai` | AI Testing | v2.0 | v2.0 | roadmap |
| `ct-genai` | Testing with Generative AI | v1.1 | v1.1 | roadmap |
| `ctal-tae` | Advanced Level Test Automation Engineering | v2.0 | v2.0 | roadmap |
| `ctal-tm` | Advanced Level Test Management | v3.0 | v3.0 | roadmap |
| `ct-qdo` | Quality in DevOps | v1.0 | v1.0 | roadmap |
| `ct-tas` | Test Automation Strategy | v1.0 | v1.0 | roadmap |
| `ct-mat` | Mobile Application Testing | v1.0 (2019) | v1.0 (2019) | roadmap |

Each certification folder (`<id>/<version>/`) holds its syllabus, sample exam questions and answers, and any release notes and accreditation guidelines ISTQB publishes for it. `shared/` holds the exam structures and rules and the exam structure tables, which apply to every certification.

43 documents in total. Each one was checked as a readable PDF from istqb.org, and its title, version, language (English) and date were read from the document text, not the filename.

## Version notes

None of the eight certifications has a newer official version than the pinned one. Some supporting documents don't match their syllabus version exactly:

- **CTFL:** sample exams A and B (v1.7) state compatibility with syllabus v4.0.1. Sample exams C (v1.6) and D (v1.5) state v4.0. Check any C/D question against the v4.0.1 learning objectives before relying on it. The release notes cover v4.0 only. v4.0.1 is the errata release, and its changes appear only in the syllabus revision history.
- **CT-AI:** the accreditation guidelines linked from the v2.0 page are the 2021 document written for v1.0. CT-AI v1.0 is retiring (English exams until 2027-04-21).
- **CT-GenAI:** the accreditation guidelines are for syllabus v1.0. No v1.1 guidelines are published.
- **CT-MAT:** the syllabus calls itself "Version 2019", with no "v1.0" label. The ISTQB page lists it as "v1.0 2019", and the sample exam states compatibility with "version 2019".
- **CTAL-TM:** the accreditation guidelines file is named `v3.0` (the syllabus version), but the document itself is version 1.0.
- **CT-TAS:** the accreditation guidelines' body heading says "Test Automation Engineering". This is a copy error in the source, and the document's scope is TAS.

Don't mix content from different syllabus versions. Lessons and questions cite the pinned syllabus only.

## Not available

These are recorded in `manifest.json` under `unavailable`. None of them blocks educational content, because each syllabus is the authoritative source.

- **Errata:** ISTQB publishes no separate errata documents for any of the eight. CTFL's corrections are folded into v4.0.1.
- **Release notes:** published only for CTFL (v4.0) and CT-GenAI (v1.1).
- **Glossary:** <https://glossary.istqb.org/> is an interactive web app with no official download. Terms are cited by link: `https://glossary.istqb.org/en_US/search?term=<term>`.

## Script

`scripts/istqb-references.mjs` needs Node 18.17 or later and has no dependencies. Run it through npm:

| Command | What it does | Network |
|---|---|---|
| `npm run references:restore` | Downloads missing or corrupted files and checks each against its pinned SHA-256. Files that already match are skipped. | yes |
| `npm run references:verify` | Checks every local file against its checksum, checks that it is a readable PDF, and checks that its expected title and version text is present. | no |
| `npm run references:check-updates` | Re-reads the official pages and reports new, removed or changed documents. Also scans the ISTQB certification index for unknown pages that may be a new version of a pinned certification. Downloads and replaces nothing. | yes |

Behaviour:
- Downloads only from `istqb.org`. Any other host is refused.
- Network errors, HTTP 429 and 5xx responses, and truncated downloads are retried up to 3 times with backoff.
- If ISTQB now serves a different file than the pinned one, the pinned file is **not** replaced. The new file goes to `.quarantine/` for review and the run fails.
- Exits 0 when everything is in place, 1 when anything needs attention.
- The PDF-readability and text checks use poppler's `pdfinfo` and `pdftotext` when installed (`apt install poppler-utils`). Without them, those checks are skipped and the checksum check still runs.

### Updating a pinned document (maintainers)

When `check-updates` reports a change:

1. Read the new document and decide whether to adopt it. A new syllabus version is a content decision, not a refresh.
2. Re-pin it: `node scripts/istqb-references.mjs pin --repin <key>`.
3. Update the document's `actualVersion`, `publicationDate`, `validation` and `redistribution` in `manifest.json` from the new document's text.
4. Run `npm run references:verify` and commit the manifest.

To add a new document, add an entry with `sha256: null` and the official download URL, then run `node scripts/istqb-references.mjs pin`.

## Copyright

Every document is © ISTQB. The syllabi, sample exams and exam rules allow non-commercial extracts with acknowledgement, and use as the basis for articles and books with acknowledgement. Any other use needs ISTQB's written approval. None of them grants public redistribution, so:

- The PDFs are git-ignored. Only the manifest, this README and the script are committed.
- The PDFs must not be bundled into the application's production build.
- Sample exam questions and explanations must not be copied into the app's question bank. Write original items grounded in the syllabus learning objectives, and cite the source section.
- Each document's terms are recorded under `redistribution` in the manifest. The CTAL-TM accreditation guidelines are marked "proprietary and confidential".
