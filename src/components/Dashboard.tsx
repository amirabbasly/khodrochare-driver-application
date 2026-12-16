"use client";
import {VerificationNotices,PendingVerificationDialog} from "./DriverVerification";
import {DiagnosticOffer} from "./DiagnosticOffer";
import {MarketStore} from './MarketStore';
import {PendingFeatureDialog} from "./PendingFeature";
import {AssistantChat} from "./AssistantChat";
import {WalletPanel} from "./WalletPanel";
import {useWallet} from "@/lib/use-wallet";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LocationTelemetry } from "@/components/LocationTelemetry";
import {CommissionDebtNotice} from './CommissionDebtNotice';
import { LocationPermissionModal } from "@/components/LocationPermissionModal";
import { useRouter } from "next/navigation";
import { api, updateSessionUser, type User, logout as backendLogout, errorMessage } from "@/lib/api";
import { useAuthenticatedUser } from "@/lib/use-backend";
import {NotificationPermission} from './NotificationPermission';
import {UnfinishedRequestNotice,useUnfinishedRequest} from './UnfinishedRequestNotice';
import { useDriverFeed } from "@/lib/use-driver-feed";
import { BrandLogo, Icon, type IconName } from "@/components/Icons";
import { HomeView } from "@/components/driver/HomeView";
import { IranShahrView } from "@/components/driver/IranShahrView";
import { JobView, LoadsView, MaintenanceView, ReadinessView } from "@/components/driver/OpsViews";
import { PartsView, TechView } from "@/components/driver/StoreViews";
import { DocumentsView, InviteView, NotificationsView, ProfileView, SupportView, TrainingView, VehicleView } from "@/components/driver/AccountViews";
import {
  Avatar,
  type DriverService,
  type DriverSession,
  type LoadOffer,
  type PartKey,
  type View,
} from "@/components/driver/shared";

const unfinishedViews = new Set<View>(["shahr", "parts", "tech", "training", "maintenance", "invite", "support", "notifications"]);
const READY_KEY = "khodrochare_readiness_v2";

const bottomItems: { label: string; view: View; icon: IconName }[] = [
  { label: "خانه", view: "home", icon: "home" },
  { label: "کیف پول", view: "wallet", icon: "wallet" },
  { label: "پروفایل", view: "profile", icon: "user" },
];

const drawerGroups: { label: string; items: { label: string; view: View; icon: IconName }[] }[] = [
  {
    label: "دسترسی سریع",
    items: [
      { label: "خانه", view: "home", icon: "home" },
      { label: "کیف پول", view: "wallet", icon: "wallet" },
      { label: "اعلام بار", view: "shahr", icon: "chat" },
      { label: "پروفایل من", view: "profile", icon: "user" },
    ],
  },
  {
    label: "کار و بار",
    items: [
      { label: "بارهای من", view: "loads", icon: "briefcase" },
      { label: "آمادگی و شیفت", view: "readiness", icon: "power" },
      { label: "آخرین سرویس‌های من", view: "maintenance", icon: "refresh" },
    ],
  },
  {
    label: "خدمات ناوگان",
    items: [
      { label: "خرید لوازم یدکی", view: "parts", icon: "market" },
      { label: "خدمات فنی و بیمه", view: "tech", icon: "shield" },
      { label: "آموزش امداد", view: "training", icon: "book" },
    ],
  },
  {
    label: "حساب من",
    items: [
      { label: "خودرو و پلاک من", view: "vehicles", icon: "car" },
      { label: "مدارک و احراز هویت", view: "documents", icon: "document" },
      { label: "دعوت از همکاران", view: "invite", icon: "gift" },
      { label: "پشتیبانی ناوگان", view: "support", icon: "support" },
      { label: "اعلان‌ها", view: "notifications", icon: "bell" },
    ],
  },
];


