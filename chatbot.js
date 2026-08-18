// Chatbot Engine for Investor Advisor Webapp

const CHATBOT_RESPONSES = {
  garch: {
    title: "GARCH 模型（一般化自迴歸條件異變數模型）",
    keywords: ["garch", "garch模型", "波動率", "條件波動率", "volatility"],
    content: `**GARCH (Generalized Autoregressive Conditional Heteroskedasticity)** 是金融計量學中用來預測**波動率聚集性（Volatility Clustering）**的核心模型。

### 數學原理
在 GARCH(1,1) 模型中，今日的條件變異數 \\(\\sigma^2_t\\) 是由三個部分決定的：
\\[\\sigma^2_t = \\omega + \\alpha \\epsilon^2_{t-1} + \\beta \\sigma^2_{t-1}\\]
1. **常數項 \\(\\omega\\)**：基礎波動度。
2. **ARCH 項 \\(\\alpha \\epsilon^2_{t-1}\\)**：昨日的震盪幅度（殘差平方），反映市場新消息的衝擊。
3. **GARCH 項 \\(\\beta \\sigma^2_{t-1}\\)**：昨日的預估波動度，反映市場波動的持續性（慣性）。

### 與歷史波動率的差別
* **歷史波動率（如 20 日滾動標準差）**：屬於**落後指標**。如果市場今天突然暴跌，歷史波動率需要數天甚至數週才會慢慢爬升，因為它給過去每天相同的權重。
* **GARCH 條件波動率**：屬於**即時/預測指標**。能快速捕捉市場突發事件帶來的震盪聚集性，給予最新消息極高的權重，因此非常適合作為動態停損或調整倉位的依據。`
  },
  var: {
    title: "VaR（Value at Risk, 風險值）",
    keywords: ["var", "風險值", "最大損失", "value at risk"],
    content: `**風險值 (Value at Risk, VaR)** 是衡量在給定的**信心水準（Confidence Level）**與**持有期間（Holding Period）**下，資產或投資組合在正常市場波動下可能面臨的**最大預期損失**。

例如：**「99% 信心水準下，每日 VaR 為 2.1%」**
* 意思是在未來的 1 天內，有 99% 的機率，我們的投資組合損失不會超過 2.1%。
* 或者說，有 1% 的極端機率，日損失會**大於或等於** 2.1%。

### 網頁中的三種 VaR 計算方法
1. **參數法 (Parametric VaR)**：假設報酬率符合正態分佈，結合 ARMA 預測值與 GARCH 波動率進行計算。計算公式為：\\(\\text{VaR} = -(\\hat{r} - z_{0.99} \\cdot \\sigma_{\\text{GARCH}})\\)。優點是計算快速，缺點是無法捕捉市場「肥尾（Fat Tail）」現象。
2. **歷史模擬法 (Historical VaR)**：直接利用過去 500 天的實際報酬率，找出 1% 分位數作為風險值。不需要假設分配，但高度依賴歷史資料。
3. **蒙地卡羅法 (Monte Carlo VaR)**：基於幾何布朗運動（GBM）模擬 10,000 條未來收益路徑，取 1% 最差收益作為風險值。最靈活，能模擬複雜衍生品與非線性風險。`
  },
  monte_carlo: {
    title: "蒙地卡羅模擬（Monte Carlo Simulation）",
    keywords: ["蒙地卡羅", "monte carlo", "路徑模擬", "隨機模擬", "gbm"],
    content: `**蒙地卡羅模擬**是一種利用「隨機抽樣」來解決數學與金融估值問題的數值計算方法。

### 在本系統中的應用
我們使用**幾何布朗運動 (Geometric Brownian Motion, GBM)** 來模擬台股指數未來的價格軌跡：
\\[dS_t = \\mu S_t dt + \\sigma S_t dW_t\\]
轉化為離散的對數收益率計算公式：
\\[S_{t+1} = S_t \\exp \\left( \\left(r - \\frac{1}{2}\\sigma^2\\right)\\Delta t + \\sigma \\epsilon \\sqrt{\\Delta t} \\right)\\]
* \\(r\\)：預期無風險收益率或漂移率。
* \\(\\sigma\\)：由 GARCH 模型預測的即時波動率。
* \\(\\epsilon\\)：符合標準正態分佈的隨機變數 \\(N(0, 1)\\)。

藉由模擬 10,000 次未來 30 天的路徑，我們能得出整個回報機率分佈，例如預測在 30 天後，「投資回報率突破 5% 的機率」或「最大虧損超過 10% 的機率」，這比起單一數字預測更能給予投資人全面的風險輪廓。`
  },
  strategy_chase: {
    title: "衝動追高型：動能突破策略與 GARCH 移動止損",
    keywords: ["衝動", "追高", "衝動追高", "動能", "突破", "動能突破", "突破策略", "chase"],
    content: `### 策略設計核心：順勢交易 + 嚴格動態限幅
「衝動追高型」投資人往往具有情緒化、容易 FOMO（害怕錯過）的特徵，看到大漲就急著上車，但也因此常買在最高點，且下跌時不甘停損導致重傷。

### 為什麼要引入 GARCH 移動止損？
追高策略的痛點在於**高波動時容易遇到假突破**。
1. **動態調整止損寬度**：當 GARCH 預測波動率 \\(\\sigma_{\\text{GARCH}}\\) 較低時，說明市場處於平穩趨勢，停損點可以設得較近（如 1.5 倍 ATR 或 GARCH 標差）；當 GARCH 預測波動率飆高時，說明市場劇烈震盪，停損寬度會自動拉寬，避免被雜訊洗出場。
2. **硬性平倉閥門**：一旦 GARCH 波動率突破歷史 90% 分位數，系統將觸發**強制作多減倉**。因為極端高波動通常伴隨著市場趨勢反轉（多頭力竭或恐慌性殺盤），這時追高無異於刀口舔血。`
  },
  strategy_hedge: {
    title: "極度避險型：保護型選擇權（Protective Put）與 VaR 資金配置",
    keywords: ["避險", "極度避險", "保護型", "選擇權", "put", "var配置", "避險策略"],
    content: `### 策略設計核心：保本第一 + 確定性最大化
「極度避險型」投資人極度厭惡損失，資產下跌時會產生嚴重的焦慮感，常因為害怕虧損而完全錯失股市的長線複利。

### 為何要這樣設計？
1. **保護型選擇權 (Protective Put)**：策略是在持有指數現貨的同時，買入價外（OTM）的賣權（Put Option）。這相當於為股票買了「保險」。不論大盤跌了 20% 還是 50%，賣權保證我們能以約定的執行價賣出，將最大損失鎖定在固定範圍內。
2. **VaR 資金配置**：利用歷史/參數 VaR 計算出在 99% 信心水準下，現貨部位的最大可能日損失。避險型投資人會將「單日最大可接受損失」設定在極低的水準（如 0.5%）。系統會以 \\(\\text{VaR}\\) 計算出可持有的現貨上限：
\\[\\text{現貨配置比例} = \\frac{\\text{可承受最大日損失}}{\\text{99% 每日 VaR}}\\]
其餘資金配置於無風險債券或定存，保證在 99% 的情況下，即便市場發生震盪，整體資產的單日虧損仍受控在極限範圍內。`
  },
  strategy_confident: {
    title: "過度自信型：均值回歸策略與 GARCH 波動率倉位控制",
    keywords: ["過度自信", "自信", "均值回歸", "逆勢", "抄底", "倉位控制"],
    content: `### 策略設計核心：逆勢交易（佈局通道）+ 槓桿控制
「過度自信型」投資人通常相信自己能夠準確抄底、預測拐點，容易過度交易、過度放大槓桿，並在市場逆勢單邊行走時「凹單」攤平導致毀滅。

### 為何要這樣設計？
1. **均值回歸策略（布林通道 / 凱特納通道）**：利用 ARMA 均值作為基準，以 GARCH 波動率動態計算通道的上下軌：
\\[\\text{上軌} = \\hat{r} + k \\cdot \\sigma_{\\text{GARCH}}, \\quad \\text{下軌} = \\hat{r} - k \\cdot \\sigma_{\\text{GARCH}}\\]
當股價突破下軌時進行反彈佈局（抄底），突破上軌時獲利了結。
2. **GARCH 波動率倉位控制（反比控倉）**：這是抑制「過度自信」的核心機制。當市場震盪劇烈（GARCH 波動度高）時，均值回歸的風險極大，因為市場可能進入單邊暴跌趨勢。此時系統強制**將倉位與 GARCH 波動度成反比縮減**：
\\[\\text{部位大小} \\propto \\frac{1}{\\sigma^2_{\\text{GARCH}}}\\]
這意味著投資人越是自信想開大倉，系統越會因為波動率上升而強行收緊槓桿，用演算法邏輯來克制人性弱點。`
  },
  strategy_passive: {
    title: "理性被動型：定期定額（DCA）與 EWMA 動態權重再平衡",
    keywords: ["理性", "被動", "理性被動", "定期定額", "dca", "ewma", "再平衡", "被動投資"],
    content: `### 策略設計核心：紀律執行 + 低成本優化
「理性被動型」投資人理智、注重長期勝率、不願意花費過多精力盯盤，傾向於獲取大盤的長期平均報酬。

### 為何要這樣設計？
1. **定期定額 (DCA)**：透過固定時間投入固定金額，在市場高點時買入較少單位，市場低點時買入較多單位，自動平攤持股成本。
2. **EWMA 動態權重再平衡**：被動型資產配置通常在「股票」與「無風險資產」之間做 60/40 分配。然而，我們引入 **指數加權移動平均 (EWMA) 波動率** 來進行每月動態再平衡。
* **低波動時**：股票的 EWMA 波動率較低，調高股票權重至 70% 以獲取超額報酬。
* **高波動時**：股票的 EWMA 波動率飆高，自動將權重降至 30%，轉向定存或美債防禦。
EWMA 給予近期波動較大權重，能讓定期定額的被動投資人在面臨市場熊市前夕，以極低的手續費成本自動降低股票水位，實現長線資產的平滑增長。`
  }
};

