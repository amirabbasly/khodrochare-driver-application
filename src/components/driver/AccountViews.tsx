"use client";
import {NotificationInbox} from '../NotificationInbox';

import {useAuthenticatedUser} from '@/lib/use-backend';
import './fleet-home.css';
import {errorMessage} from "@/lib/api";
import Link from "next/link";
import Image from "next/image";
import {useRouter} from "next/navigation";
import {DriverAffiliation} from "../DriverAffiliation";
import {ProfilePhoneChange} from "../ProfilePhoneChange";
import { IranPlate } from "../IranPlate";
import "../account-polish.css";
import "../fleet-account-cards.css";
import { useState } from "react";
import { Icon } from "@/components/Icons";
import { ServiceIllustration } from "@/components/ServiceIllustration";
import {
  Avatar,
  courses,
  IranFlag,
  PageTitle,
  providerServices,
  SectionTitle,
  vehicleSuggestions,
  type DriverSession,
  type View,
} from "@/components/driver/shared";

const faDigits = (value: string) => value.replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export function PlateDisplay({ plate, compact = false }: { plate?: string; compact?: boolean }) {
  const text = plate || "—";
  const normalized = text.replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660));
  const match = normalized.match(/^(\d{2})\s*([آ-ی])\s*(\d{3})\s*-?\s*(\d{2})$/u);
  const fa = (value: string) => value.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  return (
    <span className={`plate-badge${compact ? " plate-badge--compact" : ""}`} dir="ltr" aria-label={`پلاک خودرو ${text}`}>
      <span className="plate-badge-iran"><IranFlag className="plate-flag" /><small>I.R.<br />IRAN</small></span>
      {match ? <>
        <b className="plate-cell plate-cell--two">{fa(match[1])}</b>
        <b className="plate-cell plate-cell--letter" dir="rtl">{match[2]}<i aria-hidden="true" /></b>
        <b className="plate-cell plate-cell--three">{fa(match[3])}</b>
        <span className="plate-badge-province"><small>ایران</small><b>{fa(match[4])}</b></span>
      </> : <b className="plate-cell plate-cell--fallback">{text}</b>}
    </span>
  );
}