function CustomerSheet({ load, onClose, onToast }: { load: LoadOffer; onClose: () => void; onToast: (message: string) => void }) {
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="customer-sheet-title" onClick={onClose}>
      <div className="modal-box driver-sheet" onClick={(event) => event.stopPropagation()}>
        <button className="driver-sheet-close" type="button" onClick={onClose} aria-label="بستن پروفایل"><Icon name="close" size={17} /></button>
        <Avatar name={load.customer} tone={load.tone} size="lg" />
        <h3 id="customer-sheet-title">{load.customer}</h3>
        <p className="driver-sheet-role"><Icon name="shield" size={13} /> {load.role} · عضو ناوگان خودرو چاره</p>
        <div className="driver-sheet-stats">
          <span><b>★ {load.rating.toLocaleString("fa-IR")}</b><small>امتیاز</small></span>
          <span><b>{load.status === "done" ? "۴۲" : "۳۱"}</b><small>بار انجام‌شده</small></span>
          <span><b>۱۴۰۲</b><small>شروع همکاری</small></span>
        </div>
        <div className="driver-sheet-route">
          <span><Icon name="route" size={15} /> {load.from} به {load.to}</span>
          <span><Icon name="car" size={15} /> {load.car}</span>
          <span dir="ltr"><Icon name="tag" size={15} /> {load.plate}</span>
        </div>
        <div className="driver-sheet-actions">
          <button className="primary-button" type="button" onClick={() => onToast(`تماس با ${load.customer} در حال برقراری است.`)}><Icon name="phone" size={15} /> تماس</button>
          <button className="load-reject" type="button" onClick={onClose}>بستن</button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const unfinished=useUnfinishedRequest();
  const [view, setView] = useState<View>("home");
  
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingFeatureOpen, setPendingFeatureOpen] = useState(false);
  const [verificationOpen,setVerificationOpen]=useState(false);
  const [toast, setToast] = useState("");
  const user = useAuthenticatedUser();
  const serviceIds = { REPAIR: "repair", TOWING: "transport", MOBILE_CARWASH: "carwash", PERIODIC_SERVICE: "maintenance", INSPECTION: "inspection" };
  const session: DriverSession = { activityCity:user?.activityCity,activityDistrict:user?.activityDistrict, name: user?.fullName || "سفیر خودرو چاره", username: user?.phone, phone: user?.phone, nationalCode: user?.nationalId, plate: user?.vehiclePlate, vehicleType: user?.vehicleType, services: user?.services.map(code => serviceIds[code]), documentName: user?.identityDocumentId ? "مدرک هویتی ثبت‌شده" : undefined };
  const [ready, setReady] = useState(false);
  const [selectedLoadId, setSelectedLoadId] = useState<string | null>(null);
  const [rejectedIds, setRejectedIds] = useState<string[]>([]);
  const feed = useDriverFeed(ready || user?.verificationStatus!=="APPROVED", notify);
  const linkedRequestLoaded=useRef(false);
  useEffect(()=>{if(!feed.feedLoaded||linkedRequestLoaded.current)return;linkedRequestLoaded.current=true;const id=new URLSearchParams(window.location.search).get('request');if(id)void feed.reloadRequest(id).catch(error=>notify(errorMessage(error)));},[feed.feedLoaded,feed.reloadRequest]);
  const wallet = useWallet();
  const balance = wallet.data?.balanceToman || 0;
  const loads = feed.loads.filter(load => load.status !== "pending" || !rejectedIds.includes(load.id));
  const activeLoad = loads.find(load => load.id === selectedLoadId) || feed.active;
  const [partFilter, setPartFilter] = useState<PartKey | "all">("all");
  const [techServiceId, setTechServiceId] = useState<string>("insurance");
  const [customerSheet, setCustomerSheet] = useState<LoadOffer | null>(null);
  const unfinishedServiceForView = view === "tech"
    ? ({ carwash: "MOBILE_CARWASH", maintenance: "PERIODIC_SERVICE", inspection: "INSPECTION" } as Record<string, string>)[techServiceId]
    : undefined;
  const showUnfinishedRequest = unfinished.open && unfinished.request?.service !== unfinishedServiceForView;

  useEffect(() => {
    if (unfinished.open && unfinished.request?.service === unfinishedServiceForView) unfinished.setOpen(false);
  }, [unfinished.open, unfinished.request?.service, unfinishedServiceForView]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { setReady(localStorage.getItem(READY_KEY) === "1");const query=new URLSearchParams(window.location.search);if(query.get("view")==="documents")setView("documents");else if(query.get("request")){setSelectedLoadId(query.get("request"));setView("job");}else if(query.get("view")==="loads")setView("loads"); } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(()=>{
    const required=()=>setVerificationOpen(true);
    window.addEventListener('khodrochare:verification-required',required);
    return()=>window.removeEventListener('khodrochare:verification-required',required);
  },[]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3400);
  }

  function showPendingFeature() { setDrawerOpen(false); if(user?.verificationStatus!=="APPROVED"){setVerificationOpen(true);return;} setPendingFeatureOpen(true); }

  function navigate(next: View) {
    if (!["home","loads","profile","documents","vehicles","support","readiness","job","diagnostic","wallet"].includes(next)&&user?.verificationStatus!=="APPROVED"){setDrawerOpen(false);setVerificationOpen(true);return;}
    if (unfinishedViews.has(next)) { showPendingFeature(); return; }

    setView(next);
    setDrawerOpen(false);
    setToast("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openPart(part: PartKey | "all") {
    setPartFilter(part);
    navigate("parts");
  }

  function openService(service: DriverService) {
    if(service.id==="diagnostic"){navigate("diagnostic");return;}
    if (service.id === "training") {
      navigate("training");
      return;
    }
    setTechServiceId(service.id);
    navigate("tech");
  }

  function toggleReady() {
    const next = !ready;
    setReady(next);
    try {
      localStorage.setItem(READY_KEY, next ? "1" : "0");
    } catch {
      /* Ignore storage restrictions. */
    }
    notify(next ? "آمادگی فعال شد؛ بارهای جدید به تو پیشنهاد می‌شود." : "آمادگی غیرفعال شد؛ دیگر باری نمایش داده نمی‌شود.");
  }

  async function acceptLoad(load: LoadOffer) {
    if(unfinished.request){unfinished.setOpen(true);return;}
    if(user?.verificationStatus!=="APPROVED"){setVerificationOpen(true);return;}
    if(balance<0){notify("تا زمان تسویه بدهی کیف پول، اجازه گرفتن بار جدید ندارید.");return;}
    if (await feed.accept(load)) { setSelectedLoadId(load.id); navigate("job"); notify("درخواست با موفقیت پذیرفته شد."); }
  }
  function rejectLoad(load: LoadOffer) {
    if (feed.pendingAction) return;
    setRejectedIds(ids => [...ids, load.id]);
    notify("این درخواست از فهرست شما کنار گذاشته شد.");
  }
  async function completeLoad(load: LoadOffer) {
    await feed.status(load, "COMPLETED");
    window.dispatchEvent(new Event('khodrochare:request-finalized'));
    setSelectedLoadId(null); navigate("loads"); notify("پایان مأموریت در سرور ثبت شد.");
  }
  function takePost() { notify("ثبت بار از اعلام بار هنوز در سرور فعال نشده است."); }
  async function saveProfile(fullName: string, nationalId: string, activityCity: string, activityDistrict: string) { const updated = await api<User>('/me', { method: 'PATCH', body: { fullName, nationalId, activityCity, activityDistrict } }); updateSessionUser(updated); window.dispatchEvent(new CustomEvent('khodrochare:user', { detail: updated })); notify('اطلاعات شما ذخیره شد.'); }
  function saveVehicle() { showPendingFeature(); }
  async function logout() {
    try { await backendLogout(); } catch (error) { notify(errorMessage(error)); }
    finally { router.replace("/"); }
  }

  const userName = session.name || "سفیر خودرو چاره";
  const pendingLoads = loads.filter((load) => load.status === "pending");
  const activeCount = loads.filter((load) => load.status === "active").length;

  let content: ReactNode;
  switch (view) {
    case "home":
      content = (
        <HomeView feedError={feed.feedError} feedLoaded={feed.feedLoaded}
          verificationPending={user?.verificationStatus!=="APPROVED"}
          pendingAction={feed.pendingAction}
          balance={balance}
          ready={ready}
          pendingLoads={pendingLoads}
          activeCount={activeCount}
          onNavigate={navigate}
          onAcceptLoad={acceptLoad}
          onRejectLoad={rejectLoad}
          onOpenPart={openPart}
          onOpenService={openService}
          onPendingFeature={showPendingFeature}
        />
      );
      break;
    case "diagnostic": content=<DiagnosticOffer onBack={()=>navigate("home")}/>;break;
    case "market": content=<MarketStore onBack={()=>navigate("home")}/>;break;
    case "wallet": content = <WalletPanel onBack={() => navigate("home")} />; break;
    case "shahr": content = <IranShahrView userName={userName} onBack={() => navigate("home")} onToast={notify} onTakeLoad={takePost} />; break;
    case "profile":
      content = <ProfileView session={session} onSave={saveProfile} onBack={() => navigate("home")} onToast={showPendingFeature} onNavigate={navigate} />;
      break;
    case "loads":
      content = (
        <LoadsView
          pendingAction={feed.pendingAction}
          loads={loads}
          onBack={() => navigate("home")}
          onToast={showPendingFeature}
          onAccept={acceptLoad}
          onReject={rejectLoad}
          onOpenJob={(load) => { setSelectedLoadId(load.id); navigate("job"); }}
          onProfile={(load) => setCustomerSheet(load)}
        />
      );
      break;
    case "readiness": content = <ReadinessView ready={ready} onToggle={toggleReady} onBack={() => navigate("home")} onToast={showPendingFeature} />; break;
    case "job":
      content = activeLoad
        ? <JobView gatewayMode={wallet.data?.mode} key={activeLoad.id} load={activeLoad} tracking={feed.tracking} onPartsQuote={async () => { await feed.reloadRequest(activeLoad.id); }} onArrive={async load => { await feed.status(load, "ARRIVED"); }} onBack={() => navigate("loads")} onToast={notify} onComplete={completeLoad} onOpenChat={() => navigate("shahr")} />
        : <LoadsView pendingAction={feed.pendingAction} loads={loads} onBack={() => navigate("home")} onToast={showPendingFeature} onAccept={acceptLoad} onReject={rejectLoad} onOpenJob={(load) => { setSelectedLoadId(load.id); navigate("job"); }} onProfile={(load) => setCustomerSheet(load)} />;
      break;
    case "parts":
      content = <PartsView key={partFilter} initialPart={partFilter} onBack={() => navigate("home")} onToast={notify} />;
      break;
    case "tech":
      content = <TechView initialId={techServiceId} onServiceChange={setTechServiceId} onBack={() => navigate("home")} onToast={notify} />;
      break;
    case "vehicles": content = <VehicleView session={session} onSave={saveVehicle} onBack={() => navigate("profile")} onToast={showPendingFeature} />; break;
    case "documents": content = <DocumentsView onBack={() => navigate("profile")} onToast={notify} />; break;
    case "training": content = <TrainingView onBack={() => navigate("home")} onToast={notify} />; break;
    case "maintenance": content = <MaintenanceView onBack={() => navigate("home")} onToast={notify} />; break;
    case "invite": content = <InviteView onBack={() => navigate("home")} onToast={notify} />; break;
    case "support": content = <SupportView onBack={() => navigate("home")} onToast={notify} />; break;
    case "notifications": content = <NotificationsView onBack={() => navigate("home")} onToast={notify} />; break;
    default:
      content = (
        <HomeView feedError={feed.feedError} feedLoaded={feed.feedLoaded}
          verificationPending={user?.verificationStatus!=="APPROVED"}
          pendingAction={feed.pendingAction}
          balance={balance}
          ready={ready}
          pendingLoads={pendingLoads}
          activeCount={activeCount}
          onNavigate={navigate}
          onAcceptLoad={acceptLoad}
          onRejectLoad={rejectLoad}
          onOpenPart={openPart}
          onOpenService={openService}
          onPendingFeature={showPendingFeature}
        />
      );
  }

  return (
    <div className={`app-frame${view === "home" ? " app-frame--home" : ""}`} dir="rtl">
      {user && <><NotificationPermission driver available={!!wallet.data&&!wallet.error&&ready&&user.verificationStatus==='APPROVED'&&balance>=0&&!feed.active} jobState={feed.feedLoaded&&!feed.feedError?feed.loads.some(load=>load.status==='pending'):null}/><UnfinishedRequestNotice request={unfinished.request} open={showUnfinishedRequest} onClose={()=>unfinished.setOpen(false)} onContinue={request=>{setSelectedLoadId(request.id);navigate('job');}}/>{user.verificationStatus==='APPROVED'&&user.verificationNoticeSeenAt!==null&&user.registrationNoticeSeenAt!==null&&!verificationOpen&&<CommissionDebtNotice balance={wallet.data?.balanceToman??null} name={userName} onPay={()=>navigate("wallet")}/>}<LocationPermissionModal required={view==='home'&&!verificationOpen&&user.registrationNoticeSeenAt!==null&&(user.verificationStatus!=='APPROVED'||user.verificationNoticeSeenAt!==null)&&balance>=0}/><LocationTelemetry /></>}
      <header className={`app-header${view === "home" ? " app-header--home" : ""}`}>
        <div className="app-header-inner">
          <div className="header-menu-wrap">
            <button className={`menu-button${drawerOpen ? " menu-button--active" : ""}`} type="button" onClick={() => setDrawerOpen(true)} aria-label="باز کردن منو"><span /><span /><span /></button>
            <span className="menu-word">منو</span>
          </div>
          {view === "home" ? (
            <button className="home-wallet-pill" type="button" onClick={() => navigate("wallet")} aria-label={`اعتبار کیف پول: ${balance.toLocaleString("fa-IR")} تومان`}>
              <span>اعتبار کیف پول:</span><strong>{balance.toLocaleString("fa-IR")}</strong><small>تومان</small>
            </button>
          ) : (
            <button className="header-brand-button" type="button" onClick={() => navigate("home")} aria-label="بازگشت به خانه"><BrandLogo compact /></button>
          )}
          <div className="header-meta">
            <button className="notification-button" type="button" onClick={() => navigate("notifications")} aria-label="اعلان‌ها"><Icon name="bell" size={20} /><i /></button>
          </div>
        </div>
      </header>

      <main className={`app-main${view === "home" ? " app-main--home" : ""}`} key={view}>{content}</main>

      <nav className="bottom-nav" aria-label="ناوبری اصلی">
        {bottomItems.map((item) => (
          <button
            className={`bottom-nav-item${view === item.view ? " is-active" : ""}${item.view === "shahr" ? " bottom-nav-item--shahr" : ""}`}
            key={item.view}
            type="button"
            onClick={() => navigate(item.view)}
            aria-current={view === item.view ? "page" : undefined}
          >
            <span className="bottom-nav-icon"><Icon name={item.icon} size={21} /></span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <button className={`availability-fab${ready ? " is-on" : ""}`} type="button" role="switch" aria-checked={ready} onClick={toggleReady} aria-label={ready ? "خاموش کردن دریافت بار" : "روشن کردن دریافت بار"}>
        <Icon name="location" size={23} />
        <span>{ready ? "روشن" : "خاموش"}</span>
      </button>

      <div className={`drawer-backdrop${drawerOpen ? " is-visible" : ""}`} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      <aside className={`app-drawer${drawerOpen ? " is-open" : ""}`} aria-label="منوی اصلی" aria-hidden={!drawerOpen}>
        <div className="drawer-header">
          <div className="drawer-user">
            <Avatar name={userName} tone={4} size="lg" />
            <div>
              <strong>{userName}</strong>
              <span>سفیر ناوگان امداد خودرو چاره</span>
              <small><Icon name="wallet" size={13} /> موجودی کیف پول <b>{balance.toLocaleString("fa-IR")} تومان</b></small>
            </div>
          </div>
          <button type="button" className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label="بستن منو"><Icon name="close" size={18} /></button>
          <div className="drawer-header-glow" />
        </div>
        <div className="drawer-content">
          {drawerGroups.map((group) => (
            <div className="drawer-group" key={group.label}>
              <span className="drawer-section-label">{group.label}</span>
              <nav className="drawer-nav">
                {group.items.map((item) => (
                  <button type="button" key={`${group.label}-${item.view}`} onClick={() => navigate(item.view)} className={view === item.view ? "is-current" : ""}>
                    <span className="drawer-nav-icon"><Icon name={item.icon} size={18} /></span>
                    <span>{item.label}</span>
                    <Icon name="chevron" size={15} className="drawer-arrow" />
                  </button>
                ))}
              </nav>
            </div>
          ))}
          <button className="drawer-logout" type="button" onClick={logout}><span><Icon name="logout" size={18} /></span>خروج از حساب</button>
          <div className="drawer-footer"><BrandLogo compact /><span>ناوگان امداد · نسخه ۲.۰.۰</span></div>
        </div>
      </aside>

      <AssistantChat open={chatOpen} setOpen={setChatOpen} title="چاره‌یار ناوگان" subtitle="راهنمای هوشمند امدادگران" />
      <VerificationNotices user={user} onCompleteVerification={()=>navigate("documents")}/>
      {verificationOpen&&<PendingVerificationDialog onClose={()=>setVerificationOpen(false)} onCompleteVerification={()=>navigate("documents")}/>}
      {pendingFeatureOpen && <PendingFeatureDialog onClose={() => setPendingFeatureOpen(false)} />}
      {customerSheet && <CustomerSheet load={customerSheet} onClose={() => setCustomerSheet(null)} onToast={notify} />}
      {toast && <div className="toast-message" role="status"><span><Icon name="check" size={17} /></span>{toast}<button type="button" onClick={() => setToast("")} aria-label="بستن پیام"><Icon name="close" size={15} /></button></div>}
    </div>
  );
}
