# ShopSphere - Full-Stack E-Commerce Application

ShopSphere is a full-stack e-commerce application built with Next.js, React, TypeScript, Node.js, Express, and MongoDB. It provides separate customer and administrator experiences for online shopping and store management.

## Features

### Customer Features
- Customer registration and login using JWT authentication.
- Browse products and view product details.
- Search, filter, sort, and paginate products.
- Add products to the shopping cart.
- Persistent cart management.
- Apply discount coupons during checkout.
- Place orders using Cash on Delivery (COD).
- View order history and order status.
- Request order cancellation.
- Add and remove wishlist products.
- Submit product reviews and ratings after eligible purchases.

### Admin Features
- Secure administrator access.
- Dashboard with sales and store analytics.
- Create, update, and delete products.
- Upload product images.
- Manage customer records and view order counts.
- View and manage customer orders.
- Review and process cancellation requests.
- Create and manage discount coupons.
- Monitor inventory and low-stock products.

## Technology Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS

### Backend
- Node.js
- Express 5
- TypeScript
- MongoDB with Mongoose
- JWT authentication
- bcryptjs for password hashing
- Multer for image uploads

## Project Structure

```text
ShopSphere/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   └── server.ts
│   ├── uploads/
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── admin/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── login/
│   │   ├── orders/
│   │   ├── products/
│   │   ├── register/
│   │   └── wishlist/
│   └── package.json
│
└── README.md
```

## Database Structure

ShopSphere uses MongoDB. The application has seven main Mongoose models:

| Model | Description |
|---|---|
| User | Stores customer and administrator accounts, email, hashed password, and role. |
| Product | Stores product name, description, price, category, stock, images, and rating information. |
| Cart | Stores each customer's cart items and quantities. |
| Order | Stores purchased products, shipping details, totals, coupon information, payment status, and cancellation history. |
| Coupon | Stores discount codes, discount type, value, expiry date, usage limit, and active status. |
| Review | Stores customer product ratings and comments. |
| Wishlist | Stores products saved by each customer. |

MongoDB references connect users, products, carts, orders, reviews, coupons, and wishlists.

## Installation and Setup

### Prerequisites
- Node.js and npm
- MongoDB database (local MongoDB or MongoDB Atlas)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Homamahmood/ShopSphere.git
cd ShopSphere
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
ADMIN_PASSWORD=your_admin_password
```

Replace the example values with your own private configuration. Never commit this file.

Start the backend in development mode:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

Health check:

`http://localhost:5000/api/health`

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env.local` file inside the frontend directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:3000`

## Available Scripts

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start backend in development mode. |
| `npm run build` | Compile TypeScript for production. |
| `npm start` | Start the compiled production server. |
| `npm run create-admin` | Run the administrator creation script. |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create an optimized production build. |
| `npm start` | Start the production server. |
| `npm run lint` | Run ESLint. |

## API Routes

The backend provides the following API route groups:

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Registration and authentication |
| `/api/products` | Product catalog and product management |
| `/api/cart` | Shopping cart operations |
| `/api/orders` | Order placement and management |
| `/api/coupons` | Coupon management and validation |
| `/api/analytics` | Admin dashboard analytics |
| `/api/wishlist` | Customer wishlist operations |
| `/api/reviews` | Product reviews and ratings |
| `/api/uploads` | Product image uploads |
| `/api/customers` | Admin customer management |

Protected endpoints require a valid JWT token. Administrator endpoints also require the administrator role.

## Testing Accounts

Use the following accounts when demonstrating the application. Fill in the passwords privately before sharing the submission.

| Account | Email | Password |
|---|---|---|
| Admin | admin@shopsphere.com | Enter configured admin password |
| Customer | Enter a registered customer email | Enter customer password |

Do not publish real passwords, JWT secrets, or MongoDB connection strings in this repository.

## Image Uploads

Product images can be uploaded through the administrator product management page.

Supported formats:
- JPG / JPEG
- PNG
- WEBP

Maximum file size: 5 MB.

Uploaded files are stored in the backend uploads directory and served through the `/uploads` static route. For production deployment, configure persistent file storage.

## Production Build

Backend:

```bash
cd backend
npm run build
npm start
```

Frontend:

```bash
cd frontend
npm run build
npm start
```

Configure production environment variables and the frontend API URL before deployment.

## Security Notes

- Passwords are hashed before storage.
- JWT authentication protects private routes.
- Role-based authorization separates customer and administrator access.
- Backend validates incoming data.
- Uploaded images are restricted by file type and size.
- Environment files and uploaded files must not be committed to GitHub.

## Repository

GitHub: https://github.com/Homamahmood/ShopSphere

## Developer

ShopSphere - Full-Stack E-Commerce Project

