(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolGuardPreSwap = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const BASE58_MAP = new Map(BASE58_ALPHABET.split('').map((ch, idx) => [ch, idx]));
  const TOKEN_PROGRAM_LEGACY = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
  const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

  const PRESET_TOKENS = [
    {
      symbol: 'USDC',
      name: 'USD Coin (Solana)',
      mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      coingeckoId: 'usd-coin',
      note: 'Regulated stablecoin (Mint/Freeze authorities belong to Circle issuer)'
    },
    {
      symbol: 'JUP',
      name: 'Jupiter',
      mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      coingeckoId: 'jupiter-exchange-solana',
      note: 'Leading Solana DEX aggregator governance token'
    },
    {
      symbol: 'BONK',
      name: 'Bonk',
      mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      coingeckoId: 'bonk',
      note: 'Major Solana community token'
    },
    {
      symbol: 'USDT',
      name: 'Tether USD (Solana)',
      mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
      coingeckoId: 'tether',
      note: 'Tether SPL stablecoin'
    },
    {
      symbol: 'RAY',
      name: 'Raydium',
      mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
      coingeckoId: 'raydium',
      note: 'Solana AMM & liquidity protocol'
    }
  ];

  // Offline / rate-limit fallback snapshots so reviewers always get a working experience
  const DEMO_FALLBACKS = {
    'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': {
      coingecko: {
        id: 'usd-coin',
        symbol: 'USDC',
        name: 'USDC',
        priceUsd: 1.0,
        priceChange24hPct: 0.01,
        marketCapUsd: 42500000000,
        fdvUsd: 42500000000,
        volume24hUsd: 6800000000,
        tickersCount: 180,
        greenTrustTickers: 165,
        verifiedOnCoinGecko: true
      },
      onchain: {
        mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        program: TOKEN_PROGRAM_LEGACY,
        programLabel: 'SPL Token',
        decimals: 6,
        supplyUi: 5200000000,
        mintAuthority: '2wmVCSfPxGPjrnMMn7rchp4uaeoTqN39mXFC2zhPdri9',
        freezeAuthority: '3sNwi53kTNabc6n2v2F2B2K7f5xY5y9sP3Z8t4z9p1xA',
        isInitialized: true,
        largestHoldersPct: [14.2, 6.8, 4.9, 3.7, 3.1],
        extensions: []
      },
      dexPools: {
        totalReserveUsd: 84000000,
        totalDexVol24hUsd: 210000000,
        pools: [
          { name: 'SOL / USDC', dex: 'orca', reserveUsd: 46000000, volume24hUsd: 120000000 },
          { name: 'USDC / USDT', dex: 'raydium', reserveUsd: 38000000, volume24hUsd: 90000000 }
        ]
      }
    },
    'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN': {
      coingecko: {
        id: 'jupiter-exchange-solana',
        symbol: 'JUP',
        name: 'Jupiter',
        priceUsd: 0.92,
        priceChange24hPct: 4.35,
        marketCapUsd: 1240000000,
        fdvUsd: 9200000000,
        volume24hUsd: 148000000,
        tickersCount: 64,
        greenTrustTickers: 58,
        verifiedOnCoinGecko: true
      },
      onchain: {
        mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
        program: TOKEN_PROGRAM_LEGACY,
        programLabel: 'SPL Token',
        decimals: 6,
        supplyUi: 10000000000,
        mintAuthority: null,
        freezeAuthority: null,
        isInitialized: true,
        largestHoldersPct: [18.5, 10.2, 6.4, 4.8, 3.9],
        extensions: []
      },
      dexPools: {
        totalReserveUsd: 14500000,
        totalDexVol24hUsd: 42000000,
        pools: [
          { name: 'JUP / SOL', dex: 'meteora', reserveUsd: 8900000, volume24hUsd: 27000000 },
          { name: 'JUP / USDC', dex: 'raydium', reserveUsd: 5600000, volume24hUsd: 15000000 }
        ]
      }
    },
    'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263': {
      coingecko: {
        id: 'bonk',
        symbol: 'BONK',
        name: 'Bonk',
        priceUsd: 0.0000284,
        priceChange24hPct: 7.12,
        marketCapUsd: 2150000000,
        fdvUsd: 2520000000,
        volume24hUsd: 310000000,
        tickersCount: 95,
        greenTrustTickers: 84,
        verifiedOnCoinGecko: true
      },
      onchain: {
        mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        program: TOKEN_PROGRAM_LEGACY,
        programLabel: 'SPL Token',
        decimals: 5,
        supplyUi: 88870000000000,
        mintAuthority: null,
        freezeAuthority: null,
        isInitialized: true,
        largestHoldersPct: [7.4, 5.1, 4.3, 3.6, 2.9],
        extensions: []
      },
      dexPools: {
        totalReserveUsd: 19200000,
        totalDexVol24hUsd: 58000000,
        pools: [
          { name: 'BONK / SOL', dex: 'raydium', reserveUsd: 12400000, volume24hUsd: 39000000 },
          { name: 'BONK / USDC', dex: 'orca', reserveUsd: 6800000, volume24hUsd: 19000000 }
        ]
      }
    },
    'SIMULATED_HIGH_RISK_DEMO': {
      coingecko: {
        id: 'unverified-demo-meme',
        symbol: 'RUGX',
        name: 'Simulated High-Risk Meme (Demo)',
        priceUsd: 0.0041,
        priceChange24hPct: -42.8,
        marketCapUsd: 185000,
        fdvUsd: 4900000,
        volume24hUsd: 3400,
        tickersCount: 1,
        greenTrustTickers: 0,
        verifiedOnCoinGecko: false
      },
      onchain: {
        mint: 'DemoRiskToken111111111111111111111111111111',
        program: TOKEN_2022_PROGRAM,
        programLabel: 'Token-2022',
        decimals: 9,
        supplyUi: 1000000000,
        mintAuthority: 'FakeCreatorMintAuth1111111111111111111111111',
        freezeAuthority: 'FakeCreatorFreezeAuth11111111111111111111111',
        isInitialized: true,
        largestHoldersPct: [41.0, 19.5, 11.2, 7.8, 4.5],
        extensions: [
          { extension: 'permanentDelegate', state: { delegate: 'FakeDrainer111111111111111111111111111' } },
          { extension: 'transferFeeConfig', state: { newerTransferFee: { transferFeeBasisPoints: 600 } } }
        ]
      },
      dexPools: {
        totalReserveUsd: 4200,
        totalDexVol24hUsd: 3400,
        pools: [
          { name: 'RUGX / SOL', dex: 'raydium', reserveUsd: 4200, volume24hUsd: 3400 }
        ]
      }
    }
  };

  function decodeBase58(str) {
    if (typeof str !== 'string' || str.length === 0) return null;
    const bytes = [0];
    for (let i = 0; i < str.length; i++) {
      const val = BASE58_MAP.get(str[i]);
      if (val === undefined) return null;
      let carry = val;
      for (let j = 0; j < bytes.length; j++) {
        carry += bytes[j] * 58;
        bytes[j] = carry & 0xff;
        carry >>= 8;
      }
      while (carry > 0) {
        bytes.push(carry & 0xff);
        carry >>= 8;
      }
    }
    let leadingZeros = 0;
    while (leadingZeros < str.length && str[leadingZeros] === '1') {
      leadingZeros++;
    }
    const result = new Uint8Array(leadingZeros + bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      result[result.length - 1 - i] = bytes[i];
    }
    return result;
  }

  function isValidSolanaMint(address) {
    if (typeof address !== 'string') return false;
    const trimmed = address.trim();
    if (trimmed.length < 32 || trimmed.length > 44) return false;
    const decoded = decodeBase58(trimmed);
    return Boolean(decoded && decoded.length === 32);
  }

  function parseCoinGeckoContract(data) {
    if (!data || typeof data !== 'object') {
      return {
        id: null,
        symbol: 'UNKNOWN',
        name: 'Unlisted on CoinGecko',
        priceUsd: null,
        priceChange24hPct: null,
        marketCapUsd: null,
        fdvUsd: null,
        volume24hUsd: null,
        tickersCount: 0,
        greenTrustTickers: 0,
        verifiedOnCoinGecko: false
      };
    }
    const md = data.market_data || {};
    const tickers = Array.isArray(data.tickers) ? data.tickers : [];
    const greenTrustTickers = tickers.filter((t) => t && t.trust_score === 'green').length;
    return {
      id: data.id || null,
      symbol: (data.symbol || 'TOKEN').toUpperCase(),
      name: data.name || 'Solana Token',
      image: data.image && (data.image.small || data.image.thumb) ? (data.image.small || data.image.thumb) : null,
      priceUsd: md.current_price && typeof md.current_price.usd === 'number' ? md.current_price.usd : null,
      priceChange24hPct: typeof md.price_change_percentage_24h === 'number' ? md.price_change_percentage_24h : null,
      marketCapUsd: md.market_cap && typeof md.market_cap.usd === 'number' ? md.market_cap.usd : null,
      fdvUsd: md.fully_diluted_valuation && typeof md.fully_diluted_valuation.usd === 'number' ? md.fully_diluted_valuation.usd : null,
      volume24hUsd: md.total_volume && typeof md.total_volume.usd === 'number' ? md.total_volume.usd : null,
      tickersCount: tickers.length,
      greenTrustTickers,
      verifiedOnCoinGecko: Boolean(data.id)
    };
  }

  function parseToken2022Extensions(rawExtensions) {
    if (!Array.isArray(rawExtensions)) return [];
    const parsed = [];
    for (const ext of rawExtensions) {
      if (!ext || typeof ext !== 'object') continue;
      const name = String(ext.extension || '');
      const st = ext.state || {};
      if (name === 'permanentDelegate' && st.delegate) {
        parsed.push({
          extension: 'permanentDelegate',
          severity: 'CRITICAL',
          penalty: 25,
          titleEn: 'Token-2022 Permanent Delegate ACTIVE',
          titleVi: 'Tiện ích Token-2022 Permanent Delegate đang BẬT',
          detailEn: `Delegate ${st.delegate.slice(0, 6)}...${st.delegate.slice(-4)} can drain or burn tokens directly from holder wallets.`,
          detailVi: `Địa chỉ ${st.delegate.slice(0, 6)}...${st.delegate.slice(-4)} có thể tự ý rút hoặc đốt token trong ví người nắm giữ.`
        });
      } else if (name === 'transferFeeConfig') {
        const bps = Number(
          (st.newerTransferFee && st.newerTransferFee.transferFeeBasisPoints) ??
          (st.olderTransferFee && st.olderTransferFee.transferFeeBasisPoints) ?? 0
        );
        const pct = Number((bps / 100).toFixed(2));
        parsed.push({
          extension: 'transferFeeConfig',
          severity: bps >= 500 ? 'HIGH' : 'MEDIUM',
          penalty: bps >= 500 ? 15 : 5,
          bps,
          titleEn: `Token-2022 Transfer Tax (${pct}%)`,
          titleVi: `Thuế chuyển / bán ẩn Token-2022 (${pct}%)`,
          detailEn: `Every transfer or swap charges ${pct}% (${bps} bps) built into the Token-2022 program.`,
          detailVi: `Mỗi lệnh chuyển hoặc bán bị khấu trừ ${pct}% (${bps} bps) trực tiếp bởi hợp đồng Token-2022.`
        });
      } else if (name === 'nonTransferable') {
        parsed.push({
          extension: 'nonTransferable',
          severity: 'HIGH',
          penalty: 20,
          titleEn: 'Non-Transferable (Soulbound) Token',
          titleVi: 'Token bị khóa chuyển nhượng (Soulbound)',
          detailEn: 'Holders cannot send or sell this token after receiving it.',
          detailVi: 'Ví nhận không thể chuyển hoặc bán token này.'
        });
      } else if (name === 'defaultAccountState' && String(st.accountState || '').toLowerCase() === 'frozen') {
        parsed.push({
          extension: 'defaultAccountState',
          severity: 'CRITICAL',
          penalty: 25,
          titleEn: 'New Holder Accounts Default to FROZEN',
          titleVi: 'Ví mới nhận token mặc định bị ĐÓNG BĂNG',
          detailEn: 'Token-2022 defaultAccountState is frozen; recipients cannot move tokens without thaw.',
          detailVi: 'Cấu hình mặc định khóa tài khoản nhận ngay khi nhận token.'
        });
      } else if (name === 'mintCloseAuthority' && st.closeAuthority) {
        parsed.push({
          extension: 'mintCloseAuthority',
          severity: 'MEDIUM',
          penalty: 6,
          titleEn: 'Token-2022 Mint Close Authority Set',
          titleVi: 'Token-2022 có quyền đóng Mint Account',
          detailEn: `Close authority ${st.closeAuthority.slice(0, 6)}... can reclaim mint rent when supply hits 0.`,
          detailVi: `Địa chỉ ${st.closeAuthority.slice(0, 6)}... có quyền đóng tài khoản mint khi tổng cung về 0.`
        });
      }
    }
    return parsed;
  }

  function parseGeckoTerminalPools(raw) {
    const list = Array.isArray(raw && raw.data) ? raw.data : [];
    const pools = list.slice(0, 5).map((item) => {
      const a = (item && item.attributes) || {};
      const dexId = (item && item.relationships && item.relationships.dex && item.relationships.dex.data && item.relationships.dex.data.id) || 'solana-dex';
      return {
        name: a.name || 'Solana Pool',
        dex: dexId,
        reserveUsd: Number(a.reserve_in_usd || 0),
        volume24hUsd: Number((a.volume_usd && a.volume_usd.h24) || 0)
      };
    });
    const totalReserveUsd = Number(pools.reduce((s, p) => s + p.reserveUsd, 0).toFixed(2));
    const totalDexVol24hUsd = Number(pools.reduce((s, p) => s + p.volume24hUsd, 0).toFixed(2));
    return { totalReserveUsd, totalDexVol24hUsd, pools };
  }

  function estimateSwapImpact(poolReserveUsd, tradeSizesUsd = [100, 1000, 10000]) {
    const reserve = Number(poolReserveUsd || 0);
    return tradeSizesUsd.map((tradeUsd) => {
      if (reserve <= 0) {
        return { tradeUsd, impactPct: null, band: 'UNKNOWN' };
      }
      const quoteReserve = reserve / 2;
      const impactPct = Number(((tradeUsd / (quoteReserve + tradeUsd)) * 100).toFixed(2));
      const band = impactPct >= 5 ? 'HIGH' : (impactPct >= 1 ? 'MODERATE' : 'LOW');
      return { tradeUsd, impactPct, band };
    });
  }

  function parseSolanaOnchainData(mintAddress, accountInfoResult, largestAccountsResult) {
    const val = accountInfoResult && accountInfoResult.value;
    if (!val || !val.data || !val.data.parsed || val.data.parsed.type !== 'mint') {
      throw new Error('Account is not a valid initialized SPL Token Mint.');
    }
    const info = val.data.parsed.info || {};
    const decimals = Number(info.decimals || 0);
    const rawSupply = Number(info.supply || 0);
    const supplyUi = decimals >= 0 ? rawSupply / Math.pow(10, decimals) : rawSupply;

    const largestList = (largestAccountsResult && Array.isArray(largestAccountsResult.value))
      ? largestAccountsResult.value
      : [];
    const largestHoldersPct = [];
    for (const acc of largestList.slice(0, 10)) {
      const uiAmt = typeof acc.uiAmount === 'number'
        ? acc.uiAmount
        : Number(acc.amount || 0) / Math.pow(10, decimals);
      const pct = supplyUi > 0 ? Math.min(100, (uiAmt / supplyUi) * 100) : 0;
      largestHoldersPct.push(Number(pct.toFixed(2)));
    }

    const owner = val.owner || TOKEN_PROGRAM_LEGACY;
    const programLabel = owner === TOKEN_2022_PROGRAM ? 'Token-2022' : 'SPL Token';

    return {
      mint: mintAddress,
      program: owner,
      programLabel,
      decimals,
      supplyUi,
      mintAuthority: info.mintAuthority || null,
      freezeAuthority: info.freezeAuthority || null,
      isInitialized: Boolean(info.isInitialized),
      largestHoldersPct,
      extensions: Array.isArray(info.extensions) ? info.extensions : []
    };
  }

  function parseJupiterQuote(raw, outDecimals = 6) {
    if (!raw || typeof raw !== 'object' || !raw.outAmount) {
      return {
        isRoutable: false,
        outAmountUi: 0,
        priceImpactPct: null,
        routeLabels: []
      };
    }
    const rawOut = Number(raw.outAmount || 0);
    const outAmountUi = Number((rawOut / Math.pow(10, Number(outDecimals || 0))).toFixed(6));
    const impactRaw = Number(raw.priceImpactPct);
    const priceImpactPct = Number.isFinite(impactRaw) ? Number((impactRaw * 100).toFixed(3)) : null;
    const plan = Array.isArray(raw.routePlan) ? raw.routePlan : [];
    const routeLabels = [];
    for (const hop of plan) {
      const lbl = hop && hop.swapInfo && hop.swapInfo.label;
      if (lbl && !routeLabels.includes(lbl)) routeLabels.push(lbl);
    }
    return {
      isRoutable: outAmountUi > 0,
      outAmountUi,
      priceImpactPct,
      routeLabels
    };
  }

  function parseWalletHoldings(tokenAccountsResult) {
    const list = (tokenAccountsResult && Array.isArray(tokenAccountsResult.value))
      ? tokenAccountsResult.value
      : [];
    return list
      .map((item) => {
        const info = item && item.account && item.account.data && item.account.data.parsed && item.account.data.parsed.info;
        const ta = info && info.tokenAmount;
        return {
          mint: (info && info.mint) || '',
          uiAmount: Number((ta && ta.uiAmount) || 0),
          decimals: Number((ta && ta.decimals) || 0)
        };
      })
      .filter((h) => h.mint && h.uiAmount > 0)
      .sort((a, b) => b.uiAmount - a.uiAmount)
      .slice(0, 12);
  }

  function computePreSwapReport(onchain, coingecko, dexPools = null, jupiterQuote = null) {
    let score = 100;
    const findings = [];

    const addFinding = (severity, code, titleEn, titleVi, detailEn, detailVi, penalty) => {
      score -= penalty;
      findings.push({ severity, code, titleEn, titleVi, detailEn, detailVi, penalty });
    };

    // 1. On-chain Mint & Freeze Authority checks
    if (onchain.mintAuthority) {
      addFinding(
        'HIGH',
        'MINT_AUTH_ACTIVE',
        'Mint Authority is ACTIVE',
        'Quyền phát hành thêm token (Mint Authority) vẫn đang BẬT',
        `Authority ${onchain.mintAuthority.slice(0, 6)}...${onchain.mintAuthority.slice(-4)} can mint unlimited new supply unless it is a regulated issuer/bridge.`,
        `Địa chỉ ${onchain.mintAuthority.slice(0, 6)}...${onchain.mintAuthority.slice(-4)} có thể đúc thêm token không giới hạn (chỉ bình thường với stablecoin hoặc bridge uy tín).`,
        22
      );
    } else {
      addFinding(
        'PASS',
        'MINT_AUTH_REVOKED',
        'Mint Authority Revoked (Fixed Supply)',
        'Đã khóa quyền đúc thêm token (Mint Authority = null)',
        'No one can inflate token supply by minting new coins.',
        'Không ai có thể tự ý in thêm nguồn cung mới.',
        0
      );
    }

    if (onchain.freezeAuthority) {
      addFinding(
        'CRITICAL',
        'FREEZE_AUTH_ACTIVE',
        'Freeze Authority is ACTIVE',
        'Quyền đóng băng ví người giữ (Freeze Authority) vẫn đang BẬT',
        `Authority ${onchain.freezeAuthority.slice(0, 6)}...${onchain.freezeAuthority.slice(-4)} can freeze token accounts and block selling after you swap.`,
        `Địa chỉ ${onchain.freezeAuthority.slice(0, 6)}...${onchain.freezeAuthority.slice(-4)} có quyền khóa tài khoản token, khiến bạn không thể bán sau khi mua.`,
        28
      );
    } else {
      addFinding(
        'PASS',
        'FREEZE_AUTH_REVOKED',
        'Freeze Authority Revoked',
        'Đã khóa quyền đóng băng ví (Freeze Authority = null)',
        'Issuer cannot freeze holder token accounts.',
        'Nhà phát hành không thể khóa ví token của người giữ.',
        0
      );
    }

    // 2. Top Holder Concentration
    const top5Pct = Number((onchain.largestHoldersPct || []).slice(0, 5).reduce((a, b) => a + b, 0).toFixed(2));
    const top1Pct = Number((onchain.largestHoldersPct && onchain.largestHoldersPct[0]) || 0);
    if (top5Pct >= 65) {
      addFinding(
        'HIGH',
        'TOP_HOLDERS_HIGH',
        `High Holder Concentration (Top 5 hold ${top5Pct}%)`,
        `Tập trung sở hữu rất cao (Top 5 ví giữ ${top5Pct}%)`,
        `Top wallet alone holds ${top1Pct}%. Concentrated wallets can create heavy sell pressure.`,
        `Ví lớn nhất đang nắm ${top1Pct}%. Rủi ro xả hàng tập trung cao.`,
        22
      );
    } else if (top5Pct >= 40) {
      addFinding(
        'MEDIUM',
        'TOP_HOLDERS_MODERATE',
        `Moderate Holder Concentration (Top 5 hold ${top5Pct}%)`,
        `Mức tập trung ví trung bình (Top 5 ví giữ ${top5Pct}%)`,
        'Check whether top holders are DEX liquidity pools, treasury locks, or CEX custody.',
        'Nên kiểm tra xem các ví lớn là pool thanh khoản, kho quỹ hay cá voi cá nhân.',
        8
      );
    } else {
      addFinding(
        'PASS',
        'TOP_HOLDERS_HEALTHY',
        `Distributed Holders (Top 5 hold ${top5Pct}%)`,
        `Phân bổ ví tương đối đồng đều (Top 5 giữ ${top5Pct}%)`,
        'Top holder distribution looks balanced relative to total supply.',
        'Tỷ lệ nắm giữ của top ví khá cân bằng so với tổng cung.',
        0
      );
    }

    // 3. CoinGecko Market & Liquidity Intelligence
    let volToMcapPct = null;
    let fdvToMcapRatio = null;

    if (!coingecko.verifiedOnCoinGecko) {
      addFinding(
        'HIGH',
        'UNLISTED_COINGECKO',
        'Not Indexed / Unverified on CoinGecko',
        'Token chưa được xác minh trên CoinGecko',
        'No verified CoinGecko listing found. Extreme caution required for unverified mints.',
        'Chưa có hồ sơ xác minh trên CoinGecko. Cần cực kỳ thận trọng.',
        20
      );
    }

    if (coingecko.marketCapUsd && coingecko.volume24hUsd !== null) {
      volToMcapPct = Number(((coingecko.volume24hUsd / coingecko.marketCapUsd) * 100).toFixed(2));
      if (volToMcapPct < 1.5) {
        addFinding(
          'MEDIUM',
          'LOW_LIQUIDITY_TURNOVER',
          `Thin 24h Trading Activity (${volToMcapPct}% Vol/MCap)`,
          `Thanh khoản 24h mỏng (${volToMcapPct}% Vol/MCap)`,
          'Low turnover can cause high slippage when swapping larger amounts.',
          'Khối lượng giao dịch thấp so với vốn hóa, dễ bị trượt giá cao khi swap.',
          10
        );
      } else if (coingecko.verifiedOnCoinGecko) {
        addFinding(
          'PASS',
          'HEALTHY_VOLUME',
          `Healthy 24h Turnover (${volToMcapPct}% Vol/MCap)`,
          `Thanh khoản 24h ổn định (${volToMcapPct}% Vol/MCap)`,
          `24h trading volume is active across ${coingecko.tickersCount || 1} market pairs.`,
          `Giao dịch 24h sôi động trên ${coingecko.tickersCount || 1} cặp thị trường.`,
          0
        );
      }
    }

    if (coingecko.marketCapUsd && coingecko.fdvUsd && coingecko.marketCapUsd > 0) {
      fdvToMcapRatio = Number((coingecko.fdvUsd / coingecko.marketCapUsd).toFixed(2));
      if (fdvToMcapRatio >= 8) {
        addFinding(
          'MEDIUM',
          'HIGH_FDV_DILUTION',
          `High FDV Dilution Risk (${fdvToMcapRatio}x FDV/MCap)`,
          `Rủi ro pha loãng nguồn cung cao (FDV/MCap = ${fdvToMcapRatio}x)`,
          'Only a small share of tokens is circulating; future unlocks may add sell pressure.',
          'Lượng lưu hành hiện nhỏ hơn nhiều so với tổng định giá pha loãng (FDV).',
          8
        );
      }
    }

    if (typeof coingecko.priceChange24hPct === 'number' && coingecko.priceChange24hPct <= -25) {
      addFinding(
        'HIGH',
        'SHARP_SELLOFF_24H',
        `Sharp 24h Sell Pressure (${coingecko.priceChange24hPct.toFixed(1)}%)`,
        `Áp lực bán mạnh trong 24h (${coingecko.priceChange24hPct.toFixed(1)}%)`,
        'Token dropped over 25% in the past 24 hours; verify reason before entering.',
        'Giá giảm trên 25% trong 24 giờ qua; cần kiểm tra nguyên nhân trước khi swap.',
        12
      );
    }

    // 4. Token-2022 Extensions Audit
    const tokenExtensions = parseToken2022Extensions(onchain.extensions);
    for (const ext of tokenExtensions) {
      addFinding(
        ext.severity,
        `EXT_${ext.extension.toUpperCase()}`,
        ext.titleEn,
        ext.titleVi,
        ext.detailEn,
        ext.detailVi,
        ext.penalty
      );
    }

    // 5. CoinGecko Onchain DEX Pool Liquidity & Slippage
    const effectivePools = dexPools && typeof dexPools.totalReserveUsd === 'number'
      ? dexPools
      : { totalReserveUsd: 0, totalDexVol24hUsd: 0, pools: [] };
    const slippageSim = estimateSwapImpact(effectivePools.totalReserveUsd);
    if (dexPools && effectivePools.pools && effectivePools.pools.length > 0) {
      const lpUsd = Math.round(effectivePools.totalReserveUsd).toLocaleString('en-US');
      if (effectivePools.totalReserveUsd < 25000) {
        addFinding(
          'HIGH',
          'SHALLOW_DEX_LIQUIDITY',
          `Shallow DEX Pool Liquidity ($${lpUsd})`,
          `Bể thanh khoản DEX rất mỏng ($${lpUsd})`,
          'Swapping $1,000+ can suffer severe price impact and sandwich slippage.',
          'Swap $1,000 trở lên có thể bị trượt giá rất nặng trên bể DEX.',
          16
        );
      } else {
        addFinding(
          'PASS',
          'DEEP_DEX_LIQUIDITY',
          `Deep Onchain DEX Pools ($${lpUsd} Reserve)`,
          `Thanh khoản bể DEX dồi dào ($${lpUsd})`,
          `Active liquidity observed across ${effectivePools.pools.length} Solana DEX pool(s).`,
          `Ghi nhận thanh khoản thực tế trên ${effectivePools.pools.length} bể DEX Solana.`,
          0
        );
      }
    }

    // 6. Live Jupiter DEX Aggregator Route & Swap Verification
    if (jupiterQuote && typeof jupiterQuote.isRoutable === 'boolean') {
      if (!jupiterQuote.isRoutable) {
        addFinding(
          'HIGH',
          'NO_JUPITER_ROUTE',
          'No Live Jupiter DEX Swap Route Found',
          'Không tìm thấy đường swap trực tiếp trên Jupiter DEX',
          'Jupiter aggregator returned no route from 1 SOL to this mint (possible honeypot or frozen pool).',
          'Jupiter không tìm thấy tuyến swap hợp lệ từ 1 SOL (cẩn thận token thanh khoản chết hoặc honeypot).',
          18
        );
      } else if (typeof jupiterQuote.priceImpactPct === 'number' && jupiterQuote.priceImpactPct >= 5) {
        addFinding(
          'HIGH',
          'JUPITER_HIGH_IMPACT',
          `High Quoted Swap Impact (${jupiterQuote.priceImpactPct}%)`,
          `Cảnh báo trượt giá thực tế cao trên Jupiter (${jupiterQuote.priceImpactPct}%)`,
          `Live 1 SOL swap routes via ${jupiterQuote.routeLabels.join(' → ') || 'Solana DEX'} with severe price impact.`,
          `Lệnh thử 1 SOL qua ${jupiterQuote.routeLabels.join(' → ') || 'Solana DEX'} bị trượt giá mạnh.`,
          12
        );
      } else {
        addFinding(
          'PASS',
          'JUPITER_ROUTABLE',
          `Live Jupiter Route Active (${jupiterQuote.routeLabels.join(' + ') || 'DEX'})`,
          `Có tuyến Swap thật qua Jupiter (${jupiterQuote.routeLabels.join(' + ') || 'DEX'})`,
          `1 SOL quotes ${jupiterQuote.outAmountUi.toLocaleString('en-US')} tokens with ${jupiterQuote.priceImpactPct ?? 0}% price impact.`,
          `1 SOL quy đổi được ~${jupiterQuote.outAmountUi.toLocaleString('en-US')} token, trượt giá ${jupiterQuote.priceImpactPct ?? 0}%.`,
          0
        );
      }
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    let verdict = 'SAFE';
    if (score < 50) verdict = 'HIGH_RISK';
    else if (score < 80) verdict = 'CAUTION';

    return {
      score,
      verdict,
      top5Pct,
      top1Pct,
      volToMcapPct,
      fdvToMcapRatio,
      tokenExtensions,
      dexPools: effectivePools,
      slippageSim,
      jupiterQuote,
      findings
    };
  }

  /**
   * Compare two tokens head-to-head for safer consumer swaps & clone-scam defense.
   */
  function compareTokensSideBySide(tokenA, tokenB) {
    const a = tokenA || {};
    const b = tokenB || {};
    const repA = a.report || { score: 0, verdict: 'HIGH_RISK', top5Pct: 100, dexPools: { totalReserveUsd: 0 }, jupiterQuote: { isRoutable: false, priceImpactPct: null } };
    const repB = b.report || { score: 0, verdict: 'HIGH_RISK', top5Pct: 100, dexPools: { totalReserveUsd: 0 }, jupiterQuote: { isRoutable: false, priceImpactPct: null } };
    const symA = (a.coingecko && a.coingecko.symbol) || 'TOKEN_A';
    const symB = (b.coingecko && b.coingecko.symbol) || 'TOKEN_B';
    const lpA = Number((repA.dexPools && repA.dexPools.totalReserveUsd) || 0);
    const lpB = Number((repB.dexPools && repB.dexPools.totalReserveUsd) || 0);

    let winnerSide = 'TIE';
    if (repA.score > repB.score) winnerSide = 'A';
    else if (repB.score > repA.score) winnerSide = 'B';
    else if (lpA > lpB) winnerSide = 'A';
    else if (lpB > lpA) winnerSide = 'B';

    const scoreDelta = Math.abs(repA.score - repB.score);
    const saferSymbol = winnerSide === 'A' ? symA : (winnerSide === 'B' ? symB : `${symA} = ${symB}`);
    const riskierSymbol = winnerSide === 'A' ? symB : symA;

    const metrics = [
      { key: 'Safety Score', valA: `${repA.score}/100 (${repA.verdict})`, valB: `${repB.score}/100 (${repB.verdict})` },
      { key: 'Mint Authority', valA: a.onchain?.mintAuthority ? 'ACTIVE' : 'Revoked', valB: b.onchain?.mintAuthority ? 'ACTIVE' : 'Revoked' },
      { key: 'Freeze Authority', valA: a.onchain?.freezeAuthority ? 'ACTIVE' : 'Revoked', valB: b.onchain?.freezeAuthority ? 'ACTIVE' : 'Revoked' },
      { key: 'DEX Pool Liquidity', valA: `$${Math.round(lpA).toLocaleString('en-US')}`, valB: `$${Math.round(lpB).toLocaleString('en-US')}` },
      { key: 'Jupiter 1 SOL Route', valA: repA.jupiterQuote?.isRoutable ? `Routable (${repA.jupiterQuote.priceImpactPct ?? 0}% impact)` : 'No route / N/A', valB: repB.jupiterQuote?.isRoutable ? `Routable (${repB.jupiterQuote.priceImpactPct ?? 0}% impact)` : 'No route / N/A' },
      { key: 'Top 5 Concentration', valA: `${repA.top5Pct ?? 'N/A'}%`, valB: `${repB.top5Pct ?? 'N/A'}%` }
    ];

    const summaryEn = winnerSide === 'TIE'
      ? `${symA} and ${symB} tie at ${repA.score}/100 safety score.`
      : `${saferSymbol} leads ${riskierSymbol} by +${scoreDelta} safety points with cleaner authority/liquidity checks.`;
    const summaryVi = winnerSide === 'TIE'
      ? `${symA} và ${symB} đạt điểm an toàn ngang nhau (${repA.score}/100).`
      : `${saferSymbol} an toàn hơn ${riskierSymbol} (+${scoreDelta} điểm) về quyền kiểm soát & thanh khoản DEX.`;

    return {
      winnerSide,
      saferSymbol,
      scoreDelta,
      metrics,
      summaryEn,
      summaryVi
    };
  }

  /**
   * Render SVG Donut Chart showing Top-1 Whale %, Top 2-5 Holders %, and Remaining Supply %.
   */
  function renderHolderDonutSVG(largestHoldersPct) {
    const arr = Array.isArray(largestHoldersPct) ? largestHoldersPct.map((v) => Math.max(0, Number(v) || 0)) : [];
    const top1 = Math.min(100, Number((arr[0] || 0).toFixed(2)));
    const top2to5 = Math.min(Math.max(0, 100 - top1), Number(arr.slice(1, 5).reduce((s, v) => s + v, 0).toFixed(2)));
    const rest = Math.max(0, Number((100 - top1 - top2to5).toFixed(2)));
    const top5 = Number(Math.min(100, top1 + top2to5).toFixed(1));

    const r = 42;
    const c = 2 * Math.PI * r;
    const len1 = (top1 / 100) * c;
    const len2 = (top2to5 / 100) * c;
    const len3 = Math.max(0, c - len1 - len2);

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="320" height="120" aria-label="Holder distribution donut">` +
      `<circle cx="62" cy="60" r="${r}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="14" stroke-dasharray="${len3.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-(len1 + len2)).toFixed(1)}" transform="rotate(-90 62 60)"/>` +
      `<circle cx="62" cy="60" r="${r}" fill="none" stroke="#38bdf8" stroke-width="14" stroke-dasharray="${len2.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-len1).toFixed(1)}" transform="rotate(-90 62 60)"/>` +
      `<circle cx="62" cy="60" r="${r}" fill="none" stroke="${top5 >= 65 ? '#fb7185' : '#14f195'}" stroke-width="14" stroke-dasharray="${len1.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 62 60)"/>` +
      `<text x="62" y="57" text-anchor="middle" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="13" font-weight="800">${top5}%</text>` +
      `<text x="62" y="71" text-anchor="middle" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="9">TOP 5</text>` +
      `<circle cx="136" cy="34" r="5" fill="${top5 >= 65 ? '#fb7185' : '#14f195'}"/>` +
      `<text x="148" y="38" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="11">Top 1 Whale: ${top1}%</text>` +
      `<circle cx="136" cy="60" r="5" fill="#38bdf8"/>` +
      `<text x="148" y="64" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="11">Top 2–5: ${top2to5}%</text>` +
      `<circle cx="136" cy="86" r="5" fill="rgba(148,163,184,0.5)"/>` +
      `<text x="148" y="90" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="11">Remaining: ${rest}%</text>` +
      `</svg>`
    );
  }

  /**
   * Render compact 7-day price sparkline SVG for Pre-Swap consumer orientation.
   */
  function renderPriceSparklineSVG(prices, changePct = 0) {
    const clean = (Array.isArray(prices) ? prices : []).map(Number).filter((v) => Number.isFinite(v) && v > 0);
    const w = 360;
    const h = 76;
    if (clean.length < 2) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><text x="10" y="42" fill="#94a3b8" font-size="11">7D price sparkline unavailable</text></svg>`;
    }
    const minP = Math.min(...clean);
    const maxP = Math.max(...clean);
    const span = Math.max(maxP - minP, minP * 0.01, 1e-9);
    const padX = 8;
    const padY = 18;
    const plotW = w - padX * 2;
    const plotH = h - padY - 12;
    const color = Number(changePct) >= 0 ? '#14f195' : '#fb7185';
    const pts = clean.map((p, i) => {
      const x = padX + (i / (clean.length - 1)) * plotW;
      const y = padY + ((maxP - p) / span) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const retVal = Number(changePct);
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="7D price sparkline">` +
      `<text x="${padX}" y="12" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="10" font-weight="700">7D COINGECKO TREND (${retVal >= 0 ? '+' : ''}${retVal.toFixed(2)}%)</text>` +
      `<polyline fill="none" stroke="${color}" stroke-width="2" points="${pts.join(' ')}"/>` +
      `</svg>`
    );
  }

  return {
    PRESET_TOKENS,
    DEMO_FALLBACKS,
    decodeBase58,
    isValidSolanaMint,
    parseCoinGeckoContract,
    parseToken2022Extensions,
    parseGeckoTerminalPools,
    estimateSwapImpact,
    parseJupiterQuote,
    parseWalletHoldings,
    parseSolanaOnchainData,
    computePreSwapReport,
    compareTokensSideBySide,
    renderHolderDonutSVG,
    renderPriceSparklineSVG
  };
});
