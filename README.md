# Common Goods — E-Commerce Storefront

A responsive React storefront for browsing products from the [Fake Store API](https://fakestoreapi.com). Product discovery, product details, and the shopping bag are built with reusable components and React hooks.

## Features

- API-powered product listing with loading, empty, and error states
- Product details at `/product/:id`
- Search by product title, category filtering, and price/rating sorting
- Shopping bag with add, remove, and quantity controls
- Live bag count and subtotal, with cart state persisted to `localStorage`
- Client-side navigation and a custom 404 page
- Responsive layout for desktop, tablet, and mobile

## Tech stack

- React 18 and Vite
- React Router
- Context API, `useState`, and `useEffect`
- Fake Store API
- Plain CSS

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create and preview a production build:

```bash
npm run build
npm run preview
```

## Deployment

Deploy the repository with Vercel or Netlify using `npm run build` as the build command and `dist` as the output directory. Set up a single-page-app rewrite to `/index.html` so direct visits to product and cart routes work. Add the deployed URL here after publishing.

## Screenshots

Add desktop and mobile screenshots here after running the app (for example, `screenshots/desktop.png` and `screenshots/mobile.png`).

## AI usage

AI assistance was used to scaffold the storefront, implement the components and styling, and help validate the project. Review and understand the code before presenting or extending it.

## Project structure

```text
src/
  components/   Reusable navigation, product card, and status UI
  context/      Shared cart state and localStorage persistence
  pages/        Product listing, detail, cart, and not-found routes
  App.jsx       Route and shared page layout
  main.jsx      React entry point
```