const CHAT_GLOSSARY = {
  "var": "Value at Risk，風險值。表示在特定信心水準與期間內，投資組合面臨的最大潛在損失金額或比例。",
  "garch": "一般化自迴歸條件異變數模型。用於分析與預測金融資產條件波動率（即時波動度）的統計模型，能捕捉『波动率聚集』現象。",
  "ewma": "指數加權移動平均法。一種給予近期數據更高權重來計算均值或波動率的方法，常用於 RiskMetrics 模型中。",
  "gbm": "幾何布朗運動。一種連續時間的隨機過程，常被用來模擬股票價格的隨機隨機漫步路徑。",
  "covered call": "備兌開倉/有擔保看漲期權策略。買入股票現貨的同時，賣出對應數量的看漲期權，用來賺取權利金並降低現貨成本。",
  "protective put": "保護性看跌期權策略。買入股票現貨的同時買入看跌期權，相當於為股票買保險，將最大虧損鎖定。",
  "volatility clustering": "波動率聚集性。金融市場的特徵之一，即大波動往往伴隨著大波動，小波動往往伴隨著小波動，呈現群聚效應。",
  "fomo": "Fear Of Missing Out，害怕錯過。指投資人因為看到他人獲利，因焦慮而衝動跟風買入的心態。"
};

