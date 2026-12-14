'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const SG = require('./analyzer.js');

function runTests() {
  let passed = 0;
  function test(name, fn) {
    fn();
    passed++;
    console.log(`[PASS] ${name}`);
  }

  test('isValidSolanaMint accepts real Solana mints and rejects malformed ones', () => {
    assert.equal(SG.isValidSolanaMint('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'), true);
    assert.equal(SG.isValidSolanaMint('JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'), true);
    assert.equal(SG.isValidSolanaMint('B3mwfJubaDurM3TPLo2kdg2NVjLNzgwZNtoxjhtAPkcy'), true);
    assert.equal(SG.isValidSolanaMint('0x1234567890abcdef'), false);
    assert.equal(SG.isValidSolanaMint('O0IlInvalidBase58'), false);
    assert.equal(SG.isValidSolanaMint('short'), false);
  });

  test('parseCoinGeckoContract extracts market cap, FDV, volume, and trust tickers', () => {
    const parsed = SG.parseCoinGeckoContract({
      id: 'jupiter-exchange-solana',
      symbol: 'jup',
      name: 'Jupiter',
      image: { small: 'https://example.com/jup.png' },
      market_data: {
        current_price: { usd: 0.95 },
        price_change_percentage_24h: 3.5,
        market_cap: { usd: 1000000000 },
        fully_diluted_valuation: { usd: 9000000000 },
        total_volume: { usd: 120000000 }
      },
      tickers: [
        { trust_score: 'green' },
        { trust_score: 'green' },
        { trust_score: 'yellow' }
      ]
    });

    assert.equal(parsed.symbol, 'JUP');
    assert.equal(parsed.verifiedOnCoinGecko, true);
    assert.equal(parsed.priceUsd, 0.95);
    assert.equal(parsed.tickersCount, 3);
    assert.equal(parsed.greenTrustTickers, 2);
  });

  test('parseSolanaOnchainData parses SPL jsonParsed mint & computes top holder %', () => {
    const mockAccount = {
      value: {
        owner: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
        data: {
          parsed: {
            type: 'mint',
            info: {
              decimals: 6,
              supply: '1000000000000', // 1,000,000 tokens
              mintAuthority: null,
              freezeAuthority: null,
              isInitialized: true
            }
          }
        }
      }
    };
    const mockLargest = {
      value: [
        { uiAmount: 200000 }, // 20%
        { uiAmount: 100000 }, // 10%
        { uiAmount: 50000 }   // 5%
      ]
    };
    const onchain = SG.parseSolanaOnchainData('JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', mockAccount, mockLargest);
    assert.equal(onchain.decimals, 6);
    assert.equal(onchain.supplyUi, 1000000);
    assert.equal(onchain.mintAuthority, null);
    assert.equal(onchain.freezeAuthority, null);
    assert.deepEqual(onchain.largestHoldersPct, [20, 10, 5]);
  });

  test('computePreSwapReport classifies healthy token as SAFE', () => {
    const jup = SG.DEMO_FALLBACKS['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'];
    const report = SG.computePreSwapReport(jup.onchain, jup.coingecko);
    assert.equal(report.verdict, 'SAFE');
    assert.ok(report.score >= 80);
    assert.equal(report.fdvToMcapRatio, 7.42);
  });

  test('computePreSwapReport flags active mint/freeze, Token-2022 extensions, shallow DEX LP & selloff as HIGH_RISK', () => {
    const risky = SG.DEMO_FALLBACKS['SIMULATED_HIGH_RISK_DEMO'];
    const report = SG.computePreSwapReport(risky.onchain, risky.coingecko, risky.dexPools);
    assert.equal(report.verdict, 'HIGH_RISK');
    assert.ok(report.score < 50);
    const codes = new Set(report.findings.map((f) => f.code));
    assert.ok(codes.has('MINT_AUTH_ACTIVE'));
    assert.ok(codes.has('FREEZE_AUTH_ACTIVE'));
    assert.ok(codes.has('TOP_HOLDERS_HIGH'));
    assert.ok(codes.has('UNLISTED_COINGECKO'));
    assert.ok(codes.has('SHARP_SELLOFF_24H'));
    assert.ok(codes.has('EXT_PERMANENTDELEGATE'));
    assert.ok(codes.has('EXT_TRANSFERFEECONFIG'));
    assert.ok(codes.has('SHALLOW_DEX_LIQUIDITY'));
  });

  test('parseGeckoTerminalPools & estimateSwapImpact calculate beginner slippage cleanly', () => {
    const pools = SG.parseGeckoTerminalPools({
      data: [
        {
          attributes: { name: 'TEST / SOL', reserve_in_usd: '10000', volume_usd: { h24: '5000' } },
          relationships: { dex: { data: { id: 'raydium' } } }
        }
      ]
    });
    assert.equal(pools.totalReserveUsd, 10000);
    assert.equal(pools.pools[0].dex, 'raydium');
    const sim = SG.estimateSwapImpact(10000, [100, 1000]);
    assert.equal(sim[0].band, 'MODERATE');
    assert.equal(sim[1].band, 'HIGH');
    assert.ok(sim[1].impactPct > 15);
  });

  test('parseJupiterQuote & parseWalletHoldings parse swap route & SPL holdings cleanly', () => {
    const jq = SG.parseJupiterQuote({
      outAmount: '286050082',
      priceImpactPct: '0.0012',
      routePlan: [{ swapInfo: { label: 'Raydium CLMM' } }, { swapInfo: { label: 'Orca Whirlpool' } }]
    }, 6);
    assert.equal(jq.isRoutable, true);
    assert.ok(jq.outAmountUi > 286);
    assert.deepEqual(jq.routeLabels, ['Raydium CLMM', 'Orca Whirlpool']);

    const holdings = SG.parseWalletHoldings({
      value: [
        { account: { data: { parsed: { info: { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', tokenAmount: { uiAmount: 42.5, decimals: 6 } } } } } },
        { account: { data: { parsed: { info: { mint: 'EmptyMint1111111111111111111111111111111111', tokenAmount: { uiAmount: 0, decimals: 6 } } } } } }
      ]
    });
    assert.equal(holdings.length, 1);
    assert.equal(holdings[0].uiAmount, 42.5);

    const jup = SG.DEMO_FALLBACKS['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'];
    const repNoRoute = SG.computePreSwapReport(jup.onchain, jup.coingecko, jup.dexPools, { isRoutable: false, outAmountUi: 0, priceImpactPct: null, routeLabels: [] });
    assert.ok(repNoRoute.findings.some((f) => f.code === 'NO_JUPITER_ROUTE'));
  });

  test('compareTokensSideBySide identifies safer token vs flagged token cleanly', () => {
    const safe = SG.DEMO_FALLBACKS['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'];
    const risky = SG.DEMO_FALLBACKS.SIMULATED_HIGH_RISK_DEMO;
    const repA = SG.computePreSwapReport(safe.onchain, safe.coingecko, safe.dexPools, { isRoutable: true, outAmountUi: 100, priceImpactPct: 0.1, routeLabels: ['Whirlpool'] });
    const repB = SG.computePreSwapReport(risky.onchain, risky.coingecko, risky.dexPools, { isRoutable: false, outAmountUi: 0, priceImpactPct: null, routeLabels: [] });
    const cmp = SG.compareTokensSideBySide(
      { ...safe, report: repA },
      { ...risky, report: repB }
    );
    assert.strictEqual(cmp.winnerSide, 'A');
    assert.strictEqual(cmp.saferSymbol, 'JUP');
    assert.ok(cmp.scoreDelta >= 40);
    assert.ok(cmp.metrics.length >= 6);

    const donut = SG.renderHolderDonutSVG(safe.onchain.largestHoldersPct);
    assert.ok(donut.includes('<svg') && donut.includes('TOP 5'));
    const spark = SG.renderPriceSparklineSVG([1.0, 1.05, 1.02, 1.1], 10);
    assert.ok(spark.includes('<svg') && spark.includes('+10.00%'));
  });

  test('Required project files (.env.example, README.md, index.html, style.css, app.js) exist', () => {
    for (const file of ['index.html', 'style.css', 'analyzer.js', 'app.js', '.env.example', 'README.md']) {
      assert.ok(fs.existsSync(path.join(__dirname, file)), `Missing ${file}`);
    }
  });

  console.log(`\nALL SOLGUARD PRESWAP TESTS PASSED (${passed}/${passed})`);
}

runTests();
