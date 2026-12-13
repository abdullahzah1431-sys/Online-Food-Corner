# FoodExpress: Online Food Ordering (ADBMS Lab Project)

Frontend (HTML, CSS, JS) + Backend (Node.js, Express) + Database (MongoDB).

## Folder structure

```
online-food-ordering/
├── frontend/                     what the user sees
│   ├── index.html                login + register
│   ├── menu.html                 customer: menu, cart, my orders
│   ├── dashboard.html            admin: reports, orders, menu items, users
│   ├── css/style.css
│   └── js/
│       ├── api.js                all fetch calls to the backend
│       ├── app.js                shared page logic + login page
│       ├── menu.js               customer page logic
│       └── dashboard.js          admin page logic
├── backend/                      API and business logic
│   ├── server.js                 starts the app
│   ├── package.json
│   ├── .env                      secrets (never share)
│   ├── .env.example              template for .env
│   ├── config/db.js              MongoDB connection
│   ├── routes/                   only the URL lists
│   │   ├── authRoutes.js  menuRoutes.js  orderRoutes.js  adminRoutes.js
│   ├── controllers/              the real logic
│   │   ├── authController.js  menuController.js  orderController.js
│   │   ├── reportController.js  userController.js
│   └── middleware/
│       ├── auth.js               login and role check
│       ├── validate.js           checks login / register / new-user input on the server
│       └── errorHandler.js       clear error messages instead of crashes
└── database/                     everything about MongoDB
    ├── schema/validators.js      $jsonSchema rules
    ├── indexes/indexes.js        create indexes
    ├── seed/seed.js              10,000 documents
    ├── queries/explain.js        before and after index test
    ├── queries/validation-test.js   invalid inserts rejected
    ├── queries/concurrency-test.js  two users, last plate
    └── users/readonly-user.js    MongoDB read-only user (bonus)
```

## Mandatory features: where they are

| Feature | Where |
|---|---|
| **Validation** | MongoDB: `database/schema/validators.js` (`$jsonSchema` on users, menuItems, orders). Login/register input: `backend/middleware/validate.js`. Proof: `database/queries/validation-test.js` |
| **Indexes, explain** | `database/indexes/indexes.js` (`createIndexes`) and `database/queries/explain.js` |
| **Aggregation** | `backend/controllers/reportController.js` (`getReports`), shown on `dashboard.html` |
| **Transaction** | `backend/controllers/orderController.js` (`placeOrder`, `rollbackDemo`) |
| **Concurrency** | `backend/controllers/orderController.js` (`reserveItem`) and `database/queries/concurrency-test.js` |
| **Access control** | `backend/middleware/auth.js` (`requireLogin`, `requireRole`), used in `backend/routes/`. Bonus: `database/users/readonly-user.js` |
| **Large data** | `database/seed/seed.js` (`insertMany`) and `backend/controllers/menuController.js` (`getMenu`: pagination + projection) |

## How to run

MongoDB must be running as a replica set (`rs0`). Transactions need it.

All commands are run inside the **backend** folder:

```
cd backend
npm install          first time only
npm run db:setup     validators + indexes + 10,000 documents
npm start            open http://localhost:3000
```

Demo logins: `admin@food.com` and `ali@food.com`. The password is `SEED_PASSWORD` in `backend/.env`.

## Database commands (run from the backend folder)

| Command | What it shows |
|---|---|
| `npm run db:validators` | Creates or updates the `$jsonSchema` rules |
| `npm run db:indexes` | Creates the indexes and lists them |
| `npm run db:seed` | Clears and re-inserts 52 users, 10,001 menu items and 3,000 orders |
| `npm run db:validation-test` | users: 4 invalid REJECTED (bad email, plain password, wrong role, no name). menuItems: 4 invalid REJECTED. Valid ones ACCEPTED |
| `npm run db:explain` | COLLSCAN before vs IXSCAN after the index |
| `npm run db:concurrency` | Two users order the last plate; only one wins. Version field demo |
| `npm run db:readonly-user` | Creates the read-only MongoDB user `reportViewer` |

## Login validation (two layers)

1. **Backend** (`backend/middleware/validate.js`) runs before the controller. Email must be valid, password at least 6 characters, name 2 to 50 characters, role admin or customer. Every problem comes back as a 400 with a message per field, shown under the input on the login page.
2. **MongoDB** (`$jsonSchema` on `users`) is the last line of defence: bad email format, unknown role, missing name, or a password that was not bcrypt-hashed are refused by the database itself.

## Rules followed

- One file, one job. Every file is under 250 lines and functions are kept short.
- Secrets are in `backend/.env`. The connection string and passwords are not in the code.
- Clear names (`createOrder`, `reserveItem`, `getReports`) and try/catch everywhere: a wrong input returns an error message, the server does not crash.
