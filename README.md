<div align="center">

# 🛒 Ecommerce API

**A modular e-commerce backend built with NestJS, TypeScript, MongoDB and Redis.**

<img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
<img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white"/>
<img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white"/>
<img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white"/>
<img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white"/>

</div>

---

## 📌 Overview

This project is the foundation for an e-commerce platform. The focus so far is on a clean, layered architecture that new features (products, cart, orders) can plug into without rewriting the core:

- **Authentication and authorization** with JWT and a reusable NestJS guard
- **Repository pattern**: a generic `BaseRepository` on top of Mongoose models
- **Cross-cutting concerns** kept in `common/`: guards, interceptors, pipes, decorators and middleware
- **Security service**: bcrypt password hashing and AES-256-GCM encryption for sensitive data
- **Redis service**: key/value with TTL, counters and OTP rate-limit keys, injected as a global module

## 🏗️ Architecture

```mermaid
flowchart LR
    C[Client] -->|/api/v1| M[Logger middleware]
    M --> P[ValidationPipe<br/>DTOs]
    P --> G[AuthenticationGuard<br/>JWT]
    G --> CT[Controller]
    CT --> S[Service]
    S --> R[Repository]
    R --> DB[(MongoDB)]
    S --> RD[(Redis)]
    S --> SEC[SecurityService<br/>bcrypt · AES-256-GCM]
    CT -.-> I[Logging / Transform<br/>interceptors]
```

## 📁 Project Structure

```text
src/
├── main.ts                     # bootstrap: global prefix /api/v1, ValidationPipe, logging interceptor
├── app.module.ts               # Config, Mongoose connection, feature modules
├── modules/
│   ├── user/                   # auth controller, service, module
│   └── dto/                    # class-validator DTOs (sign up / sign in)
├── DB/
│   ├── models/                 # Mongoose schemas (User + roles)
│   └── repositories/           # BaseRepository<T> + UserRepository
├── common/
│   ├── guards/                 # AuthenticationGuard (HTTP / WS / RPC aware)
│   ├── interceptor/            # LoggingInterceptor (timing), TransformInterceptor (response shape)
│   ├── middleware/             # request logger, auth middleware
│   ├── pipes/                  # MatchPassword custom validator
│   ├── enum/                   # Role and Gender enums
│   ├── decorator/              # @User() param decorator, metadata helpers
│   ├── services/               # RedisService, TokenService
│   └── utils/                  # global Redis module
└── security/                   # SecurityService: hashing + encryption
```

## 🔌 API Endpoints

Base URL: `http://localhost:3000/api/v1`

| Method | Endpoint       | Auth     | Description                              |
| ------ | -------------- | -------- | ---------------------------------------- |
| POST   | `/auth/signup` | Public   | Register a new user (validated DTO)      |
| POST   | `/auth/signIn` | Public   | Log in and receive a JWT access token    |
| GET    | `/auth/user`   | 🔒 Bearer | Get the currently authenticated user     |

<details>
<summary><b>Example: sign up</b></summary>

```http
POST /api/v1/auth/signup
Content-Type: application/json

{
  "fName": "Hussein",
  "lName": "Alswasy",
  "email": "hussein@example.com",
  "password": "secret123",
  "cPassword": "secret123",
  "age": 25,
  "phone": "+971500000000"
}
```

</details>

<details>
<summary><b>Example: authenticated request</b></summary>

```http
GET /api/v1/auth/user
Authorization: Bearer <access_token>
```

</details>

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- MongoDB
- Redis

### Setup

```bash
git clone https://github.com/HusseinAlswasy/Ecommerce.git
cd Ecommerce
npm install
```

Create a `.env` file in the project root:

```env
PORT=3000
DB_URL=mongodb://localhost:27017/ecommerce
REDIS_URL=redis://localhost:6379
SECRET_KEY=your_jwt_secret
ENCRYPTION_KEY=64_hex_characters_for_aes_256
```

### Run

```bash
npm run start:dev     # development, watch mode
npm run build && npm run start:prod
```

### Quality

```bash
npm test              # unit tests (Vitest)
npm run test:e2e      # end-to-end tests (Vitest + Supertest)
npm run test:cov      # coverage
npm run lint          # oxlint, type-aware
npm run format        # prettier
```

## 🗺️ Roadmap

- [x] Auth module: sign up, sign in, JWT guard
- [x] Repository pattern and shared infrastructure (Redis, security, interceptors)
- [ ] Role-based guard using the existing `RoleEnum`
- [ ] Refresh tokens
- [ ] Products and categories
- [ ] Cart and orders
- [ ] Payments
- [ ] Swagger / OpenAPI docs

## 👤 Author

**Hussein Alswasy**, Backend Engineer (Node.js)
[GitHub](https://github.com/HusseinAlswasy) · [LinkedIn](https://www.linkedin.com/in/hussein-alswasy-8985b8208/)
