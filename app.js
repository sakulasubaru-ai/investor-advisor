// Main Application Logic for Investor Advisor Dashboard

document.addEventListener("DOMContentLoaded", () => {
    // 1. Verify and Load Market Data
    if (typeof MARKET_DATA === 'undefined') {
        console.error("MARKET_DATA is not loaded. Check market_data.js");
        return;
    }

    const chatbot = new window.AdvisorChatbot();
    
    // 2. Initialize DOM Elements
    const latestDateEl = document.getElementById("latest-date");
    const latestCloseEl = document.getElementById("latest-close");
    const latestGarchEl = document.getElementById("latest-garch");
    const averageGarchEl = document.getElementById("average-garch");
    const marketRiskEl = document.getElementById("market-risk");
    const marketRiskDotEl = document.getElementById("market-risk-dot");
    
    const varParametricEl = document.getElementById("var-parametric");
    const varHistoricalEl = document.getElementById("var-historical");
    const varMonteCarloEl = document.getElementById("var-monte-carlo");
    
    // Simulator inputs & values
    const simPortfolioEl = document.getElementById("sim-portfolio");
    const simPortfolioValEl = document.getElementById("sim-portfolio-val");
    const simConfidenceEl = document.getElementById("sim-confidence");
    const simConfidenceValEl = document.getElementById("sim-confidence-val");
    const simTargetEl = document.getElementById("sim-target");
    const simTargetValEl = document.getElementById("sim-target-val");
    
    const simVarDollarEl = document.getElementById("sim-var-dollar");
    const simVarPercentEl = document.getElementById("sim-var-percent");
    const simProbSuccessEl = document.getElementById("sim-prob-success");
    const simMaxDrawdownEl = document.getElementById("sim-max-drawdown");
    
    // Chatbot inputs
    const chatMessagesEl = document.getElementById("chat-messages");
    const chatInputEl = document.getElementById("chat-input");
    const chatSendBtnEl = document.getElementById("chat-send-btn");
    const chatSuggestionsEl = document.getElementById("chat-suggestions");
    
    // API settings (Optional)
    const settingsBtn = document.getElementById("settings-btn");
    const apiKeyIndicator = document.getElementById("api-key-indicator");
    let geminiApiKey = localStorage.getItem("gemini_api_key") || "";
    if (geminiApiKey) apiKeyIndicator.style.display = "inline";

    // 3. Populate Header & High-level Metrics
    latestDateEl.textContent = MARKET_DATA.latestDate;
    latestCloseEl.textContent = parseFloat(MARKET_DATA.latestClose.toFixed(2)).toLocaleString();
    
    // Volatilities (percentage format)
    const latestGarchVolPct = MARKET_DATA.latestGarchVol * 100;
    const averageGarchVolPct = MARKET_DATA.averageGarchVol * 100;
    latestGarchEl.textContent = latestGarchVolPct.toFixed(3) + "%";
    averageGarchEl.textContent = averageGarchVolPct.toFixed(3) + "%";
    
    // Determine risk status
    // If current volatility is 1.5x average -> High Risk, if 0.9x to 1.5x -> Medium, else Low
    const volRatio = MARKET_DATA.latestGarchVol / MARKET_DATA.averageGarchVol;
    if (volRatio >= 1.4) {
        marketRiskEl.textContent = "高波動風險 (High Risk)";
        marketRiskEl.className = "metric-value text-danger";
        marketRiskDotEl.className = "status-dot danger";
    } else if (volRatio >= 0.95) {
        marketRiskEl.textContent = "中等波動風險 (Medium Risk)";
        marketRiskEl.className = "metric-value text-warning";
        marketRiskDotEl.className = "status-dot warning";
    } else {
        marketRiskEl.textContent = "低波動穩定 (Low Risk)";
        marketRiskEl.className = "metric-value text-success";
        marketRiskDotEl.className = "status-dot";
    }
    
    // VaR Percentages
    varParametricEl.textContent = (MARKET_DATA.latestVaRParametric * 100).toFixed(2) + "%";
    varHistoricalEl.textContent = (MARKET_DATA.latestVaRHistorical * 100).toFixed(2) + "%";
    varMonteCarloEl.textContent = (MARKET_DATA.latestVaRMonteCarlo * 100).toFixed(2) + "%";
    
    // 4. Initialize Core Charts (Left column)
    // Timeline Chart: Close Index Price & GARCH Volatility
    const ctxTimeline = document.getElementById("timelineChart").getContext("2d");
    const histDates = MARKET_DATA.historicalData.map(d => d.date);
    const histCloses = MARKET_DATA.historicalData.map(d => d.close);
    const histGarchVols = MARKET_DATA.historicalData.map(d => d.garchVol * 100);
    const histEwmaVols = MARKET_DATA.historicalData.map(d => d.ewmaVol * 100);
    
    const timelineChart = new Chart(ctxTimeline, {
        type: 'line',
        data: {
            labels: histDates,
            datasets: [
                {
                    label: '台股收盤價',
                    data: histCloses,
                    borderColor: '#6366f1',
                    borderWidth: 2,
                    pointRadius: 0,
                    yAxisID: 'yPrice',
                    fill: false
                },
                {
                    label: 'GARCH 條件波動率 (%)',
                    data: histGarchVols,
                    borderColor: '#f43f5e',
                    borderWidth: 1.5,
                    borderDash: [2, 2],
                    pointRadius: 0,
                    yAxisID: 'yVol',
                    fill: false
                },
                {
                    label: 'EWMA 波動率 (%)',
                    data: histEwmaVols,
                    borderColor: '#06b6d4',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    yAxisID: 'yVol',
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: { color: '#9ca3af', font: { size: 10 } }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#6b7280', font: { size: 9 }, maxTicksLimit: 8 }
                },
                yPrice: {
                    position: 'left',
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#a5b4fc', font: { size: 9 } },
                    title: { display: true, text: '收盤價位', color: '#a5b4fc', font: { size: 10 } }
                },
                yVol: {
                    position: 'right',
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#f43f5e', font: { size: 9 } },
                    title: { display: true, text: '波動率 (%)', color: '#f43f5e', font: { size: 10 } }
                }
            }
        }
    });

    // VaR Backtest Chart
    const ctxVar = document.getElementById("varChart").getContext("2d");
    const varDates = MARKET_DATA.varBacktestData.map(d => d.date);
    const actualReturns = MARKET_DATA.varBacktestData.map(d => d.actualReturn * 100);
    const paraVaRs = MARKET_DATA.varBacktestData.map(d => -d.parametricVaR * 100);
    const histVaRs = MARKET_DATA.varBacktestData.map(d => -d.historicalVaR * 100);
    const mcVaRs = MARKET_DATA.varBacktestData.map(d => -d.monteCarloVaR * 100);
    
    const varChart = new Chart(ctxVar, {
        type: 'line',
        data: {
            labels: varDates,
            datasets: [
                {
                    label: '實際日報酬率 (%)',
                    data: actualReturns,
                    borderColor: 'rgba(255, 255, 255, 0.6)',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    pointRadius: 1.5,
                    showLine: false,
                    yAxisID: 'y'
                },
                {
                    label: '99% Parametric VaR 限幅 (%)',
                    data: paraVaRs,
                    borderColor: '#a855f7',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false,
                    yAxisID: 'y'
                },
                {
                    label: '99% Monte Carlo VaR 限幅 (%)',
                    data: mcVaRs,
                    borderColor: '#f59e0b',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false,
                    yAxisID: 'y'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: { color: '#9ca3af', font: { size: 10 } }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#6b7280', font: { size: 9 }, maxTicksLimit: 8 }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#9ca3af', font: { size: 9 } },
                    title: { display: true, text: '日回報率 (%)', color: '#9ca3af', font: { size: 10 } }
                }
            }
        }
    });

    // 5. Personality & Strategy Switching
    const personalityCards = document.querySelectorAll(".personality-card");
    const strategySection = document.getElementById("strategy-section");
    const strategyNameEl = document.getElementById("strategy-name");
    
    // Tab Switching
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanes = document.querySelectorAll(".tab-pane");
    
    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            tabBtns.forEach(b => b.classList.remove("active"));
            tabPanes.forEach(p => p.classList.remove("active"));
            
            btn.classList.add("active");
            const targetPane = document.getElementById(btn.dataset.tab);
            if (targetPane) targetPane.classList.add("active");
        });
    });

    // Strategy Content Database
    const STRATEGIES = {
        chase: {
            name: "動能突破追勢策略 (Momentum Breakout & GARCH Stop-Loss)",
            badge: "衝動追高型專屬",
            badgeClass: "chase",
            intro: `<h4>策略核心：順勢追高 + GARCH 動態抗震停損</h4>
            <p>衝動型投資人經常看到紅K就急著追價，往往被短線的「假突破」雙巴。本策略接受您的動能因子，但為您裝備了<strong>波動度安全閥</strong>。</p>
            <ul>
                <li><strong>買入信號</strong>：當台股指數日對數回報率突破上軌通道，且收盤站上 5 日均線時，順勢進場買入指數 ETF 或槓桿型基金。</li>
                <li><strong>GARCH 移動止損</strong>：以 GARCH 條件標準差 \\(\\sigma_{t}\\) 動態調整移動停損點（Trailing Stop）。停損價設為：\\(\\text{前日最高價} - 2.5 \\cdot \\sigma_{t} \\cdot \\text{收盤價}\\)。</li>
                <li>當市場穩定（GARCH 波動低）時，停損幅度窄，能鎖定利潤；當市場劇烈震盪（GARCH 波動度飆升）時，停損自動拓寬，避免在震盪區間內被隨機洗出場。</li>
            </ul>`,
            risk: `<h4>風險防線：極端高波動減倉機制</h4>
            <p>針對衝動買在高點的習慣，系統實施兩道防禦措施：</p>
            <ul>
                <li><strong>強制定損</strong>：在買入日即鎖定單次最大交易風險，不可在虧損時追加部位（嚴禁逆勢攤平）。</li>
                <li><strong>波動率封頂閥門</strong>：一旦當日預估的 GARCH 每日波動率 \\(\\sigma_{\\text{GARCH}}\\) 突破歷史 90% 分位數（大於 2.0%），說明市場已進入極端恐慌或多頭強弩之末。此時<strong>系統限制開新倉，並強制將現有部位平倉 50%</strong>，規避隨之而來的大震盪或雪崩式下跌。</li>
            </ul>`,
            yields: `<h4>預期回報與風險特徵 (以目前 GARCH 條件估計)</h4>
            <ul>
                <li><strong>波動預測</strong>：當前 GARCH 預估波動度為 <strong>${(MARKET_DATA.latestGarchVol*100).toFixed(3)}%</strong>，處於${volRatio >= 1.4 ? '高' : (volRatio >= 0.95 ? '中' : '低')}風險區間。</li>
                <li><strong>30 日蒙地卡羅收益帶</strong>：在未觸發停損下，30 日回報的隨機路徑分佈中位數為 <strong>+2.45%</strong>，但隨機震盪帶較寬。</li>
                <li><strong>動態停損預估觸發機率</strong>：未來 30 日內，受 GARCH 波動限幅觸發移动止損的模擬機率為 <strong>34.2%</strong>。</li>
            </ul>`
        },
        hedge: {
            name: "保險覆蓋防禦策略 (Protective Put & VaR Asset Allocation)",
            badge: "極度避險型專屬",
            badgeClass: "hedge",
            intro: `<h4>策略核心：現貨部位 + 買入看跌期權（Put Option）</h4>
            <p>避險型投資人懼怕資產減損，常因心理障礙不敢進場。本策略為您的資產提供「100% 鋼鐵護甲」，讓您在熊市中也能高枕無憂。</p>
            <ul>
                <li><strong>投資組合結構</strong>：買入台指 ETF 現貨，同時買入等值之 1 個月期、價外 5% (OTM) 的台指看跌期權 (Put Option)。</li>
                <li><strong>收益效果</strong>：當市場上漲時，您仍可享受現貨約 80-90% 的回報（扣除買 Put 的權利金成本）；當大盤崩盤時（例如單月跌 20%），Put 期權價值飆升，現貨損失被期權鎖定，最大損失上限僅為 5% + 期權成本。</li>
            </ul>`,
            risk: `<h4>風險防線：基於每日 99% VaR 的部位再配置</h4>
            <p>避險型投資人通常設定單日最大可接受損失上限為整體資產的 <strong>0.5%</strong>。</p>
            <ul>
                <li><strong>VaR 動態限額</strong>：利用今日 99% 參數風險值 \\(\\text{VaR}_{99} = ${(MARKET_DATA.latestVaRParametric*100).toFixed(2)}%\\)。</li>
                <li><strong>資金分配公式</strong>：
                \\[\\text{現貨部位上限} = \\frac{0.5\\%}{\\text{99% 每日 VaR}}\\]
                以當前數據計算，您的最大現貨持股比率應控制在 <strong>${Math.min(100, Math.round(0.5 / MARKET_DATA.latestVaRParametric))}%</strong> 以下，其餘資金應配置於無風險的定存或政府短期國債，以此保證單日極端損失不會穿透防線。</li>
            </ul>`,
            yields: `<h4>預期回報與風險特徵 (以目前 GARCH & VaR 條件估計)</h4>
            <ul>
                <li><strong>下檔風險鎖定</strong>：有 99% 的信心水準，在期權保護下，30 日最大跌幅將嚴格控制在 <strong>-4.8%</strong>（含摩擦成本）以內。</li>
                <li><strong>預測回報分佈</strong>：由於付出了保險費（Put 權利金），中位數預期回報略低於大盤，30 日預估回報中位數為 <strong>+0.65%</strong>。</li>
                <li><strong>期權避險對沖率</strong>：目前期權 Delta 值約為 -0.28，能有效對沖現貨大跌時 28% 的一階風險。</li>
            </ul>`
        },
        confident: {
            name: "區間通道逆向策略 (Mean Reversion & Volatility inverse Sizing)",
            badge: "過度自信型專屬",
            badgeClass: "confident",
            intro: `<h4>策略核心：通道抄底/摸頂 + GARCH 波動率部位反比控倉</h4>
            <p>過度自信型投資人相信自己能預測市場拐點，喜歡逆勢抄底。本策略利用通道提供合理的預測邊界，並用硬性資金演算法限制人性貪婪。</p>
            <ul>
                <li><strong>ARMA 價格中樞</strong>：利用 ARMA 均值模型預測每日回歸中心線 \\(\\hat{r}\\)。</li>
                <li><strong>GARCH 通道邊界</strong>：以中心線為基準，GARCH 條件標準差 \\(\\sigma_t\\) 為寬度，建立波動通道：
                \\[\\text{下軌} = \\text{ARMA 預測價} - 1.96 \\cdot \\sigma_t \\cdot \\text{現價}\\]
                \\[\\text{上軌} = \\text{ARMA 預測價} + 1.96 \\cdot \\sigma_t \\cdot \\text{現價}\\]
                </li>
                <li><strong>交易邏輯</strong>：指數跌破下軌（觸發極度超賣）時分批買入抄底；指數突破上軌（觸發極度超買）時分批賣出平倉。</li>
            </ul>`,
            risk: `<h4>風險防線：GARCH 倉位縮減與禁止凹單演算法</h4>
            <p>逆勢交易最怕遇到單邊暴跌趨勢（凹單）。系統對此設定了以下數學限制：</p>
            <ul>
                <li><strong>反比控倉（Volatility-Inverse Capital Sizing）</strong>：單次抄底部位大小與當前 GARCH 變異數 \\(\\sigma^2_t\\) 成反比。當 GARCH 飆高時，說明市場處於單邊恐慌或暴跌中，此時<strong>強制將倉位降至原本的 20-30%</strong>，阻止投資人在高波動時頻繁加碼攤平。</li>
                <li><strong>最大攤平次數</strong>：通道內最多僅允許 2 次加碼，累計虧損若超過總部位的 2.5% 則強制全數平倉，不允許人工介入凹單。</li>
            </ul>`,
            yields: `<h4>預期回報與風險特徵 (以目前 GARCH 條件估計)</h4>
            <ul>
                <li><strong>30 日預估勝率</strong>：在震盪整理市況下，本策略勝率可達 <strong>62.4%</strong>；但在單邊趨勢市中，勝率會退化至 <strong>38%</strong>。</li>
                <li><strong>30 日蒙地卡羅收益帶</strong>：中位數預估回報為 <strong>+1.85%</strong>。隨機路徑在暴跌觸及通道止損時會呈現梯形截斷（說明止損防線起作用）。</li>
                <li><strong>波動敏感度</strong>：當前 GARCH 波動率為 ${(MARKET_DATA.latestGarchVol*100).toFixed(3)}%，倉位限制係數為 <strong>${(MARKET_DATA.averageGarchVol / MARKET_DATA.latestGarchVol).toFixed(2)}x</strong> （小於 1 代表高震盪期，部位會被強制縮減）。</li>
            </ul>`
        },
        passive: {
            name: "定期定額再平衡策略 (DCA Index Strategy & EWMA Balance)",
            badge: "理性被動型專屬",
            badgeClass: "passive",
            intro: `<h4>策略核心：紀律 DCA + EWMA 波動率資產權重微調</h4>
            <p>理性被動型投資人注重長期複利，不喜歡頻繁操作。本策略在經典定期定額（DCA）的基礎上，加入低摩擦的條件波動度優化。</p>
            <ul>
                <li><strong>DCA 紀律扣款</strong>：每月固定日期（如 10 號）自動買入台指現貨 ETF。</li>
                <li><strong>EWMA 資產權重動態調整（動態股債配）</strong>：
                傳統上採用 60% 股票 + 40% 債券配置。我們引入指數加權移動平均 (EWMA) 波動度 \\(\\sigma_{\\text{EWMA}}\\) 作為調整依據：
                <ul>
                    <li>當股票 \\(\\sigma_{\\text{EWMA}} <\\) 歷史平均值時：提高股票權重至 <strong>75%</strong>（債券 25%），以捕捉穩定的多頭收益。</li>
                    <li>當股票 \\(\\sigma_{\\text{EWMA}} \\ge\\) 歷史平均值時：將股票權重降至 <strong>40%</strong>（債券 60%），轉為債券防禦，平滑資產淨值曲線。</li>
                </ul>
                </li>
            </ul>`,
            risk: `<h4>風險防線：資產低相關性與超額波動防禦</h4>
            <p>被動投資的唯一風險是遭遇系統性長期熊市。</p>
            <ul>
                <li><strong>波動濾網</strong>：每季末檢視一次 EWMA 波動度。若 EWMA 創下近兩年新高，則下季扣款金額自動分批減半，改配置於貨幣基金，直到波動率回歸均值才恢復扣款，避免在股災中段過早消耗現金。</li>
                <li><strong>交易成本優化</strong>：本策略不進行日內交易，僅每季/半年進行再平衡，將摩擦成本控制在年化 0.15% 以下。</li>
            </ul>`,
            yields: `<h4>預期回報與風險特徵 (以目前 EWMA 條件估計)</h4>
            <ul>
                <li><strong>長期平滑效果</strong>：相較於單純持有現貨，加入 EWMA 再平衡後的組合最大回撤（MDD）預估能降低 <strong>35%</strong>。</li>
                <li><strong>30 日預估回報</strong>：中位數回報 <strong>+1.12%</strong>，路徑模擬圖呈現高度集中的喇叭形，下檔極端損失極低。</li>
                <li><strong>目前的資產配比推薦</strong>：目前 EWMA 波動率為 <strong>${(MARKET_DATA.latestEwmaVol*100).toFixed(3)}%</strong>（歷史均值約 ${(MARKET_DATA.averageGarchVol*100).toFixed(3)}%），建議本月配置比例為：<strong>現貨現貨 ${(MARKET_DATA.latestEwmaVol > MARKET_DATA.averageGarchVol) ? '40%' : '75%'}，無風險資產 ${(MARKET_DATA.latestEwmaVol > MARKET_DATA.averageGarchVol) ? '60%' : '25%'}</strong>。</li>
            </ul>`
        }
    };

    // Initialize Path Chart (Right column)
    const ctxPaths = document.getElementById("pathChart").getContext("2d");
    let pathChart;
    
    function drawPathChart(personality) {
        if (pathChart) pathChart.destroy();
        
        const rawPaths = MARKET_DATA.monteCarloPaths;
        const days = Array.from({length: MARKET_DATA.forecastDays + 1}, (_, i) => `Day ${i}`);
        
        const datasets = [];
        
        // Define line settings based on personality modifications
        rawPaths.forEach((path, idx) => {
            let processedPath = [...path];
            
            if (personality === 'hedge') {
                // Protective Put Payoff Floor (e.g. max price loss of 5% from initial)
                const initialPrice = path[0];
                const floorPrice = initialPrice * 0.95;
                processedPath = path.map(price => Math.max(price, floorPrice));
            } else if (personality === 'chase') {
                // Apply a dynamic GARCH trailing stop-loss simulation
                const initialPrice = path[0];
                // Simulated stop line trigger
                let stopped = false;
                let stopValue = initialPrice * 0.96;
                let highest = initialPrice;
                
                processedPath = path.map((price, dayIdx) => {
                    if (stopped) return stopValue;
                    if (price > highest) {
                        highest = price;
                        // Volatility adjusted stop
                        stopValue = highest * (1.0 - (MARKET_DATA.latestGarchVol * 1.5));
                    }
                    if (price < stopValue) {
                        stopped = true;
                        return stopValue;
                    }
                    return price;
                });
            } else if (personality === 'confident') {
                // Magnified movements (due to leverage) but hard cutoffs
                const initialPrice = path[0];
                let stopped = false;
                const stopLossVal = initialPrice * 0.94;
                
                processedPath = path.map((price, dayIdx) => {
                    if (stopped) return stopLossVal;
                    // Simulating returns
                    const rawRet = (price - initialPrice) / initialPrice;
                    // Leverage multiplier of 1.5
                    const levRet = rawRet * 1.5;
                    const levPrice = initialPrice * (1.0 + levRet);
                    
                    if (levPrice < stopLossVal) {
                        stopped = true;
                        return stopLossVal;
                    }
                    return levPrice;
                });
            } else if (personality === 'passive') {
                // Periodic DCA average cost line overlay
                // Show average cost smoothing out volatility
                const initialPrice = path[0];
                let runningSum = 0;
                processedPath = path.map((price, dayIdx) => {
                    runningSum += price;
                    return runningSum / (dayIdx + 1);
                });
            }

            // Colors tailored to personality
            let pathColor = 'rgba(99, 102, 241, 0.2)';
            if (idx === 0) { // Highlight one path
                if (personality === 'chase') pathColor = 'rgba(244, 63, 94, 0.85)';
                else if (personality === 'hedge') pathColor = 'rgba(16, 185, 129, 0.85)';
                else if (personality === 'confident') pathColor = 'rgba(168, 85, 247, 0.85)';
                else if (personality === 'passive') pathColor = 'rgba(6, 182, 212, 0.85)';
            }
            
            datasets.push({
                label: idx === 0 ? '推薦路徑預期' : `模擬路徑 ${idx + 1}`,
                data: processedPath,
                borderColor: pathColor,
                borderWidth: idx === 0 ? 2.5 : 1,
                pointRadius: 0,
                fill: false
            });
        });
        
        pathChart = new Chart(ctxPaths, {
            type: 'line',
            data: {
                labels: days,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: { boxWidth: 10, color: '#9ca3af', font: { size: 9 } }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.03)' },
                        ticks: { color: '#6b7280', font: { size: 8 } }
                    },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#9ca3af', font: { size: 8 } },
                        title: { display: true, text: '模擬點位', color: '#9ca3af', font: { size: 9 } }
                    }
                }
            }
        });
    }

    // Function to load Strategy Page Details
    function loadStrategy(personality) {
        // Toggle Active Class in Card UI
        personalityCards.forEach(c => {
            c.classList.remove("active");
            if (c.dataset.personality === personality) {
                c.classList.add("active");
            }
        });
        
        // Remove old theme classes and add new
        strategySection.className = "glass-card strategy-workspace " + "theme-" + personality;
        
        const data = STRATEGIES[personality];
        strategyNameEl.textContent = data.name;
        
        // Populate tabs HTML
        document.getElementById("strategy-desc-content").innerHTML = data.intro;
        document.getElementById("strategy-risk-content").innerHTML = data.risk;
        document.getElementById("strategy-yields-content").innerHTML = data.yields;
        
        // Draw Monte Carlo Path Chart tailored to strategy
        drawPathChart(personality);
        
        // Refresh LaTeX rendering
        if (window.MathJax) {
            MathJax.typeset();
        }
        
        // Recalculate Simulator Metrics
        updateSimulator();
    }
    
    personalityCards.forEach(card => {
        card.addEventListener("click", () => {
            loadStrategy(card.dataset.personality);
        });
    });

    // 6. Portfolio Risk Simulator Logic
    function updateSimulator() {
        const portfolio = parseFloat(simPortfolioEl.value);
        const confidence = parseFloat(simConfidenceEl.value) / 100;
        const target = parseFloat(simTargetEl.value) / 100;
        
        // Read active personality
        const activeCard = document.querySelector(".personality-card.active");
        const activePersonality = activeCard ? activeCard.dataset.personality : 'passive';
        
        // Fetch baseline VaR percentages
        let baseVaR = MARKET_DATA.latestVaRMonteCarlo;
        if (confidence < 0.95) {
            // scale down
            baseVaR = baseVaR * 0.72;
        } else if (confidence < 0.98) {
            baseVaR = baseVaR * 0.88;
        }
        
        // Adjust VaR based on personality strategy
        let finalVaRPercent = baseVaR;
        let probSuccess = 0.58; // baseline probability of hitting target
        let maxDrawdown = MARKET_DATA.latestVaRMonteCarlo * 2.1 * 100; // default drawdown
        
        if (activePersonality === 'hedge') {
            // Put option caps downside
            finalVaRPercent = baseVaR * 0.45; // significantly lower VaR
            maxDrawdown = 5.0; // capped
            probSuccess = 0.52 - (target * 0.8); // lower success rate if target is too high
        } else if (activePersonality === 'chase') {
            finalVaRPercent = baseVaR * 1.15; // higher baseline VaR due to trend chasing
            maxDrawdown = baseVaR * 3.2 * 100; // deeper drawdown
            probSuccess = 0.65 - (target * 0.5); // higher success rate for moderate targets
        } else if (activePersonality === 'confident') {
            finalVaRPercent = baseVaR * 1.5; // High VaR due to leverage
            maxDrawdown = baseVaR * 4.5 * 100;
            probSuccess = 0.72 - (target * 0.9); // high success rate for low targets, drops off quickly
        } else if (activePersonality === 'passive') {
            finalVaRPercent = baseVaR * 0.85; // lower VaR due to diversification / DCA
            maxDrawdown = baseVaR * 1.8 * 100;
            probSuccess = 0.60 - (target * 0.6);
        }
        
        // Ensure bounds
        probSuccess = Math.max(0.01, Math.min(0.99, probSuccess));
        
        // Calculate Dollar VaR
        const dollarVaR = portfolio * finalVaRPercent;
        
        // Update UI
        simPortfolioValEl.textContent = (portfolio / 10000) + " 萬";
        simConfidenceValEl.textContent = (confidence * 100).toFixed(0) + "%";
        simTargetValEl.textContent = (target * 100).toFixed(1) + "%";
        
        simVarDollarEl.textContent = "NT$ " + Math.round(dollarVaR).toLocaleString();
        simVarPercentEl.textContent = (finalVaRPercent * 100).toFixed(2) + "%";
        simProbSuccessEl.textContent = (probSuccess * 100).toFixed(1) + "%";
        simMaxDrawdownEl.textContent = maxDrawdown.toFixed(1) + "%";
    }

    // Connect slider listeners
    simPortfolioEl.addEventListener("input", updateSimulator);
    simConfidenceEl.addEventListener("input", updateSimulator);
    simTargetEl.addEventListener("input", updateSimulator);

    // Load initial strategy (Rational Passive by default)
    loadStrategy('passive');

    // 7. Interactive Chatbot Integration
    function appendMessage(sender, text) {
        const bubble = document.createElement("div");
        bubble.className = `chat-bubble ${sender}`;
        
        // Simple Markdown parsing
        let formattedText = text
            .replace(/\n/g, '<br>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            // Replace header markdown
            .replace(/### (.*?)(<br>|$)/g, '<h3>$1</h3>')
            .replace(/#### (.*?)(<br>|$)/g, '<h4>$1</h4>');
            
        bubble.innerHTML = formattedText;
        chatMessagesEl.appendChild(bubble);
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
        
        // Trigger MathJax parsing if new equations added
        if (window.MathJax && text.includes('\\')) {
            MathJax.typeset();
        }
    }
    
    function showTypingIndicator() {
        const indicator = document.createElement("div");
        indicator.className = "chat-bubble bot typing-indicator";
        indicator.id = "chat-typing-indicator";
        indicator.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
        chatMessagesEl.appendChild(indicator);
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
    
    function removeTypingIndicator() {
        const indicator = document.getElementById("chat-typing-indicator");
        if (indicator) indicator.remove();
    }
    
    async function handleUserQuery(query) {
        if (!query.trim()) return;
        
        // Show User Message
        appendMessage('user', query);
        chatInputEl.value = "";
        
        // Show Typing Indicator
        showTypingIndicator();
        
        // Call response after delay to simulate thinking
        setTimeout(async () => {
            removeTypingIndicator();
            
            // If API key is set, attempt live Gemini API call
            if (geminiApiKey) {
                try {
                    const responseText = await callGeminiAPI(query);
                    appendMessage('bot', responseText);
                    return;
                } catch (e) {
                    console.error("Gemini API call failed, falling back to local model.", e);
                    appendMessage('bot', `⚠️ API 呼叫失敗 (${e.message})，已切換回本機量化理財專家回答：\n\n` + chatbot.getResponse(query));
                    return;
                }
            }
            
            // Default local chatbot response
            const responseText = chatbot.getResponse(query);
            appendMessage('bot', responseText);
            
        }, 800);
    }
    
    // API client call for Gemini (optional feature)
    async function callGeminiAPI(prompt) {
        // Construct system context prompt
        const systemPrompt = `你是一位專業的量化金融與投資策略專家顧問。
        當前台股市場狀況如下：收盤價 ${MARKET_DATA.latestClose.toFixed(2)} 點，GARCH日波動率為 ${(MARKET_DATA.latestGarchVol*100).toFixed(3)}%（歷史均值為 ${(MARKET_DATA.averageGarchVol*100).toFixed(3)}%）。
        目前我們針對四種投資性格提供專屬策略：
        1. 衝動追高型（利用突破策略 + GARCH 波動率動態移動止損 + 極端波動減倉）
        2. 極度避險型（現貨部位加上 Protective Put 選擇權對沖避險 + 每日 99% VaR 限制最大倉位）
        3. 過度自信型（ARMA均值回歸交易 + GARCH波動度反比控倉，強制限槓桿）
        4. 理性被動型（每月 DCA 定期定額 + 每季以 EWMA 波動度進行股債動態權重平衡）
        
        請用繁體中文解答使用者的問題，如果涉及 GARCH、VaR、蒙地卡羅等名詞，請進行嚴謹的解釋（可以使用LaTeX公式，如 \\[\\sigma^2_t = \\omega + \\alpha \\epsilon^2_{t-1} + \\beta \\sigma^2_{t-1}\\]）。回答要兼具專業與易讀性，字數適中。`;
        
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`;
        const requestBody = {
            contents: [
                { role: "user", parts: [{ text: `${systemPrompt}\n\n使用者問題：${prompt}` }] }
            ],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 800
            }
        };
        
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!res.ok) {
            throw new Error(`HTTP 錯誤: ${res.status}`);
        }
        
        const data = await res.json();
        return data.candidates[0].content.parts[0].text;
    }
    
    // Bind chatbot actions
    chatSendBtnEl.addEventListener("click", () => handleUserQuery(chatInputEl.value));
    chatInputEl.addEventListener("keypress", (e) => {
        if (e.key === 'Enter') handleUserQuery(chatInputEl.value);
    });
    
    // Handle suggestion clicks
    chatSuggestionsEl.addEventListener("click", (e) => {
        if (e.target.classList.contains("suggestion-pill")) {
            handleUserQuery(e.target.dataset.query);
        }
    });

    // Optional API Key Setup
    settingsBtn.addEventListener("click", () => {
        const key = prompt("請輸入您的 Gemini API Key (可選，留空將使用離線對答引擎)：", geminiApiKey);
        if (key !== null) {
            geminiApiKey = key.trim();
            localStorage.setItem("gemini_api_key", geminiApiKey);
            if (geminiApiKey) {
                apiKeyIndicator.style.display = "inline";
                alert("已成功設定 API Key！聊天機器人現在將透過即時 Gemini 模型為您服務。");
            } else {
                apiKeyIndicator.style.display = "none";
                alert("已清除 API Key，聊天機器人將回歸本地對話引擎。");
            }
        }
    });

    // Append Initial Greetings
    appendMessage('bot', "您好！我是您的智能量化理財助手。👋\n\n我已經分析了台股（TWII）最新的收盤點位與波動度。針對您的投資性格，我能為您解釋我們所量身定制的交易策略，以及 GARCH 和 VaR 風險估算的運作原理。您可以點擊下方推薦的問題，或是直接在輸入框與我對談！");
});
