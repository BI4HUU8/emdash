# EmDash Marketing Template

A conversion-focused landing page template built with [EmDash](https://github.com/emdash-cms/emdash). Runs on any Node.js server with SQLite and local file storage. Modular content blocks let you assemble pages from reusable sections without touching code.

![Marketing template homepage](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/marketing/latest/homepage-light-desktop.jpg)


Додав команду. 

   npm run export:shop   
   
Вона створює в dist/shop-export окрему вітрину.


## What's Included

- Hero section with CTAs
- Feature grid
- Testimonials
- Pricing cards
- FAQ accordion
- Contact page with direct email links
- SEO metadata and JSON-LD
- Dark/light mode
- EmDash product catalog with product and category pages
- Product grid, category, featured product, shop benefits, and promotion blocks
- Cart and order requests stored in the EmDash admin

## Pages

| Page | Route |
|---|---|
| Homepage | `/` |
| Pricing | `/pricing` |
| Contact | `/contact` |
| Shop | `/shop` |
| Cart | `/cart` |
| 404 | fallback |

## Screenshots

| | Desktop | Mobile |
|---|---|---|
| Light | ![homepage light desktop](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/marketing/latest/homepage-light-desktop.jpg) | ![homepage light mobile](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/marketing/latest/homepage-light-mobile.jpg) |
| Dark | ![homepage dark desktop](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/marketing/latest/homepage-dark-desktop.jpg) | ![homepage dark mobile](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/marketing/latest/homepage-dark-mobile.jpg) |

## Infrastructure

- **Runtime:** Node.js
- **Database:** SQLite (local file)
- **Storage:** Local filesystem
- **Framework:** Astro static export

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:4321/_emdash/admin and complete the setup wizard. EmDash runs database migrations and applies the marketing seed during setup. The site is available at http://localhost:4321.

## Shop

Create products and product categories in **Content → Products** and **Content → Product categories**. Product prices are stored in UAH. Set a product's **Category slug** to the category's URL slug to make it appear on that category page. Add shop sections to any page using **Add block → Shop**.

The cart sends checkout requests to the configured order API. Payment, notifications, and order handling are provided by that external service.

Configure the checkout endpoint in **Admin → Plugins → Site shop → Settings → Order API URL**. It defaults to `https://crm-public.be4huu.workers.dev/api/public/order`. Because this site exports static pages, changing the setting requires rebuilding and redeploying the site.

### Store-only static export

Run `npm run export:shop` to create `dist/shop-export` with the shop, product and category pages, cart, and a root redirect to `/shop/`. The export includes only assets referenced by those pages and omits the EmDash admin bundle. Product images are copied from local storage; order submission still uses the configured order API. The command removes the full Astro build output afterward, leaving only the deployable shop export in `dist`.

## Want Cloudflare Instead?

See the [Cloudflare variant](../marketing-cloudflare) for a version that deploys to Cloudflare Workers with D1 and R2.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/emdash-cms/templates/tree/main/marketing-cloudflare)

## See Also

- [All templates](../)
- [EmDash documentation](https://docs.emdashcms.com/)