export function ProfileView({
  session,
  onSave,
  onBack,
  onToast,
  onNavigate,
}: {
  session: DriverSession;
  onSave: (name: string, nationalCode: string, activityCity: string, activityDistrict: string) => Promise<void>;
  onBack: () => void;
  onToast: (message: string) => void;
  onNavigate: (view: View) => void;
}) {
  const profileRouter=useRouter();
  const user=useAuthenticatedUser();
  const docs=user?.documents||[],identity=Boolean(user?.identityDocumentId)||docs.some(doc=>['NATIONAL_ID','BIRTH_CERTIFICATE'].includes(doc.verificationKind||'')),license=Boolean(user?.noDrivingLicense)||docs.some(doc=>doc.verificationKind==='DRIVING_LICENSE'),vehicle=docs.some(doc=>doc.verificationKind==='VEHICLE_OWNERSHIP');
  const complete=identity&&license;
  const name = session.name || "سفیر خودرو چاره";
  const [fullName, setFullName] = useState(name);
  const phone = session.phone || session.username || "";
  const [nationalCode,setNationalCode] = useState(session.nationalCode || "");
  const [activityCity,setActivityCity]=useState(session.activityCity||"");
  const [activityDistrict,setActivityDistrict]=useState(session.activityDistrict||"");
  const [saving,setSaving]=useState(false),[saveError,setSaveError]=useState("");

  return (
    <div className="subpage">
      <PageTitle title="پروفایل" subtitle="هویت ناوگان، امتیاز و تنظیمات حساب تو" onBack={onBack} />

      <section className="profile-vehicle-summary" aria-label="خودروی امدادی و پلاک">
        <div className="profile-vehicle-summary__image">
          <Image src="/driver-nissan-pickup.png" alt="وانت نیسان امدادی خودرو چاره" width={1728} height={1024} priority sizes="(max-width: 600px) 92vw, 620px" />
          <span className="profile-headlight-beam profile-headlight-beam--near" aria-hidden="true" />
          <span className="profile-headlight-beam profile-headlight-beam--far" aria-hidden="true" />
        </div>
        <div className="profile-vehicle-summary__details">
          <div className="profile-vehicle-summary__main"><small>خودروی امدادی</small><strong>{session.vehicleType || "خودرو ثبت نشده"}</strong></div>
          <div className="profile-vehicle-summary__plate"><small>پلاک خودرو</small><PlateDisplay plate={session.plate} /></div>
        </div>
      </section>

      <section className="profile-services-summary" aria-label="خدمات قابل ارائه">
        <h2><Icon name="briefcase" size={18} /> خدمات قابل ارائه</h2>
        <div>{(session.services || []).map(id => { const service = providerServices.find(item => item.id === id); return service ? <span key={id}><Icon name="check" size={14} />{service.name}</span> : null; })}</div>
        {!session.services?.length && <p>خدمتی برای این حساب ثبت نشده است.</p>}
      </section>

      <details className="profile-accordion">
        <summary>مدارک و احراز هویت</summary>
        <section className={`driver-profile-docs${complete?' is-complete':''}`} aria-label="وضعیت مدارک احراز هویت"><header><h2><Icon name="document" size={23}/>مدارک احراز هویت</h2><span className="document-state">{complete?'تکمیل شده':'تکمیل نشده'}</span></header><p>{user?.verificationStatus==='APPROVED'?'احراز هویت شما تأیید شده است.':user?.verificationStatus==='NEEDS_CORRECTION'?'مدارک نیازمند اصلاح است: '+(user.verificationNote||'اطلاعات خود را بررسی کنید.'):complete?'مدارک الزامی تکمیل شده؛ تأیید پشتیبانی در انتظار بررسی است.':'مدارک الزامی را تکمیل کنید تا امکان تأیید احراز هویت فراهم شود.'}</p><ul><li><strong>شناسنامه یا کارت ملی</strong><span>{identity?'ثبت شده':'ثبت نشده'}</span></li><li><strong>گواهینامه</strong><span>{user?.noDrivingLicense?'نداشتن گواهینامه اعلام شده':license?'ثبت شده':'ثبت نشده'}</span></li><li><strong>مدرک خودرو</strong><span>{vehicle?'ثبت شده':'اختیاری؛ ثبت نشده'}</span></li></ul><button className="primary-button" type="button" onClick={()=>onNavigate('documents')}>{complete?'مشاهده و ویرایش مدارک':'تکمیل مدارک احراز هویت'}<Icon name="arrow-left" size={16}/></button></section>
      </details>
      <details className="profile-accordion">
        <summary>اطلاعات حساب و تنظیمات</summary>
      <div className="profile-layout driver-profile-layout">
        <section className="panel-card driver-identity-card" aria-label="هویت و خدمات ناوگان امداد">
          <header className="driver-identity-header"><span className="driver-identity-kicker"><Icon name="shield" size={15}/>ناوگان امداد</span><span className="driver-identity-member">امدادگر خودرو چاره</span></header>
          <div className="driver-identity-person"><Avatar name={name} size="lg"/><div><h2>{name}</h2>{phone?<a href={`tel:${phone}`} dir="ltr">{phone}</a>:<span>شماره همراه ثبت نشده</span>}</div></div>
          <Link href="/levels" className="driver-identity-level"><span className="driver-level-icon"><Icon name="shield" size={23}/></span><span><strong>امدادگر پایه خودرو چاره</strong><small>آشنایی با مسیر ارتقا به امدادگر ارشد</small></span><Icon name="chevron" size={18}/></Link>
        </section>

        <section className="panel-card profile-edit">
          <div className="panel-heading">
            <span className="profile-edit-icon"><Icon name="user" size={20} /></span>
            <div><h2>اطلاعات شخصی</h2><p>اطلاعات هویتی‌ات را به‌روز نگه دار.</p></div>
          </div>
          <form
            className="profile-form"
            onSubmit={async(event) => {event.preventDefault();if(saving)return;setSaving(true);setSaveError("");try{await onSave(fullName.trim(), nationalCode.trim(), activityCity.trim(), activityDistrict.trim());}catch(error){setSaveError(errorMessage(error));}finally{setSaving(false);}}}
          >
            <label className="form-field"><span className="field-label">نام و نام خانوادگی</span><span className="field-control"><input value={fullName} onChange={(event) => setFullName(event.target.value)} required /></span></label>
            <label className="form-field"><span className="field-label">شمارهٔ تماس</span><span className="field-control field-control--ltr"><input type="tel" value={phone} readOnly dir="ltr" /></span></label>
            <label className="form-field"><span className="field-label">کد ملی</span><span className="field-control field-control--ltr"><input inputMode="numeric" value={nationalCode} onChange={e=>setNationalCode(e.target.value)} required minLength={10} maxLength={10} placeholder="۱۰ رقم" dir="ltr" /></span></label>
            <label className="form-field"><span className="field-label">شهر محل فعالیت</span><span className="field-control"><input value={activityCity} onChange={e=>setActivityCity(e.target.value)} minLength={2} maxLength={100} required/></span></label><label className="form-field"><span className="field-label">بخش / منطقه محل فعالیت</span><span className="field-control"><input value={activityDistrict} onChange={e=>setActivityDistrict(e.target.value)} maxLength={150}/></span></label><p className="account-help">شهر و بخش فقط برای نمایش اطلاعات است و روی دریافت بار تأثیری ندارد.</p>{saveError&&<p className="form-error" role="alert">{saveError}</p>}
            <button className="primary-button" type="submit" disabled={saving}>{saving?"در حال ذخیره…":"ذخیرهٔ تغییرات"} <Icon name="check" size={16} /></button>
          </form>
          <details className="profile-optional"><summary>تغییر شماره همراه</summary><ProfilePhoneChange/></details><details className="profile-optional"><summary>نشان خودروچاره و نوع فعالیت</summary><DriverAffiliation/></details>
        </section>
      </div>
      </details>

      <details className="profile-accordion">
        <summary>ناوگان و مدارک</summary>
        <section className="panel-card driver-menu-list">
        <button type="button" onClick={() => onNavigate("vehicles")}><span className="settings-icon"><Icon name="car" size={18} /></span><span><strong>خودرو و پلاک من</strong><small>مشخصات خودروی امدادی و مدارک آن</small></span><Icon name="chevron" size={17} /></button>
        <button type="button" onClick={() => onNavigate("documents")}><span className="settings-icon"><Icon name="document" size={18} /></span><span><strong>مدارک و احراز هویت</strong><small>کارت ملی، شناسنامه، گواهینامه و مدرک خودرو</small></span><Icon name="chevron" size={17} /></button>
        </section>
      </details>
      <details className="profile-accordion">
        <summary>امکانات همکاری</summary>
        <section className="panel-card driver-menu-list">
        <button type="button" onClick={() => onNavigate("training")}><span className="settings-icon"><Icon name="book" size={18} /></span><span><strong>آموزش امداد</strong><small>دوره‌های حرفه‌ای ناوگان</small></span><Icon name="chevron" size={17} /></button>
        <button type="button" onClick={() => onNavigate("maintenance")}><span className="settings-icon"><Icon name="refresh" size={18} /></span><span><strong>آخرین سرویس‌های من</strong><small>پروندهٔ نگهداری خودرو</small></span><Icon name="chevron" size={17} /></button>
        <button type="button" onClick={() => onToast("تنظیمات اعلان‌های ناوگان باز شد")}><span className="settings-icon"><Icon name="bell" size={18} /></span><span><strong>تنظیمات اعلان‌ها</strong><small>بار جدید، یادآور و پیام‌ها</small></span><Icon name="chevron" size={17} /></button>
        </section>
      </details>
      <details className="profile-accordion">
        <summary>حساب کاربری و امنیت</summary>
        <section className="panel-card driver-menu-list">
        <button type="button" onClick={() => profileRouter.push("/forgot-password")}><span className="settings-icon"><Icon name="shield" size={18} /></span><span><strong>امنیت حساب</strong><small>بازیابی و تغییر رمز عبور</small></span><Icon name="chevron" size={17} /></button>
        </section>
      </details>
    </div>
  );
}

