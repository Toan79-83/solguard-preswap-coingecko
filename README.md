# SolGuard × CoinGecko — Solana Pre-Swap Safety & Liquidity Check

> Built from **December 2026 onward** specifically for the **Long Tail: Consumer Apps with Coingecko Data** hackathon track (CoinGecko × Superteam).

- **Live Demo:** https://solana-digital-studio-vn.netlify.app/solguard-preswap/
- **Full Studio Showcase:** https://solana-digital-studio-vn.netlify.app
- **Solana Pay Recipient:** `B3mwfJubaDurM3TPLo2kdg2NVjLNzgwZNtoxjhtAPkcy`

---

## Overview

**SolGuard × CoinGecko** is a zero-dependency, plain-language **Pre-Swap Token Safety Checker** for Solana consumers. Before swapping any SPL token on a DEX, users paste any Solana token mint address (or pick one from the live Solana Ecosystem Market Feed) to receive a transparent **0–100 Safety Score**, **Safe / Caution / High Risk** verdict, and an easy-to-understand risk checklist combining **live CoinGecko market intelligence** with **Solana on-chain authority & holder concentration checks**.

---

## Screenshots

### 1. JUP Pre-Swap Check — `92 / 100 LOW RISK (SAFE)`
![JUP Pre-Swap Safe Report](./screenshots/01_jup_safe.png)

### 2. USDC Pre-Swap Check — Issuer Mint/Freeze Authorities Detected (`MODERATE CAUTION`)
![USDC Pre-Swap Caution Report](./screenshots/02_usdc_caution.png)

### 3. Simulated High-Risk / Rug-Pull Check — `0 / 100 HIGH RISK`
![High-Risk Demo Report](./screenshots/03_high_risk_demo.png)

### 4. Live Solana Ecosystem Market Feed (CoinGecko API)
![Live Solana Ecosystem Market Feed](./screenshots/04_coingecko_feed.png)

---

## How CoinGecko API is Used

1. **Token Contract Lookup (`GET /api/v3/coins/solana/contract/{mint_address}`):**
   - Fetches real-time USD price, 24h price change %, Market Cap, Fully Diluted Valuation (FDV), 24h trading volume, active exchange/DEX tickers, and `trust_score` signals (`parseCoinGeckoContract` in `analyzer.js`).
   - Computes **24h Volume-to-MCap Turnover %**, **FDV/MCap dilution risk**, **24h sell pressure flags**, and **CoinGecko verification status**.
2. **Live Solana Ecosystem Scanner (`GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem`):**
   - Renders the live Solana ecosystem market feed (`loadMarketsFeed` in `app.js`) so users can click any token to inspect its liquidity and on-chain authorities.
3. **Optional API Key & Resilience:**
   - Supports optional `x-cg-demo-api-key` via the in-app **API Settings** modal (stored only in browser `localStorage`; never hardcoded) and gracefully falls back to verified snapshots if public API rate limits occur.

---

## How Solana is Used

1. **SPL / Token-2022 On-Chain Authority Verification (`getAccountInfo` with `jsonParsed`):**
   - Inspects the mint account directly via Solana Mainnet RPC (`parseSolanaOnchainData` in `analyzer.js`) to check whether **Mint Authority** and **Freeze Authority** are revoked (`null`) or still active.
2. **Top-Holder Concentration Analysis (`getTokenLargestAccounts`):**
   - Computes Top-1 and Top-5 holder percentages relative to total supply and renders an inline SVG distribution bar chart.
3. **Wallet Connection & Solana Pay QR Checkout:**
   - Connects Phantom/Solflare (`window.solana`) to display live SOL balance (`getBalance`) and includes a pure-JS ISO/IEC 18004 **Solana Pay QR Checkout** (`qr.js`) for SOL & USDT (SPL) to `B3mwfJubaDurM3TPLo2kdg2NVjLNzgwZNtoxjhtAPkcy`.

---

## Setup & Testing Steps

1. Clone this repository:
   ```bash
   git clone https://github.com/Toan79-83/solguard-preswap-coingecko.git
   cd solguard-preswap-coingecko
   ```
2. Optional configuration: see `.env.example` for optional `COINGECKO_DEMO_API_KEY` and `SOLANA_RPC_URL` variables (no build step or server-side secrets required to run locally).
3. Serve locally with any static HTTP server:
   ```bash
   python -m http.server 8080
   ```
   Then open `http://localhost:8080/index.html`.
4. Run automated unit tests (`Node.js`):
   ```bash
   node test_preswap.js
   ```

---

## Attribution

Market data powered by [CoinGecko API](https://www.coingecko.com/en/api).
