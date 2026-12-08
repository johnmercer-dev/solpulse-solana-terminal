# SolPulse — Solana Onchain Execution & Risk Terminal

Built for **Long Tail: A Solana Hackathon** (CoinGecko API × Superteam, Dec 1–15, 2026) — **Trading & Financial Markets** track.

- **Live App:** https://solpulse-solana-terminal.john-mercer-dev.workers.dev

## Overview
SolPulse helps Solana traders and liquidity providers evaluate execution depth and intraday turnover anomalies before entering positions:
- **Live Solana DEX Pool & $10K Slippage Monitor:** Tracks active Solana pools (PumpSwap, Orca, Meteora), pool TVL reserves, 24h buy/sell pressure, and estimated constant-product slippage for a $10,000 market order.
- **Ecosystem Liquidity & Risk Screener:** Scores top Solana ecosystem assets (0–100) by `Vol / Market Cap` turnover and 1h/24h momentum divergences, classifying each asset by volatility risk tier (`LOW RISK`, `ELEVATED RISK`, `HIGH VOLATILITY`) and regime signal (`LIQUIDITY SURGE`, `1H BREAKOUT`, `HEAVY ROTATION`).
- **Asset Class Filtering & CSV Export:** Filter across stablecoins, tokenized equities/RWA, and ecosystem tokens, and export live telemetry to CSV.

## How CoinGecko API Is Used
- `GET /api/v3/onchain/networks/solana/trending_pools` — fetches real-time Solana DEX pool reserves, 24h volume, and buy/sell transaction counts.
- `GET /api/v3/coins/markets` (`category=solana-ecosystem`) — fetches 1h, 24h, and 7d price changes, market capitalization, and 24h trading volume for turnover and risk scoring.
- **Attribution:** Data by Coingecko API.

## How Solana Is Used
SolPulse focuses specifically on the Solana network (`network=solana`), analyzing onchain DEX liquidity pools across Solana venues and tracking Solana ecosystem tokens, stablecoins, and tokenized assets.

## Screenshots
![Solana DEX Onchain Pools & Slippage Monitor](pools-monitor.png)
![Solana Ecosystem Liquidity & Risk Screener](risk-screener.png)
![CSV Telemetry Export](export-csv.png)

## Local Setup & Security
1. Clone the repository and install Wrangler (`npm install -g wrangler`).
2. Copy `.env.example` to `.dev.vars` and set `COINGECKO_API_KEY` (never commit real keys).
3. Run locally with `wrangler dev` or deploy to Cloudflare Workers with `COINGECKO_API_KEY` stored as a Runtime Secret.
