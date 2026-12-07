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
        const [marketsRes, trendingRes] = await Promise.all([
          fetch(
            "https://pro-api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=50&page=1&sparkline=false&price_change_percentage=1h,24h,7d",
            { headers }
          ),
          fetch("https://pro-api.coingecko.com/api/v3/search/trending", { headers })
        ]);

        if (!marketsRes.ok) {
          const errText = await marketsRes.text();
          return new Response(
            JSON.stringify({ error: "CoinGecko API error", status: marketsRes.status, details: errText }),
            { status: marketsRes.status, headers: { "Content-Type": "application/json" } }
          );
        }

        const markets = await marketsRes.json();
        const trendingData = trendingRes.ok ? await trendingRes.json() : { coins: [] };

        const analyzed = markets.map((coin) => {
          const mcap = coin.market_cap || 0;
          const vol = coin.total_volume || 0;
          const volMcapRatio = mcap > 0 ? (vol / mcap) * 100 : 0;
          const chg1h = coin.price_change_percentage_1h_in_currency || 0;
          const chg24h = coin.price_change_percentage_24h_in_currency || 0;
          const chg7d = coin.price_change_percentage_7d_in_currency || 0;

          // Quantitative Anomaly Score (0-100) based on turnover intensity & 1h/24h divergence
          const turnoverScore = Math.min(volMcapRatio * 1.4, 55);
          const momentumScore = Math.min(Math.abs(chg1h) * 4 + Math.abs(chg24h) * 0.6, 45);
          const anomalyScore = Math.round(turnoverScore + momentumScore);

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
            signal
          };
        });

        const trendingSolana = (trendingData.coins || [])
          .map((item) => item.item)
          .slice(0, 6)
          .map((c) => ({
            name: c.name,
            symbol: c.symbol,
            rank: c.market_cap_rank,
            thumb: c.thumb
          }));

        return new Response(
          JSON.stringify({
            updated_at: new Date().toISOString(),
            source: "CoinGecko Analyst API v3 (Server-Side Verified)",
            tokens: analyzed,
            trending: trendingSolana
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
