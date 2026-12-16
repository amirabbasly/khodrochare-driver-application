"use client";
import {FleetIdleMap} from './FleetIdleMap';
import './fleet-home.css';
import type {PendingLoadAction} from "@/lib/use-driver-feed";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { LoadRequestMap } from "@/components/Maps";
import { MoreDots3D, ServiceIllustration } from "@/components/ServiceIllustration";
import {
  Avatar,
  bannerSlides,
  formatToman,
  heroSlides,
  partCategories,
  moreServices,
  SectionTitle,
  type DriverService,
  type LoadOffer,
  type PartCategory,
  type PartKey,
  type View,
} from "@/components/driver/shared";

function HeroSlider({ onNavigate }: { onNavigate: (view: View) => void }) {
  const [current, setCurrent] = useState(0);
  const total = heroSlides.length;

  useEffect(() => {
    const timer = window.setInterval(() => setCurrent((index) => (index + 1) % total), 6500);
    return () => window.clearInterval(timer);
  }, [total]);

  return (
    <section className="hero-slider" aria-roledescription="carousel" aria-label="پیشنهادهای ویژهٔ ناوگان امداد">
      {heroSlides.map((slide, index) => (
        <article key={slide.id} className={`hero-slide${index === current ? " is-active" : ""}`} aria-hidden={index !== current}>
          <Image src={slide.image} alt="" fill sizes="(max-width: 760px) 100vw, 1320px" priority={index === 0} className="hero-slide-image" />
          <div className="hero-slide-veil" />
          <div className="hero-slide-copy">
            <span className="hero-slide-tag">{slide.tag}</span>
            <h2>{slide.title}</h2>
            <p>{slide.description}</p>
            <button className="hero-slide-cta" type="button" tabIndex={index === current ? 0 : -1} onClick={() => onNavigate(slide.target)}>
              {slide.action} <Icon name="arrow-left" size={16} />
            </button>
          </div>
        </article>
      ))}
      <div className="hero-slider-bullets">
        {heroSlides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={`slider-bullet${index === current ? " is-active" : ""}`}
            aria-label={`اسلاید ${index + 1} از ${total}`}
            aria-current={index === current}
            onClick={() => setCurrent(index)}
          />
        ))}
      </div>
    </section>
  );
}

