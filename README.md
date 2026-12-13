# QA Ascension

A learning game for ISTQB software-testing certifications. Its educational content is grounded in the official ISTQB syllabi.

## Getting started

Requires Node 18.17 or later.

```sh
git clone git@github.com:jan-joaquin-1108/qa-ascension.git
cd qa-ascension
npm run references:restore   # downloads the pinned ISTQB documents (about 17 MB)
```

## Reference documents

Lessons, questions and exam simulations are built from official ISTQB documents, pinned in [`references/istqb/manifest.json`](references/istqb/manifest.json). The PDFs are copyrighted by ISTQB and not committed. The restore script downloads them from istqb.org and checks every file against its recorded SHA-256.

| Command | Purpose |
|---|---|
| `npm run references:restore` | Download missing or corrupted documents and verify them all |
| `npm run references:verify` | Offline check of every local document against the manifest |
| `npm run references:check-updates` | Report new or changed documents on the official pages without replacing anything |

Versions, missing documents, copyright rules and the update procedure are covered in [`references/istqb/README.md`](references/istqb/README.md).

Content rules:
- Source-dependent content (learning objectives, K-levels, lessons, terms, questions, explanations, exam configurations) comes only from the pinned documents.
- Sample exam questions are not reused verbatim. Questions are original and cite the syllabus section they test.
- Certifications are built in roadmap order, starting with CTFL v4.0.1.
