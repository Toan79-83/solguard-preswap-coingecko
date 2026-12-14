(function () {
  'use strict';

  const SG = window.SolGuardPreSwap;
  const PAY_ADDRESS = 'B3mwfJubaDurM3TPLo2kdg2NVjLNzgwZNtoxjhtAPkcy';
  const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';

  const I18N = {
    en: {
      subtitle: 'Solana Pre-Swap Safety & Liquidity Check',
      backStudio: '← Studio Hub',
      connectWallet: 'Connect Phantom',
      settingsBtn: 'API Settings',
      tipBtn: 'Solana Pay / Tip',
      trackBadge: 'Long Tail Hackathon • Powered by CoinGecko API + Solana RPC',
      heroTitle: 'Check Any Solana Token Before You Swap',
      heroDesc: 'Paste a Solana SPL token mint address to inspect live on-chain Mint/Freeze authorities, Top-5 holder concentration, and CoinGecko market liquidity in plain language.',
      runCheck: 'Run Pre-Swap Check',
      quickTry: 'Quick try:',
      simDemo: 'High-Risk Demo',
      walletPanelTitle: 'Connected Wallet Status',
      notConnected: 'Not connected',
      walletSub: 'Connect Phantom/Solflare or inspect any mint directly without connecting.',
      metricsHeading: 'Market & On-Chain Snapshot',
      mPrice: 'Price (USD) / 24h',
      mMcap: 'Market Cap / FDV',
      mVol: '24h Volume / Turnover',
      mMintAuth: 'Mint Authority (On-Chain)',
      mFreezeAuth: 'Freeze Authority (On-Chain)',
      mTop5: 'Top-5 Holder Concentration',
      findingsHeading: 'Plain-Language Pre-Swap Risk Checklist',
      holdersHeading: 'Top Holder Distribution (% of Supply)',
      dexSimHeading: 'Live DEX Pool Depth & Beginner Swap Impact Simulator',
      openBlinkBtn: 'Run as Solana Blink ↗',
      copyBlinkBtn: 'Copy Blink URL',
      scanWalletBtn: 'Scan Holdings',
      marketHeading: 'Live Solana Ecosystem Market Feed (CoinGecko)',
      marketSub: 'Click any token below to inspect its live market liquidity & Solana on-chain authorities.',
      refreshBtn: 'Refresh Live Feed',
      thToken: 'Token',
      thPrice: 'Price',
      thChange: '24h',
      thMcap: 'Market Cap',
      thVol: '24h Volume',
      thAction: 'Action'
    },
    vi: {
      subtitle: 'Kiểm tra An toàn & Thanh khoản Token trước khi Swap',
      backStudio: '← Studio Hub',
      connectWallet: 'Kết nối Phantom',
      settingsBtn: 'Cài đặt API',
      tipBtn: 'Solana Pay / Tip',
      trackBadge: 'Long Tail Hackathon • Powered by CoinGecko API + Solana RPC',
      heroTitle: 'Kiểm Tra Token Solana Trước Khi Swap',
      heroDesc: 'Dán địa chỉ Mint của token SPL để kiểm tra quyền Mint/Freeze on-chain, độ tập trung Top 5 ví giữ và thanh khoản CoinGecko bằng ngôn ngữ dễ hiểu.',
      runCheck: 'Kiểm tra ngay',
      quickTry: 'Thử nhanh:',
      simDemo: 'Demo Rủi Ro Cao',
      walletPanelTitle: 'Trạng thái Ví kết nối',
      notConnected: 'Chưa kết nối',
      walletSub: 'Kết nối Phantom/Solflare hoặc kiểm tra trực tiếp địa chỉ token mà không cần ví.',
      metricsHeading: 'Chỉ số Thị trường & On-Chain',
      mPrice: 'Giá (USD) / 24h',
      mMcap: 'Vốn hóa / FDV',
      mVol: 'Khối lượng 24h / Turnover',
      mMintAuth: 'Mint Authority (On-Chain)',
      mFreezeAuth: 'Freeze Authority (On-Chain)',
      mTop5: 'Tập trung Top 5 ví giữ',
      findingsHeading: 'Danh sách Đánh giá Rủi ro Trước khi Swap',
      holdersHeading: 'Phân bổ Top Ví Nắm giữ (% Tổng cung)',
      dexSimHeading: 'Độ sâu Bể DEX & Dự báo Trượt giá cho Người mới',
      openBlinkBtn: 'Mở dạng Solana Blink ↗',
      copyBlinkBtn: 'Chép Link Blink',
      scanWalletBtn: 'Quét Ví',
      marketHeading: 'Thị trường Hệ sinh thái Solana (CoinGecko Live)',
      marketSub: 'Bấm vào bất kỳ token nào bên dưới để kiểm tra thanh khoản và quyền on-chain.',
      refreshBtn: 'Làm mới dữ liệu',
      thToken: 'Token',
      thPrice: 'Giá',
      thChange: '24h',
      thMcap: 'Vốn hóa',
      thVol: 'KL 24h',
      thAction: 'Kiểm tra'
    }
  };

  let lang = 'en';
  let lastRendered = null;

  function getSettings() {
    return {
      cgKey: localStorage.getItem('sg_cg_api_key') || '',
      rpcUrl: localStorage.getItem('sg_solana_rpc') || 'https://solana-rpc.publicnode.com'
    };
  }

  function applyLanguage() {
    const dict = I18N[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (dict[k]) el.textContent = dict[k];
    });
    if (lastRendered) {
      renderReport(lastRendered.onchain, lastRendered.coingecko, lastRendered.sourceMode, lastRendered.dexPools, lastRendered.jupiterQuote);
    }
  }

  function fmtUsd(val) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 'N/A';
    if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
    if (val >= 1000) return `$${Math.round(val).toLocaleString('en-US')}`;
    if (val >= 1) return `$${val.toFixed(2)}`;
    if (val >= 0.001) return `$${val.toFixed(4)}`;
    return `$${val.toFixed(7)}`;
  }

  async function rpcCall(rpcUrl, method, params) {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(json.error.message || 'Solana RPC Error');
    return json.result;
  }

  async function fetchCoinGeckoContract(mint, cgKey) {
    const headers = {};
    if (cgKey) headers['x-cg-demo-api-key'] = cgKey;
    const url = `https://api.coingecko.com/api/v3/coins/solana/contract/${encodeURIComponent(mint)}`;
    const res = await fetch(url, { headers });
    if (res.status === 404) return SG.parseCoinGeckoContract(null);
    if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
    const data = await res.json();
    return SG.parseCoinGeckoContract(data);
  }

  async function fetchDexPoolsLive(mint) {
    const url = `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${encodeURIComponent(mint)}/pools?page=1`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`GeckoTerminal HTTP ${res.status}`);
    const raw = await res.json();
    return SG.parseGeckoTerminalPools(raw);
  }

  async function fetchJupiterQuoteLive(mint, outDecimals) {
    if (mint === 'So11111111111111111111111111111111111111112') {
      return { isRoutable: true, outAmountUi: 1, priceImpactPct: 0, routeLabels: ['Native SOL'] };
    }
    const url = `https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=${encodeURIComponent(mint)}&amount=1000000000&slippageBps=50`;
    const res = await fetch(url);
    if (res.status === 400 || res.status === 404) {
      return SG.parseJupiterQuote(null, outDecimals);
    }
    if (!res.ok) throw new Error(`Jupiter HTTP ${res.status}`);
    const json = await res.json();
    return SG.parseJupiterQuote(json, outDecimals);
  }

  async function resolveSearchToMint(rawQuery, cgKey) {
    const clean = (rawQuery || '').trim();
    if (!clean) return clean;
    if (clean === 'SIMULATED_HIGH_RISK_DEMO' || SG.isValidSolanaMint(clean)) return clean;

    const lower = clean.toLowerCase();
    const preset = SG.PRESET_TOKENS.find(
      (t) => t.symbol.toLowerCase() === lower || t.name.toLowerCase() === lower || t.coingeckoId.toLowerCase() === lower
    );
    if (preset) return preset.mint;

    const headers = cgKey ? { 'x-cg-demo-api-key': cgKey } : {};
    const searchRes = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(clean)}`, { headers });
    if (!searchRes.ok) throw new Error(`CoinGecko search HTTP ${searchRes.status}`);
    const searchData = await searchRes.json();
    const candidates = Array.isArray(searchData.coins) ? searchData.coins.slice(0, 4) : [];
    for (const c of candidates) {
      const detailRes = await fetch(
        `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(c.id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`,
        { headers }
      );
      if (!detailRes.ok) continue;
      const detail = await detailRes.json();
      if (detail && detail.platforms && detail.platforms.solana) {
        return detail.platforms.solana;
      }
    }
    throw new Error(lang === 'vi'
      ? `Không tìm thấy token Solana phù hợp cho "${clean}". Thử dán trực tiếp địa chỉ Mint.`
      : `No Solana SPL mint found for "${clean}". Paste a Solana mint address directly.`);
  }

  async function fetchLiveReport(mintInput) {
    const { cgKey, rpcUrl } = getSettings();
    const mint = await resolveSearchToMint(mintInput, cgKey);
    if (mint === 'SIMULATED_HIGH_RISK_DEMO') {
      const sim = SG.DEMO_FALLBACKS.SIMULATED_HIGH_RISK_DEMO;
      return {
        onchain: sim.onchain,
        coingecko: sim.coingecko,
        dexPools: sim.dexPools,
        jupiterQuote: { isRoutable: false, outAmountUi: 0, priceImpactPct: null, routeLabels: [] },
        sourceMode: 'DEMO SIMULATION'
      };
    }
    if (!SG.isValidSolanaMint(mint)) {
      throw new Error(lang === 'vi'
        ? 'Địa chỉ Mint Solana không hợp lệ (cần 32-byte Base58).'
        : 'Invalid Solana SPL Mint address (must decode to 32-byte Base58).');
    }

    let onchain = null;
    let coingecko = null;
    let dexPools = null;
    let jupiterQuote = null;
    let usedFallback = false;

    try {
      const accRes = await rpcCall(rpcUrl, 'getAccountInfo', [mint, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
      let largestRes = null;
      try {
        largestRes = await rpcCall(rpcUrl, 'getTokenLargestAccounts', [mint, { commitment: 'confirmed' }]);
      } catch (largestErr) {
        if (SG.DEMO_FALLBACKS[mint] && SG.DEMO_FALLBACKS[mint].onchain) {
          const fbPct = SG.DEMO_FALLBACKS[mint].onchain.largestHoldersPct || [];
          const supplyRaw = Number(accRes && accRes.value && accRes.value.data && accRes.value.data.parsed && accRes.value.data.parsed.info && accRes.value.data.parsed.info.supply || 0);
          const dec = Number(accRes && accRes.value && accRes.value.data && accRes.value.data.parsed && accRes.value.data.parsed.info && accRes.value.data.parsed.info.decimals || 0);
          const uiSup = dec >= 0 ? supplyRaw / Math.pow(10, dec) : supplyRaw;
          largestRes = { value: fbPct.map((p) => ({ uiAmount: (p / 100) * uiSup })) };
        }
      }
      onchain = SG.parseSolanaOnchainData(mint, accRes, largestRes);
    } catch (err) {
      if (SG.DEMO_FALLBACKS[mint]) {
        onchain = SG.DEMO_FALLBACKS[mint].onchain;
        usedFallback = true;
      } else {
        throw err;
      }
    }

    try {
      coingecko = await fetchCoinGeckoContract(mint, cgKey);
    } catch (err) {
      if (SG.DEMO_FALLBACKS[mint]) {
        coingecko = SG.DEMO_FALLBACKS[mint].coingecko;
        usedFallback = true;
      } else {
        coingecko = SG.parseCoinGeckoContract(null);
      }
    }

    try {
      dexPools = await fetchDexPoolsLive(mint);
    } catch (err) {
      if (SG.DEMO_FALLBACKS[mint] && SG.DEMO_FALLBACKS[mint].dexPools) {
        dexPools = SG.DEMO_FALLBACKS[mint].dexPools;
        usedFallback = true;
      } else {
        dexPools = { totalReserveUsd: 0, totalDexVol24hUsd: 0, pools: [] };
      }
    }

    try {
      jupiterQuote = await fetchJupiterQuoteLive(mint, onchain.decimals);
    } catch (err) {
      jupiterQuote = null;
    }

    return {
      onchain,
      coingecko,
      dexPools,
      jupiterQuote,
      sourceMode: usedFallback ? 'SNAPSHOT FALLBACK' : 'LIVE API + RPC + DEX'
    };
  }

  function renderHoldersSvg(holders) {
    const wrap = document.getElementById('holdersChart');
    wrap.textContent = '';
    const list = (holders || []).slice(0, 6);
    if (list.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'No holder distribution data available.';
      p.style.color = '#94a3b8';
      wrap.appendChild(p);
      return;
    }

    const ns = 'http://www.w3.org/2000/svg';
    const w = 440;
    const h = list.length * 32 + 12;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const maxPct = Math.max(25, ...list);
    list.forEach((pct, idx) => {
      const y = idx * 32 + 8;
      const barMaxW = 280;
      const barW = Math.max(4, Math.round((pct / maxPct) * barMaxW));

      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', '4');
      label.setAttribute('y', String(y + 15));
      label.setAttribute('fill', '#cbd5e1');
      label.setAttribute('font-size', '12');
      label.textContent = `Wallet #${idx + 1}`;
      svg.appendChild(label);

      const bgRect = document.createElementNS(ns, 'rect');
      bgRect.setAttribute('x', '84');
      bgRect.setAttribute('y', String(y + 2));
      bgRect.setAttribute('width', String(barMaxW));
      bgRect.setAttribute('height', '18');
      bgRect.setAttribute('rx', '5');
      bgRect.setAttribute('fill', 'rgba(148,163,184,0.14)');
      svg.appendChild(bgRect);

      const bar = document.createElementNS(ns, 'rect');
      bar.setAttribute('x', '84');
      bar.setAttribute('y', String(y + 2));
      bar.setAttribute('width', String(barW));
      bar.setAttribute('height', '18');
      bar.setAttribute('rx', '5');
      bar.setAttribute('fill', pct >= 20 ? '#fb7185' : '#14f195');
      svg.appendChild(bar);

      const valText = document.createElementNS(ns, 'text');
      valText.setAttribute('x', String(84 + barMaxW + 10));
      valText.setAttribute('y', String(y + 15));
      valText.setAttribute('fill', '#f1f5f9');
      valText.setAttribute('font-size', '12');
      valText.setAttribute('font-weight', '700');
      valText.textContent = `${pct.toFixed(2)}%`;
      svg.appendChild(valText);
    });

    wrap.appendChild(svg);
  }

  function renderDexAndSlippage(report) {
    const summaryEl = document.getElementById('dexPoolSummary');
    const gridEl = document.getElementById('slippageSimGrid');
    const poolsEl = document.getElementById('dexPoolsList');
    if (!summaryEl || !gridEl || !poolsEl) return;

    const lpUsd = report.dexPools && report.dexPools.totalReserveUsd ? report.dexPools.totalReserveUsd : 0;
    const poolCount = report.dexPools && Array.isArray(report.dexPools.pools) ? report.dexPools.pools.length : 0;
    summaryEl.textContent = lang === 'vi'
      ? `Tổng thanh khoản ${poolCount} bể DEX: ${fmtUsd(lpUsd)} (dữ liệu CoinGecko Onchain / GeckoTerminal)`
      : `Combined Reserve across ${poolCount} Solana DEX Pool(s): ${fmtUsd(lpUsd)} (CoinGecko Onchain)`;

    gridEl.textContent = '';
    (report.slippageSim || []).forEach((sim) => {
      const card = document.createElement('div');
      card.className = `sim-card sim-${sim.band}`;
      const lbl = document.createElement('small');
      lbl.textContent = lang === 'vi' ? `Thử mua $${sim.tradeUsd.toLocaleString('en-US')}` : `If you swap $${sim.tradeUsd.toLocaleString('en-US')}`;
      const val = document.createElement('strong');
      val.textContent = sim.impactPct === null ? 'N/A' : `~${sim.impactPct}% impact`;
      const hint = document.createElement('small');
      hint.textContent = sim.band === 'HIGH'
        ? (lang === 'vi' ? 'Trượt giá cao — cẩn thận!' : 'High slippage risk')
        : (sim.band === 'MODERATE' ? (lang === 'vi' ? 'Trượt giá vừa phải' : 'Moderate slippage') : (lang === 'vi' ? 'Thanh khoản mượt' : 'Smooth execution'));
      card.append(lbl, val, hint);
      gridEl.appendChild(card);
    });

    poolsEl.textContent = '';
    ((report.dexPools && report.dexPools.pools) || []).forEach((p) => {
      const pill = document.createElement('span');
      pill.className = 'pool-pill';
      pill.textContent = `${String(p.dex || 'DEX').toUpperCase()} • ${p.name} • LP ${fmtUsd(p.reserveUsd)}`;
      poolsEl.appendChild(pill);
    });

    const jupLine = document.getElementById('jupRouteSummary');
    if (jupLine) {
      const jq = report.jupiterQuote;
      if (!jq) {
        jupLine.textContent = '';
      } else if (!jq.isRoutable) {
        jupLine.style.color = '#fb7185';
        jupLine.textContent = lang === 'vi'
          ? '⚠️ Jupiter DEX: Không tìm thấy tuyến swap cho 1 SOL!'
          : '⚠️ Jupiter Aggregator: No live swap route for 1 SOL!';
      } else {
        jupLine.style.color = jq.priceImpactPct >= 5 ? '#f59e0b' : '#14f195';
        jupLine.textContent = lang === 'vi'
          ? `⚡ Tuyến Jupiter thực tế: 1 SOL → ~${jq.outAmountUi.toLocaleString('en-US')} token (${jq.routeLabels.join(' → ') || 'Solana DEX'}, trượt giá ${jq.priceImpactPct ?? 0}%)`
          : `⚡ Live Jupiter Route: 1 SOL → ~${jq.outAmountUi.toLocaleString('en-US')} tokens via ${jq.routeLabels.join(' → ') || 'Solana DEX'} (${jq.priceImpactPct ?? 0}% price impact)`;
      }
    }
  }

  function renderReport(onchain, coingecko, sourceMode, dexPools = null, jupiterQuote = null) {
    lastRendered = { onchain, coingecko, sourceMode, dexPools, jupiterQuote };
    const report = SG.computePreSwapReport(onchain, coingecko, dexPools, jupiterQuote);
    document.getElementById('reportSection').hidden = false;

    const blinkTarget = `https://solana-digital-studio-vn.netlify.app/.netlify/functions/solana-blink?mint=${encodeURIComponent(onchain.mint)}`;
    const openBlinkEl = document.getElementById('openBlinkBtn');
    if (openBlinkEl) {
      openBlinkEl.href = `https://dial.to/?action=${encodeURIComponent(`solana-action:${blinkTarget}`)}`;
    }
    const copyBlinkEl = document.getElementById('copyBlinkBtn');
    if (copyBlinkEl) {
      copyBlinkEl.onclick = () => {
        if (navigator.clipboard) navigator.clipboard.writeText(blinkTarget);
        copyBlinkEl.textContent = lang === 'vi' ? 'Đã chép Link Blink!' : 'Copied Blink URL!';
      };
    }

    const jupBtn = document.getElementById('jupProtectedBtn');
    if (jupBtn) {
      if (report.verdict === 'HIGH_RISK') {
        jupBtn.href = '#reportSection';
        jupBtn.removeAttribute('target');
        jupBtn.classList.add('btn-danger-lock');
        jupBtn.textContent = lang === 'vi' ? '⚠️ Khóa Swap (Rủi ro cao)' : '⚠️ Swap Locked (HIGH RISK)';
      } else {
        jupBtn.href = `https://jup.ag/swap/SOL-${encodeURIComponent(onchain.mint)}`;
        jupBtn.target = '_blank';
        jupBtn.classList.remove('btn-danger-lock');
        jupBtn.textContent = lang === 'vi' ? 'Swap An Toàn Trên Jupiter ↗' : 'Swap Safely on Jupiter ↗';
      }
    }

    const certBtn = document.getElementById('exportCertBtn');
    if (certBtn) {
      certBtn.onclick = () => {
        const lpStr = fmtUsd(report.dexPools && report.dexPools.totalReserveUsd);
        const cardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="420" viewBox="0 0 880 420">` +
          `<rect width="880" height="420" rx="18" fill="#070b14"/>` +
          `<rect x="20" y="20" width="840" height="380" rx="14" fill="#0f172a" stroke="#1e293b"/>` +
          `<text x="48" y="70" fill="#14f195" font-family="system-ui,sans-serif" font-size="16" font-weight="700">SOLGUARD x COINGECKO PRE-SWAP AUDIT CERTIFICATE</text>` +
          `<text x="48" y="122" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="30" font-weight="800">${coingecko.name} (${coingecko.symbol})</text>` +
          `<text x="48" y="156" fill="#94a3b8" font-family="monospace" font-size="14">Mint: ${onchain.mint}</text>` +
          `<text x="48" y="220" fill="#38bdf8" font-family="system-ui,sans-serif" font-size="48" font-weight="800">${report.score}/100 — ${report.verdict}</text>` +
          `<text x="48" y="275" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="16">Mint Authority: ${onchain.mintAuthority ? 'ACTIVE' : 'Revoked'}   |   Freeze Authority: ${onchain.freezeAuthority ? 'ACTIVE' : 'Revoked'}</text>` +
          `<text x="48" y="308" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="16">DEX Liquidity Depth: ${lpStr}   |   Top-5 Concentration: ${report.top5Pct ?? 'N/A'}%</text>` +
          `<text x="48" y="365" fill="#64748b" font-family="system-ui,sans-serif" font-size="13">Powered by CoinGecko API + Solana RPC + Jupiter Swap v1 • solana-digital-studio-vn.netlify.app/solguard-preswap/</text>` +
          `</svg>`;
        const blob = new Blob([cardSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${String(coingecko.symbol || 'token').toLowerCase()}-solguard-audit.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
    }

    const cmpA = document.getElementById('compareMintA');
    if (cmpA && !cmpA.value.trim()) {
      cmpA.value = onchain.mint;
    }

    const shareBtn = document.getElementById('copyShareLinkBtn');
    if (shareBtn) {
      shareBtn.onclick = () => {
        const shareUrl = `https://solana-digital-studio-vn.netlify.app/solguard-preswap/?mint=${encodeURIComponent(onchain.mint)}`;
        if (navigator.clipboard) navigator.clipboard.writeText(shareUrl);
        shareBtn.textContent = lang === 'vi' ? 'Đã chép Link!' : 'Copied Link!';
      };
    }

    const circ = 2 * Math.PI * 50;
    const arc = document.getElementById('gaugeArc');
    arc.style.strokeDashoffset = String(circ * (1 - report.score / 100));
    arc.style.stroke = report.verdict === 'SAFE' ? '#14f195' : (report.verdict === 'CAUTION' ? '#f59e0b' : '#fb7185');
    document.getElementById('scoreValue').textContent = String(report.score);

    document.getElementById('tokenTitle').textContent = `${coingecko.name} (${coingecko.symbol})`;
    document.getElementById('dataSourceBadge').textContent = sourceMode;
    document.getElementById('mintDisplay').textContent = `${onchain.programLabel} • ${onchain.mint}`;

    const vBadge = document.getElementById('verdictBadge');
    vBadge.className = 'verdict-pill ' + (report.verdict === 'SAFE' ? 'safe' : (report.verdict === 'CAUTION' ? 'caution' : 'high'));
    if (report.verdict === 'SAFE') vBadge.textContent = lang === 'vi' ? 'AN TOÀN THẤP RỦI RO' : 'LOW RISK (SAFE)';
    else if (report.verdict === 'CAUTION') vBadge.textContent = lang === 'vi' ? 'CẦN THẬN TRỌNG' : 'MODERATE CAUTION';
    else vBadge.textContent = lang === 'vi' ? 'RỦI RO CAO' : 'HIGH RISK';

    const chg = typeof coingecko.priceChange24hPct === 'number'
      ? ` (${coingecko.priceChange24hPct >= 0 ? '+' : ''}${coingecko.priceChange24hPct.toFixed(2)}%)`
      : '';
    document.getElementById('mPriceVal').textContent = `${fmtUsd(coingecko.priceUsd)}${chg}`;
    document.getElementById('mMcapVal').textContent = `${fmtUsd(coingecko.marketCapUsd)} / ${fmtUsd(coingecko.fdvUsd)}`;
    document.getElementById('mVolVal').textContent = `${fmtUsd(coingecko.volume24hUsd)} (${report.volToMcapPct ?? 'N/A'}%)`;
    document.getElementById('mMintAuthVal').textContent = onchain.mintAuthority ? 'ACTIVE (Risk)' : 'Revoked (Safe)';
    document.getElementById('mFreezeAuthVal').textContent = onchain.freezeAuthority ? 'ACTIVE (Risk)' : 'Revoked (Safe)';
    document.getElementById('mTop5Val').textContent = `${report.top5Pct}% (Top1: ${report.top1Pct}%)`;

    const listEl = document.getElementById('findingsList');
    listEl.textContent = '';
    report.findings.forEach((f) => {
      const li = document.createElement('li');
      li.className = `finding-item sev-${f.severity}`;
      const titleDiv = document.createElement('div');
      titleDiv.className = 'finding-title';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = lang === 'vi' ? f.titleVi : f.titleEn;
      const sevSpan = document.createElement('span');
      sevSpan.textContent = f.severity;
      titleDiv.appendChild(titleSpan);
      titleDiv.appendChild(sevSpan);

      const detailP = document.createElement('p');
      detailP.className = 'finding-detail';
      detailP.textContent = lang === 'vi' ? f.detailVi : f.detailEn;

      li.appendChild(titleDiv);
      li.appendChild(detailP);
      listEl.appendChild(li);
    });

    renderHoldersSvg(onchain.largestHoldersPct);
    const donutWrap = document.getElementById('holderDonutWrap');
    if (donutWrap && typeof SG.renderHolderDonutSVG === 'function') {
      donutWrap.innerHTML = SG.renderHolderDonutSVG(onchain.largestHoldersPct);
    }
    const sparkWrap = document.getElementById('priceSparklineWrap');
    if (sparkWrap && typeof SG.renderPriceSparklineSVG === 'function') {
      const p0 = Number(coingecko.priceUsd || 1);
      const chg = Number(coingecko.priceChange24hPct || 0);
      const synth = [p0 / (1 + chg / 100), p0 * (1 - chg * 0.004), p0 * (1 + chg * 0.002), p0 * 0.995, p0 * 1.008, p0];
      sparkWrap.innerHTML = SG.renderPriceSparklineSVG(synth, chg);
      if (coingecko.id) {
        const { cgKey } = getSettings();
        const hdrs = cgKey ? { 'x-cg-demo-api-key': cgKey } : {};
        fetch(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coingecko.id)}/market_chart?vs_currency=usd&days=7`, { headers: hdrs })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j && Array.isArray(j.prices) && j.prices.length >= 2) {
              const pts = j.prices.map((x) => Number(x[1])).filter((v) => v > 0);
              const pct7 = ((pts[pts.length - 1] - pts[0]) / pts[0]) * 100;
              sparkWrap.innerHTML = SG.renderPriceSparklineSVG(pts, pct7);
            }
          })
          .catch(() => {});
      }
    }
    renderDexAndSlippage(report);
  }

  async function runInspection(mint) {
    const statusEl = document.getElementById('statusLine');
    statusEl.textContent = lang === 'vi' ? 'Đang lấy dữ liệu CoinGecko, Jupiter & Solana RPC...' : 'Fetching CoinGecko, Jupiter DEX quote & Solana on-chain state...';
    try {
      const res = await fetchLiveReport(mint.trim());
      document.getElementById('mintInput').value = res.onchain.mint === 'DemoRiskToken111111111111111111111111111111' ? 'SIMULATED_HIGH_RISK_DEMO' : res.onchain.mint;
      renderReport(res.onchain, res.coingecko, res.sourceMode, res.dexPools, res.jupiterQuote);
      statusEl.textContent = lang === 'vi'
        ? `Hoàn tất kiểm tra (${res.sourceMode}).`
        : `Inspection completed (${res.sourceMode}).`;
    } catch (err) {
      statusEl.textContent = err.message || String(err);
    }
  }

  async function loadMarketsFeed() {
    const tbody = document.getElementById('marketsTableBody');
    tbody.textContent = '';
    const { cgKey } = getSettings();
    const headers = cgKey ? { 'x-cg-demo-api-key': cgKey } : {};
    const mintById = new Map(SG.PRESET_TOKENS.map((t) => [t.coingeckoId, t.mint]));

    let rows = [];
    try {
      const url = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=10&page=1';
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      rows = await res.json();
    } catch (err) {
      rows = Object.values(SG.DEMO_FALLBACKS)
        .filter((x) => x.coingecko.verifiedOnCoinGecko)
        .map((x) => ({
          id: x.coingecko.id,
          name: x.coingecko.name,
          symbol: x.coingecko.symbol,
          current_price: x.coingecko.priceUsd,
          price_change_percentage_24h: x.coingecko.priceChange24hPct,
          market_cap: x.coingecko.marketCapUsd,
          total_volume: x.coingecko.volume24hUsd
        }));
    }

    rows.forEach((row, idx) => {
      const tr = document.createElement('tr');
      const knownMint = mintById.get(row.id) || null;

      const tdRank = document.createElement('td');
      tdRank.textContent = String(idx + 1);

      const tdName = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = `${row.name} (${String(row.symbol || '').toUpperCase()})`;
      tdName.appendChild(strong);

      const tdPrice = document.createElement('td');
      tdPrice.textContent = fmtUsd(row.current_price);

      const tdChg = document.createElement('td');
      const chg = Number(row.price_change_percentage_24h || 0);
      tdChg.textContent = `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`;
      tdChg.className = chg >= 0 ? 'pct-pos' : 'pct-neg';

      const tdMcap = document.createElement('td');
      tdMcap.textContent = fmtUsd(row.market_cap);

      const tdVol = document.createElement('td');
      tdVol.textContent = fmtUsd(row.total_volume);

      const tdAct = document.createElement('td');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = knownMint ? (lang === 'vi' ? 'Kiểm tra' : 'Inspect') : 'CoinGecko ID';
      btn.addEventListener('click', async () => {
        if (knownMint) {
          document.getElementById('mintInput').value = knownMint;
          await runInspection(knownMint);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          // Resolve Solana platform contract address from CoinGecko /coins/{id}
          try {
            const detailRes = await fetch(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(row.id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`, { headers });
            const detail = await detailRes.json();
            const solMint = detail && detail.platforms && detail.platforms.solana;
            if (solMint) {
              document.getElementById('mintInput').value = solMint;
              await runInspection(solMint);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              document.getElementById('statusLine').textContent = `${row.name} is native SOL or non-SPL on Solana.`;
            }
          } catch (e) {
            document.getElementById('statusLine').textContent = 'Rate-limited resolving mint address; paste mint directly above.';
          }
        }
      });
      tdAct.appendChild(btn);

      tr.append(tdRank, tdName, tdPrice, tdChg, tdMcap, tdVol, tdAct);
      tbody.appendChild(tr);
    });
  }

  function initPayModal() {
    const uri = `solana:${PAY_ADDRESS}?amount=5&spl-token=${USDT_MINT}&label=SolGuard%20PreSwap&message=Support%20Long%20Tail%20Hackathon%20App`;
    document.getElementById('openSolanaPayLink').href = uri;
    if (window.QRCodeSVG) {
      document.getElementById('payQrFrame').innerHTML = window.QRCodeSVG.toSVG(uri, { margin: 2 });
    }
    document.getElementById('copyAddrBtn').addEventListener('click', () => {
      navigator.clipboard && navigator.clipboard.writeText(PAY_ADDRESS);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPayModal();
    applyLanguage();

    document.getElementById('langToggleBtn').addEventListener('click', () => {
      lang = lang === 'en' ? 'vi' : 'en';
      applyLanguage();
    });

    document.getElementById('inspectForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('mintInput').value.trim();
      if (val) runInspection(val);
    });

    document.querySelectorAll('.chip[data-mint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mint = btn.dataset.mint;
        document.getElementById('mintInput').value = mint;
        runInspection(mint);
      });
    });

    document.getElementById('refreshMarketsBtn').addEventListener('click', loadMarketsFeed);

    async function scanWalletAddress(walletPk) {
      const badge = document.getElementById('walletBadge');
      const info = document.getElementById('walletInfoText');
      const holdingsEl = document.getElementById('walletHoldingsList');
      if (!SG.isValidSolanaMint(walletPk)) {
        info.textContent = lang === 'vi' ? 'Địa chỉ ví Solana không hợp lệ.' : 'Invalid Solana wallet address.';
        return;
      }
      const { rpcUrl } = getSettings();
      info.textContent = lang === 'vi' ? 'Đang quét số dư & token SPL trong ví...' : 'Scanning on-chain SOL & SPL token holdings...';
      try {
        const [bal, tokRes] = await Promise.all([
          rpcCall(rpcUrl, 'getBalance', [walletPk, { commitment: 'confirmed' }]),
          rpcCall(rpcUrl, 'getTokenAccountsByOwner', [
            walletPk,
            { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
            { encoding: 'jsonParsed' }
          ])
        ]);
        const sol = ((bal && bal.value) || 0) / 1e9;
        const holdings = SG.parseWalletHoldings(tokRes);
        badge.textContent = `${holdings.length} SPL`;
        badge.classList.add('ok');
        info.textContent = `${walletPk.slice(0, 6)}...${walletPk.slice(-4)} • ${sol.toFixed(4)} SOL • ${holdings.length} SPL token(s)`;
        if (holdingsEl) {
          holdingsEl.textContent = '';
          holdings.slice(0, 6).forEach((h) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pool-pill pool-pill-btn';
            btn.textContent = `Audit ${h.mint.slice(0, 4)}…${h.mint.slice(-4)} (${h.uiAmount.toLocaleString('en-US')})`;
            btn.addEventListener('click', () => runInspection(h.mint));
            holdingsEl.appendChild(btn);
          });
        }
      } catch (err) {
        info.textContent = err.message || 'Wallet scan error.';
      }
    }

    const scanBtn = document.getElementById('scanWalletBtn');
    if (scanBtn) {
      scanBtn.addEventListener('click', () => {
        const val = (document.getElementById('walletScanInput').value || '').trim();
        scanWalletAddress(val || PAY_ADDRESS);
      });
    }

    document.getElementById('connectWalletBtn').addEventListener('click', async () => {
      const provider = window.solana || (window.phantom && window.phantom.solana);
      const badge = document.getElementById('walletBadge');
      const info = document.getElementById('walletInfoText');
      if (!provider) {
        info.textContent = lang === 'vi'
          ? 'Không thấy Phantom/Solflare — anh có thể dán ví bất kỳ vào ô bên dưới để quét token.'
          : 'No Phantom/Solflare detected — paste any Solana wallet below to scan its SPL holdings.';
        return;
      }
      try {
        const resp = await provider.connect();
        const pk = resp.publicKey.toString();
        document.getElementById('walletScanInput').value = pk;
        badge.textContent = 'Connected';
        badge.classList.add('ok');
        await scanWalletAddress(pk);
      } catch (err) {
        info.textContent = 'Wallet connection cancelled.';
      }
    });

    // Modals
    document.getElementById('settingsBtn').addEventListener('click', () => {
      const s = getSettings();
      document.getElementById('cgKeyInput').value = s.cgKey;
      document.getElementById('rpcUrlInput').value = s.rpcUrl;
      document.getElementById('settingsModal').hidden = false;
    });
    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      localStorage.setItem('sg_cg_api_key', document.getElementById('cgKeyInput').value.trim());
      localStorage.setItem('sg_solana_rpc', document.getElementById('rpcUrlInput').value.trim() || 'https://solana-rpc.publicnode.com');
      document.getElementById('settingsModal').hidden = true;
      loadMarketsFeed();
    });
    document.getElementById('payBtn').addEventListener('click', () => {
      document.getElementById('payModal').hidden = false;
    });
    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        document.getElementById(el.dataset.closeModal).hidden = true;
      });
    });

    const compareBtn = document.getElementById('runCompareBtn');
    if (compareBtn) {
      compareBtn.addEventListener('click', async () => {
        const inA = (document.getElementById('compareMintA').value || '').trim();
        const inB = (document.getElementById('compareMintB').value || '').trim();
        const banner = document.getElementById('compareSummaryBanner');
        const grid = document.getElementById('compareGrid');
        if (!inA || !inB) {
          if (banner) banner.textContent = lang === 'vi' ? 'Hãy nhập đủ 2 token để so sánh.' : 'Enter both Token A and Token B to compare.';
          return;
        }
        if (banner) {
          banner.style.color = '#38bdf8';
          banner.textContent = lang === 'vi' ? 'Đang lấy dữ liệu live cho cả 2 token...' : 'Fetching live RPC, CoinGecko & Jupiter quotes for both tokens...';
        }
        try {
          const [resA, resB] = await Promise.all([fetchLiveReport(inA), fetchLiveReport(inB)]);
          const repA = SG.computePreSwapReport(resA.onchain, resA.coingecko, resA.dexPools, resA.jupiterQuote);
          const repB = SG.computePreSwapReport(resB.onchain, resB.coingecko, resB.dexPools, resB.jupiterQuote);
          const cmp = SG.compareTokensSideBySide(
            { ...resA, report: repA },
            { ...resB, report: repB }
          );
          if (banner) {
            banner.style.color = '#14f195';
            banner.textContent = lang === 'vi' ? cmp.summaryVi : cmp.summaryEn;
          }
          if (grid) {
            grid.textContent = '';
            const symA = (resA.coingecko && resA.coingecko.symbol) || 'A';
            const symB = (resB.coingecko && resB.coingecko.symbol) || 'B';
            cmp.metrics.forEach((m) => {
              const card = document.createElement('div');
              card.className = 'compare-card';
              card.innerHTML = `<small>${m.key}</small><div class="compare-vals"><span><strong>${symA}:</strong> ${m.valA}</span><span><strong>${symB}:</strong> ${m.valB}</span></div>`;
              grid.appendChild(card);
            });
          }
        } catch (err) {
          if (banner) {
            banner.style.color = '#fb7185';
            banner.textContent = err.message || 'Comparison error';
          }
        }
      });
    }

    // Parse URL ?mint=... query param for Solana Blink -> App deep-links
    const urlMint = new URLSearchParams(window.location.search).get('mint');
    const initialMint = (urlMint && urlMint.trim()) || 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
    document.getElementById('mintInput').value = initialMint;
    runInspection(initialMint);
    loadMarketsFeed();
  });
})();
