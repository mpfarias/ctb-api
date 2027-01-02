
# Brazilian Traffic Violations API

A REST API providing structured access to traffic violation information based on the Brazilian Traffic Code (Código de Trânsito Brasileiro — CTB).

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?logo=swagger&logoColor=black)
![Version](https://img.shields.io/badge/Version-1.0.0-green)

## Overview

The Brazilian Traffic Violations API was developed to provide structured, programmatic access to traffic violation information under the Brazilian Traffic Code.

The project simplifies access to traffic-related data for developers building educational applications, information systems, and public safety technology solutions.

## Features

- Structured traffic violation information
- Search by legal article
- Search by violation code
- JSON-based API responses
- Interactive Swagger documentation
- Request rate limiting
- In-memory caching
- HTTP request logging

## Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript | Application development |
| Node.js | Server-side runtime |
| Express.js | REST API framework |
| Swagger / OpenAPI | Interactive API documentation |
| Express Rate Limit | Request rate limiting |
| Node Cache | In-memory caching |
| Morgan | HTTP request logging |
| Nodemon | Development environment |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API information |
| GET | `/infracoes` | List available traffic violations |
| GET | `/infracoes/:artigo` | Search violations by legal article |
| GET | `/infracoes/codigo/:codigo` | Search violations by violation code |
| GET | `/api-docs` | Interactive Swagger documentation |

## Security and Performance

The application incorporates several backend engineering practices:

- Request rate limiting of 50 requests per two-minute window.
- Standard rate-limit response headers.
- In-memory caching.
- HTTP request logging.
- Modular organization of routes and application logic.

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

```bash
git clone https://github.com/mpfarias/ctb-api.git
cd ctb-api
npm install
```

### Start the application

```bash
npm start
```

### Development mode

```bash
npm run dev
```

### Local API

```text
http://localhost:3000
```

### Local Swagger Documentation

```text
http://localhost:3000/api-docs
```

## Deployment

API:

https://ctb-api.onrender.com

Interactive documentation:

https://ctb-api.onrender.com/api-docs

Availability may vary depending on the hosting environment.

## Potential Applications

- Educational traffic law applications
- Public safety information systems
- Traffic violation reference tools
- Software integration projects
- Structured legal data applications

## Engineering Skills Demonstrated

- Backend development
- REST API architecture
- API documentation
- Middleware implementation
- Request rate limiting
- Data caching
- Structured data modeling
- JavaScript and Node.js development

## Disclaimer

This project is an independent software initiative intended for educational and informational purposes.

It is not an official government service. Traffic violation information should be verified against current official legislation before being used for legal or administrative decisions.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Author

**Marcelo Farias**

Software developer focused on applied artificial intelligence, workflow automation, systems integration, and public safety technology.

- [LinkedIn](https://www.linkedin.com/in/mpfarias/)
- [GitHub](https://github.com/mpfarias)
- [Professional Website](https://www.marcelofarias.dev.br)


### Violation code data quality

The JSON catalog includes a dated, source-linked audit under `docs/auditoria-enquadramentos-2026-12-19.json`. Corrected scalar codes retain the prior value as `codigo_legado`. For articles with several verified enforcement codes, `codigos_enquadramento` provides a list; a scalar marked `codigo_status: legado_nao_validado` is retained only for compatibility and must not be used for enforcement. Unreviewed records and missing statutory subdivisions remain outside the verified scope. Always consult the current official CTB and MBFT before taking legal or enforcement action.

The ongoing audit also adds split-code mappings for further article/inciso groups. Where the legacy scalar is shared by multiple records, do not use it as a unique identifier; consult the source-linked `codigos_enquadramento` list instead. These mappings identify the official ficha, not a complete independent validation of every penalty or administrative measure. The catalog remains incomplete and is not suitable as the sole source for enforcement.

The 2026-12-21 audit batch includes exact alíneas and paragraphs, and amended official fichas published in 2023–2026. The list of verified codes is authoritative only for the reviewed mapping. It does not certify every penalty or administrative measure. For example, the legacy scalar `667-00` on Art. 230 I does not identify that offense; the verified code `667-00` belongs to Art. 230 XIII and is provided in its `codigos_enquadramento` array, while both legacy scalar values are preserved pending compatibility review. Where present, `vigencia_ficha_desde` indicates the effective date of the cited amended ficha, not the start of the offense itself. See the audit record for unresolved discrepancies.

The previously advertised `GET /infracoes/codigo/:codigo` is backed by a verified-only index in this draft. It accepts five digits or XXX-XX. It returns the verified code, article/subdivision, source evidence and related legacy record; unverified codes return 404 with an explicit limitation, invalid formats return 400, and an inconsistent index fails closed. Existing list and article routes keep their formats. Do not treat a 404 as proof that a code has no legal validity.

### Audit update (2026-12-22)

The draft index contains 403 source-linked codes covering 231 of the 238 existing coded records. This is **not** a complete current national infringement catalog: Art. 254–255 mappings require current regulatory confirmation, and subdivisions absent from legacy data (e.g. Art. 253-A §1 and Art. 244 §1) require a compatible model. Legacy article-level monetary values are not authoritative for code-specific multipliers (Arts. 163/164, 231, 246). The audit JSON records these limitations. Art. 246 points are corrected to zero (non-computable in the MBFT); no other penalties changed in this batch.

### Audit update (2026-12-23)

For 34 reviewed codes (Arts. 163, 164 and 246), `enquadramento.penalidade_verificada` exposes the ficha gravity, fine multiplier, fine in BRL and nominal ficha points, with source evidence. The fine is calculated from CTB Art. 258(I) and the specific MBFT multiplier, not the legacy article aggregate. For example, 509-60 is R$293.47 (1×), 508-81 is R$586.94 (2×), and 719-62 is R$1,467.35 (5×), with non-computable points for Art. 246. Points shown on the ficha do not establish attribution to a legal entity. A specific caveat is included for 510-03 and 515-03, whose fichas state inapplicability due to unavailable prosthesis coding. This does not certify all enforcement conditions or administrative measures. Existing scalar fields and identifiers are preserved; consumers must use the code-specific object rather than the legacy aggregate where present.

### Follow-up audit (2026-12-23)

An additive `enquadramentos_adicionais` array represents subdivisions absent from legacy article/inciso records. Code 760-90 (Art. 253-A §1) has a separate 60× fine and the statutory 12-month recurrence rule. Codes 712-92 and 712-93 (Art. 244 §2) carry medium fines and nominal ficha points. Code lookup returns the exact subdivision, never the caput fine, and rejects mismatches or duplicate evidence. Existing list/article identifiers and scalar amounts are unchanged.

Art. 231 X provides the fixed fines for 688-20 and 689-00 and the rate of R$293.47 per 500 kg or fraction for 690-40. Art. 231 V provides the base amount, increment table, conditional points and aggregation rules under CONTRAN Resolution 882/2021, Art. 57. The statute’s literal last bracket leaves 5,001 kg ambiguous, and tolerances depend on the measurement context. The API exposes the parameters without calculating a total. For Arts. 254–255, legacy identifiers are kept explicitly unverified, with historical table candidates and a warning regarding the revoked specific enforcement procedure. Those candidates remain excluded from verified lookup. Six historical cycle codes under Art. 244 §1 still lack independently verified current fichas. This is an incomplete audit, not an operational legal certification.

The verified lookup also covers 606-85 (improperly raised cargo-vehicle axles, R$195.23 and 5 ficha points) and 641-60 (unauthorized plate manufacture, distribution or installation, R$130.16 and no applicable points). These are supplemental records under Arts. 209 and 221, linked to distinct legal grounds. The index contains 408 distinct verified codes.

The four current Arts. 165/165-A codes (516-91/92 and 757-91/92) also expose verified code-specific penalties: R$2,934.70, suspension of 12 months, non-computable points and a double fine (R$5,869.40) for statutory recurrence within 12 months. The amended fichas under CONTRAN Resolution 1031/2026 apply from 2026-10-17. The original scalar fields remain unchanged.

Eight Arts. 174/175 codes now expose verified fines of R$2,934.70 (R$5,869.40 upon statutory recurrence within 12 months), and non-computable ficha points. Codes 525-81/82/83 are promoter fichas listing a fine only; 526-61/62/63 and 527-41/42 are conductor fichas listing suspension as well, without a fixed duration stated in those fichas. The flag describes the ficha, not a ruling on individual statutory applicability. Art. 170 codes 521-51/52 have explicit source conflict metadata: MBFT pp. 142/143 list seven points, whereas CTB art. 259 §4 III excludes computation for specific suspension offenses. The corrected legacy zero remains unchanged; operational reconciliation is pending.

Nineteen additional split-code fichas (Arts. 167, 171, 172, 189 and 193) expose individually checked nominal fines and points: R$195.23/5, R$130.16/4, R$130.16/4, R$293.47/7 and R$880.41/7 respectively. Art. 193 uses the statutory threefold multiplier. No legacy fields changed. Ficha points do not certify individual attribution or applicability.

Eleven split-code fichas under Arts. 202 II and 203 I/III/IV now expose a verified fine of R$1,467.35 (5×) and seven nominal points. Under Art. 203 only, statutory recurrence within 12 months doubles that fine to R$2,934.70. The Art. 202 records do not receive that recurrence field. Sources: [current CTB](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm), [Law 12.971/2014](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12971.htm), and official MBFT pp. 348, 351, 354, 356, 360, 362, 364, 366, 368, 370 and 372. This is code-specific metadata, not a determination of individual liability; legacy identifiers and fines remain unchanged.

Twelve further split-code fichas under Arts. 196, 197, 207 and 211 have source-linked nominal penalties: R$195.23 and five points (196, 207, 211), R$130.16 and four points (197). No special multiplier or recurrence field is added. The exact MBFT pages and SENATRAN Annex IV corroborate the mappings; CTB Arts. 258–259 establish the amounts and nominal points. Legacy fields are preserved; individual application and scanned amendment coverage remain uncertified.

Thirteen further split-code fichas under Arts. 206 II/III and 215 I(a) now expose code-specific nominal penalties: R$293.47 and seven points for the eleven return-maneuver codes, and R$195.23 and five points for the two right-of-way codes. Sources: [current CTB](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm), official MBFT pp. 382–386, 388, 390, 392, 394, 395, 397, 444–445 and SENATRAN Annex IV. The legacy identifiers and amounts are preserved. No special multiplier or recurrence is asserted. This does not certify individual applicability or complete coverage of scanned amendments.

Ten further split-code fichas under Arts. 220 III/XIV, 223 and 225 I expose code-specific nominal penalties: R$195.23 and five points for Arts. 220 III, 223 and 225 I; R$293.47 and seven points for Art. 220 XIV. The official MBFT pages 462, 464, 485, 487, 489, 491, 499, 501, 505 and 507, SENATRAN Annex IV and CTB Arts. 258–259 corroborate the values. The duplicate legacy identifier 707-00 remains preserved for Arts. 225 I and 249, whose individually verified split codes are distinct; it is not a verified lookup key. No special multiplier or recurrence is asserted. The statutory administrative measure for Art. 223 remains unchanged. This is not a determination of individual applicability or complete certification of scanned amendments.

Twelve stopping-violation fichas under Art. 182 V/VI/VIII now expose individually checked nominal penalties: R$195.23/5 points (561-41–44), R$88.38/3 points (562-21–25), and R$130.16/4 points (564-91–93), respectively. The official MBFT pages 252, 254, 256–257, 259–260, 262, 264–265, 268, 270–271, SENATRAN Annex IV and [CTB Arts. 258–259](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm) corroborate the values. Legacy identifiers, amounts and null administrative measures remain unchanged. No special multiplier or recurrence is asserted. This does not certify individual applicability or complete coverage of later amendments.