export function VehicleView({
  session,
  onSave,
  onBack,
  onToast,
}: {
  session: DriverSession;
  onSave: (vehicleType: string, plate: string, model: string) => void;
  onBack: () => void;
  onToast: (message: string) => void;
}) {
  const [vehicleType, setVehicleType] = useState(session.vehicleType || "یدک‌کش / جرثقیل");
  const [plate, setPlate] = useState(session.plate || "۱۲ ب ۳۴۵ - ۶۷");
  const [model, setModel] = useState(session.vehicleModel || "ایویکو یدک‌کش");
  const [editing, setEditing] = useState(false);

  return (
    <div className="subpage">
      <PageTitle
        title="خودرو و پلاک من"
        subtitle="مشخصات خودروی امدادی ثبت‌شده در ناوگان"
        onBack={onBack}
        action={<button className="primary-button compact-button" type="button" onClick={() => setEditing((current) => !current)}><Icon name="edit" size={15} /> ویرایش</button>}
      />

      <section className="vehicle-card">
        <span className="vehicle-card-glow" aria-hidden="true" />
        <div className="vehicle-card-head">
          <span className="vehicle-card-icon"><Icon name="car" size={26} /></span>
          <div><small>خودروی اصلی ناوگان</small><strong>{model}</strong><span>{vehicleType}</span></div>
          <span className="vehicle-verified"><Icon name="shield" size={13} /> خودروی ثبت‌شده</span>
        </div>
        <PlateDisplay plate={plate} />
        <div className="vehicle-card-stats">
          <span><small>بیمهٔ شخص ثالث</small><strong>۱۲۰ روز</strong></span>
          <span><small>معاینهٔ فنی</small><strong>۹۰ روز</strong></span>
          <span><small>کارت سوخت</small><strong>فعال</strong></span>
        </div>
      </section>

      {editing && (
        <form
          className="panel-card vehicle-edit"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(vehicleType, plate, model);
            setEditing(false);

          }}
        >
          <SectionTitle title="ویرایش خودرو" caption="تغییرات بلافاصله در پروفایل ناوگان اعمال می‌شود." />
          <div className="vehicle-edit-grid">
            <label className="form-field">
              <span className="field-label">نوع خودرو</span>
              <span className="field-control">
                <input list="vehicle-suggestions-edit" value={vehicleType} onChange={(event) => setVehicleType(event.target.value)} placeholder="مثلاً نیسان آبی" />
                <Icon name="car" size={15} />
              </span>
              <datalist id="vehicle-suggestions-edit">
                {vehicleSuggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}
              </datalist>
            </label>
            <label className="form-field"><span className="field-label">مدل خودرو</span><span className="field-control"><input value={model} onChange={(event) => setModel(event.target.value)} placeholder="مثلاً ایویکو یدک‌کش" /></span></label>
            <IranPlate value={plate} onChange={setPlate} />
          </div>
          <button className="primary-button" type="submit">ذخیرهٔ خودرو <Icon name="check" size={16} /></button>
        </form>
      )}

      <div className="vehicle-docs-grid">
        <section className="panel-card vehicle-doc">
          <span className="vehicle-doc-icon"><Icon name="shield" size={20} /></span>
          <div><strong>بیمه‌نامهٔ ناوگان</strong><small>معتبر تا ۱۴ اسفند ۱۴۰۴</small></div>
          <button type="button" onClick={() => onToast("فایل بیمه‌نامه نمایش داده می‌شود")}><Icon name="eye" size={16} /></button>
        </section>
        <section className="panel-card vehicle-doc">
          <span className="vehicle-doc-icon vehicle-doc-icon--blue"><Icon name="document" size={20} /></span>
          <div><strong>کارت سوخت</strong><small>متصل به پلاک ناوگان</small></div>
          <button type="button" onClick={() => onToast("اطلاعات کارت سوخت نمایش داده می‌شود")}><Icon name="eye" size={16} /></button>
        </section>
        <section className="panel-card vehicle-doc">
          <span className="vehicle-doc-icon vehicle-doc-icon--green"><Icon name="calendar" size={20} /></span>
          <div><strong>معاینهٔ فنی</strong><small>اعتبار تا ۲۲ آذر ۱۴۰۴</small></div>
          <button type="button" onClick={() => onToast("گواهی معاینهٔ فنی نمایش داده می‌شود")}><Icon name="eye" size={16} /></button>
        </section>
      </div>

      <p className="history-note"><Icon name="shield" size={18} /><span>برای دریافت بارهای سنگین، بیمهٔ بدنه و معاینهٔ فنی خودرو باید معتبر باشد.</span></p>
    </div>
  );
}