class AdvisorChatbot {
  constructor() {
    this.history = [];
  }

  // Find response based on query keywords
  getResponse(query) {
    const cleanQuery = query.toLowerCase().trim();

    if (!cleanQuery) {
      return "您好！我是您的智能量化理財助手。您可以問我關於四種投資人格的策略邏輯，或是 GARCH、VaR、蒙地卡羅等量化名詞的定義喔！";
    }

    // Check glossary first
    for (const [term, definition] of Object.entries(CHAT_GLOSSARY)) {
      if (cleanQuery === term || (cleanQuery.length > 2 && term.includes(cleanQuery))) {
        return `**【名詞解釋】${term.toUpperCase()}**\n\n${definition}`;
      }
    }

    // Check matches in structured responses
    for (const [key, response] of Object.entries(CHATBOT_RESPONSES)) {
      for (const kw of response.keywords) {
        if (cleanQuery.includes(kw)) {
          return `### ${response.title}\n\n${response.content}`;
        }
      }
    }

    // Fallback general responses with matching keywords
    if (cleanQuery.includes("策略") || cleanQuery.includes("投資")) {
      return `您可以輸入以下關鍵字來獲取專屬投資策略的詳細量化原理解釋：
* **「衝動追高」**：動能突破策略與 GARCH 移動止損的結合。
* **「避險」**：保護型選擇權與 VaR 資金配置。
* **「過度自信」**：均值回歸與 GARCH 倉位控制的反比控倉邏輯。
* **「理性被動」**：定期定額與 EWMA 波動率再平衡。`;
    }

    if (cleanQuery.includes("風險") || cleanQuery.includes("虧損") || cleanQuery.includes("賠")) {
      return `在本系統中，我們主要使用 **GARCH 預測波動度** 以及 **VaR 風險值** 來限制虧損：
* **GARCH** 負責追蹤當前的市場震盪，當波動加劇時，會要求「衝動追高型」拉寬止損、「過度自信型」強制降槓桿。
* **VaR** 則用於「極度避險型」，以 99% 的機率保證單日損失不突破設定的閾值。
* 建議您可以直接在左側的 **「投資策略模擬器」** 調整資金與信心水準，體驗不同風險設定下的變化！`;
    }

    // Generic Fallback
    return `抱歉，我可能沒有完全理解您的意思。
您可以試著問我以下主題：
1. **GARCH 模型如何預測波動率？**
2. **什麼是 VaR (風險值)？**
3. **極度避險型策略如何使用選擇權保險？**
4. **過度自信型策略如何防止凹單？**
5. **解釋名詞：GBM / Covered Call / EWMA**`;
  }
}

// Export for frontend use
window.AdvisorChatbot = AdvisorChatbot;
