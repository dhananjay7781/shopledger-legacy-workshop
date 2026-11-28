# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Express application for point of sale, inventory, orders, customer khata, and reports. `server.js` mounts the API and serves the UI. Keep HTTP handlers in `routes/`, business logic in `lib/`, and shop defaults and tax/coupon settings in `config.js`. The browser interface lives in `public/` (`index.html`, `js/app.js`, and `css/style.css`). `data/db.json` is the application’s file-backed data store and contains operational records; handle it carefully.

## Build, Test, and Development Commands

- `npm start` runs the app on port 3000 by default; set `PORT` to change it.
- `npm test` runs the Node.js built-in test runner with `node --test`. There is no separate build step configured.

Do not treat a successful install or server start as validation of business logic. When adding tests, use Node’s built-in test runner or document the chosen framework and command here.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: two-space indentation, single-quoted strings, semicolons, and `var` declarations. Use camelCase for functions and variables, and descriptive lowercase filenames such as `pricing.js`. Keep route parsing and response handling in `routes/`; put reusable calculations and state changes in `lib/`. Preserve existing API response shapes unless a change is intentional and coordinated with the UI.

## Testing Guidelines

Tests use Node's built-in `node:test` runner in `test/`; run them with `npm test` or `node --test`. No lint configuration, formatter, or coverage threshold is currently present. For changes to pricing, GST, stock, cancellation, or khata, add focused tests that exercise normal and boundary cases. Avoid using the live `data/db.json` as a test fixture that gets overwritten.

## Commit & Pull Request Guidelines

Recent commits use short, lowercase descriptive subjects (for example, `support hsn gst slabs and coupon maxDiscount caps`). Follow that style and keep each commit focused. Pull requests should explain the behavior change, list validation performed, link related issues when applicable, and include screenshots for visible UI changes. Call out any changes to stored data or API behavior.

## Security & Configuration

Do not commit real customer data, secrets, or credentials. Review `config.js` before deployment: it contains shop details and a hard-coded admin export key. Treat `data/db.json` as sensitive, and take a backup before any manual data migration.
