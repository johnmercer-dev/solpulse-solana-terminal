export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/market") {
      if (!env.COINGECKO_API_KEY) {
        return new Response(
          JSON.stringify({ error: "COINGECKO_API_KEY is missing in environment variables." }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }

      const headers = {
        "x-cg-pro-api-key": env.COINGECKO_API_KEY,
        "Accept": "application/json"
      };

      try {
        const [marketsRes, poolsRes] = await Promise.all([
          fetch(
            "https://pro-api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=50&page=1&sparkline=false&price_change_percentage=1h,24h,7d",
            { headers }
          ),
          fetch(
            "https://pro-api.coingecko.com/api/v3/onchain/networks/solana/trending_pools?include=base_token,dex&page=1",
            { headers }
          )
        ]);

        if (!marketsRes.ok) {
          const errText = await marketsRes.text();
          return new Response(
            JSON.stringify({ error: "CoinGecko API error", status: marketsRes.status, details: errText }),
            { status: marketsRes.status, headers: { "Content-Type": "application/json" } }
          );
        }

        const markets = await marketsRes.json();
        const poolsPayload = poolsRes.ok ? await poolsRes.json() : { data: [] };

        const analyzed = markets.map((coin) => {
          const mcap = coin.market_cap || 0;
          const vol = coin.total_volume || 0;
          const volMcapRatio = mcap > 0 ? (vol / mcap) * 100 : 0;
          const chg1h = coin.price_change_percentage_1h_in_currency || 0;
          const chg24h = coin.price_change_percentage_24h_in_currency || 0;
          const chg7d = coin.price_change_percentage_7d_in_currency || 0;

          const turnoverScore = Math.min(volMcapRatio * 1.4, 55);
          const momentumScore = Math.min(Math.abs(chg1h) * 4 + Math.abs(chg24h) * 0.6, 45);
          const anomalyScore = Math.round(turnoverScore + momentumScore);

          // Execution & liquidity risk rating based on depth & intraday volatility
          let riskTier = "LOW RISK";
          if (mcap < 20_000_000 || Math.abs(chg24h) > 25) riskTier = "HIGH VOLATILITY";
          else if (volMcapRatio > 80 || Math.abs(chg24h) > 12) riskTier = "ELEVATED RISK";

          let signal = "NORMAL";
          if (volMcapRatio >= 25 && chg24h > 3) signal = "LIQUIDITY SURGE";
          else if (chg1h >= 2.5 && chg24h > 0) signal = "1H BREAKOUT";
          else if (volMcapRatio >= 18 && chg24h < -3) signal = "HEAVY ROTATION";
          else if (anomalyScore >= 50) signal = "ELEVATED FLOW";

          return {
            id: coin.id,
            symbol: coin.symbol.toUpperCase(),
            name: coin.name,
            image: coin.image,
            price: coin.current_price,
            market_cap: mcap,
            volume_24h: vol,
            vol_mcap_ratio: Number(volMcapRatio.toFixed(2)),
            chg_1h: Number(chg1h.toFixed(2)),
            chg_24h: Number(chg24h.toFixed(2)),
            chg_7d: Number(chg7d.toFixed(2)),
            anomaly_score: anomalyScore,
            risk_tier: riskTier,
            signal
          };
        });

        const onchainPools = (poolsPayload.data || []).slice(0, 12).map((p) => {
          const attr = p.attributes || {};
          const reserveUsd = parseFloat(attr.reserve_in_usd || "0");
          const vol24h = parseFloat((attr.volume_usd && attr.volume_usd.h24) || "0");
          const priceChg24h = parseFloat((attr.price_change_percentage && attr.price_change_percentage.h24) || "0");
          const txns24h = (attr.transactions && attr.transactions.h24) || { buys: 0, sells: 0 };
          const dexId = (p.relationships && p.relationships.dex && p.relationships.dex.data && p.relationships.dex.data.id) || "solana-dex";

          // Constant-product AMM slippage estimate for a $10,000 market order: ~ orderSize / (2 * reserveUsd)
          const estSlippage10k = reserveUsd > 0 ? Math.min((10000 / (2 * reserveUsd)) * 100, 99.9) : 99.9;
          const totalTx = (txns24h.buys || 0) + (txns24h.sells || 0);
          const buyRatio = totalTx > 0 ? Math.round(((txns24h.buys || 0) / totalTx) * 100) : 50;

          return {
            name: attr.name || "Unknown Pool",
            address: attr.address || "",
            dex: dexId.toUpperCase(),
            reserve_usd: reserveUsd,
            volume_24h: vol24h,
            price_chg_24h: Number(priceChg24h.toFixed(2)),
            buys_24h: txns24h.buys || 0,
            sells_24h: txns24h.sells || 0,
            buy_pressure_pct: buyRatio,
            est_slippage_10k: Number(estSlippage10k.toFixed(3))
          };
        });

        return new Response(
          JSON.stringify({
            updated_at: new Date().toISOString(),
            source: "CoinGecko Analyst API v3 (Onchain Solana Pools + Market Telemetry)",
            tokens: analyzed,
            pools: onchainPools
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=45"
            }
          }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Server proxy failure", message: err.message }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
