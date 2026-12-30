import { useEffect, useState } from "react";
import { Bell, CalendarDays, DollarSign, ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpLeft, BadgeCheck, Bot, ChevronLeft, CircleHelp, Clock3, Copy, CreditCard, Gift, History, House, Info, LogOut, Link2, Menu, Plus, QrCode, ShieldCheck, Sparkles, TrendingDown, TrendingUp, UserRound, Wallet, X } from "lucide-react";

type Tab = "about" | "home" | "bot" | "account";
type Plan = { id: string; name: string; price: number; daily: string; winRate: string; monthly: string; tone: string; detail: string };
const PAYMENT_RECEIVING_ADDRESS = "0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const plans: Plan[] = [
  { id: "starter", name: "STARTER", price: 20, daily: "۲–۳٪", winRate: "۶۶٪", monthly: "بازده تقریبی: ۴۸٪ تا ۸۱٪", tone: "blue", detail: "تارگت روزانه" },
  { id: "pro", name: "PRO", price: 45, daily: "۴–۵٪", winRate: "۷۵٪", monthly: "بازده تقریبی: ۱۴۳٪ تا ۲۰۳٪", tone: "violet", detail: "تارگت روزانه" },
  { id: "elite", name: "ELITE", price: 85, daily: "۸–۱۰٪", winRate: "۸۵٪", monthly: "بازده تقریبی: ۶۰۹٪ تا ۱۰۸۰٪", tone: "gold", detail: "تارگت روزانه" }
];
const testimonials = [
  { name: "امیرحسین مهدوی", text: "فقط خواستم یه خسته‌نباشید حسابی به شما و تیمتون بگم. می‌دونم پشت این کار چقدر زحمت هست؛ واقعاً دمتون گرم و خداقوت 🫀🫡" },
  { name: "محمد عیسوند", text: "چند ماهه که با مجموعه معامله کار می‌کنم و از همون روزهای اول، تجربه‌ام خیلی بهتر شده. دغدغه‌های مالی‌ام مثل قبل نیست و وقت بیشتری برای خانواده‌ام دارم. خواستم از شما و تیم پشتیبانی واقعاً تشکر کنم." },
  { name: "تینا احمدی", text: "اول از همه ممنونم از شما و تیم فوق‌العاده‌تون. توی این شرایط سخت، کاری که انجام می‌دید واقعاً ارزشمنده. امیدوارم همیشه موفق و پر از خیر و برکت باشید ❤️" },
  { name: "کیان رضانژاد", text: "از شما و همه بچه‌های تیم بابت راه‌اندازی ربات و پنل کاربری و زحمت‌هایی که شبانه‌روز می‌کشید ممنونم. کار باهاش خیلی راحت‌تر شده و واقعاً خوشحالم که این امکانات رو فراهم کردید. دست همگی‌تون درد نکنه ❤️" }
];
function money(n: number) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [page, setPage] = useState("main");
  const [selected, setSelected] = useState<Plan>(plans[1]);
  const [activePlanId] = useState<string>(() => { try { return localStorage.getItem("moamele-active-plan") || ""; } catch { return ""; } });
  const activePlan = plans.find(plan => plan.id === activePlanId) || null;
  const [testimonial, setTestimonial] = useState(0);
  const [testimonialTouchX, setTestimonialTouchX] = useState<number | null>(null);
  const [homeNow, setHomeNow] = useState(() => new Date());
  const [usdToman, setUsdToman] = useState<number | null>(null);
  const [btcUsd, setBtcUsd] = useState<number | null>(null);
  const [fearGreed, setFearGreed] = useState<{value:number;label:string} | null>(null);
  const [marketOverview, setMarketOverview] = useState<{marketCap:number;volume:number;btcDominance:number} | null>(null);
  const [marketMovers, setMarketMovers] = useState<{gainers:{symbol:string;change:number}[];losers:{symbol:string;change:number}[]}>({gainers:[],losers:[]});
  const [btcChange24h, setBtcChange24h] = useState<number | null>(null);
  const [btcWeek, setBtcWeek] = useState<number[]>([]);
  const [usdUpdatedAt, setUsdUpdatedAt] = useState<string>("");
  const [usdLoading, setUsdLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [planProceedLoading, setPlanProceedLoading] = useState(false);
  const [paymentTxid, setPaymentTxid] = useState("");
  const [paymentOrder, setPaymentOrder] = useState<any>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState<"wallet" | "usdt" | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<any>(null);
  const [issuedLicenseCode, setIssuedLicenseCode] = useState("");
  const [profileForm, setProfileForm] = useState({ first_name: "", last_name: "", email: "", phone: "" });

  const [amount, setAmount] = useState("100");
  const [withdrawalSubmitError, setWithdrawalSubmitError] = useState(false);
  const [withdrawalAddress, setWithdrawalAddress] = useState("");
  type WithdrawalRequest = {id:string;amount:number;address:string;status:"pending"|"cancelled"|"approved"|"rejected";createdAt:string};
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>(() => {
    try { return JSON.parse(localStorage.getItem("moamele-withdrawal-requests") || "[]"); } catch { return []; }
  });
  const [selectedWithdrawalId, setSelectedWithdrawalId] = useState<string | null>(null);
  const [showWithdrawalDetails, setShowWithdrawalDetails] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [robotInitialCapital, setRobotInitialCapital] = useState<number>(() => { try { return Math.max(0, Number(localStorage.getItem("moamele-robot-initial-capital") || 0)); } catch { return 0; } });
  const [robotSubscriptionStart, setRobotSubscriptionStart] = useState<string>(() => { try { return localStorage.getItem("moamele-robot-subscription-start") || ""; } catch { return ""; } });
  const [robotWalletPrincipal, setRobotWalletPrincipal] = useState<number>(() => { try { return Math.max(0, Number(localStorage.getItem("moamele-robot-wallet") || 0)); } catch { return 0; } });
  const [robotWalletError, setRobotWalletError] = useState("");
  const [robotDepositError, setRobotDepositError] = useState("");
  const [walletBalance, setWalletBalance] = useState<number>(() => {
    try { return Math.max(0, Number(localStorage.getItem("moamele-wallet-balance") || 0)); } catch { return 0; }
  });
  const [referralPending, setReferralPending] = useState<number>(() => {
    try { return Math.max(0, Number(localStorage.getItem("moamele-referral-pending") || 0)); } catch { return 0; }
  });
  const [referralReceived, setReferralReceived] = useState<number>(() => {
    try { return Math.max(0, Number(localStorage.getItem("moamele-referral-received") || 0)); } catch { return 0; }
  });
  const withdrawalInsufficient = amount.trim() !== "" && Number.isFinite(Number(amount)) && Number(amount) > walletBalance;
  const selectedWithdrawal = withdrawalRequests.find(request => request.id === selectedWithdrawalId) || null;
  useEffect(() => { localStorage.setItem("moamele-withdrawal-requests", JSON.stringify(withdrawalRequests)); }, [withdrawalRequests]);
  useEffect(() => { localStorage.setItem("moamele-wallet-balance", String(walletBalance)); }, [walletBalance]);
  useEffect(() => { localStorage.setItem("moamele-robot-wallet", String(robotWalletPrincipal)); }, [robotWalletPrincipal]);
  useEffect(() => { localStorage.setItem("moamele-robot-initial-capital", String(robotInitialCapital)); }, [robotInitialCapital]);
  useEffect(() => { if (activePlan && !robotSubscriptionStart) setRobotSubscriptionStart(new Date().toISOString()); }, [activePlan, robotSubscriptionStart]);
  useEffect(() => { if (robotSubscriptionStart) localStorage.setItem("moamele-robot-subscription-start", robotSubscriptionStart); }, [robotSubscriptionStart]);
  useEffect(() => { localStorage.setItem("moamele-referral-pending", String(referralPending)); }, [referralPending]);
  useEffect(() => { localStorage.setItem("moamele-referral-received", String(referralReceived)); }, [referralReceived]);
  const robotSubscriptionElapsed = robotSubscriptionStart ? Math.max(0, Math.min(30, Math.floor((Date.now() - new Date(robotSubscriptionStart).getTime()) / 86400000) + 1)) : 0;
  const robotRemainingDays = robotSubscriptionStart ? Math.max(0, 30 - Math.floor((Date.now() - new Date(robotSubscriptionStart).getTime()) / 86400000)) : 30;
  const robotSubscriptionEnded = Boolean(activePlan && robotSubscriptionStart && Date.now() >= new Date(robotSubscriptionStart).getTime() + 30 * 86400000);
  const robotPerformance = (() => {
    if (!activePlan || !robotSubscriptionStart) return {days: [] as {day:number;percent:number}[], totalPercent:0};
    const config = activePlan.id === "starter" ? {losses:10,positive:[2,3] as [number,number],negative:[1,1.5] as [number,number]} : activePlan.id === "pro" ? {losses:7,positive:[4,5] as [number,number],negative:[2,2.5] as [number,number]} : {losses:5,positive:[8,10] as [number,number],negative:[4,5] as [number,number]};
    const storageKey = `moamele-performance-${activePlan.id}-${robotSubscriptionStart}`;
    let schedule: number[] = [];
    try { const saved = localStorage.getItem(storageKey); if (saved) schedule = JSON.parse(saved); } catch {}
    if (schedule.length !== 30) {
      const outcomes = [...Array(config.losses).fill(false), ...Array(30-config.losses).fill(true)];
      for (let i=outcomes.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [outcomes[i],outcomes[j]]=[outcomes[j],outcomes[i]]; }
      schedule = outcomes.map(win => { const range = win ? config.positive : config.negative; const value = range[0] + Math.random()*(range[1]-range[0]); return Number((win ? value : -value).toFixed(2)); });
      try { localStorage.setItem(storageKey, JSON.stringify(schedule)); } catch {}
    }
    const days = schedule.slice(0, robotSubscriptionElapsed).map((percent,index)=>({day:index+1,percent:Number(percent)}));
    const totalPercent = days.reduce((total,day)=>total+day.percent,0);
    return {days,totalPercent:Number(totalPercent.toFixed(2))};
  })();
  const robotTotalProfit = robotInitialCapital * robotPerformance.totalPercent / 100;
  const [modal, setModal] = useState<"plan" | "deposit" | "withdraw" | "transfer" | "robot-deposit" | "robot-withdraw" | "notifications" | null>(null);
  const [transactionFilter, setTransactionFilter] = useState<"all" | "deposit" | "withdraw" | "purchase">("all");
  type PurchaseRecord = {id:string;amount:number;description:string;createdAt:string};
  const [purchaseHistory, setPurchaseHistory] = useState<PurchaseRecord[]>(() => { try { return JSON.parse(localStorage.getItem("moamele-purchase-history") || "[]"); } catch { return []; } });
  useEffect(() => { localStorage.setItem("moamele-purchase-history", JSON.stringify(purchaseHistory)); }, [purchaseHistory]);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const runWithButtonLoading = (key: string, action: () => void) => {
    if (loadingAction) return;
    setLoadingAction(key);
    window.setTimeout(() => {
      action();
      setLoadingAction(null);
    }, 1000);
  };
  const transactionAmountNumber = Number(amount);
  const transactionAmountValid = amount.trim() !== "" && Number.isFinite(transactionAmountNumber) && transactionAmountNumber >= 20 && transactionAmountNumber <= 1000;
  const transactionAmountError = amount.trim() !== "" && (!Number.isFinite(transactionAmountNumber) || transactionAmountNumber < 20 || transactionAmountNumber > 1000)
    ? transactionAmountNumber < 20 ? "حداقل مبلغ مجاز ۲۰ دلار است." : "حداکثر مبلغ مجاز ۱۰۰۰ دلار است."
    : "";

  useEffect(() => { const timer = window.setInterval(() => setTestimonial(i => (i + 1) % testimonials.length), 5000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    const clock = window.setInterval(() => setHomeNow(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);
  useEffect(() => {
    let active = true;
    const loadUsd = async () => {
      try {
        setUsdLoading(true);
        const response = await fetch("https://nerkhara.com/api/v1/latest/usdt.json", { cache: "no-store" });
        if (!response.ok) throw new Error("USD rate unavailable");
        const payload = await response.json();
        const item = payload.item;
        if (active && item && Number.isFinite(Number(item.price))) {
          setUsdToman(Number(item.price));
          setUsdUpdatedAt(item.updated_utc || payload.generated_utc || "");
        }
      } catch {
        // Keep the last successful quote visible if the network temporarily fails.
      } finally {
        if (active) setUsdLoading(false);
      }
    };
    loadUsd();
    const refresh = window.setInterval(loadUsd, 60_000);
    const refreshOnReturn = () => { if (document.visibilityState === "visible") void loadUsd(); };
    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    return () => {
      active = false;
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
    };
  }, []);
  useEffect(() => {
    let active = true;
    const fetchJson = async (url: string, timeoutMs = 9000) => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Market API returned ${response.status}`);
        return await response.json();
      } finally {
        window.clearTimeout(timeout);
      }
    };
    const loadMarketExtras = async () => {
      const tasks = await Promise.allSettled([
        (async () => {
          const payload = await fetchJson("https://api.alternative.me/fng/?limit=1");
          const item = payload?.data?.[0];
          if (item && Number.isFinite(Number(item.value)) && active) {
            setFearGreed({ value: Number(item.value), label: String(item.value_classification || "نامشخص") });
          }
        })(),
        (async () => {
          let overview: {marketCap:number;volume:number;btcDominance:number} | null = null;
          try {
            const payload = await fetchJson("https://api.coingecko.com/api/v3/global");
            const data = payload?.data;
            const marketCap = Number(data?.total_market_cap?.usd);
            const volume = Number(data?.total_volume?.usd);
            const btcDominance = Number(data?.market_cap_percentage?.btc);
            if (marketCap > 0 && volume > 0 && btcDominance > 0) overview = { marketCap, volume, btcDominance };
          } catch (error) {
            console.warn("CoinGecko global request failed", error);
          }
          if (!overview) {
            try {
              const global = await fetchJson("https://api.coinpaprika.com/v1/global");
              const marketCap = Number(global?.market_cap_usd);
              const volume = Number(global?.volume_24h_usd);
              const btcDominance = Number(global?.bitcoin_dominance_percentage);
              if (marketCap > 0 && volume > 0 && btcDominance > 0) overview = { marketCap, volume, btcDominance };
            } catch (error) {
              console.warn("Fallback global market request failed", error);
            }
          }
          if (active && overview) setMarketOverview(overview);
          else if (!overview) throw new Error("Global market data unavailable from all sources");
        })(),
        (async () => {
          let gainers: {symbol:string;change:number}[] = [];
          let losers: {symbol:string;change:number}[] = [];
          try {
            const coins = await fetchJson("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&price_change_percentage=24h");
            if (!Array.isArray(coins)) throw new Error("Invalid CoinGecko market response");
            const valid = coins.filter((coin:any) => coin?.symbol && Number.isFinite(Number(coin?.price_change_percentage_24h)));
            const sorted = [...valid].sort((a:any,b:any) => Number(b.price_change_percentage_24h)-Number(a.price_change_percentage_24h));
            gainers = sorted.filter((coin:any) => Number(coin.price_change_percentage_24h)>0).slice(0,3).map((coin:any)=>({symbol:String(coin.symbol).toUpperCase(),change:Number(coin.price_change_percentage_24h)}));
            losers = sorted.filter((coin:any) => Number(coin.price_change_percentage_24h)<0).slice(-3).reverse().map((coin:any)=>({symbol:String(coin.symbol).toUpperCase(),change:Number(coin.price_change_percentage_24h)}));
          } catch (error) {
            console.warn("CoinGecko movers request failed; trying Binance", error);
            const tickers = await fetchJson("https://api.binance.com/api/v3/ticker/24hr");
            if (!Array.isArray(tickers)) throw new Error("Invalid Binance ticker response");
            const leveraged = /(UP|DOWN|BULL|BEAR)$/;
            const valid = tickers.filter((item:any) => String(item?.symbol||"").endsWith("USDT") && !leveraged.test(String(item.symbol).replace(/USDT$/,"")) && Number.isFinite(Number(item?.priceChangePercent)));
            const sorted = [...valid].sort((a:any,b:any) => Number(b.priceChangePercent)-Number(a.priceChangePercent));
            gainers = sorted.filter((item:any) => Number(item.priceChangePercent)>0).slice(0,3).map((item:any)=>({symbol:String(item.symbol).replace(/USDT$/,""),change:Number(item.priceChangePercent)}));
            losers = sorted.filter((item:any) => Number(item.priceChangePercent)<0).slice(-3).reverse().map((item:any)=>({symbol:String(item.symbol).replace(/USDT$/,""),change:Number(item.priceChangePercent)}));
          }
          if (!gainers.length && !losers.length) throw new Error("No valid market movers data");
          if (active) setMarketMovers({gainers,losers});
        })()
      ]);
      if (!active) return;
      tasks.forEach((task,index) => {
        if (task.status === "rejected") console.warn("Market data source failed:", ["fear-greed","global-market","top-movers"][index], task.reason);
      });
    };
    void loadMarketExtras();
    const refresh = window.setInterval(() => { void loadMarketExtras(); }, 5 * 60_000);
    const refreshOnReturn = () => { if (document.visibilityState === "visible") void loadMarketExtras(); };
    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    return () => {
      active = false;
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
    };
  }, []);
  useEffect(() => {
    let active = true;
    const loadBtcWeek = async () => {
      try {
        const [chartResponse, tickerResponse] = await Promise.all([
          fetch("https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=4h&limit=42", { cache: "no-store" }),
          fetch("https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT", { cache: "no-store" })
        ]);
        if (!chartResponse.ok || !tickerResponse.ok) throw new Error("BTC public market data unavailable");
        const [rows, ticker] = await Promise.all([chartResponse.json(), tickerResponse.json()]);
        const values = Array.isArray(rows) ? rows.map((row:any) => Number(row[4])).filter((value:number) => Number.isFinite(value) && value > 0) : [];
        const change = Number(ticker?.priceChangePercent);
        if (active && values.length > 5) setBtcWeek(values);
        if (active && Number.isFinite(change)) setBtcChange24h(change);
        const latestPrice = Number(ticker?.lastPrice);
        if (active && Number.isFinite(latestPrice) && latestPrice > 0) setBtcUsd(latestPrice);
      } catch {
        // Keep the latest successful weekly chart if the public market endpoint is temporarily unavailable.
      }
    };
    loadBtcWeek();
    const refresh = window.setInterval(loadBtcWeek, 5 * 60_000);
    const refreshOnReturn = () => { if (document.visibilityState === "visible") void loadBtcWeek(); };
    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    return () => {
      active = false;
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
    };
  }, []);
  useEffect(() => {
    let active = true;
    const loadBtc = async () => {
      try {
        const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd", { cache: "no-store" });
        if (!response.ok) throw new Error("BTC price unavailable");
        const payload = await response.json();
        const price = Number(payload?.bitcoin?.usd);
        if (active && Number.isFinite(price) && price > 0) setBtcUsd(price);
      } catch {
        // Retain the last successful BTC quote if the provider is temporarily unavailable.
      }
    };
    loadBtc();
    const refresh = window.setInterval(loadBtc, 60_000);
    const refreshOnReturn = () => { if (document.visibilityState === "visible") void loadBtc(); };
    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    return () => {
      active = false;
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
    };
  }, []);

  const btcChartRawRange = btcWeek.length > 1 ? {min:Math.min(...btcWeek),max:Math.max(...btcWeek)} : null;
  const btcChartPadding = btcChartRawRange ? (btcChartRawRange.max-btcChartRawRange.min)*0.12 || btcChartRawRange.max*0.001 : 0;
  const btcChartBounds = btcChartRawRange ? {min:btcChartRawRange.min-btcChartPadding,max:btcChartRawRange.max+btcChartPadding} : null;
  const btcChartTop = 12;
  const btcChartBottom = 132;
  const btcChartY = (price:number) => btcChartBounds ? btcChartTop+((btcChartBounds.max-price)/(btcChartBounds.max-btcChartBounds.min))*(btcChartBottom-btcChartTop) : 0;
  const btcChartTicks = btcChartBounds ? Array.from({length:5},(_,index)=>btcChartBounds.max-((btcChartBounds.max-btcChartBounds.min)*index/4)) : [];
  const btcChartPoints = btcChartBounds && btcWeek.length > 1 ? btcWeek.map((price,index)=>`${(index/(btcWeek.length-1))*320},${btcChartY(price)}`).join(" ") : "";
  const formatBtcPrice = (price:number) => "$"+Math.round(price).toLocaleString("en-US");
  const btcChartStartY = btcWeek.length > 1 ? btcChartY(btcWeek[0]) : 0;
  const btcChartEndY = btcWeek.length > 1 ? btcChartY(btcWeek[btcWeek.length-1]) : 0;
  const marketPulse = (() => {
    if (!fearGreed || btcChange24h === null) return null;
    const score = (fearGreed.value - 50) * 0.55 + Math.max(-10,Math.min(10,btcChange24h)) * 4;
    return score > 8 ? {label:"تمایل صعودی",tone:"positive",detail:"ترکیب شاخص ترس و طمع و تغییرات ۲۴ ساعته، فعلاً به نفع خریداران است."} : score < -8 ? {label:"تمایل نزولی",tone:"negative",detail:"ترکیب شاخص ترس و طمع و تغییرات ۲۴ ساعته، فعلاً فشار بیشتری از سمت فروشندگان نشان می‌دهد."} : {label:"وضعیت خنثی",tone:"neutral",detail:"داده‌های فعلی جهت غالب و قدرتمندی را در بازار نشان نمی‌دهند."};
  })();
  const go = (next: Tab) => { setTab(next); setPage("main"); setModal(null); };
  const toast = (message: string, isError = false) => { setNotice(message); setNoticeIsError(isError); window.setTimeout(() => setNotice(""), 2600); };
  const openPlan = (plan: Plan) => { setSelected(plan); setModal("plan"); };
  const telegramInitData = () => {
    const webApp = (window as any).Telegram?.WebApp;
    return typeof webApp?.initData === "string" ? webApp.initData : "";
  };
  const apiRequest = async (path: string, body?: unknown, method?: "GET" | "POST" | "PUT") => {
    if (!API_BASE_URL) throw new Error("آدرس بک‌اند هنوز تنظیم نشده است.");
    const initData = telegramInitData();
    if (!initData) throw new Error("برای پرداخت، برنامه را از داخل تلگرام باز کن.");
    const response = await fetch(API_BASE_URL + path, {
      method: method || (body === undefined ? "GET" : "POST"),
      headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": initData },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || "ارتباط با سرور ناموفق بود.");
    return data;
  };
  const createInitialPaymentOrder = async () => {
    if (checkoutBusy) return;
    setCheckoutBusy("usdt");
    try {
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      if (!API_BASE_URL) {
        setPaymentOrder({ purpose: "initial_plan", amount_usdt: selected.price, receiving_address: PAYMENT_RECEIVING_ADDRESS, status: "preview" });
      } else {
        const order = await apiRequest("/api/payments/orders", { plan_id: selected.id, purpose: "initial_plan" });
        setPaymentOrder(order);
      }
      setPaymentTxid("");
      setPage("payment");
    } catch (error) {
      toast(error instanceof Error ? error.message : "ساخت سفارش ناموفق بود.");
    } finally { setCheckoutBusy(null); }
  };
  const payInitialPlanFromWallet = async () => {
    if (checkoutBusy) return;
    if (walletBalance < selected.price) {
      toast("موجودی کیف پول کافی نیست.", true);
      return;
    }
    setCheckoutBusy("wallet");
    try {
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      setWalletBalance(current => Math.max(0, Number((current - selected.price).toFixed(2))));
      setPurchaseHistory(current => [{ id: "BUY-" + Date.now(), amount: selected.price, description: "خرید اشتراک " + selected.name, createdAt: new Date().toLocaleString("fa-IR") }, ...current]);
      setOnboardingStatus({
        initial_plan_confirmed: true,
        profile_completed: false,
        license_fee_confirmed: false,
        license_issued: false,
        exchange_selected: false,
        api_token_fee_confirmed: false,
        api_token_issued: false,
        trading_capital_confirmed: false,
        subscription_active: false,
        next_step: "customer_profile"
      });
      setPage("onboarding-status");
      toast("مبلغ اشتراک از کیف پول کسر شد.");
    } finally {
      setCheckoutBusy(null);
    }
  };

  const openLicenseInvoice = async () => {
    if (paymentBusy) return;
    setPaymentBusy(true);
    try {
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      setPage("license-invoice");
    } finally {
      setPaymentBusy(false);
    }
  };

  const createOnboardingPaymentOrder = async (purpose: "license_fee") => {
    if (paymentBusy) return;
    setPaymentBusy(true);
    try {
      const order = await apiRequest("/api/payments/orders", { plan_id: selected.id, purpose });
      setPaymentOrder(order);
      setPaymentTxid("");
      setPage("payment");
    } catch (error) {
      toast(error instanceof Error ? error.message : "ساخت سفارش ناموفق بود.");
    } finally { setPaymentBusy(false); }
  };

  const payLicenseFromWallet = () => {
    toast("پرداخت از کیف پول هنوز به سیستم مالی متصل نشده است.", true);
  };

  const saveOnboardingProfile = async () => {
    const email = profileForm.email.trim().toLowerCase();
    const phone = profileForm.phone.replace(/\D/g, "").replace(/^98/, "").replace(/^0+/, "");
    const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(gmail\.com|yahoo\.com|yahoo\.co\.uk|outlook\.com|hotmail\.com|live\.com|icloud\.com|me\.com|proton\.me|protonmail\.com|aol\.com|gmx\.com|mail\.com|yandex\.com)$/i;
    if (!profileForm.first_name.trim() || !profileForm.last_name.trim()) { toast("لطفاً نام و نام خانوادگی را کامل وارد کنید.", true); return; }
    if (!emailPattern.test(email)) { toast("آدرس ایمیل معتبر وارد کنید؛ مانند name@gmail.com.", true); return; }
    if (!/^9\d{9}$/.test(phone)) { toast("شماره موبایل صحیح نیست.", true); return; }
    setPaymentBusy(true);
    try {
      await new Promise(resolve => window.setTimeout(resolve, 650));
      setProfileForm(current => ({ ...current, email, phone: "+98" + phone }));
      setOnboardingStatus({
        next_step: "license_fee_payment",
        initial_plan_confirmed: true,
        profile_completed: true,
        license_fee_confirmed: false,
        license_issued: false,
        exchange_selected: false,
        api_token_fee_confirmed: false,
        api_token_issued: false,
        trading_capital_confirmed: false,
        subscription_active: false
      });
      setPage("onboarding-status");
      toast("اطلاعات شما با موفقیت ثبت شد.");
    } finally {
      setPaymentBusy(false);
    }
  };

  const verifyInitialPayment = async () => {
    if (!paymentTxid.trim()) { toast("ابتدا شناسه تراکنش (TXID) را وارد کنید.", true); return; }
    setPaymentBusy(true);
    try {
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      if (!paymentOrder?.order_id) { toast("برای تأیید واقعی تراکنش، اتصال بک‌اند لازم است.", true); return; }
      const order = await apiRequest("/api/payments/orders/" + encodeURIComponent(paymentOrder.order_id) + "/verify", { txid: paymentTxid.trim() });
      setPaymentOrder(order);
      if (order.status === "confirmed") {
        try {
          if (paymentOrder.purpose === "license_fee") {
            const issued = await apiRequest("/api/onboarding/license/" + encodeURIComponent(paymentOrder.order_id) + "/issue", undefined, "POST");
            setIssuedLicenseCode(issued.license_code || "");
            toast("پرداخت تأیید شد و کد لایسنس صادر شد.");
          } else {
            toast("پرداخت اولیه تأیید شد. این مرحله اشتراک را فعال نمی‌کند.");
          }
          const status = await apiRequest("/api/onboarding/status");
          setOnboardingStatus(status);
          setPage("onboarding-status");
        } catch (error) {
          toast(error instanceof Error ? error.message : "ادامه ثبت‌نام ناموفق بود.");
        }
      } else if (order.status === "pending_confirmations") {
        toast("تراکنش پیدا شد؛ در انتظار تأیید شبکه هستیم.");
      } else if (order.status === "manual_review") {
        toast("پرداخت نیازمند بررسی پشتیبانی است.");
      } else {
        toast("وضعیت پرداخت: " + order.status);
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : "بررسی تراکنش ناموفق بود.");
    } finally { setPaymentBusy(false); }
  };

  const Header = () => <header className="topbar"><div className="brand"><img className="brand-mark brand-logo" src="https://raw.githubusercontent.com/ufouon/moamele/528b2109fe1869f8435045f14f1afa6b5d930fe4/MOAMELE-logo.PNG" alt="MOAMELE"/><div className="brand-copy"><b>MOAMELE</b><span dir="ltr" style={{direction:"ltr",unicodeBidi:"isolate",display:"inline-block"}}>✦ AI Trading System</span></div></div><button className="icon-btn notification-btn" onClick={() => setModal("notifications")} aria-label="اعلان‌ها"><Bell size={20}/><i /></button></header>;
  const navIndex = ({ about: 0, home: 1, bot: 2, account: 3 } as const)[tab];
  const BottomNav = () => <nav className="bottom-nav" data-active-index={navIndex} aria-label="ناوبری اصلی">
    <span className="nav-glass-indicator" aria-hidden="true"><span /></span>
    <button type="button" aria-current={tab === "about" ? "page" : undefined} className={tab === "about" ? "active" : ""} onClick={() => go("about")}><span className="nav-icon"><Info/></span><span className="nav-label">درباره ما</span></button>
    <button type="button" aria-current={tab === "home" ? "page" : undefined} className={tab === "home" ? "active" : ""} onClick={() => go("home")}><span className="nav-icon"><House/></span><span className="nav-label">خانه</span></button>
    <button type="button" aria-current={tab === "bot" ? "page" : undefined} className={tab === "bot" ? "active" : ""} onClick={() => go("bot")}><span className="nav-icon"><Bot/></span><span className="nav-label">ربات</span></button>
    <button type="button" aria-current={tab === "account" ? "page" : undefined} className={tab === "account" ? "active" : ""} onClick={() => go("account")}><span className="nav-icon"><UserRound/></span><span className="nav-label">حساب من</span></button>
  </nav>;
  const Back = ({ title }: { title: string }) => <div className="subhead"><button className="back-btn" onClick={() => setPage("main")}><ArrowLeft size={18}/></button><b>{title}</b></div>;

  return <div className="app-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/><Header/>
    <main className="main-content">
      {tab === "about" && <>{page !== "main" && <Back title="درباره ما"/>}
        <section className="hero-card about-hero">
          <div className="eyebrow"><Sparkles size={14}/> درباره تیم معامله</div>
          <h1>دستیار هوشمند<br/><em>معامله‌گر</em></h1>
          <p>معامله با یک ایده شکل گرفت؛ ساده‌تر کردن دنیای پیچیده معامله‌گری با کمک هوش مصنوعی.</p>
          <div className="hero-orbit"><div className="orbit-core"><Bot size={34}/></div><span className="orbit-dot dot-a"/><span className="orbit-dot dot-b"/><span className="orbit-dot dot-c"/></div>
        </section>
        <article className="about-content">
          <section className="about-block">
            
            <h2>داستان ما</h2>
            <p>یادگیری معامله‌گری در بازارهای مالی مسیری دشوار، زمان‌بر و نیازمند دانش و تجربه است. بسیاری از افراد با انگیزه ورود به این بازارها قدم برمی‌دارند، اما به دلیل نداشتن تجربه کافی و شناخت درست از بازار، با ریسک‌های جدی و حتی از دست رفتن سرمایه مواجه می‌شوند.</p>
            <p>ما این چالش را نقطه شروع خود قرار دادیم. ایده اولیه تیم، توسعه یک سیستم معامله‌گر هوشمند بود؛ سیستمی که بتواند با استفاده از فناوری و الگوریتم‌های پیشرفته، بخش مهمی از فرآیند تحلیل و اجرای معاملات را ساده‌تر و خودکار کند.</p>
          </section>
          <section className="about-block">
            
            <h2>ما چه کسانی هستیم؟</h2>
            <p>تیم معامله مجموعه‌ای تخصصی متشکل از افرادی با تجربه و دانش در حوزه برنامه‌نویسی، فناوری و بازارهای مالی است.</p>
            <p>ما با ترکیب تخصص‌های مختلف، روی توسعه راهکارهایی متمرکز شده‌ایم که استفاده از ابزارهای هوشمند معاملاتی را ساده‌تر، قابل‌دسترس‌تر و کارآمدتر کنند.</p>
          </section>
          <section className="about-block">
            
            <h2>رویکرد ما</h2>
            <p>باور داریم آینده بازارهای مالی با فناوری هوش مصنوعی پیوند عمیقی خواهد داشت.</p>
            <p>تمرکز ما تنها ساخت یک ربات معامله‌گر نیست؛ بلکه توسعه یک تجربه معاملاتی هوشمند، ساده و منسجم است.</p>
            <p>کیفیت توسعه، دقت عملکرد، سادگی رابط کاربری و توجه به جزئیات، از اولویت‌های اصلی ما در طراحی و بهبود محصولات هستند.</p>
          </section>
          <section className="about-block">
            
            <h2>چشم‌انداز ما</h2>
            <p>هدف ما کمک به گسترش استفاده از فناوری هوش مصنوعی در بازارهای مالی و فراهم کردن فرصت آشنایی بیشتر افراد با ابزارهای نوین معامله‌گری است.</p>
            <p>می‌خواهیم معامله‌گری هوشمند، به‌جای یک مفهوم پیچیده و دور از دسترس، به تجربه‌ای قابل‌فهم‌تر و در دسترس‌تر تبدیل شود.</p>
          </section>
          <section className="about-block values-block">
            
            <h2>ارزش‌های ما</h2>
            <div className="value-grid">
              <div className="value-card"><b>شفافیت</b><span>ارتباط روشن و صادقانه با کاربران.</span></div>
              <div className="value-card"><b>امنیت</b><span>توجه جدی به حفاظت از اطلاعات و دارایی کاربران.</span></div>
              <div className="value-card"><b>دقت</b><span>تلاش مستمر برای بهبود کیفیت عملکرد سیستم‌ها.</span></div>
              <div className="value-card"><b>نوآوری</b><span>استفاده از فناوری‌های نوین برای توسعه راهکارهای بهتر.</span></div>
              <div className="value-card"><b>مسئولیت‌پذیری</b><span>پایبندی به کیفیت، تعهدات و اعتماد کاربران.</span></div>
            </div>
          </section>
          <section className="section about-testimonials">
            <div className="section-title"><div><h2>صدای کاربران</h2></div></div>
            <div className="testimonial-slider" onTouchStart={e => setTestimonialTouchX(e.touches[0].clientX)} onTouchEnd={e => { if (testimonialTouchX === null) return; const delta = e.changedTouches[0].clientX - testimonialTouchX; if (Math.abs(delta) > 45) setTestimonial(i => (i + (delta < 0 ? 1 : -1) + testimonials.length) % testimonials.length); setTestimonialTouchX(null); }}>
              <div className="testimonial-card" key={testimonial}><div className="quote-mark">“</div><p>{testimonials[testimonial].text}</p><div className="testimonial-foot"><div className="avatar">{testimonials[testimonial].name.slice(-1)}</div><b>{testimonials[testimonial].name}</b><div className="dots">{testimonials.map((_, i) => <span key={i} className={i === testimonial ? "selected" : ""}/>)}</div></div></div>
            </div>
          </section>
          <div className="about-signoff"><b>معامله؛ تلاقی هوش مصنوعی و بازارهای مالی.</b><span>معامله‌گری، با رویکردی هوشمندتر.</span></div>
        </article>
      </>}

      {tab === "home" && <section className="home-dashboard">
        <div className="home-datetime"><span>{new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",weekday:"long",day:"numeric",month:"long"}).format(homeNow)}</span><span className="home-datetime-separator">•</span><span>{new Intl.DateTimeFormat("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hour12:false}).format(homeNow)}</span></div>
        <section className="home-welcome"><h1><span className="welcome-title">به پلتفرم معامله خوش اومدی</span><span className="welcome-sparkles" aria-hidden="true"><i>✦</i><b>✧</b></span></h1><p>نقطه شروع دسترسی به ابزار معاملاتی هوشمند.</p></section>
        <div className="home-info-grid">
          <section className="home-info-card home-btc-card">
            <div className="home-info-heading"><TrendingUp size={16}/><span>قیمت بیت‌کوین (BTC)</span></div>
            <strong className="home-dollar">{btcUsd === null ? "در حال دریافت..." : "$" + btcUsd.toLocaleString("en-US",{maximumFractionDigits:0})}</strong>
            <span className="home-currency-unit">دلار آمریکا</span>
          </section>
          <section className="home-info-card home-dollar-card">
            <div className="home-info-heading"><DollarSign size={17}/><span>قیمت تتر (USDT)</span></div>
            <strong className="home-dollar">{usdToman === null ? "در حال دریافت..." : usdToman.toLocaleString("fa-IR")}</strong>
            <span className="home-currency-unit">تومان</span>
          </section>
        </div>
        <section className="home-market-card">
          <div className="home-section-heading"><div><span className="home-section-kicker">MARKET SENTIMENT</span><h2>شاخص ترس و طمع</h2></div><span className="home-live-dot">LIVE</span></div>
          <div className="home-sentiment-copy">
            <div className="home-sentiment-value"><b>{fearGreed?.label || "در حال دریافت..."}</b><strong>{fearGreed ? `${fearGreed.value} / 100` : "—"}</strong></div>
            <div className="home-sentiment-bar" role="img" aria-label={fearGreed ? `شاخص ترس و طمع: ${fearGreed.value} از ۱۰۰` : "شاخص ترس و طمع در حال دریافت"}>
              <span style={{width:`${fearGreed?.value ?? 0}%`}} />
              <i style={{left:`${fearGreed?.value ?? 0}%`}} />
            </div>
            <span>{!fearGreed ? "در حال دریافت اطلاعات شاخص..." : fearGreed.value <= 24 ? "ترس شدید؛ نگرانی و فشار فروش در بازار بالاست و معامله‌گران محتاط‌تر عمل می‌کنند." : fearGreed.value <= 44 ? "ترس؛ فضای بازار محتاطانه است و تمایل به ریسک‌پذیری کاهش یافته." : fearGreed.value <= 55 ? "خنثی؛ احساسات بازار متعادل است و نشانه غالبی از ترس یا طمع دیده نمی‌شود." : fearGreed.value <= 74 ? "طمع؛ خوش‌بینی و تمایل به خرید بیشتر شده و ریسک‌پذیری افزایش یافته است." : "طمع شدید؛ هیجان و خوش‌بینی در بازار بسیار بالاست و احتمال تصمیم‌های شتاب‌زده بیشتر می‌شود."}</span>
          </div>
          <div className="home-sentiment-scale"><span>Extreme Fear</span><span>Neutral</span><span>Extreme Greed</span></div>
        </section>
        <section className="home-market-card">
          <div className="home-section-heading"><div><span className="home-section-kicker">TOP MOVERS · 24H</span><h2>برترین تغییرات بازار</h2></div></div>
          <div className="home-movers-grid">
            <div className="home-mover-column"><b className="home-mover-title positive"><TrendingUp size={14}/> بیشترین رشد</b>
              {marketMovers.gainers.length ? marketMovers.gainers.map(item=><div className="home-mover-row" key={item.symbol}><b>{item.symbol}</b><strong className="positive">+{item.change.toFixed(2)}٪</strong></div>) : <span className="home-market-loading">در حال دریافت داده‌ها...</span>}
            </div>
            <div className="home-mover-column"><b className="home-mover-title negative"><TrendingDown size={14}/> بیشترین افت</b>
              {marketMovers.losers.length ? marketMovers.losers.map(item=><div className="home-mover-row" key={item.symbol}><b>{item.symbol}</b><strong className="negative">{item.change.toFixed(2)}٪</strong></div>) : <span className="home-market-loading">در حال دریافت داده‌ها...</span>}
            </div>
          </div>
          <p className="home-market-footnote">تغییرات قیمت در ۲۴ ساعت گذشته · داده‌ها ممکن است با تأخیر به‌روزرسانی شوند.</p>
        </section>
        <section className="home-market-card home-btc-chart-card">
          <div className="home-btc-heading">
            <div className="home-btc-title">
              <span className="home-section-kicker">BITCOIN <i>·</i> 7 DAYS</span>
              <h2>روند هفتگی بیت‌کوین</h2>
            </div>
            <div className={`home-btc-change ${btcChange24h === null ? "neutral" : btcChange24h >= 0 ? "positive" : "negative"}`}>
              <span>تغییر ۲۴ ساعت:</span>
              <strong dir="ltr">{btcChange24h === null ? "—" : `${btcChange24h >= 0 ? "+" : ""}${btcChange24h.toFixed(2)}%`}</strong>
            </div>
          </div>
          {btcChartPoints && btcChartBounds ? <>
            <div className="home-btc-summary">
              <div className="home-btc-summary-item">
                <span>شروع بازه:</span>
                <strong dir="ltr">{formatBtcPrice(btcWeek[0])}</strong>
              </div>
              <div className="home-btc-summary-item is-current">
                <span>قیمت فعلی:</span>
                <strong dir="ltr">{formatBtcPrice(btcUsd !== null && btcUsd > 0 ? btcUsd : btcWeek[btcWeek.length-1])}</strong>
              </div>
            </div>
            <div className="home-btc-chart-wrap">
              <div className="home-chart-price-axis" aria-label="مقیاس قیمت به دلار">
                {btcChartTicks.map((price,index)=><span key={index}>{formatBtcPrice(price)}</span>)}
              </div>
              <div className="home-btc-chart">
                <svg viewBox="0 0 320 150" preserveAspectRatio="none" role="img" aria-label="نمودار قیمت بیت‌کوین در هفت روز گذشته، از چپ به راست">
                  <defs><linearGradient id="btcChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#58c9ff" stopOpacity=".27"/><stop offset="100%" stopColor="#58c9ff" stopOpacity="0"/></linearGradient></defs>
                  {btcChartTicks.map((price,index)=><line key={index} x1="0" y1={btcChartY(price)} x2="320" y2={btcChartY(price)} stroke="rgba(151,190,230,.15)" strokeWidth="1" strokeDasharray="3 5"/>)}
                  <polygon points={`0,150 ${btcChartPoints} 320,150`} fill="url(#btcChartFill)"/>
                  <polyline points={btcChartPoints} fill="none" stroke="#63d5ff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="0" cy={btcChartStartY} r="3.2" fill="#9ce8ff" stroke="#102d57" strokeWidth="1.5"/>
                  <circle cx="320" cy={btcChartEndY} r="4.2" fill="#eafaff" stroke="#53cfff" strokeWidth="2"/>
                </svg>
              </div>
            </div>
            <div className="home-chart-axis"><span>۷ روز قبل</span><span>اکنون</span></div>
          </> : <div className="home-chart-empty">در حال دریافت اطلاعات نمودار...</div>}
          <div className="home-btc-footer"><span>تایم فریم: ۴ ساعته</span><span>منبع داده: Binance</span></div>
        </section>
        <section className="home-market-card home-pulse-card">
          <div className="home-section-heading"><div><span className="home-section-kicker">MARKET PULSE</span><h2>نبض بازار</h2></div></div>
          {marketPulse ? <><div className={`home-pulse-status ${marketPulse.tone}`}><i/>{marketPulse.label}</div><p className="home-pulse-detail">{marketPulse.detail}</p><p className="home-market-footnote">این شاخص سیگنال خرید یا فروش نیست.</p></> : <div className="home-chart-empty">برای محاسبه نبض بازار، داده‌های بازار در حال دریافت هستند...</div>}
        </section>
        <section className="home-market-card">
          <div className="home-section-heading"><div><span className="home-section-kicker">GLOBAL MARKET</span><h2>وضعیت کلی بازار</h2></div></div>
          <div className="home-global-grid">
            <div><span>ارزش کل بازار</span><strong>{marketOverview ? "$"+(marketOverview.marketCap/1e12).toFixed(2)+"T" : "—"}</strong></div>
            <div><span>حجم معاملات ۲۴ ساعته</span><strong>{marketOverview ? "$"+(marketOverview.volume/1e9).toFixed(1)+"B" : "—"}</strong></div>
            <div><span>دامیننس بیت‌کوین</span><strong>{marketOverview ? marketOverview.btcDominance.toFixed(1)+"٪" : "—"}</strong></div>
          </div>
          <p className="home-market-footnote">نمای کلی بازار رمزارزها</p>
        </section>
      </section>}

      {tab === "bot" && <>{page === "main" && <><section className="hero-card bot-hero bot-hero-signature bot-intro-card">
          <div className="bot-signature-top">
            <div className="bot-signature-visual" aria-hidden="true"><span className="bot-signature-orbit bot-signature-orbit-one"/><span className="bot-signature-orbit bot-signature-orbit-two"/><span className="bot-signature-dot bot-signature-dot-one"/><span className="bot-signature-dot bot-signature-dot-two"/><div className="bot-signature-core"><Bot size={42}/></div></div>
            <div className="bot-signature-copy"><span className="eyebrow">MOAMELE · TRADING ASSISTANT</span><h1>دستیار هوشمند معامله‌گر</h1><div className="bot-signature-lockup"><span>MOAMELE</span><small>V.1</small></div></div>
          </div>
          <p>ربات معامله‌گر یک سیستم هوشمند در بازار رمزارز است که با بهره‌گیری از هوش مصنوعی و ابزارهای تحلیلی، به‌صورت خودکار بازار را تحلیل کرده و با دقت بالا استراتژی‌های معاملاتی را اجرا می‌کند.</p>
        </section>
        <section className="section bot-subscription-section">
          <div className="section-title"><div className="subscription-heading"><span className="eyebrow">YOUR ACCESS</span><div className="subscription-heading-line"><h2>وضعیت اشتراک</h2><span className={"status subscription-status-badge "+(activePlan?"active":"inactive")}><i aria-hidden="true"/>{activePlan?"فعال":"بدون اشتراک"}</span></div></div></div>
          <div className="subscription-card">
            <div className="subscription-card-top"><span className="subscription-icon"><CreditCard size={19}/></span><div><b>{activePlan ? `اشتراک ${activePlan.name}` : "پلنی فعال نیست"}</b><span>{activePlan ? "برای مشاهده عملکرد معاملاتی ربات، روی بخش «ورود به پنل کاربری» کلیک کنید." : "پلن مناسب خودت را انتخاب کن و جزئیات دسترسی را پیش از ثبت سفارش ببین."}</span></div></div>
            <div className="subscription-benefits">
              <div><Clock3 size={15}/><span>{activePlan ? `اعتبار باقی‌مانده: ${robotRemainingDays} روز` : "اعتبار اشتراک: ۳۰ روز"}</span></div>
              <div><BadgeCheck size={15}/><span>پشتیبانی ۲۴/۷</span></div>
            </div>
            {!activePlan && <button className="outline-wide" onClick={() => {setTab("bot");setPage("subscriptions")}}>بررسی پلن‌ها و انتخاب اشتراک <ChevronLeft size={17}/></button>}
            <button className="user-panel-entry" onClick={() => {setTab("bot");setPage("user-panel")}}><UserRound size={17}/> ورود به پنل کاربری <ArrowLeft size={16}/></button>
          </div>
        </section>
        <section className="section bot-capabilities-section">
          <div className="section-title"><div><span className="eyebrow">PLATFORM TOOLS</span><h2>امکانات پلتفرم</h2></div><Sparkles size={19}/></div>
          <p className="bot-capabilities-lead">تحلیل، معامله و مدیریت سرمایه؛ همه در یک پلتفرم هوشمند.</p>
          <div className="bot-capabilities-grid">
            <article className="bot-capability-card"><span><Sparkles size={19}/></span><div><b>تحلیل هوشمند بازار</b><small>بررسی ساختار و شرایط بازار با ابزارهای هوش مصنوعی</small></div></article>
            <article className="bot-capability-card"><span><Bot size={19}/></span><div><b>موتور معاملاتی هوشمند</b><small>معاملات خودکار بدون نیاز به دخالت کاربر</small></div></article>
            <article className="bot-capability-card"><span><Wallet size={19}/></span><div><b>مدیریت هوشمند پرتفوی</b><small>معامله خودکار روی چندین ارز و تخصیص هوشمند سرمایه</small></div></article>
            <article className="bot-capability-card"><span><DollarSign size={19}/></span><div><b>مدیریت سرمایه حرفه‌ای</b><small>محاسبه و کنترل ریسک معاملات بر اساس سرمایه</small></div></article>
          </div>
          
        </section></>}
        {page === "subscriptions" && <div className="subscriptions-page"><div className="subhead subscriptions-subhead"><button className="back-btn" onClick={() => {setTab("bot");setPage("main");}}><ArrowLeft size={18}/></button></div><div className="page-intro"><h1>پلن اشتراک</h1><p>تجربه معاملاتی متناسب با سطح و هدف خودت را انتخاب کن.</p></div><div className="plan-list">{plans.map(p => <button key={p.id} className={"plan-card " + p.tone} onClick={() => openPlan(p)}><div className="plan-index"><img src={p.id === "starter" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-starter.PNG" : p.id === "pro" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-pro.PNG" : "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-elite.PNG"} alt={`${p.name} icon`} /></div><div className="plan-info"><div className="plan-heading"><b>{p.name}</b><small className="plan-tagline">{p.id === "starter" ? "شروع هوشمند" : p.id === "pro" ? "معامله‌گری حرفه‌ای" : "قدرت تحلیل پیشرفته"}</small></div><div className="plan-daily"><span>تارگت روزانه</span><strong>≈ {p.daily}</strong></div><div className="plan-winrate"><span>وین‌ریت</span><strong>≈ {p.winRate}</strong></div><div className="plan-return">{p.monthly}</div></div><div className="plan-price-wrap"><div className="plan-price"><strong>{money(p.price)}</strong><small>USD</small><ChevronLeft size={17}/></div></div></button>)}</div></div>}
      </>}
      {tab === "bot" && page === "checkout" && <div className="subscription-checkout-page">
        <div className="subhead checkout-subhead"><button className="back-btn" onClick={() => setPage("subscriptions")}><ArrowLeft size={18}/></button><b>تأیید و پرداخت</b></div>
        <div className={`checkout-product-summary ${selected.tone}`}>
          <div className="checkout-product-art"><span className="checkout-art-glow"/><img src={selected.id === "starter" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-starter.PNG" : selected.id === "pro" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-pro.PNG" : "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-elite.PNG"} alt={`ربات اشتراک ${selected.name}`}/></div>
          <div className="checkout-product-identity"><span className="eyebrow checkout-product-eyebrow">MOAMELE SUBSCRIPTION</span><h1>{selected.name}</h1><p className="checkout-product-title">اشتراک {selected.name === "STARTER" ? "استارتر" : selected.name === "PRO" ? "پرو" : "الیت"} – دستیار معاملاتی هوشمند</p><div className="checkout-product-duration"><CalendarDays size={15}/> ۳۰ روز اشتراک</div></div>
          <div className="checkout-amount-row"><span>مبلغ قابل پرداخت</span><strong>{money(selected.price)}</strong></div>
        </div>
        <div className="checkout-methods">
          <button type="button" className="outline-wide checkout-wallet-action" onClick={payInitialPlanFromWallet} disabled={checkoutBusy !== null}>{checkoutBusy === "wallet" ? "در حال پرداخت..." : "پرداخت با کیف پول من"} <ArrowLeft size={17}/></button>
          <button type="button" className="primary-btn deposit-next-btn checkout-gateway-action" onClick={createInitialPaymentOrder} disabled={checkoutBusy !== null}>{checkoutBusy === "usdt" ? "در حال انتقال..." : "پرداخت با تتر (BEP20)"} <ArrowLeft size={17}/></button>
        </div>
      </div>}
        {tab === "bot" && page === "payment" && <div className="subscription-payment-page">
          <div className="subhead checkout-subhead"><b>{paymentOrder?.purpose === "license_fee" ? "پرداخت هزینه لایسنس" : "پرداخت با تتر"}</b><button className="back-btn" onClick={() => setPage("checkout")}><ArrowLeft size={18}/></button></div>
          <div className="payment-order-summary">
            <img className="payment-plan-image" src={selected.id === "starter" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-starter.PNG" : selected.id === "pro" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-pro.PNG" : "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-elite.PNG"} alt={`تصویر پلن ${selected.name}`} />
            <strong>{money(paymentOrder ? Number(paymentOrder.amount_usdt) : selected.price)} <small>USDT</small></strong>
            <div className="payment-summary-copy"><span className="eyebrow">MOAMELE PAYMENT</span><h2>{paymentOrder?.purpose === "license_fee" ? "صدور لایسنس" : selected.name}</h2><p>{paymentOrder?.purpose === "license_fee" ? "هزینه صدور کد لایسنس" : "اشتراک ۳۰ روزه دستیار معاملاتی هوشمند"}</p></div>
          </div>
          <section className="payment-step-card">
            <div className="payment-step-heading"><span>۱</span><div><b>واریز تتر به آدرس ولت مجموعه</b><small>فقط شبکه BNB Smart Chain (BEP20)</small></div></div>
            <p className="payment-instruction">دقیقاً مبلغ <b>{paymentOrder ? paymentOrder.amount_usdt : selected.price} USDT</b> را از طریق شبکه BEP20 به آدرس زیر ارسال کنید.</p>
            <div className="payment-address-box"><code>{paymentOrder?.receiving_address || PAYMENT_RECEIVING_ADDRESS}</code><button type="button" aria-label="کپی آدرس کیف پول" onClick={async () => {try {await navigator.clipboard.writeText(paymentOrder?.receiving_address || PAYMENT_RECEIVING_ADDRESS);toast("آدرس کیف پول کپی شد.");} catch {toast("کپی خودکار در این مرورگر در دسترس نیست.");}}}><Copy size={18}/></button></div>
            <small className="payment-safety-note"><ShieldCheck size={15}/> پیش از ارسال، شبکه و آدرس مقصد را در کیف پول خود بررسی کنید.</small>
          </section>
          <section className="payment-step-card">
            <div className="payment-step-heading"><span>۲</span><div><b>ثبت شناسه تراکنش</b><small>پس از ارسال تتر، TXID را وارد کنید.</small></div></div>
            <label className="payment-txid-label" htmlFor="payment-txid">لینک پرداخت یا شناسه تراکنش</label>
            <input id="payment-txid" className="payment-txid-input" dir="ltr" value={paymentTxid} onChange={event => setPaymentTxid(event.target.value)} placeholder="0x..."/>
            <p className="payment-verification-hint">شناسه تراکنش در شبکه BNB Smart Chain بررسی می‌شود. ثبت TXID به‌تنهایی به معنی تأیید پرداخت نیست.</p>
            <button type="button" className="primary-btn payment-verify-btn" onClick={verifyInitialPayment} disabled={!paymentTxid.trim() || paymentBusy}>{paymentBusy ? "در حال بررسی..." : "ثبت و بررسی تراکنش"} <ArrowLeft size={17}/></button>
          </section>
        </div>}
        {page === "license-invoice" && <div className="subscription-checkout-page">
          <div className="subhead checkout-subhead"><button className="back-btn" onClick={() => setPage("onboarding-status")}><ArrowLeft size={18}/></button><b>فاکتور صدور لایسنس</b></div>
          <div className="checkout-amount-row"><span>مبلغ قابل پرداخت</span><strong>$40.00</strong></div>
          <section className="payment-step-card">
            <div className="payment-step-heading"><span><CreditCard size={19}/></span><div><b>انتخاب روش پرداخت</b><small>برای پرداخت هزینه صدور لایسنس، یکی از روش‌های زیر را انتخاب کنید.</small></div></div>
            <div className="checkout-methods">
              <button type="button" className="checkout-method wallet" onClick={payLicenseFromWallet}>
                <span className="checkout-method-icon"><Wallet size={22}/></span>
                <span className="checkout-method-copy"><b>پرداخت با کیف پول من</b><small>پرداخت مستقیم از موجودی کیف پول MOAMELE</small></span>
                <ArrowLeft size={18} className="checkout-method-arrow"/>
              </button>
              <button type="button" className="checkout-method gateway" disabled={paymentBusy} onClick={() => createOnboardingPaymentOrder("license_fee")}>
                <span className="checkout-method-icon"><CreditCard size={22}/></span>
                <span className="checkout-method-copy"><b>{paymentBusy ? "در حال ایجاد فاکتور..." : "پرداخت با تتر (USDT)"}</b><small>از طریق شبکه BNB Smart Chain (BEP20)</small></span>
                {paymentBusy ? <span className="button-loading-spinner"/> : <ArrowLeft size={18} className="checkout-method-arrow"/>}
              </button>
            </div>
            <p className="payment-verification-hint">هزینه صدور لایسنس فقط برای اولین خرید اشتراک دریافت می‌شود و پس از صدور لایسنس، برای خریدها یا تمدیدهای بعدی نیازی به پرداخت مجدد آن نخواهد بود.</p>
          </section>
        </div>}
        {page === "onboarding-status" && <div className="subscription-checkout-page">
          <div className="subhead checkout-subhead"><button className="back-btn" onClick={() => setPage("main")}><ArrowLeft size={18}/></button><b>ادامه ثبت‌نام</b></div>
          <section className="payment-step-card">
            <div className="payment-step-heading"><span>✓</span><div><b>پرداخت اولیه تأیید شد</b><small>برای فعال‌سازی اشتراک، مراحل بعدی را تکمیل کنید.</small></div></div>
            <p className="payment-instruction">مرحله بعد: <b>{({
              customer_profile: "ثبت اطلاعات کاربری",
              license_fee_payment: "پرداخت هزینه صدور لایسنس (۴۰ دلار)",
              license_code_issuance: "صدور کد لایسنس",
              exchange_selection: "انتخاب صرافی",
              api_token_fee_payment: "پرداخت هزینه API Token (۷۰ دلار)",
              api_token_code_issuance: "صدور کد API Token",
              trading_capital_payment: "واریز سرمایه اولیه (۱۰۰ تا ۱۰۰۰ دلار)",
              awaiting_final_activation_review: "بررسی نهایی و فعال‌سازی اشتراک"
            } as Record<string,string>)[onboardingStatus?.next_step] || "ادامه مراحل ثبت‌نام"}</b></p>
            {onboardingStatus?.next_step === "license_fee_payment" && <p className="payment-verification-hint">صدور لایسنس برای افرادی که برای نخستین‌بار اشتراک MOAMELE را تهیه می‌کنند الزامی است. این هزینه فقط یک‌بار، در اولین ثبت‌نام دریافت می‌شود و برای تمدید یا خرید اشتراک‌های بعدی نیازی به پرداخت مجدد آن نیست.</p>}
            {issuedLicenseCode && <p className="payment-instruction">کد لایسنس شما: <b dir="ltr">{issuedLicenseCode}</b></p>}
            {onboardingStatus?.next_step === "license_fee_payment" && <button type="button" className="primary-btn payment-verify-btn" disabled={paymentBusy} onClick={openLicenseInvoice}>{paymentBusy ? <><span className="button-spinner" aria-hidden="true"/> در حال آماده‌سازی فاکتور...</> : <>پرداخت هزینه لایسنس · ۴۰ دلار <ArrowLeft size={17}/></>}</button>}
            {onboardingStatus?.next_step === "customer_profile" ? <>
              <div className="transaction-form">
                <label className="payment-txid-label">نام</label>
                <input className="payment-txid-input" value={profileForm.first_name} onChange={e=>setProfileForm(v=>({...v,first_name:e.target.value}))} placeholder="نام"/>
                <label className="payment-txid-label">نام خانوادگی</label>
                <input className="payment-txid-input" value={profileForm.last_name} onChange={e=>setProfileForm(v=>({...v,last_name:e.target.value}))} placeholder="نام خانوادگی"/>
                <label className="payment-txid-label">ایمیل</label>
                <input className="payment-txid-input" type="email" dir="ltr" value={profileForm.email} onChange={e=>setProfileForm(v=>({...v,email:e.target.value}))} placeholder="name@example.com"/>
                <label className="payment-txid-label">شماره تماس</label>
                <div className="phone-input-group" dir="ltr"><span className="phone-country-code" aria-label="کد کشور ایران">+98</span><input className="payment-txid-input phone-number-input" type="tel" inputMode="numeric" dir="ltr" value={profileForm.phone} onChange={e=>setProfileForm(v=>({...v,phone:e.target.value.replace(/\D/g, "").replace(/^0+/, "")}))} placeholder="9123456789"/></div>
                <button type="button" className="primary-btn payment-verify-btn" disabled={paymentBusy || !profileForm.first_name.trim() || !profileForm.last_name.trim() || !profileForm.email.trim() || !profileForm.phone.trim()} onClick={saveOnboardingProfile}>{paymentBusy ? <><span className="button-spinner" aria-hidden="true"/> در حال ثبت...</> : <>ثبت اطلاعات و ادامه <ArrowLeft size={17}/></>}</button>
              </div>
            </> : null}
          </section>
        </div>}
        {page === "user-panel" && <><div className="subhead user-panel-subhead"><button className="back-btn" onClick={() => setPage("main")}><ArrowLeft size={18}/></button><b>پنل کاربری</b></div>
          <div className="simulation-disclosure" role="note"><Info size={17}/><div><b>عملکرد شبیه‌سازی‌شده</b><p>درصدها و مبالغ سود و زیان این پنل بر اساس محاسبات شبیه‌سازی‌شده هستند و نتیجه معاملات واقعی بازار نیستند.</p></div></div>
          <section className="user-panel-plan-strip">
            <div className="user-panel-plan"><span>پلن:</span><strong>{activePlan ? activePlan.name : "—"}</strong></div>
            <div className={"user-panel-status" + (activePlan ? " is-active" : "")}><span>وضعیت:</span><strong>{activePlan ? "فعال" : "غیر فعال"}{activePlan && <i/>}</strong></div>
          </section>
          <section className="wallet-card wallet-overview robot-wallet-card">
            <div className="wallet-top"><span><Wallet size={16}/> کیف پول ربات معامله‌گر</span></div>
            <div className="wallet-balance-row"><span className="balance-label">موجودی</span><div className="robot-wallet-balance-stack"><strong className="wallet-total robot-wallet-split"><span className="robot-principal">{money(robotInitialCapital)}</span><span className="robot-plus">+</span><span className={"robot-profit "+(robotTotalProfit>=0?"positive":"negative")}>({robotTotalProfit<0?"−":"+"}{money(Math.abs(robotTotalProfit))})</span></strong><div className="robot-wallet-total-line"><span>موجودی نهایی</span><b>{money(robotInitialCapital+robotTotalProfit)}</b></div></div></div>
            <div className="wallet-actions">
              <button onClick={() => {setAmount("100");setRobotWalletError("");setModal("robot-deposit");}}><Plus size={17}/> شارژ کیف پول</button>
              <button onClick={() => {setAmount("100");setRobotWalletError("");setModal("robot-withdraw");}}><ArrowUpLeft size={17}/> انتقال موجودی</button>
            </div>
            
          </section>
          <section className="user-performance-card">
            <div className="user-performance-heading"><div><span className="eyebrow">TRADING PERFORMANCE</span><h2>مجموع سود و زیان</h2><p>عملکرد در طول دوره اشتراک</p></div><div className="user-performance-total"><strong className={robotTotalProfit >= 0 ? "positive" : "negative"}>{money(robotTotalProfit)}</strong><small>(Total) کل</small></div></div>
            <div className="user-performance-return-line"><span>بازده سرمایه</span><strong className={robotPerformance.totalPercent>=0?"positive":"negative"}>{robotPerformance.totalPercent>0?"+":""}{robotPerformance.totalPercent.toFixed(2)}٪</strong></div>
          </section>
          <section className="user-performance-card robot-daily-performance">
            <div className="robot-daily-topline"><div><span className="eyebrow">DAILY RESULTS</span><h2>عملکرد معاملاتی</h2><p>جزئیات تغییرات روزانه در دوره اشتراک</p></div></div>
            <div className="robot-performance-days">{Array.from({length:30},(_,index)=>{const result=robotPerformance.days[index];return <div key={index} className={"robot-performance-day"+(result?(result.percent>=0?" is-win":" is-loss"):" is-pending")}><small>روز {index+1}</small><b>{result?(result.percent>0?"+":"")+result.percent.toFixed(1)+"٪":"—"}</b></div>;})}</div>
          </section>
        </>}
 
      {tab === "bot" && page === "robot-deposit-payment" && <><div className="subhead transaction-step-subhead"><button className="back-btn" onClick={() => {setPage("user-panel");setModal("robot-deposit");}}><ArrowLeft size={18}/></button></div><div className="page-intro"><span className="eyebrow">ROBOT WALLET · PAYMENT</span><h1>پرداخت شارژ ربات</h1><p>فاکتور پرداخت سرمایه اولیه</p></div><div className="deposit-payment-card"><strong className="deposit-payment-amount">{Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} <small>USDT</small></strong><div className="deposit-network-pill">BNB Smart Chain · BEP20</div><div className="deposit-address-copy"><span>آدرس کیف پول مقصد</span><div className="deposit-address-control"><input readOnly value="" placeholder="پس از اتصال درگاه نمایش داده می‌شود" aria-label="آدرس کیف پول مقصد"/><button type="button" disabled title="آدرس پس از اتصال درگاه در دسترس نخواهد بود" aria-label="کپی آدرس کیف پول"><Copy size={17}/></button></div></div><div className="deposit-qr-placeholder"><QrCode size={76}/></div><div className="deposit-payment-status status-pending">در انتظار پرداخت</div><p className="transaction-hint"><ShieldCheck size={15}/> تا زمان تأیید تراکنش روی شبکه، موجودی کیف پول تغییر نمی‌کند.</p></div><button className="outline-wide" onClick={() => {setPage("user-panel");setModal("robot-deposit");}}>بازگشت به پنل کاربری</button></>}
      {tab === "account" && page === "withdraw-details" && <><div className="subhead transaction-step-subhead"><button className="back-btn" onClick={() => setPage("main")}><ArrowLeft size={18}/></button></div><div className="page-intro"><span className="eyebrow">WITHDRAWAL · REVIEW</span><h1>درخواست برداشت</h1><p>آدرس مقصد را وارد کن تا درخواست برداشت برای بررسی بخش مالی ارسال شود.</p></div><div className="deposit-review-card withdraw-review-card"><div className="deposit-review-amount"><span>مبلغ درخواستی</span><strong>{money(Number(amount))}</strong></div><div className="deposit-review-row"><span>ارز برداشت</span><b>USDT</b></div><div className="deposit-review-row"><span>شبکه انتقال</span><b>BNB Smart Chain (BEP20)</b></div></div><div className="withdraw-address-field"><label className="field-label" htmlFor="withdrawal-address">آدرس کیف پول مقصد (USDT)</label><textarea id="withdrawal-address" className="field" rows={3} value={withdrawalAddress} onChange={e => setWithdrawalAddress(e.target.value.trim())} placeholder="" dir="ltr"/><span className="withdraw-field-hint">فقط آدرس شبکه BNB Smart Chain (BEP20) وارد کن.</span></div><div className="notice-box withdraw-review-notice"><ShieldCheck size={18}/><span>درخواست پس از ثبت برای بررسی و تأیید بخش مالی ارسال می‌شود.</span></div><button className="primary-btn withdraw-submit-btn" disabled={!/^0x[a-fA-F0-9]{40}$/.test(withdrawalAddress) || loadingAction==="withdraw-submit"} onClick={() => {if (withdrawalInsufficient) {toast("موجودی کیف پول کافی نیست.");return;} runWithButtonLoading("withdraw-submit",()=>{setWalletBalance(current => Math.max(0,current-Number(amount)));setWithdrawalRequests(current => [{id:"WD-"+Date.now(),amount:Number(amount),address:withdrawalAddress,status:"pending",createdAt:new Date().toLocaleString("fa-IR")},...current]);setPage("main");setWithdrawalAddress("");setTransactionFilter("all");toast("درخواست برداشت برای بررسی و تأیید بخش مالی ارسال گردید.");});}}>{loadingAction==="withdraw-submit" ? <><span className="button-loading-spinner"/> در حال ثبت درخواست...</> : <>ثبت درخواست برداشت <ArrowLeft size={17}/></>}</button></>}
      {tab === "account" && page === "deposit-confirm" && <><div className="subhead transaction-step-subhead"><button className="back-btn" onClick={() => setPage("main")}><ArrowLeft size={18}/></button></div><div className="page-intro"><span className="eyebrow">DEPOSIT · STEP 1 OF 2</span><h1>بررسی شارژ کیف پول</h1><p>اطلاعات درخواستت رو قبل از ایجاد فاکتور بررسی کن.</p></div><div className="deposit-review-card"><div className="deposit-review-amount"><span>مبلغ شارژ</span><strong>{money(Number(amount))}</strong></div><div className="deposit-review-row"><span>ارز پرداخت</span><b>USDT</b></div><div className="deposit-review-row"><span>شبکه انتقال</span><b>BNB Smart Chain (BEP20)</b></div><div className="deposit-review-row"><span>مبلغ قابل پرداخت</span><b>{Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} USDT</b></div></div><button className="primary-btn deposit-next-btn" disabled={loadingAction==="deposit-invoice"} onClick={() => runWithButtonLoading("deposit-invoice",()=>setPage("deposit-payment"))}>{loadingAction==="deposit-invoice" ? <><span className="button-loading-spinner"/> در حال ایجاد فاکتور...</> : <>ایجاد فاکتور پرداخت <ArrowLeft size={17}/></>}</button></>}
      {tab === "account" && page === "deposit-payment" && <><div className="subhead transaction-step-subhead"><button className="back-btn" onClick={() => setPage("deposit-confirm")}><ArrowLeft size={18}/></button></div><div className="page-intro"><span className="eyebrow">DEPOSIT · STEP 2 OF 2</span><h1>پرداخت USDT</h1><p>برای تکمیل شارژ، مبلغ نمایش‌داده‌شده را به آدرس فاکتور ارسال کن.</p></div><div className="deposit-payment-card"><strong className="deposit-payment-amount">{Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} <small>USDT</small></strong><div className="deposit-network-pill">BNB Smart Chain · BEP20</div>
        <div className="deposit-address-copy"><span>آدرس کیف پول مقصد</span><div className="deposit-address-control"><input readOnly value="" placeholder="پس از اتصال درگاه نمایش داده می‌شود" aria-label="آدرس کیف پول مقصد"/><button type="button" disabled title="آدرس پس از اتصال درگاه در دسترس خواهد بود" aria-label="کپی آدرس کیف پول"><Copy size={17}/></button></div></div>
        <div className="deposit-qr-placeholder"><QrCode size={76}/></div><div className="deposit-payment-status status-pending">در انتظار پرداخت</div><p className="transaction-hint"><ShieldCheck size={15}/> تا زمان تأیید تراکنش روی شبکه، موجودی کیف پول تغییر نمی‌کند.</p></div><button className="outline-wide" onClick={() => setPage("main")}>بازگشت به پنل کاربری</button></>}
      {tab === "account" && <>{page === "main" && <><section className="account-heading"><div><span className="eyebrow">MY ACCOUNT</span><h1>حساب کاربری</h1></div><div className="profile-avatar"><UserRound size={25}/></div></section><section className="wallet-card wallet-overview"><div className="wallet-top"><span><Wallet size={16}/> کیف پول من</span><span className="wallet-secure"><ShieldCheck size={13}/></span></div><div className="wallet-balance-row"><span className="balance-label">موجودی</span><strong className="wallet-total">{money(walletBalance)}</strong></div><div className="wallet-actions"><button onClick={() => setModal("deposit")}><Plus size={17}/> شارژ کیف پول</button><button onClick={() => {setWithdrawalSubmitError(false);setModal("withdraw");}}><ArrowUpLeft size={17}/> برداشت</button></div></section><section className="section transaction-history-section"><div className="section-title"><div><span className="eyebrow">ACTIVITY</span><h2>تاریخچه تراکنش‌ها</h2></div><History size={18}/></div><div className="history-filter" role="group" aria-label="فیلتر تراکنش‌ها"><button className={transactionFilter==="all"?"active":""} onClick={()=>setTransactionFilter("all")}>همه</button><button className={transactionFilter==="deposit"?"active":""} onClick={()=>setTransactionFilter("deposit")}>شارژ</button><button className={transactionFilter==="withdraw"?"active":""} onClick={()=>setTransactionFilter("withdraw")}>برداشت</button><button className={transactionFilter==="purchase"?"active":""} onClick={() => setTransactionFilter("purchase")}>خرید</button></div>{(transactionFilter==="all" || transactionFilter==="purchase") && purchaseHistory.length > 0 && <div className="withdraw-history-list">{purchaseHistory.map(purchase => <div className="withdraw-history-card purchase-history-card" key={purchase.id}><div className="withdraw-history-main"><div><b>{purchase.description}</b><span>{purchase.createdAt}</span></div><strong className="purchase-amount">−{money(purchase.amount)}</strong></div><div className="withdraw-history-bottom"><span className="withdraw-history-status status-approved">کسر از کیف پول</span><span className="purchase-currency">USDT</span></div></div>)}</div>}{transactionFilter !== "deposit" && transactionFilter !== "purchase" && withdrawalRequests.length > 0 ? <div className="withdraw-history-list">{withdrawalRequests.map(request => <div className="withdraw-history-card" key={request.id}><div className="withdraw-history-main"><div><b>درخواست برداشت</b><span>{request.createdAt}</span></div><strong>{money(request.amount)}</strong></div><div className="withdraw-history-bottom"><span className={`withdraw-history-status status-${request.status}`}>{request.status==="pending"?"در انتظار بررسی":request.status==="cancelled"?"لغو شده":request.status==="approved"?"تأیید شده":"رد شده"}</span><div className="withdraw-history-actions"><button className="withdraw-details-btn" onClick={() => {setSelectedWithdrawalId(request.id);setShowWithdrawalDetails(true);}}>مشاهده جزئیات <ArrowLeft size={14}/></button>{request.status==="pending" && <button className="withdraw-cancel-btn" onClick={() => setConfirmCancelId(request.id)}>لغو درخواست</button>}</div></div></div>)}</div> : <div className="info-card history-empty-card"><span className="history-empty-icon"><History size={21}/></span><b>{transactionFilter==="all"?"هنوز تراکنشی ثبت نشده":transactionFilter==="deposit"?"تراکنش شارژی وجود ندارد":transactionFilter==="withdraw"?"تراکنش برداشتی وجود ندارد":"تراکنش خریدی وجود ندارد"}</b><p>پس از انجام تراکنش، جزئیات مبلغ، تاریخ و وضعیت آن در این قسمت نمایش داده می‌شود.</p></div>}{showWithdrawalDetails && selectedWithdrawal && <div className="withdraw-details-backdrop" onClick={() => setShowWithdrawalDetails(false)}><div className="withdraw-details-modal" onClick={e => e.stopPropagation()}><div className="withdraw-details-head"><b>جزئیات درخواست برداشت</b><button onClick={() => setShowWithdrawalDetails(false)}><X size={18}/></button></div><div className="withdraw-detail-row"><span>مبلغ</span><b>{money(selectedWithdrawal.amount)}</b></div><div className="withdraw-detail-row"><span>ارز</span><b>USDT</b></div><div className="withdraw-detail-row"><span>شبکه</span><b>BNB Smart Chain (BEP20)</b></div><div className="withdraw-detail-row"><span>آدرس مقصد</span><b className="withdraw-detail-address">{selectedWithdrawal.address}</b></div><div className="withdraw-detail-row"><span>وضعیت</span><b className={`withdraw-history-status status-${selectedWithdrawal.status}`}>{selectedWithdrawal.status==="pending"?"در انتظار بررسی":selectedWithdrawal.status==="cancelled"?"لغو شده":selectedWithdrawal.status==="approved"?"تأیید شده":"رد شده"}</b></div><div className="withdraw-detail-row"><span>تاریخ ثبت</span><b>{selectedWithdrawal.createdAt}</b></div></div></div>}{confirmCancelId && <div className="withdraw-details-backdrop" onClick={() => setConfirmCancelId(null)}><div className="withdraw-confirm-modal" onClick={e => e.stopPropagation()}><b>آیا از لغو درخواست برداشت مطمئن هستید؟</b><div className="withdraw-confirm-actions"><button className="withdraw-confirm-no" onClick={() => setConfirmCancelId(null)}>خیر</button><button className="withdraw-confirm-yes" onClick={() => {const requestToCancel=withdrawalRequests.find(request => request.id === confirmCancelId && request.status === "pending");if(requestToCancel){setWalletBalance(current => current+requestToCancel.amount);setWithdrawalRequests(current => current.map(request => request.id === confirmCancelId && request.status === "pending" ? {...request,status:"cancelled"} : request));}setConfirmCancelId(null);toast("درخواست برداشت لغو شد.");}}>بله</button></div></div></div>}</section><section className="section referral-section"><div className="section-title"><div><span className="eyebrow">REFERRAL PROGRAM</span><h2>دعوت از دوستان</h2></div><Gift size={19}/></div><div className="referral-card"><div className="referral-card-heading"><span className="referral-gift-icon"><Gift size={20}/></span><div><b>دوستانت رو به معامله دعوت کن.</b><p>با دعوت از دوستانت، ۲۰٪ از سود حاصل از فعالیت اون‌ها به‌عنوان پاداش بهت تعلق می‌گیره.</p></div></div><div className="referral-link-panel"><span>لینک دعوت اختصاصی</span><div className="referral-link-placeholder"><Link2 size={15}/><b>پس از فعال‌سازی سیستم دعوت نمایش داده می‌شود</b></div><button className="copy-btn" disabled title="سیستم دعوت هنوز فعال نشده"><Copy size={15}/> لینک هنوز فعال نیست</button></div><div className="referral-stats"><div><span>دعوت‌های موفق</span><b>—</b></div><div><span>پاداش دریافت‌شده</span><b>{money(referralReceived)}</b></div><div><span>پاداش در انتظار</span><b>{money(referralPending)}</b></div></div><button className="referral-transfer-btn" disabled={referralPending < 10 || loadingAction==="referral-transfer"} onClick={() => {const transferAmount=referralPending;if(transferAmount<10)return;runWithButtonLoading("referral-transfer",()=>{setReferralPending(0);setReferralReceived(current=>current+transferAmount);setWalletBalance(current=>current+transferAmount);toast(money(transferAmount)+" به کیف پول منتقل شد.");});}}>{loadingAction==="referral-transfer" ? <><span className="button-loading-spinner"/> در حال انتقال...</> : <>انتقال پاداش به کیف پول <ArrowLeft size={17}/></>}</button><p className="referral-transfer-hint">حداقل مقدار قابل انتقال ۱۰ دلار می‌باشد.</p></div></section></>}
        {page === "wallet" && <><Back title="کیف پول"/><div className="page-intro"><h1>کیف پول من</h1><p>موجودی و سوابق مالی شما</p></div><div className="wallet-card"><span className="balance-label">موجودی نمایشی</span><strong>{money(walletBalance)}</strong></div><button className="primary-btn" onClick={() => setModal("deposit")}>شارژ کیف پول</button></>}
      </>}
    </main>
    <BottomNav/>
    {modal && <div className={`modal-backdrop ${modal === "notifications" ? "notifications-backdrop" : ""} ${modal === "deposit" || modal === "withdraw" || modal === "robot-deposit" ? "transaction-modal-backdrop" : ""}`} onClick={() => setModal(null)}><div className={`modal ${modal === "notifications" ? "notifications-modal" : ""} ${modal === "plan" ? "plan-detail-modal" : ""}`} onClick={e => e.stopPropagation()}><div className="modal-head"><div>{modal !== "notifications" && modal !== "deposit" && modal !== "withdraw" && modal !== "robot-deposit" && modal !== "robot-withdraw" && modal !== "plan" && <span className="eyebrow">MOAMELE</span>}<h2>{modal === "plan" ? selected.name : modal === "deposit" ? "شارژ کیف پول" : modal === "withdraw" ? "درخواست برداشت" : modal === "robot-deposit" ? "شارژ کیف پول ربات معامله‌گر" : modal === "robot-withdraw" ? "انتقال موجودی" : modal === "transfer" ? "انتقال به کیف پول" : "مرکز اعلان‌ها"}</h2>{modal === "robot-deposit" && <p className="robot-invoice-subtitle">مبلغ سرمایه اولیه را وارد و روش پرداخت را انتخاب کن.</p>}</div><button className="icon-btn" onClick={() => setModal(null)}><X/></button></div>
      {modal === "robot-deposit" && <div className="transaction-form robot-deposit-invoice">
        
        <div className="transaction-amount-label"><label className="field-label" htmlFor="robot-invoice-amount">مبلغ شارژ</label><span>USD</span></div>
        <div className="transaction-amount-wrap"><span>$</span><input id="robot-invoice-amount" className="field transaction-amount" type="number" min="100" max="1000" step="0.01" value={amount} onChange={e=>{setAmount(e.target.value);setRobotDepositError("");}} placeholder="100.00"/></div>
        <div className="amount-presets">{[100,250,500,1000].map(value=><button type="button" className={Number(amount)===value?"selected":""} onClick={()=>{setAmount(String(value));setRobotDepositError("");}} key={value}>${value}</button>)}</div>
        <div className="deposit-review-row"><span>حداقل شارژ</span><b>$100</b></div><div className="deposit-review-row"><span>حداکثر شارژ</span><b>$1,000</b></div><div className="deposit-review-row"><span>کیف پول مقصد</span><b>کیف پول ربات معامله‌گر</b></div>
        {robotDepositError && <p className="withdrawal-insufficient-error" role="alert">{robotDepositError}</p>}
        <button className="outline-wide robot-wallet-pay-btn" disabled={loadingAction==="robot-wallet-pay"} onClick={() => {const value=Number(amount);if(!Number.isFinite(value)||value<100||value>1000){setRobotDepositError("مبلغ شارژ باید بین ۱۰۰ تا ۱۰۰۰ دلار باشد.");return;}if(walletBalance<value){setRobotDepositError("موجودی کیف پول شما کافی نیست");return;}runWithButtonLoading("robot-wallet-pay",()=>{setWalletBalance(v=>v-value);setRobotWalletPrincipal(v=>v+value);setRobotInitialCapital(v=>v+value);if(!robotSubscriptionStart)setRobotSubscriptionStart(new Date().toISOString());setRobotDepositError("");setModal(null);toast("مبلغ از کیف پول من به کیف پول ربات منتقل شد.");});}}>{loadingAction==="robot-wallet-pay" ? <><span className="button-loading-spinner"/> در حال انتقال...</> : <>پرداخت با کیف پول من <ArrowLeft size={17}/></>}</button>
        <button className="primary-btn deposit-next-btn" onClick={() => {const value=Number(amount);if(!Number.isFinite(value)||value<100||value>1000){setRobotDepositError("مبلغ شارژ باید بین ۱۰۰ تا ۱۰۰۰ دلار باشد.");return;}setRobotDepositError("");setModal(null);setPage("robot-deposit-payment");}}>رفتن به درگاه پرداخت <ArrowLeft size={17}/></button>
      </div>}
      {modal === "notifications" && <div className="notification-list"><div className="notification-item"><span className="notification-icon"><Bell size={17}/></span><div><b>مرکز اعلان‌ها فعال شد</b><p>از این بخش می‌توانی اطلاعیه‌ها و پیام‌های مهم پلتفرم را مشاهده کنی.</p></div></div></div>}
       {modal === "plan" && <><div className={`plan-detail-hero ${selected.tone}`}><div className="plan-detail-identity"><div><span className="eyebrow">MOAMELE SUBSCRIPTION</span><h2>{selected.name}</h2><p>{selected.id === "starter" ? "شروع هوشمند مسیر معامله‌گری" : selected.id === "pro" ? "تعادل حرفه‌ای برای معامله‌گری" : "تجربه پیشرفته تحلیل و معامله‌گری"}</p></div><img src={selected.id === "starter" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-starter.PNG" : selected.id === "pro" ? "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-pro.PNG" : "https://raw.githubusercontent.com/ufouon/moamele/main/MOAMELE-elite.PNG"} alt={`${selected.name} mascot`} /></div><div className="plan-detail-price"><strong>{money(selected.price)}</strong><span>USD <i/> ۳۰ روز اشتراک</span></div></div><div className="plan-detail-section-title"><span>شاخص‌های پلن</span><small>PLAN OVERVIEW</small></div><div className="plan-detail-metrics"><div className="plan-detail-metric"><span>تارگت روزانه</span><b className="modal-numeric" dir="ltr">≈ {selected.daily}</b></div><div className="plan-detail-metric"><span>وین‌ریت</span><b className="modal-numeric" dir="ltr">≈ {selected.winRate}</b></div><div className="plan-detail-metric plan-detail-metric-wide"><span>بازده تقریبی</span><b className="plan-return-range" dir="rtl"><span className="return-value" dir="ltr">{selected.monthly.replace("بازده تقریبی: ","").split(" تا ")[0]}</span><span className="return-connector" dir="rtl">تا</span><span className="return-value" dir="ltr">{selected.monthly.replace("بازده تقریبی: ","").split(" تا ")[1]}</span></b></div></div><div className="risk-note"><ShieldCheck size={17}/><span>بازده تقریبی، برآورد عملکرد در طول دوره اشتراک است و سود تضمین‌شده نیست.</span></div><button className="primary-btn plan-proceed-btn" disabled={planProceedLoading} aria-busy={planProceedLoading} onClick={() => {if (planProceedLoading) return; setPlanProceedLoading(true); window.setTimeout(() => {setModal(null);setPage("checkout");setPlanProceedLoading(false);},1000);}}>{planProceedLoading ? <><span className="plan-proceed-spinner"/>در حال انتقال...</> : <>ادامه و ثبت سفارش <ArrowLeft size={17}/></>}</button></>}
      {modal === "robot-withdraw" && <div className="transaction-form">
        <div className="transaction-intro"><span className="transaction-intro-icon"><ArrowUpLeft size={19}/></span><div><b>انتقال موجودی به کیف پول من</b><p>مبلغ موردنظر برای انتقال به کیف پول حساب را وارد کن.</p></div></div>
        <div className="transaction-amount-label"><label className="field-label" htmlFor="robot-transaction-amount">مبلغ</label><span>USD</span></div>
        <div className="transaction-amount-wrap"><span>$</span><input id="robot-transaction-amount" className="field transaction-amount" type="number" min="0" step="0.01" value={amount} onChange={e => {setAmount(e.target.value);setRobotWalletError(activePlan && !robotSubscriptionEnded ? "ربات در حال معامله است؛ تا پایان دوره معاملاتی صبر کنید." : "");}} placeholder="0.00"/></div>
        <div className="amount-presets" aria-label="مبالغ پیشنهادی">{[100,250,500,1000].map(value => <button type="button" className={Number(amount)===value?"selected":""} onClick={() => {setAmount(String(value));setRobotWalletError(activePlan && !robotSubscriptionEnded ? "ربات در حال معامله است؛ تا پایان دوره معاملاتی صبر کنید." : "");}} key={value}><span>$</span>{value}</button>)}</div>
        <div className="transaction-summary"><span>موجودی قابل انتقال</span><b>{money(robotInitialCapital + robotTotalProfit)}</b></div>
        {robotWalletError && <p className="withdrawal-insufficient-error" role="alert" aria-live="polite">{robotWalletError}</p>}
        <button className="primary-btn transaction-submit" disabled={loadingAction==="robot-transfer"} onClick={() => {
          if (activePlan && !robotSubscriptionEnded) {setRobotWalletError("ربات در حال معامله است؛ تا پایان دوره معاملاتی صبر کنید.");return;}
          const value=Number(amount);
          if (!Number.isFinite(value) || value<=0) {setRobotWalletError("مبلغ واردشده معتبر نیست.");return;}
          if (value>Math.max(0,robotInitialCapital+robotTotalProfit)) {setRobotWalletError("موجودی کافی نیست.");return;}
          runWithButtonLoading("robot-transfer",()=>{setRobotInitialCapital(v=>Math.max(0,v-value));setRobotWalletPrincipal(v=>Math.max(0,v-value));setWalletBalance(v=>v+value);setModal(null);toast("مبلغ به کیف پول من منتقل شد.");});
        }}>{loadingAction==="robot-transfer" ? <><span className="button-loading-spinner"/> در حال انتقال...</> : <>ثبت درخواست انتقال <ArrowLeft size={17}/></>}</button>
      </div>}
      {(modal === "deposit" || modal === "withdraw" || modal === "transfer") && <div className="transaction-form">
        <div className="transaction-intro"><span className="transaction-intro-icon">{modal === "deposit" ? <Plus size={19}/> : <ArrowUpLeft size={19}/>}</span><div><b>{modal === "deposit" ? "افزایش موجودی کیف پول" : "انتقال وجه از کیف پول"}</b><p>{modal === "deposit" ? "مبلغ شارژ را وارد کن." : "مبلغ برداشت را وارد کن."}</p></div></div>
        <div className="transaction-amount-label"><label className="field-label" htmlFor="transaction-amount">مبلغ</label><span>USD</span></div>
        <div className="transaction-amount-wrap"><span>$</span><input id="transaction-amount" className={"field transaction-amount" + (transactionAmountError ? " invalid" : "")} type="number" min="20" max="1000" step="0.01" value={amount} onChange={e => {setAmount(e.target.value);setWithdrawalSubmitError(false);}} placeholder="20.00" aria-invalid={Boolean(transactionAmountError)} aria-describedby="transaction-amount-error"/></div><div className="amount-presets" aria-label="مبالغ پیشنهادی">{[100,250,500,1000].map(value => <button type="button" className={Number(amount)===value?"selected":""} onClick={() => {setAmount(String(value));setWithdrawalSubmitError(false);}} key={value}>${value}</button>)}</div>
        {modal === "withdraw" && withdrawalSubmitError && <p className="withdrawal-insufficient-error" role="alert" aria-live="polite">موجودی کیف پول کافی نیست.</p>}
        {transactionAmountError && <p className="transaction-validation-error" id="transaction-amount-error" role="alert">{transactionAmountError}</p>}
        <div className="transaction-summary"><span>نوع درخواست</span><b>{modal === "deposit" ? "شارژ کیف پول" : "برداشت از کیف پول"}</b><span>مبلغ</span><b>{amount && Number(amount)>0 ? money(Number(amount)) : "—"}</b></div>
        <p className="transaction-hint"><ShieldCheck size={15}/> حداقل مبلغ ۲۰ دلار و حداکثر ۱۰۰۰ دلار</p>
        <button className="primary-btn transaction-submit" disabled={!transactionAmountValid || loadingAction==="account-transaction"} onClick={() => {if (!transactionAmountValid) return; if (modal === "withdraw" && withdrawalInsufficient) {setWithdrawalSubmitError(true);return;} runWithButtonLoading("account-transaction",()=>{if (modal === "deposit") {setModal(null);setTab("account");setPage("deposit-confirm");} else {setModal(null);setTab("account");setPage("withdraw-details");}});}}>{loadingAction==="account-transaction" ? <><span className="button-loading-spinner"/> در حال ثبت...</> : <>{modal === "deposit" ? "ادامه شارژ کیف پول" : "ثبت درخواست برداشت"} <ArrowLeft size={17}/></>}</button>
      </div>}
    </div></div>}
    {notice && <div className={"toast" + (noticeIsError ? " toast-error" : "")}>{noticeIsError ? <X size={17}/> : <BadgeCheck size={17}/ >}{notice}</div>}
    <footer className="footer-note">MOAMELE © 2027 <span>نسخه اولیه · Demo</span></footer>
  </div>;
}
