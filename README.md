# S.A.G.E Consulting: website

A multi-page website with live contract and grant listings that update by themselves twice a day.

## What's in the folder

| File | What it is |
|---|---|
| `index.html` | Home page |
| `services.html` | Services overview |
| `us-government-contracts.html` | US Government Contracts + live SAM.gov listings |
| `us-grant-writing.html` | US Grant Writing + live Grants.gov listings |
| `uk-tenders.html` | UK Tenders + live Find a Tender / Contracts Finder listings |
| `uk-charity-grants.html` | UK Charity & Grant Writing + live Find a Grant and charity-sector tenders |
| `opportunities.html` | All four live boards on one page |
| `privacy.html` | Privacy policy (required because the forms collect personal details) |
| `about.html` | About SAGE, values and **Team** (your photo goes here) |
| `contact.html` | Enquiry form and contact details |
| `assets/site.js` | **Your contact details are at the top of this file** |
| `assets/style.css` | Colours and layout |
| `data/*.json` | The listings (updated automatically; don't edit by hand) |
| `scripts/update-feeds.mjs` | The program that fetches new listings |
| `.github/workflows/update-feeds.yml` | The schedule that runs it (05:17 and 17:17 UK time in winter) |

## Put it online for free (GitHub Pages), about 20 minutes

1. Create a free account at **github.com**.
2. Click **New repository**. Name it e.g. `website`, set it to **Public**, and create it.
3. Click **uploading an existing file** and drag in **everything inside this folder**, including the `.github` folder. (Tip: on a Mac, press Cmd+Shift+. to see hidden folders.) Click **Commit changes**.
4. Go to **Settings → Pages**. Under *Source*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**. After a minute your site is live at `https://YOUR-USERNAME.github.io/website/`.
5. Go to **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions**, and save.
6. Go to the **Actions** tab, click **Update opportunity listings**, then **Run workflow** to fetch today's listings straight away. From then on it runs by itself.

## US contract listings (SAM.gov)

This works automatically with no key: the updater reads SAM.gov's free public daily data file of open contract notices. A free SAM.gov key is optional and gives slightly fresher results. To add one:

1. Sign in at **sam.gov** (create a free account if needed).
2. Open your **Profile → Account Details**. Under *Public API Key*, request a key and copy it.
3. In GitHub, go to **Settings → Secrets and variables → Actions → New repository secret**. Name: `SAM_API_KEY`. Value: paste the key.
4. Optional, to show only certain trades: in the **Variables** tab, add `SAM_NAICS` with codes separated by commas, e.g. `561720,561210` (janitorial, facilities support).
5. Run the workflow again from the Actions tab.

SAM.gov keys expire every 90 days. When the US contract list stops updating, generate a new key and replace the secret.

## Make the contact form deliver to your inbox (5 minutes, free)

1. Go to **formspree.io**, sign up free, and click **New form**. Name it "Website enquiries" and use your business email.
2. Copy the form link it gives you (it looks like `https://formspree.io/f/abcdwxyz`).
3. Open `assets/site.js` and paste it into `contactForm` at the top.

Every enquiry then arrives in your inbox, even from visitors who have no email app set up. Until then the form opens the visitor's email app instead.

## Add your email

Open `assets/site.js` and fill in the top section:

```js
email: "hello@sageconsulting.com",
```

Phone numbers, LinkedIn, Upwork and Fiverr are already filled in. The email row stays hidden until you add an address.

## Add your prices

Open `assets/site.js` and fill in the `PRICES` section near the top. Each service has three packages (search, review, full). Type the starting price as a number, for example `"150"`. Any package left as `""` shows "Custom quote".

## Client reviews (automatic, with your approval)

Clients write reviews on the **Clients & reviews** page. Reviews go into a Google Sheet you own, and appear on the website **only after you type "Yes"** next to them. Setup takes about 10 minutes and is free.

**1. Create the form**
- Go to forms.google.com and create a blank form called "SAGE Consulting reviews".
- Add these questions, in this order, all as "Short answer" except where noted: **Name**, **Role and organisation**, **Service**, **Rating** (number 1 to 5), **Review** (Paragraph), **Consent**.

**2. Connect it to a sheet**
- In the form, open **Responses → Link to Sheets → Create a new spreadsheet**.
- In the new sheet, add a column heading **Approved** after the last column.

**3. Get the form's field codes**
- In the form, click **⋮ → Get pre-filled link**, type "x" in every box, click **Get link** and copy it.
- The link contains codes like `entry.123456789=x`. Each code belongs to one question, in order.
- The submit address is the form's link with `/viewform` changed to `/formResponse`.

**4. Publish the sheet**
- In the sheet, go to **File → Share → Publish to web**, choose the responses tab and **Comma-separated values (.csv)**, then **Publish**. Copy the link.

**5. Paste everything into `assets/site.js`** (the `REVIEWS` section near the top):

```js
const REVIEWS = {
  sheetCsv: "https://docs.google.com/spreadsheets/d/e/.../pub?output=csv",
  form: {
    action: "https://docs.google.com/forms/d/e/.../formResponse",
    name: "entry.111", org: "entry.222", service: "entry.333",
    stars: "entry.444", review: "entry.555", consent: "entry.666"
  }
};
```

**To publish a review:** open the sheet and type **Yes** in the Approved column. It appears on the website within a few minutes. To hide it again, delete the Yes.

Only publish genuine reviews from real clients. You can also add reviews by hand in `data/reviews.json` (for example ones copied from Upwork or Fiverr with the client's permission).

## Add your team photo

Save a square or portrait photo as **`assets/team/ameerah.jpg`** (about 800×900 px). It appears automatically on the About page and in your bio pop-up. Until then, your initials show instead. To add a new team member later, copy the `<article class="member">` block in `about.html`.

## Use your own domain (later)

Buy a domain (e.g. `ameerahbalogun.com`) from Namecheap, Cloudflare or Google Workspace's partner. In GitHub, go to **Settings → Pages → Custom domain**, enter it, and follow GitHub's DNS instructions. Tick **Enforce HTTPS**.

## Good to know

- If a government site is down, the site keeps showing the last good listings, so it never goes blank.
- GitHub pauses scheduled jobs on repositories with no activity for 60 days. The listing updates count as activity, so this normally won't happen. If it ever does, re-enable the job in the Actions tab.
- Listings link to the official notice. The footer carries the required credits (Open Government Licence; Grants.gov notice).

## Fonts

All fonts are stored in `assets/fonts`, so the site makes no requests to Google or other third parties.
