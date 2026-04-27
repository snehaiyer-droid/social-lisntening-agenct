# Social Listening Agent

This tool monitors your brand's Instagram account every 4 hours and emails you when something needs your attention — a harmful comment to remove, a question to reply to, or someone who tagged your brand on another page.

Each email includes a suggested reply (written by AI) that you can edit and post yourself.

---

## What you need before starting

- A MacBook
- An internet connection
- Your brand's Instagram Business Account connected to Meta Business Suite
- An Anthropic API key (for AI-powered classification)
- A Resend account (free, for sending alert emails)

---

## Setup (one time only)

**Step 1:** Download this folder and unzip it anywhere on your MacBook.

**Step 2:** Open Terminal.  
(Press `Command + Space`, type "Terminal", press Enter)

**Step 3:** In Terminal, type `cd ` (with a space after it), then drag the unzipped folder into the Terminal window, then press Enter.

**Step 4:** Run the setup script:
```
bash setup.sh
```
This installs everything automatically. It will tell you what to do next.

**Step 5:** Open the `.env` file in a text editor (TextEdit or VS Code) and fill in your credentials. The setup script will explain exactly what goes where.

**Step 6:** Start the agent:
```
npm start
```

That's it. The agent will run every 4 hours in the background, even after you close Terminal.

---

## Everyday commands

| Command | What it does |
|---|---|
| `npm start` | Start the agent |
| `npm stop` | Stop the agent |
| `npm run status` | Check if it's running |
| `npm run logs` | See recent activity |
| `npm run run-now` | Run a check right now (for testing) |

---

## Adding your brand credentials

Open the `.env` file and find your brand's section. You need two things per brand:

1. **Access Token** — from Meta Business Suite → Settings → Instagram Accounts → your account → Generate Token
2. **Account ID** — the numeric ID of your Instagram Business Account (visible in Meta Business Suite)

---

## Adding a new brand account

1. Open `src/config/brands.config.ts` in a text editor
2. Copy one of the existing brand blocks and paste it at the bottom of the list
3. Fill in the brand's details (name, description, account ID, keywords, email recipients)
4. Add the brand's access token to your `.env` file
5. Run `npm stop` then `npm start` to restart with the new brand

---

## Troubleshooting

**I'm not receiving emails**
- Check that your `RESEND_API_KEY` is correct in `.env`
- Check that `FROM_EMAIL` is a verified email in your Resend account
- Run `npm run logs` to see if there are any errors

**The agent says "No access token" for a brand**
- Open `.env` and make sure the token for that brand is filled in (not blank)

**Instagram API says "token expired"**
- Instagram access tokens expire. Go to Meta Business Suite and generate a new long-lived token, then update `.env` and restart with `npm stop && npm start`

**I want to test it without waiting 4 hours**
- Run `npm run run-now` — this triggers an immediate check

---

## How to update the recipient email list

Open `src/config/brands.config.ts`, find your brand, and edit the `recipients` array. Add or remove email addresses, save the file, then restart: `npm stop && npm start`
