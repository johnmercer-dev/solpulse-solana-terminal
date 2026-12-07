# SolPulse — Solana Liquidity & Anomaly Terminal

Built for **Long Tail: A Solana Hackathon** (CoinGecko API × Superteam, Dec 1–15, 2026) targeting **Trading & Financial Markets** and **Analytics, Data & Media**.

- **Live Demo:** https://solpulse-solana-terminal.john-mercer-dev.workers.dev

## What It Does
- **Liquidity Turnover & Anomaly Scoring:** Computes `Vol / Market Cap` turnover ratios, 1h/24h/7d momentum shifts, and a composite 0–100 anomaly score across Solana ecosystem assets.
- **Asset Class & Signal Filtering:** Filter across all assets, stablecoins, tokenized equities/assets, and ecosystem tokens, and isolate actionable signals (`LIQUIDITY SURGE`, `1H BREAKOUT`, `HEAVY ROTATION`, `ELEVATED FLOW`).
- **CSV Export:** One-click export of filtered telemetry for further quantitative analysis.

## Architecture & Security
- **Server-Side Proxy (`src/index.js`):** Runs on Cloudflare Workers and attaches `x-cg-pro-api-key` from server-side environment secrets (`COINGECKO_API_KEY`). No API key is committed to Git or exposed in client-side code.
- **Attribution:** Data by Coingecko API.