function BannerStrip({ onNavigate }: { onNavigate: (view: View) => void }) {
  return (
    <section className="banner-strip-section" aria-label="پیشنهادهای ناوگان امداد">
      <SectionTitle title="چاره‌های بیشتر برای ناوگان" caption="برای دیدن همهٔ پیشنهادها، افقی اسکرول کن." />
      <div className="banner-strip">
        {bannerSlides.map((slide) => (
          <article key={slide.id} className="banner-strip-card">
            <Image src={slide.image} alt="" fill sizes="(max-width: 640px) 80vw, 380px" className="banner-strip-image" />
            <div className="banner-strip-veil" />
            <div className="banner-strip-copy">
              <span className="banner-strip-tag">{slide.tag}</span>
              <h3>{slide.title}</h3>
              <p>{slide.description}</p>
              <button className="banner-slide-link" type="button" onClick={() => onNavigate(slide.target)}>
                بیشتر ببین <Icon name="arrow-left" size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ServiceCard({ service, onClick, delay }: { service: DriverService; onClick: () => void; delay?: number }) {
  return (
    <button className={`service-card service-card--${service.id}`} type="button" onClick={onClick}>
      <ServiceIllustration type={service.id} size="md" delay={delay} />
      <span className="service-name">{service.name}</span>
      <span className="service-note">{service.note}</span>
    </button>
  );
}

function PartCategoryCard({ category, onClick, delay }: { category: PartCategory; onClick: () => void; delay?: number }) {
  return (
    <button className={`part-cat-card part-cat-card--${category.accent}`} type="button" onClick={onClick}>
      <span className="part-cat-glow" aria-hidden="true" />
      <span className="part-cat-art"><ServiceIllustration type={category.id} size="lg" delay={delay} /></span>
      <strong>{category.name}</strong>
      <small>{category.note}</small>
      <span className="part-cat-price">از {category.priceFrom} تومان</span>
    </button>
  );
}

export function LoadOfferCard({
  load,
  onAccept,
  onReject,
  onProfile,
  acceptLabel = "تأیید بار",
  compact = false,
  pendingAction,
}: {
  load: LoadOffer;
  onAccept: () => void;
  onReject?: () => void;
  onProfile?: () => void;
  acceptLabel?: string;
  compact?: boolean;
  pendingAction?: PendingLoadAction|null;
}) {
  const [driverPoint, setDriverPoint] = useState<{ latitude: number; longitude: number; recordedAt: string } | null>(null);
  useEffect(() => {
    if (compact || load.status !== "pending") return;
    const readPoint = () => {
      try {
        const point = JSON.parse(sessionStorage.getItem("khodrochare_location_v1") || "null");
        setDriverPoint(point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && Date.now() - Date.parse(point.recordedAt) < 120000 ? point : null);
      } catch { setDriverPoint(null); }
    };
    readPoint();
    const timer = window.setInterval(readPoint, 5000);
    return () => window.clearInterval(timer);
  }, [compact, load.status]);
  const distanceKm = driverPoint ? (() => {
    const rad = (value: number) => value * Math.PI / 180;
    const dLat = rad(load.lat - driverPoint.latitude), dLng = rad(load.lng - driverPoint.longitude);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(driverPoint.latitude)) * Math.cos(rad(load.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  })() : null;
  return (
    <article className={`load-offer${compact ? " load-offer--compact" : ""}`}>
      <div className="load-offer-head">
        <div className="load-person">
          <Avatar name={load.customer} tone={load.tone} />
          <div>
            <strong>{load.customer}</strong>
            <small><Icon name="shield" size={12} /> {load.role} · <b>★ {load.rating.toLocaleString("fa-IR")}</b></small>
          </div>
        </div>
        <span className="load-free-badge"><i /> بار آزاد</span>
      </div>

      <div className="load-route">
        <div className="route-stop">
          <span className="route-dot route-dot--from" />
          <small>مبدأ</small>
          <strong>{load.from}</strong>
        </div>
        <span className="route-line" aria-hidden="true"><i /></span>
        <div className="route-stop route-stop--to">
          <span className="route-dot route-dot--to" />
          <small>مقصد</small>
          <strong>{load.to}</strong>
        </div>
        <span className="route-distance"><Icon name="route" size={13} /> {load.distanceKm.toLocaleString("fa-IR")} کیلومتر</span>
      </div>

      <div className="load-facts" aria-label="اطلاعات درخواست">
        <span><Icon name="car" size={14} /><small>خودرو</small><strong>{load.car}</strong></span>
        <span className="load-plate"><Icon name="tag" size={13} /><small>پلاک</small><bdi>{load.plate}</bdi></span>
        <span><Icon name="clock" size={14} /><small>زمان درخواست</small><strong>{load.when}</strong></span>
        <span className="load-price"><small>هزینه اعلام‌شده</small><strong>{load.priceKnown === false ? "تعیین نشده" : formatToman(load.price)}</strong></span>
      </div>
      {!compact && <p className="load-note">{load.note}</p>}
      {!compact && load.status === "pending" && <div className="load-offer-map">
        <LoadRequestMap lat={load.lat} lng={load.lng} label={load.customer} driverPoint={driverPoint} />
        <span className="load-offer-map-tag"><Icon name="pin" size={12} /> موقعیت امدادخواه</span>
        <span className="load-map-distance"><Icon name="route" size={12} /> {distanceKm === null ? "فاصله با فعال‌شدن موقعیت شما نمایش داده می‌شود" : `فاصلهٔ مستقیم شما تا امدادخواه: ${distanceKm.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} کیلومتر`}</span>
      </div>}

      <div className="load-offer-actions">
        <button className="load-accept" type="button" disabled={Boolean(pendingAction)} aria-busy={pendingAction?.id===load.id} onClick={onAccept}><Icon name="check" size={16} /> {pendingAction?.id===load.id?(pendingAction.phase==='location'?'دریافت موقعیت…':'در حال پذیرش…'):acceptLabel}</button>
        {onReject && <button className="load-reject" type="button" disabled={Boolean(pendingAction)} onClick={onReject}><Icon name="close" size={15} /> رد کردن</button>}
        {onProfile && <button className="load-profile" type="button" onClick={onProfile}><Icon name="user" size={15} /> پروفایل</button>}
      </div>
    </article>
  );
}

const ROTATE_SECONDS = 15;

function LoadHero({
  ready,
  feedError,feedLoaded=true,
  preview = false,
  loads,
  activeCount,
  pendingAction,
  onNavigate,
  onAccept,
  onReject,
}: {
  ready: boolean;
  feedError?:string|null;feedLoaded?:boolean;
  preview?:boolean;
  loads: LoadOffer[];
  activeCount: number;
  pendingAction?: PendingLoadAction|null;
  onNavigate: (view: View) => void;
  onAccept: (load: LoadOffer) => void;
  onReject: (load: LoadOffer) => void;
}) {
  const total = loads.length;
  const [tick, setTick] = useState(0);
  const [driverPoint, setDriverPoint] = useState<{ latitude: number; longitude: number; recordedAt: string } | null>(null);

  useEffect(() => {
    const readPoint = () => {
      try {
        const point = JSON.parse(sessionStorage.getItem("khodrochare_location_v1") || "null");
        setDriverPoint(point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && Date.now() - Date.parse(point.recordedAt) < 120000 ? point : null);
      } catch { setDriverPoint(null); }
    };
    const onLocation = (event: Event) => {
      const point = (event as CustomEvent<{ latitude: number; longitude: number; recordedAt: string }>).detail;
      if (point) setDriverPoint(point);
      else readPoint();
    };
    readPoint();
    const timer = window.setInterval(readPoint, 3000);
    window.addEventListener("khodrochare:location", onLocation);
    window.addEventListener("khodrochare:location-unavailable", readPoint);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("khodrochare:location", onLocation);
      window.removeEventListener("khodrochare:location-unavailable", readPoint);
    };
  }, []);

  useEffect(() => {
    if (!(ready||preview) || total === 0 || pendingAction) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [ready,preview, total, pendingAction]);

  const index = total > 0 ? Math.floor(tick / ROTATE_SECONDS) % total : 0;
  const seconds = ROTATE_SECONDS - (tick % ROTATE_SECONDS);
  const current = loads.find(load=>load.id===pendingAction?.id) || (total > 0 ? loads[index] : null);
  const progress = Math.round((seconds / ROTATE_SECONDS) * 100);
  const isCarry = current ? current.weight.startsWith("حمل") : false;
  const distanceKm = current && driverPoint ? (() => {
    const rad = (value: number) => value * Math.PI / 180;
    const dLat = rad(current.lat - driverPoint.latitude), dLng = rad(current.lng - driverPoint.longitude);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(driverPoint.latitude)) * Math.cos(rad(current.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  })() : null;

  return (
    <section className={`load-hero${(ready||preview) ? " is-ready" : ""}`} aria-label="آخرین بار آزاد و درخواست امداد">
      <div className="lh-panel-head lh-panel-head--load">
        <span className="lh-panel-index">۱</span>
        <strong>آخرین بار</strong>
        <small className="lh-panel-hint">درخواست امدادخواه روی نقشه</small>
        <span className="lh-live"><i /> {preview?"مشاهده بارها؛ در انتظار احراز":ready ? "آمادهٔ دریافت بار" : "آمادگی خاموش"}</span>
        <span className="lh-counter">
          {total > 0 ? `بار ${(index + 1).toLocaleString("fa-IR")} از ${total.toLocaleString("fa-IR")}` : "بدون بار آزاد"}
        </span>
        <span className="lh-refresh"><Icon name="refresh" size={12} /> هر ۱۵ ثانیه به‌روز می‌شود</span>
        <span className="lh-active-count"><Icon name="briefcase" size={12} /> {activeCount.toLocaleString("fa-IR")} در حال انجام</span>
        <button className="lh-link" type="button" onClick={() => onNavigate("shahr")}>
          اعلام بار <Icon name="arrow-left" size={14} />
        </button>
      </div>

      {!(ready||preview) ? (
        <div className="lh-top-empty">
          <span className="lh-empty-icon"><Icon name="power" size={22} /></span>
          <div>
            <strong>آمادگی دریافت بار خاموش است</strong>
            <p>با کلید آمادگی در بالای صفحه روشنش کن تا بارهای نزدیک محدوده‌ات اینجا نشان داده شوند.</p>
          </div>
        </div>
      ) : !feedLoaded ? (<div className="lh-top-empty" role="status">در حال بررسی بارهای محدوده…</div>) : feedError ? (<div className="lh-top-empty" role="alert">{feedError}</div>) : !current ? (
        <div className="lh-top-empty lh-top-empty--calm">
          <span className="lh-empty-icon"><Icon name="check" size={22} /></span>
          <div>
            <strong>بار آزادی در محدودهٔ تو نیست</strong>
            <p>آمادگی‌ات فعال است؛ به‌محض ثبت بار جدید اینجا نمایش داده می‌شود.</p>
          </div>
        </div>
      ) : (
        <article className="load-request">
          <header className="load-request-summary">
            <div className="load-request-person">
              <Avatar name={current.customer} tone={current.tone} />
              <strong className="load-request-name">{current.customer}</strong>
            </div>

            <span className="load-request-price">
              <small>مبلغ بار</small>
              <b>{formatToman(current.price)}</b>
            </span>
          </header>

          {isCarry && (
            <div className="load-request-route">
              <span className="load-route-point">
                <i className="route-dot route-dot--from" />
                <span><small>مبدأ</small><b>{current.from}</b></span>
              </span>
              <span className="load-route-gap"><Icon name="arrow-left" size={14} /></span>
              <span className="load-route-point">
                <i className="route-dot route-dot--to" />
                <span><small>مقصد</small><b>{current.to}</b></span>
              </span>
            </div>
          )}

          <div className="load-request-meta">
            <span><Icon name="car" size={13} /> {current.car}</span>
            <span dir="ltr"><Icon name="tag" size={12} /> {current.plate}</span>
            <span><Icon name="route" size={13} /> {current.distanceKm.toLocaleString("fa-IR")} کیلومتر</span>
            <span><Icon name="clock" size={13} /> ثبت {current.when}</span>
          </div>

          <div className="load-request-map">
            <LoadRequestMap lat={current.lat} lng={current.lng} label={current.customer} driverPoint={driverPoint} />
            <span className="load-map-badge"><Icon name="pin" size={12} /> موقعیت امدادخواه</span>
            <span className="load-map-distance"><Icon name="route" size={12} /> {distanceKm === null ? "فاصله با فعال‌شدن موقعیت شما نمایش داده می‌شود" : `فاصلهٔ مستقیم شما تا امدادخواه: ${distanceKm.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} کیلومتر`}</span>
            <span
              className="load-request-timer"
              style={{ ["--timer-progress" as string]: `${progress}%` }}
              aria-label={`${seconds} ثانیه تا بار بعدی`}
            >
              <b>{seconds.toLocaleString("fa-IR")}</b>
              <small>ثانیه</small>
            </span>
          </div>

          <footer className="load-request-actions">
            <button
              className="lh-accept"
              type="button"
              disabled={!(ready||preview) || Boolean(pendingAction)}
              onClick={() => onAccept(current)}
            >
              <Icon name="check" size={17} /> {pendingAction?.id===current.id?(pendingAction.phase==='location'?'دریافت موقعیت…':'در حال پذیرش…'):'تأیید و گرفتن بار'}
            </button>
            <button
              className="lh-cancel"
              type="button"
              disabled={!(ready||preview) || Boolean(pendingAction)}
              onClick={() => onReject(current)}
            >
              <Icon name="close" size={16} /> اعلام کنسلی
            </button>
          </footer>
        </article>
      )}
      {(!(ready||preview)||!current||Boolean(feedError)||!feedLoaded)&&<FleetIdleMap/>}
    </section>
  );
}

export function HomeView({
  balance,
  ready,
  feedError,feedLoaded=true,
  verificationPending = false,
  pendingLoads,
  activeCount,
  pendingAction,
  onNavigate,
  onAcceptLoad,
  onRejectLoad,
}: {
  balance: number;
  ready: boolean;
  feedError?:string|null;feedLoaded?:boolean;
  verificationPending?:boolean;
  pendingLoads: LoadOffer[];
  activeCount: number;
  pendingAction?: PendingLoadAction|null;
  onNavigate: (view: View) => void;
  onAcceptLoad: (load: LoadOffer) => void;
  onRejectLoad: (load: LoadOffer) => void;
  onOpenPart: (key: PartKey) => void;
  onOpenService: (service: DriverService) => void;
  onPendingFeature: () => void;
}) {
  return (
    <div className="home-content">
      <section className="wallet-strip" aria-label="موجودی کیف پول">
        <span className="wallet-strip-icon"><ServiceIllustration type="wallet" size="md" /></span>
        <div className="wallet-strip-copy">
          <small>موجودی کیف پول</small>
          <strong>{balance.toLocaleString("fa-IR")} <em>تومان</em></strong>
        </div>
        <button className="wallet-strip-cta" type="button" onClick={() => onNavigate("wallet")}>
          افزایش موجودی <Icon name="plus" size={15} />
        </button>
        <span className="wallet-strip-glow" aria-hidden="true" />
      </section>

      <LoadHero
        feedError={feedError} feedLoaded={feedLoaded}
        preview={verificationPending}
        ready={ready}
        loads={pendingLoads}
        activeCount={activeCount}
        pendingAction={pendingAction}
        onNavigate={onNavigate}
        onAccept={onAcceptLoad}
        onReject={onRejectLoad}
      />

      <button
        className="home-map-locate"
        type="button"
        aria-label="رفتن به موقعیت فعلی"
        onClick={() => window.dispatchEvent(new Event("khodrochare:request-location"))}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3m14.4 0h3"/></svg>
      </button>


    </div>
  );
}

export function FleetServicesView({onNavigate,onOpenPart,onOpenService,onPendingFeature}:{onNavigate:(view:View)=>void;onOpenPart:(key:PartKey)=>void;onOpenService:(service:DriverService)=>void;onPendingFeature:()=>void}){
 return <div className="home-content fleet-services"><h1>خدمات خودرو چاره</h1><button className="text-link" onClick={()=>onNavigate('home')}>بازگشت به خانه</button>      <section className="main-services-section">
        <SectionTitle
          title="خرید لوازم یدکی"
          caption="گیربکس، موتور و قطعات ضروری ناوگان؛ با قیمت همکار و ارسال سریع."
          action={<button className="text-link" type="button" onClick={() => onNavigate("parts")}>همهٔ قطعات <Icon name="arrow-left" size={14} /></button>}
        />
        <div className="main-services-grid parts-row">
          {partCategories.map((category, index) => (
            <PartCategoryCard
              key={category.key}
              category={category}
              delay={index * 0.35}
              onClick={() => onOpenPart(category.key)}
            />
          ))}
        </div>
      </section>

      <HeroSlider onNavigate={onNavigate} />

      <section className="services-section" id="services">
        <SectionTitle
          title="بقیه خدمات"
          caption="خدمات فنی، بیمه و ابزارهایی که یک امدادگر حرفه‌ای لازم دارد."
          action={<span className="service-count"><Icon name="sparkles" size={12} /> {moreServices.length + 1} خدمت دیگر</span>}
        />
        <div className="services-grid">
          {moreServices.map((service, index) => (
            <ServiceCard key={service.id} service={service} onClick={() => onOpenService(service)} delay={index * 0.18} />
          ))}
          <button className="service-card service-card--more" type="button" onClick={onPendingFeature}>
            <MoreDots3D delay={0.4} />
            <span className="service-name">بیشتر</span>
            <span className="service-note">به‌زودی بیشتر</span>
          </button>
        </div>
      </section>

      <BannerStrip onNavigate={onNavigate} /></div>;
}
