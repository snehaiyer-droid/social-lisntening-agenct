#!/bin/bash

set -e

echo ""
echo "=================================================="
echo "  Social Listening Agent — MacBook Setup"
echo "=================================================="
echo ""

# ─── 1. Check for Node.js ────────────────────────────────────────────────────
if ! command -v node &> /dev/null; then
  echo "📦 Node.js not found. Installing via Homebrew..."
  if ! command -v brew &> /dev/null; then
    echo "🍺 Homebrew not found. Installing Homebrew first..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    # Add Homebrew to PATH for Apple Silicon Macs
    if [ -f "/opt/homebrew/bin/brew" ]; then
      eval "$(/opt/homebrew/bin/brew shellenv)"
    fi
  fi
  brew install node
  echo "✅ Node.js installed: $(node --version)"
else
  echo "✅ Node.js found: $(node --version)"
fi

# ─── 2. Install npm dependencies ────────────────────────────────────────────
echo ""
echo "📦 Installing dependencies..."
npm install
echo "✅ Dependencies installed"

# ─── 3. Install PM2 globally ─────────────────────────────────────────────────
echo ""
echo "📦 Installing PM2 (keeps the agent running in the background)..."
npm install -g pm2 2>/dev/null || sudo npm install -g pm2
echo "✅ PM2 installed"

# ─── 4. Set up .env credentials file ─────────────────────────────────────────
if [ ! -f .env ]; then
  echo ""
  echo "🔑 Setting up your credentials file..."
  cp .env.example .env
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "  NEXT STEP: Fill in your credentials"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  echo "  Open the file '.env' in any text editor and fill in:"
  echo ""
  echo "  1. Instagram access tokens + account IDs"
  echo "     → Get from Meta Business Suite"
  echo "       (Settings → Accounts → Instagram → Access Token)"
  echo ""
  echo "  2. ANTHROPIC_API_KEY"
  echo "     → Get from https://console.anthropic.com"
  echo ""
  echo "  3. RESEND_API_KEY"
  echo "     → Get from https://resend.com (free account)"
  echo ""
  echo "  4. FROM_EMAIL"
  echo "     → The email address alerts will be sent from"
  echo "       (must be verified in your Resend account)"
  echo ""
  echo "  Once filled in, run: npm start"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
else
  echo ""
  echo "✅ .env file already exists — credentials already configured"
  echo ""
  echo "To start the agent, run: npm start"
fi

echo ""
echo "=================================================="
echo "  Setup complete! 🎉"
echo "=================================================="
echo ""
echo "Available commands:"
echo "  npm start          — start the agent (runs in background)"
echo "  npm stop           — stop the agent"
echo "  npm run status     — check if the agent is running"
echo "  npm run logs       — view live activity logs"
echo "  npm run run-now    — run a check immediately (for testing)"
echo ""
