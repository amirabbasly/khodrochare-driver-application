import type {Wallet} from '@/lib/use-wallet';
import {Icon} from './Icons';
import './fleet-account-cards.css';
const number=(value:number)=>(value===0?0:value).toLocaleString('fa-IR');
const colors=['#ed782b','#347fa0','#bd4356','#253f61'];
export function WalletBreakdown({summary,balanceToman}:{summary?:Wallet['summary'];balanceToman:number|null}){
 const rows=summary?[
  {label:'جمع واریزی‌های واقعی',amount:summary.topupsToman,out:false},
  {label:'درآمد خدمات آنلاین و کیف پول',amount:summary.earningsToman,out:false},
  {label:'کمیسیون و سایر کسورات',amount:summary.deductionsToman,out:true},
  {label:'پرداخت‌ها از کیف پول',amount:summary.spendingToman,out:true},
 ]:[];
 const total=rows.reduce((sum,row)=>sum+row.amount,0);let offset=0;
 return <section className={`wallet-overview wallet-card wallet-breakdown${balanceToman!==null&&balanceToman<0?' is-debt':''}`} aria-label="موجودی و گردش واقعی کیف پول">
  <header className="wallet-overview-header"><span><Icon name="wallet" size={21}/>کیف پول خودرو چاره</span><span className="wallet-overview-tag">حساب واقعی</span></header>
  <div className="wallet-overview-balance"><h2>موجودی واقعی</h2><strong className="wallet-balance">{balanceToman===null?'در حال دریافت…':<><bdi>{number(balanceToman)}</bdi><small>تومان</small></>}</strong><p className="wallet-card-foot">{balanceToman!==null&&balanceToman<0?'ماندهٔ بدهی پس از اعمال واریزی‌ها و درآمد واقعی':'موجودی قابل استفاده از واریزی‌ها و درآمد واقعی'}</p></div>
  {summary?<><div className="wallet-flow-layout"><figure className="wallet-flow-chart" aria-label="ترکیب ورود و خروج وجه واقعی"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="47" fill="none" stroke="#e9eff2" strokeWidth="11"/>{rows.map((row,index)=>{const percent=total?row.amount/total*100:0,start=offset;offset+=percent;return percent>0?<circle key={row.label} cx="60" cy="60" r="47" pathLength="100" fill="none" stroke={colors[index]} strokeWidth="11" strokeDasharray={`${percent} ${100-percent}`} strokeDashoffset={-start} transform="rotate(-90 60 60)"/>:null;})}</svg><figcaption><Icon name="wallet" size={27}/><span>گردش حساب</span></figcaption></figure><dl className="wallet-flow-legend">{rows.map((row,index)=><div key={row.label}><dt><i style={{background:colors[index]}}/>{row.label}</dt><dd className={row.out&&row.amount>0?'is-out':'is-in'}><bdi>{number(row.amount===0?0:row.out?-row.amount:row.amount)}</bdi><small>تومان</small></dd></div>)}</dl></div><p className="wallet-overview-note">نمودار، ترکیب ورود و خروج وجه در کل سوابق واقعی حساب را نشان می‌دهد.{total===0?' هنوز گردش مالی ثبت نشده است.':''}</p></>:balanceToman!==null?<p className="wallet-overview-note">جزئیات گردش حساب در دسترس نیست؛ موجودی از حساب واقعی دریافت شده است.</p>:<p className="wallet-overview-note" role="status">در حال دریافت اطلاعات حساب…</p>}
 </section>;
}
