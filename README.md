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

The backend of an online store: accounts, brands, categories and products. Cart, orders and payments come next.

- **Accounts**: sign up with email confirmation, sign in, password reset by emailed code, profile with avatar
- **Tokens**: 1-hour access token and 7-day refresh token. Logging out cancels both, and changing the password cancels every older token
- **Abuse protection**: limits on sign-in attempts, code guesses and emails sent
- **Roles**: `@Auth({ roles })` protects a route in one line
- **Catalog**: create, list, get, update and soft delete for brands, categories and products, with pagination and automatic slugs
- **Discounts**: `price` keeps the original price, and responses add the calculated `finalPrice`
- **Image uploads** to AWS S3, limited to JPEG and PNG

## 🏗️ Architecture

```mermaid
flowchart LR
    C[Client] -->|/api/v1| G[AuthenticationGuard<br/>JWT → req.user]
    G --> AZ[AuthorizationGuard<br/>roles]
    AZ --> F[Multer<br/>file upload]
    F --> P[ValidationPipe<br/>DTOs]
    P --> CT[Controller]
    CT --> S[Service]
    S --> R[Repository]
    R --> DB[(MongoDB)]
    S --> RD[(Redis<br/>codes · limits · logouts)]
    S --> S3[(AWS S3<br/>images)]
    S --> ML[Gmail SMTP<br/>codes]
```

Public routes skip the guards, and routes without a file skip Multer.

### Protecting a route

```ts
@Get('user')
@Auth()                              // any logged-in user
getUser(@User() user: UserDocument) {}

@Post()
@Auth({ roles: [RoleEnum.ADMIN] })   // admins only
createBrand() {}
```

With no roles, any signed-in user is allowed.

## 📁 Project Structure

```text
src/
├── main.ts                # /api/v1 prefix, ValidationPipe, logging interceptor
├── app.module.ts          # config, MongoDB, mail and feature modules
├── modules/
│   ├── user/              # /auth routes
│   ├── brands/
│   ├── category/
│   ├── product/
│   └── dto/               # request validation (class-validator)
├── DB/
│   ├── models/            # Mongoose schemas
│   └── repositories/      # generic base repository + one per model
├── common/
│   ├── decorator/         # @Auth(), @Roles(), @User()
│   ├── guards/            # authentication and authorization
│   ├── services/          # tokens, one-time codes, Redis, S3
│   ├── interceptor/  middleware/  pipes/  enum/
│   └── utils/             # Redis module, Multer config
└── security/              # bcrypt hashing, AES-256-GCM encryption
```

## 🔌 API Endpoints

Base URL: `http://localhost:3000/api/v1`

Send JSON, except where a file is uploaded: those routes take `multipart/form-data`.

### Auth

| Method | Endpoint | Access | Body |
| ------ | -------- | ------ | ---- |
| POST | `/auth/signup` | Public | `fName`, `lName`, `email`, `password`, `cPassword`, `age`, `phone` (optional) |
| POST | `/auth/confirm-email` | Public | `email`, `otp` |
| POST | `/auth/resend-otp` | Public | `email` |
| POST | `/auth/signIn` | Public | `email`, `password` |
| POST | `/auth/refresh-token` | Public | `refresh_Token` |
| POST | `/auth/forgot-password` | Public | `email` |
| POST | `/auth/reset-password` | Public | `email`, `otp`, `password`, `cPassword` |
| POST | `/auth/logout` | 🔒 User | none |
| PATCH | `/auth/password` | 🔒 User | `oldPassword`, `password`, `cPassword` |
| GET | `/auth/user` | 🔒 User | none |
| PATCH | `/auth/user` | 🔒 User | any of `fName`, `lName`, `age`, `phone`, `avatar` (file, up to 5 MB) |

Codes have 6 digits, work once and expire after 10 minutes. You can ask for one per minute, up to 5 per hour.

### Brands, categories and products

The three resources share the same routes. Replace `:resource` with `brands`, `categories` or `products`:

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| GET | `/:resource?page=1&limit=10` | Public | List, newest first (default limit 3, maximum 100) |
| GET | `/:resource/:id` | Public | Get one |
| POST | `/:resource` | 🔒 Admin | Create |
| PATCH | `/:resource/:id` | 🔒 Admin | Update any of the fields |
| DELETE | `/:resource/:id` | 🔒 Admin | Soft delete; the name can be used again |

Fields for create and update:

| Resource | Fields |
| -------- | ------ |
| Brand | `name`, `slogan`, `logo` (file) |
| Category | `name`, `brand[]` (brand id, repeat for more), `logo` (file) |
| Product | `name`, `description`, `price`, `stock`, `brandId`, `categoryId`, `logo` (file), `discount` (percentage, optional) |

### Error responses

| Status | When |
| ------ | ---- |
| 400 | Invalid body or id, missing logo, file is not an image, wrong or expired code, no token sent |
| 401 | Wrong email or password, or the token is invalid, expired or cancelled |
| 403 | Email not confirmed, or the role is not allowed |
| 404 | Item not found or deleted |
| 409 | The email or name already exists |
| 413 | Avatar larger than 5 MB |
| 429 | Too many sign-in attempts or codes |
| 503 | Redis is not available |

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

Then confirm the account with the code from the email:

```http
POST /api/v1/auth/confirm-email
Content-Type: application/json

{ "email": "hussein@example.com", "otp": "123456" }
```

</details>

<details>
<summary><b>Example: sign in and call a protected route</b></summary>

```http
POST /api/v1/auth/signIn
Content-Type: application/json

{ "email": "hussein@example.com", "password": "secret123" }
```

Response:

```json
{ "access_Token": { "Token": "<jwt>" }, "refresh_Token": { "Token": "<jwt>" } }
```

Send the token on protected routes:

```http
GET /api/v1/auth/user
Authorization: Bearer <jwt>
```

</details>

<details>
<summary><b>Example: create a product (admin)</b></summary>

```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer <admin_jwt>" \
  -F "name=Air Max" \
  -F "description=Running shoes" \
  -F "price=1000" \
  -F "discount=20" \
  -F "stock=5" \
  -F "brandId=<brand_id>" \
  -F "categoryId=<category_id>" \
  -F "logo=@./air-max.png"
```

The response includes `"slug": "air-max"`, `"price": 1000` and `"finalPrice": 800`.

</details>

> New users get the `user` role. To use the admin routes, set a user's `role` to `admin` in the database.

## 🚀 Getting Started

### Prerequisites

- Node.js 22.12+
- MongoDB
- Redis
- An AWS S3 bucket, for images
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833), for emailed codes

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

# Three different random keys, see below
SECRET_KEY=
JWT_REFRESH_SECRET=
ENCRYPTION_KEY=

EMAIL_ADDRESS=you@gmail.com
EMAIL_PASSWORD=gmail_app_password

AWS_REGION=your_region
AWS_ACCESS_KEY=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_BUCKET_NAME=your_bucket
```

Generate each key with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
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

- [x] Accounts: email confirmation, password reset, refresh tokens, logout, profile
- [x] Roles and protected routes
- [x] Brands, categories and products
- [x] Image uploads to AWS S3
- [ ] Product gallery, search and filters
- [ ] Cart and orders
- [ ] Payments
- [ ] Swagger / OpenAPI docs

## 👤 Author

**Hussein Alswasy**, Backend Engineer (Node.js)
[GitHub](https://github.com/HusseinAlswasy) · [LinkedIn](https://www.linkedin.com/in/hussein-alswasy-8985b8208/)
