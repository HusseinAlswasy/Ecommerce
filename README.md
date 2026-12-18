<div align="center">

# 🛒 Ecommerce API

**A modular e-commerce backend built with NestJS, TypeScript, MongoDB and Redis.**

<img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
<img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white"/>
<img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white"/>
<img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white"/>
<img src="https://img.shields.io/badge/AWS_S3-569A31?style=for-the-badge&logo=amazons3&logoColor=white"/>
<img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white"/>

</div>

---

## 📌 Overview

This project is the foundation for an e-commerce platform. The focus so far is on a clean, layered architecture that new features (products, cart, orders) can plug into without rewriting the core:

- **Authentication** with JWT: `AuthenticationGuard` verifies the token and loads the user
- **Role-based authorization**: `AuthorizationGuard` + `@Roles()`, combined in a single `@Auth()` decorator
- **Brands**: admins create brands with a logo uploaded to AWS S3; slugs are generated automatically
- **File uploads** with Multer (memory or disk storage, MIME-type filtering) and an `S3Service` for upload, download links and deletes
- **Repository pattern**: a generic `BaseRepository` on top of Mongoose models, with pagination
- **Cross-cutting concerns** kept in `common/`: guards, interceptors, pipes, decorators and middleware
- **Security service**: bcrypt password hashing and AES-256-GCM encryption for sensitive data
- **Redis service**: key/value with TTL, counters and OTP rate-limit keys, injected as a global module

## 🏗️ Architecture

```mermaid
flowchart LR
    C[Client] -->|/api/v1| M[Logger middleware]
    M --> G[AuthenticationGuard<br/>JWT → req.user]
    G --> AZ[AuthorizationGuard<br/>@Roles]
    AZ --> F[Multer<br/>file upload]
    F --> P[ValidationPipe<br/>DTOs]
    P --> CT[Controller]
    CT --> S[Service]
    S --> R[Repository]
    R --> DB[(MongoDB)]
    S --> RD[(Redis)]
    S --> S3[(AWS S3)]
    S --> SEC[SecurityService<br/>bcrypt · AES-256-GCM]
    CT -.-> I[Logging / Transform<br/>interceptors]
```

### Protecting a route

```ts
@Get('user')
@Auth()                              // any logged-in user
getUser(@User() user: UserDocument) {}

@Post()
@Auth({ roles: [RoleEnum.ADMIN] })   // admins only
createBrand() {}
```

`@Auth()` stores the allowed roles with `@Roles()` and applies `AuthenticationGuard` then `AuthorizationGuard`. With no roles, any authenticated user is allowed.

## 📁 Project Structure

```text
src/
├── main.ts                     # bootstrap: global prefix /api/v1, ValidationPipe, logging interceptor
├── app.module.ts               # Config, Mongoose connection, feature modules
├── modules/
│   ├── user/                   # auth controller, service, module
│   ├── brands/                 # brand controller, service, module
│   └── dto/                    # class-validator DTOs (user, brand)
├── DB/
│   ├── models/                 # Mongoose schemas (User + roles, Brand)
│   └── repositories/           # BaseRepository<T> + User / Brand repositories
├── common/
│   ├── guards/                 # AuthenticationGuard (JWT), AuthorizationGuard (roles)
│   ├── interceptor/            # LoggingInterceptor (timing), TransformInterceptor (response shape)
│   ├── middleware/             # request logger, auth middleware
│   ├── pipes/                  # MatchPassword custom validator
│   ├── enum/                   # Role, Gender and Multer (storage / MIME types) enums
│   ├── decorator/              # @Auth(), @Roles(), @User()
│   ├── services/               # RedisService, TokenService, S3Service
│   └── utils/                  # global Redis module, Multer config
└── security/                   # SecurityService: hashing + encryption
```

## 🔌 API Endpoints

Base URL: `http://localhost:3000/api/v1`

| Method | Endpoint       | Auth        | Description                                       |
| ------ | -------------- | ----------- | ------------------------------------------------- |
| POST   | `/auth/signup` | Public      | Register a new user (validated DTO)               |
| POST   | `/auth/signIn` | Public      | Log in and receive a JWT access token (1 h)       |
| GET    | `/auth/user`   | 🔒 Bearer   | Get the currently authenticated user              |
| POST   | `/brands`      | 🔒 Admin    | Create a brand with a logo (`multipart/form-data`) |

### Error responses

| Status | When                                                            |
| ------ | --------------------------------------------------------------- |
| 400    | Missing token, invalid body, missing logo or non-image upload   |
| 401    | Invalid or expired token                                        |
| 403    | Logged in, but the user's role is not allowed on the route      |
| 409    | A brand with the same name already exists                       |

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
POST /api/v1/auth/signIn
Content-Type: application/json

{ "email": "hussein@example.com", "password": "secret123" }
```

Response:

```json
{ "access_Token": { "Token": "<jwt>" } }
```

Send the token on protected routes:

```http
GET /api/v1/auth/user
Authorization: Bearer <jwt>
```

</details>

<details>
<summary><b>Example: create a brand (admin)</b></summary>

`multipart/form-data` fields:

| Field    | Type | Rules                     |
| -------- | ---- | ------------------------- |
| `name`   | text | required, 3–30 characters, unique |
| `slogan` | text | required, at least 3 characters |
| `logo`   | file | required, `jpeg` / `jpg` / `png` |

```bash
curl -X POST http://localhost:3000/api/v1/brands \
  -H "Authorization: Bearer <admin_jwt>" \
  -F "name=Nike" \
  -F "slogan=Just do it" \
  -F "logo=@./nike.png"
```

The logo is stored in S3 under `brands/`, and the response contains the saved brand, including its generated `slug` (`nike`) and `createdBy`.

> New users get the `user` role. To test admin routes, set a user's `role` to `admin` in the database.

</details>

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- MongoDB
- Redis
- An AWS S3 bucket (for brand logos)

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

# AWS S3 (file uploads)
AWS_REGION=your_region
AWS_ACCESS_KEY=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_BUCKET_NAME=your_bucket
```

> If port 3000 is already used by another app, change `PORT`.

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
- [x] Role-based authorization: `AuthorizationGuard`, `@Roles()`, `@Auth()`
- [x] File uploads with Multer and AWS S3
- [x] Brands: create with logo upload (admin)
- [ ] Brands: list, get, update and soft delete
- [ ] Refresh tokens
- [ ] Products and categories
- [ ] Cart and orders
- [ ] Payments
- [ ] Swagger / OpenAPI docs

## 👤 Author

**Hussein Alswasy**, Backend Engineer (Node.js)
[GitHub](https://github.com/HusseinAlswasy) · [LinkedIn](https://www.linkedin.com/in/hussein-alswasy-8985b8208/)
