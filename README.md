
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
