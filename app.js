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
      renderReport(lastRendered.onchain, lastRendered.coingecko, lastRendered.sourceMode, lastRendered.dexPools);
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

  async function fetchLiveReport(mint) {
    if (mint === 'SIMULATED_HIGH_RISK_DEMO') {
      const sim = SG.DEMO_FALLBACKS.SIMULATED_HIGH_RISK_DEMO;
      return {
        onchain: sim.onchain,
        coingecko: sim.coingecko,
        dexPools: sim.dexPools,
        sourceMode: 'DEMO SIMULATION'
      };
    }
    if (!SG.isValidSolanaMint(mint)) {
      throw new Error(lang === 'vi'
        ? 'Địa chỉ Mint Solana không hợp lệ (cần 32-byte Base58).'
        : 'Invalid Solana SPL Mint address (must decode to 32-byte Base58).');
    }

    const { cgKey, rpcUrl } = getSettings();
    let onchain = null;
    let coingecko = null;
    let dexPools = null;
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

    return {
      onchain,
      coingecko,
      dexPools,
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
  }

  function renderReport(onchain, coingecko, sourceMode, dexPools = null) {
    lastRendered = { onchain, coingecko, sourceMode, dexPools };
    const report = SG.computePreSwapReport(onchain, coingecko, dexPools);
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
    renderDexAndSlippage(report);
  }

  async function runInspection(mint) {
    const statusEl = document.getElementById('statusLine');
    statusEl.textContent = lang === 'vi' ? 'Đang lấy dữ liệu CoinGecko & Solana RPC...' : 'Fetching live CoinGecko market data & Solana on-chain state...';
    try {
      const res = await fetchLiveReport(mint.trim());
      renderReport(res.onchain, res.coingecko, res.sourceMode, res.dexPools);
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

    document.getElementById('connectWalletBtn').addEventListener('click', async () => {
      const provider = window.solana || (window.phantom && window.phantom.solana);
      const badge = document.getElementById('walletBadge');
      const info = document.getElementById('walletInfoText');
      if (!provider) {
        info.textContent = lang === 'vi'
          ? 'Không thấy extension Phantom/Solflare trên trình duyệt. Bạn vẫn có thể kiểm tra mọi token trực tiếp.'
          : 'No Phantom/Solflare extension detected. You can still inspect any token mint directly above.';
        return;
      }
      try {
        const resp = await provider.connect();
        const pk = resp.publicKey.toString();
        badge.textContent = 'Connected';
        badge.classList.add('ok');
        const { rpcUrl } = getSettings();
        const bal = await rpcCall(rpcUrl, 'getBalance', [pk, { commitment: 'confirmed' }]);
        const sol = ((bal && bal.value) || 0) / 1e9;
        info.textContent = `${pk.slice(0, 6)}...${pk.slice(-4)} • Balance: ${sol.toFixed(4)} SOL`;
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

    // Run initial check on JUP and load live CoinGecko Solana ecosystem feed
    document.getElementById('mintInput').value = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
    runInspection('JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN');
    loadMarketsFeed();
  });
})();
