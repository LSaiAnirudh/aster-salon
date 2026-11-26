# Aster Salon Rewards

A mobile-first salon website where customers can log in, spin a daily prize wheel, claim monthly offers, buy membership passes, shop salon products and earn loyalty points. Checkout runs all the way to the payment page. No payment gateway is connected yet.

## Files

| File | What it is |
|------|------------|
| `index.html` | The page itself |
| `styles.css` | All styling (colours, layout, light and dark mode) |
| `app.js` | All logic: login, spin wheel, offers, passes, shop, cart, points, checkout |
| `vercel.json` | Vercel settings (clean URLs, security headers) |

It's plain HTML, CSS and JavaScript, so there's no build step and nothing to install.

## Run it on your computer

Open `index.html` in a browser, or run a tiny local server from this folder:

```bash
npx serve .
```

Then open http://localhost:3000. The demo sign-in code is **1234**.

## Deploy to Vercel

### Option A: GitHub + Vercel (recommended, auto-updates on every change)

1. Create a free account at https://github.com and make a new repository called `aster-salon`.
2. Upload these files to it (on the repository page, click **Add file → Upload files** and drag in everything in this folder).
3. Go to https://vercel.com, sign up with your GitHub account, and click **Add New → Project**.
4. Pick the `aster-salon` repository and click **Import**.
5. Leave **Framework Preset** set to **Other**. Leave the build command and output directory empty.
6. Click **Deploy**. In under a minute you'll get a link like `https://aster-salon.vercel.app`.

After that, every change you push to GitHub goes live automatically.

### Option B: Vercel CLI (straight from your computer)

You need Node.js installed (https://nodejs.org).

```bash
cd aster-salon
npx vercel login      # sign in once
npx vercel            # creates a preview deployment, accept the defaults
npx vercel --prod     # publishes to your live URL
```

### Use your own domain

In Vercel open your project, then **Settings → Domains**. Add your domain (for example `astersalon.in`) and follow the DNS records Vercel shows you at your domain registrar.

## Customise

All business settings are at the top of `app.js`:

- `SALON` sets the salon name shown in the header.
- `PRODUCTS` holds your products, prices, sizes and categories.
- `PASSES` holds the membership tiers, prices, durations, discounts and point multipliers.
- `WHEEL` holds the spin-the-wheel prizes and how likely each one is (`weight`).
- `MONTHLY` holds this month's offers.
- `EARN_RATE` sets points earned per rupee (0.05 = 5%).
- `MAX_REDEEM` sets the share of a bill that points can cover (0.30 = 30%).
- `WELCOME_POINTS`, `DELIVERY_FEE` and `FREE_DELIVERY_ABOVE` are the other money settings.

## Important: this is still a prototype

- **Data is saved only in each visitor's browser** (localStorage). Different phones don't share accounts, and clearing the browser erases them.
- **Login is simulated.** The OTP is always `1234` and no SMS is sent.
- **Payment is not connected.** The "Demo: mark as paid" button shows what happens after a successful payment.

To go live with real customers you'll need:

1. **A backend and database** to store users, points, offers and orders (for example Supabase, Firebase, or Vercel Postgres with serverless functions).
2. **Real OTP login** through an SMS provider (MSG91, Twilio, or Firebase Phone Auth).
3. **A payment gateway**, such as Razorpay, Cashfree or PayU. Points and offers should only be applied on the server after the gateway confirms payment.
4. **A staff/admin screen** for adding points for in-salon services, marking offers as used, and editing products and offers.
