# SolGuard × CoinGecko — Solana Pre-Swap Safety & Liquidity Check

> Built specifically from December 2026 onward for the **Long Tail: Consumer Apps with Coingecko Data** hackathon track (Coingecko × Superteam).

**Live Demo:** https://solana-digital-studio-vn.netlify.app/solguard-preswap/  
**Powered by:** [CoinGecko API](https://www.coingecko.com/en/api) & Solana Mainnet RPC

## Overview
**SolGuard × CoinGecko** is a consumer-friendly **Pre-Swap Token Safety Checker** for Solana. Before swapping any token on a DEX, users paste a Solana token mint address (or select from the live Solana Ecosystem market feed) and get an instant **0–100 Safety Score** and plain-language risk checklist combining **live CoinGecko market/liquidity data** with **live Solana on-chain authority & holder concentration checks**.

## How CoinGecko API is Used
1. **`GET /api/v3/coins/solana/contract/{mint_address}` & `GET /api/v3/search`**: Resolves either a pasted Solana SPL mint address OR any human-readable token name/symbol (e.g. `Jupiter`, `BONK`, `Raydium`) to live USD price, 24h price change, Market Cap, FDV, volume, exchange tickers, and `trust_score`.
2. **`GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem`**: Powers the live **Solana Ecosystem Scanner** table so consumers can inspect trending Solana tokens in one click.
3. **CoinGecko Onchain DEX Pools (`GET https://api.geckoterminal.com/api/v2/networks/solana/tokens/{mint}/pools`) + Jupiter Swap v1 Quote (`https://lite-api.jup.ag/swap/v1/quote`)**: Inspects real Raydium/Orca/Meteora DEX pool depth, drives the **$100 / $1,000 / $10,000 Swap Impact Simulator**, and verifies live executable Jupiter swap routeability & price impact before trading.
4. **1-Click Wallet SPL Holdings Scanner (`getBalance` + `getTokenAccountsByOwner`) & Head-to-Head Comparison:** Paste any Solana wallet (or connect Phantom/Solflare) to list held SPL tokens, compare any two tokens side by side to spot clone scams, inspect the **7D CoinGecko Sparkline SVG** and **Top-5 Holder Whale Concentration Donut SVG**, export an **Audit Card SVG**, copy a `?mint=` share link, and launch a **Protected Jupiter Swap deep-link** (automatically locked on `HIGH_RISK` tokens).
5. Optional **`x-cg-demo-api-key`** support in the in-app Settings modal (never hardcoded; persisted only in browser `localStorage`) plus graceful offline fallback snapshots if public API rate limits occur.

## How Solana is Used
1. **Live Solana Mainnet On-Chain Inspection & Token-2022 Extension Audit (`getAccountInfo` with `jsonParsed`):** Reads the SPL Token / Token-2022 mint account directly from Solana Mainnet RPC to verify **Mint Authority**, **Freeze Authority**, and dangerous Token-2022 extensions (`permanentDelegate`, `transferFeeConfig`, `nonTransferable`, `defaultAccountState`, `mintCloseAuthority`).
2. **Top Holder Concentration (`getTokenLargestAccounts`):** Calculates the percentage of supply held by the top 5 and top 10 wallets to warn against whale/rug-pull concentration.
3. **Live Solana Actions / Blinks (`/.netlify/functions/solana-blink` & `/actions.json`):** Lets users launch or share any Pre-Swap Guard audit directly as an interactive Solana Blink (`dial.to`).
4. **Browser Wallet & Solana Pay Integration:** Supports Phantom/Solflare wallet connection (`window.solana`) to inspect user SOL balance and includes a pure-JS ISO/IEC 18004 **Solana Pay QR Checkout** (SOL & USDT SPL) to `B3mwfJubaDurM3TPLo2kdg2NVjLNzgwZNtoxjhtAPkcy`.

## Setup Steps (Local & Static Deployment)
1. Copy `.env.example` if configuring custom keys in a wrapper/deployment (no build step or secrets required to run locally).
2. Open `solguard-preswap/index.html` via any static server (e.g. `python -m http.server 8080`) or deploy the parent `release/web/` directory to Netlify/Vercel/GitHub Pages.
3. Run automated unit tests:
   ```powershell
   node .\test_preswap.js
   ```

## Attribution
Market data powered by [CoinGecko API](https://www.coingecko.com/en/api).
