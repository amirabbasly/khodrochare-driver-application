"use client";
import {useEffect,useState} from 'react';
import {currentPosition} from '@/lib/api';
import {LoadRequestMap} from '../Maps';
type Point={latitude:number;longitude:number;recordedAt:string};
export function FleetIdleMap(){
 const [point,setPoint]=useState<Point|null>(null);
 useEffect(()=>{let disposed=false,inFlight=false;
  const read=()=>{try{const value=JSON.parse(sessionStorage.getItem('khodrochare_location_v1')||'null') as Point|null;if(!disposed)setPoint(value&&Date.now()-Date.parse(value.recordedAt)<120000?value:null);}catch{if(!disposed)setPoint(null);}};
  const receive=(event:Event)=>{const value=(event as CustomEvent<Point>).detail;if(value&&!disposed)setPoint(value);else read();};
  async function locate(){if(inFlight||disposed)return;inFlight=true;try{let granted=false;try{granted=localStorage.getItem('khodrochare_location_choice_v2')==='granted';}catch{}try{granted=(await navigator.permissions.query({name:'geolocation'})).state==='granted';}catch{}if(!granted){window.dispatchEvent(new Event('khodrochare:request-location'));return;}const value=await currentPosition();if(!disposed){try{sessionStorage.setItem('khodrochare_location_v1',JSON.stringify(value));}catch{}setPoint(value);}}catch{if(!disposed){setPoint(null);window.dispatchEvent(new Event('khodrochare:request-location'));}}finally{inFlight=false;}}
  const unavailable=()=>setPoint(null);
  read();void locate();const timer=setInterval(read,5000);const visible=()=>{if(document.visibilityState==='visible')void locate();};window.addEventListener('khodrochare:location',receive);window.addEventListener('khodrochare:location-unavailable',unavailable);document.addEventListener('visibilitychange',visible);
  return()=>{disposed=true;clearInterval(timer);window.removeEventListener('khodrochare:location',receive);window.removeEventListener('khodrochare:location-unavailable',unavailable);document.removeEventListener('visibilitychange',visible);};
 },[]);
 return <div className="fleet-idle-map"><LoadRequestMap lat={point?.latitude??35.6892} lng={point?.longitude??51.389} label={point?'شما':''} showMarker={Boolean(point)}/></div>;
}