export {VerificationDocuments as DocumentsView} from './VerificationDocuments';

export function TrainingView({ onBack, onToast }: { onBack: () => void; onToast: (message: string) => void }) {
  const completed = courses.filter((course) => course.progress === 100).length;
  const overall = Math.round(courses.reduce((total, course) => total + course.progress, 0) / courses.length);

  return (
    <div className="subpage">
      <PageTitle title="آموزش امداد" subtitle="دوره‌های حرفه‌ای امدادگران و سفیران خودرو چاره" onBack={onBack} />

      <section className="training-hero">
        <div className="training-hero-copy">
          <span className="training-hero-tag"><Icon name="book" size={14} /> آکادمی ناوگان</span>
          <h2>حرفه‌ای‌تر بار بگیر.</h2>
          <p>بارگیری ایمن، کمک‌های اولیه و ارتباط با مشتری؛ دوره‌ها کوتاه و کاربردی‌اند.</p>
          <div className="training-progress">
            <span><b>{faDigits(String(completed))}</b> دورهٔ تکمیل‌شده</span>
            <span><b>{overall.toLocaleString("fa-IR")}٪</b> پیشرفت کلی</span>
          </div>
        </div>
        <div className="training-hero-badge">
          <Icon name="star" size={26} />
          <span>گواهی دیجیتال</span>
          <small>پس از پایان هر دوره</small>
        </div>
      </section>

      <div className="training-grid">
        {courses.map((course) => (
          <article className="course-card" key={course.id}>
            <div className="course-head">
              <span className="course-icon"><Icon name={course.icon} size={21} /></span>
              <span className="course-level">{course.level}</span>
            </div>
            <h3>{course.title}</h3>
            <div className="course-meta"><span><Icon name="clock" size={13} /> {course.duration}</span><span><Icon name="book" size={13} /> ویدیو + آزمون</span></div>
            <div className="course-progress"><span style={{ width: `${course.progress}%` }} /></div>
            <div className="course-foot">
              <small>{course.progress === 100 ? "تکمیل شده" : course.progress === 0 ? "شروع نشده" : `${course.progress.toLocaleString("fa-IR")}٪ پیشرفت`}</small>
              <button type="button" onClick={() => onToast(course.progress === 100 ? `گواهی دورهٔ ${course.title} نمایش داده می‌شود` : `دورهٔ ${course.title} باز شد`)}>
                {course.progress === 100 ? "دیدن گواهی" : course.progress === 0 ? "شروع دوره" : "ادامه"} <Icon name="arrow-left" size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <p className="history-note"><Icon name="sparkles" size={18} /><span>تکمیل دوره‌های تخصصی، شانس دریافت بارهای ویژه و امتیاز ناوگان را افزایش می‌دهد.</span></p>
    </div>
  );
}

export function InviteView({ onBack, onToast }: { onBack: () => void; onToast: (message: string) => void }) {
  async function copyCode() {
    try {
      await navigator.clipboard.writeText("CHAREH-SAFIR");
      onToast("کد دعوت کپی شد.");
    } catch {
      onToast("کد دعوت شما: CHAREH-SAFIR");
    }
  }

  return (
    <div className="subpage">
      <PageTitle title="دعوت از همکاران" subtitle="با هم، ناوگان قوی‌تری می‌سازیم." onBack={onBack} />
      <section className="invite-hero">
        <div className="invite-text">
          <span className="invite-eyebrow"><Icon name="gift" size={15} /> هدیه‌ای برای تو و همکارت</span>
          <h2>همکارت را دعوت کن،<br /><em>چاره را شریک شو!</em></h2>
          <p>با هر دعوت موفق و تأیید مدرک همکارت، هر دو از اعتبار خرید قطعات و اولویت بار بهره‌مند می‌شوید.</p>
          <div className="invite-code">
            <span><small>کد دعوت اختصاصی تو</small><b dir="ltr">CHAREH-SAFIR</b></span>
            <button type="button" onClick={copyCode}><Icon name="tag" size={17} /> کپی کد</button>
          </div>
          <button className="invite-share" type="button" onClick={() => onToast("لینک دعوت برای اشتراک‌گذاری آماده شد.")}><Icon name="send" size={17} /> دعوت از همکاران</button>
        </div>
        <div className="invite-art">
          <span className="invite-art-circle"><Icon name="users" size={74} /></span>
          <span className="invite-spark invite-spark--one"><Icon name="sparkles" size={17} /></span>
          <span className="invite-spark invite-spark--two"><Icon name="sparkles" size={22} /></span>
          <span className="invite-confetti" />
        </div>
      </section>
      <div className="invite-steps">
        <div><b>۰۱</b><strong>کدت را بفرست</strong><small>کد دعوت را با همکارت به اشتراک بگذار.</small></div>
        <div><b>۰۲</b><strong>همکارت ثبت‌نام کند</strong><small>مدارک و خودرویش را در ناوگان ثبت کند.</small></div>
        <div><b>۰۳</b><strong>پاداش بگیرید</strong><small>اعتبار خرید قطعات برای هر دو فعال می‌شود.</small></div>
      </div>
    </div>
  );
}

export function SupportView({ onBack, onToast }: { onBack: () => void; onToast: (message: string) => void }) {
  const [message, setMessage] = useState("");

  return (
    <div className="subpage">
      <PageTitle title="پشتیبانی ناوگان" subtitle="هر سؤالی داری، تیم ناوگان با خوشحالی پاسخ می‌دهد." onBack={onBack} />
      <section className="support-hero">
        <span className="support-orbit"><Icon name="support" size={32} /></span>
        <div><span>همیشه کنار امدادگران</span><h2>چطور می‌توانیم کمکت کنیم؟</h2><p>پاسخ‌گویی ۲۴ ساعته، مخصوص ناوگان امداد و سفیران.</p></div>
        <button type="button" onClick={() => onToast("تماس با پشتیبانی ناوگان: ۰۲۱-۹۱۰۰-۱۲۰۰")}><Icon name="phone" size={17} /> تماس با ما</button>
      </section>
      <div className="support-columns">
        <section className="panel-card faq-panel">
          <SectionTitle title="سؤال‌های پرتکرار" caption="شاید پاسخ سؤالت اینجا باشد." />
          <details><summary>چطور بار آزاد بگیرم؟ <span>+</span></summary><p>آمادگی را فعال کن و در اعلام بار بارهای آزاد همکاران را ببین؛ با تأیید بار، مأموریت در «بارهای من» ثبت می‌شود.</p></details>
          <details><summary>چرا باری به من نشان داده نمی‌شود؟ <span>+</span></summary><p>اگر آمادگی غیرفعال باشد، اپلیکیشن باری نشان نمی‌دهد. محدودهٔ خدمت و ساعت شیفت را هم بررسی کن.</p></details>
          <details><summary>تسویهٔ بار چطور انجام می‌شود؟ <span>+</span></summary><p>پس از تحویل بار، مبلغ به کیف پول ناوگان اضافه می‌شود و در روزهای تسویه قابل برداشت است.</p></details>
          <details><summary>مدارک لازم برای تأیید ناوگان چیست؟ <span>+</span></summary><p>کارت ملی و شناسنامه و گواهینامه، به‌علاوه یکی از کارت ماشین، بیمه‌نامه یا گواهی معاینه فنی به نام خودتان.</p></details>
        </section>
        <section className="panel-card support-message">
          <div className="support-message-icon"><Icon name="chat" size={22} /></div>
          <h2>پیامت را برای ناوگان بفرست</h2>
          <p>کارشناسان ناوگان در کوتاه‌ترین زمان پاسخ می‌دهند.</p>
          <form onSubmit={(event) => { event.preventDefault(); if (!message.trim()) return; setMessage(""); onToast("پیامت برای پشتیبانی ناوگان ارسال شد."); }}>
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="پیامت را اینجا بنویس…" required />
            <button className="primary-button" type="submit">ارسال پیام <Icon name="arrow-left" size={16} /></button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function NotificationsView({onBack}:{onBack:()=>void;onToast:(message:string)=>void}){return <NotificationInbox onBack={onBack}/>;}
