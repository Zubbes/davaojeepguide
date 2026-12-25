import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { ArrowDownUp, ArrowLeftRight, ArrowRight, BusFront, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Compass, LocateFixed, MapPin, Menu, Minus, Plus, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import routes from './data/routes.json';
import 'leaflet/dist/leaflet.css';

const center = [7.0731, 125.6128];
const places = [
  { name: 'Roxas Avenue', area: 'Poblacion District', point: [7.093,125.613] }, { name: 'Claveria Street', area: 'Downtown · San Pedro', point: [7.078,125.61] },
  { name: 'Bankerohan Public Market', area: 'Bankerohan', point: [7.067,125.61] }, { name: 'SM City Davao', area: 'Ecoland', point: [7.051,125.613] },
  { name: 'SM Lanang Premier', area: 'J.P. Laurel Avenue', point: [7.115,125.624] }, { name: 'Ecoland Bus Terminal', area: 'Matina', point: [7.048,125.615] },
  { name: 'People’s Park', area: 'Poblacion District', point: [7.071,125.609] }, { name: 'Davao City Hall', area: 'San Pedro Street', point: [7.064,125.608] },
  { name: 'Gaisano Mall Bajada', area: 'Bajada', point: [7.094,125.611] }, { name: 'Matina Crossing', area: 'Matina', point: [7.048,125.612] },
  { name: 'Toril Public Market', area: 'Toril', point: [6.994,125.587] }, { name: 'Mintal', area: 'Tugbok District', point: [7.054,125.49] },
  { name: 'U.P. Mindanao', area: 'Mintal', point: [7.058,125.515] }, { name: 'Calinan Public Market', area: 'Calinan', point: [7.191,125.405] },
  { name: 'Buhangin', area: 'Buhangin District', point: [7.153,125.59] }, { name: 'Panacan', area: 'Bunawan District', point: [7.224,125.652] },
  { name: 'Bunawan', area: 'Bunawan District', point: [7.31,125.63] }, { name: 'Catalunan Grande', area: 'Tugbok District', point: [7.025,125.53] },
  { name: 'El Rio Vista', area: 'Bajada', point: [7.105,125.602] },
  { name: 'Ateneo de Davao University', area: 'Roxas Avenue', point: [7.082,125.613] }, { name: 'Davao Doctors College', area: 'Bajada', point: [7.067,125.608] },
  { name: 'Matina Aplaya', area: 'Talomo District', point: [7.04,125.59] }, { name: 'Agdao', area: 'Agdao District', point: [7.095,125.625] },
  { name: 'Sasa Wharf', area: 'Sasa', point: [7.136,125.644] }, { name: 'Quimpo Boulevard', area: 'Ecoland · Matina', point: [7.058,125.611] },
  { name: 'J.P. Laurel Avenue', area: 'Bajada · Lanang', point: [7.102,125.615] }, { name: 'R. Castillo Street', area: 'Agdao · Sasa', point: [7.118,125.632] },
];
const allLandmarks = [...new Set(routes.flatMap(r => r.landmarks))];
const pinIcon = (letter, color) => L.divIcon({ className: 'pin-wrap', html: `<div class="map-pin ${color}"><span>${letter}</span></div>`, iconSize: [34,42], iconAnchor: [17,39] });
const kmBetween = (a,b) => { const rad = n => n*Math.PI/180, dlat=rad(b[0]-a[0]), dlng=rad(b[1]-a[1]); const q=Math.sin(dlat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dlng/2)**2; return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q)); };
const routeDistance = line => line.slice(1).reduce((sum,p,i)=>sum+kmBetween(line[i],p),0);
function nearestIndex(line, point) { return line.reduce((best,p,i)=>kmBetween(p,point)<kmBetween(line[best],point)?i:best,0); }
function lineBetween(route, from, to) { let a=nearestIndex(route.coordinates,from), b=nearestIndex(route.coordinates,to); if(a>b)[a,b]=[b,a]; const out=route.coordinates.slice(a,b+1); return out.length>1?out:[route.coordinates[a],route.coordinates[Math.min(a+1,route.coordinates.length-1)]]; }
function routeFor(name) { return routes.find(r=>r.name===name)||routes[0]; }
function routeChoices(place) { const named=routes.filter(r=>r.landmarks.some(l=>place.name.toLowerCase().includes(l.toLowerCase())||l.toLowerCase().includes(place.name.replace(' Public Market','').toLowerCase())));if(named.length)return named;return routes.map(r=>({route:r,distance:Math.min(...r.coordinates.map(p=>kmBetween(place.point,p)))})).sort((a,b)=>a.distance-b.distance).slice(0,2).map(x=>x.route); }
function findJourney(origin,destination) {
  if(!origin||!destination)return null;
  const starts=routeChoices(origin), ends=routeChoices(destination);
  if(!starts.length||!ends.length)return null;
  const queue=starts.map(r=>({route:r,path:[r],transfers:[]})); const seen=new Set(starts.map(r=>r.id)); let found=null;
  while(queue.length){ const current=queue.shift(); if(ends.some(r=>r.id===current.route.id)){found=current;break;} for(const next of routes){ if(seen.has(next.id))continue; const transfer=current.route.landmarks.find(l=>next.landmarks.includes(l)); if(transfer){seen.add(next.id);queue.push({route:next,path:[...current.path,next],transfers:[...current.transfers,transfer]});} } }
  if(!found){ const r=starts[0]; return {legs:[{route:r,from:origin.point,to:destination.point,line:lineBetween(r,origin.point,destination.point),distance:kmBetween(origin.point,destination.point)}],transfers:[]}; }
  const legs=found.path.map((r,i)=>{const from=i===0?origin.point:placeByLandmark(found.transfers[i-1])?.point||r.coordinates[0]; const to=i===found.path.length-1?destination.point:placeByLandmark(found.transfers[i])?.point||r.coordinates.at(-1); const line=lineBetween(r,from,to); return {route:r,from,to,line,distance:Math.max(.6,routeDistance(line))};});
  return {legs,transfers:found.transfers};
}
function placeByLandmark(label){return places.find(p=>p.name.toLowerCase().includes(label.toLowerCase())||label.toLowerCase().includes(p.name.replace(' Public Market','').toLowerCase()))||{name:label,point:routeFor('Route 1').coordinates[3]};}

function MapInteractions({ placing, onMapPick }) { useMapEvents({click:e=>{if(placing)onMapPick([e.latlng.lat,e.latlng.lng]);}}); return null; }
function MapControlEvents() { const map=useMap(); useEffect(()=>{const zoomIn=()=>map.zoomIn(),zoomOut=()=>map.zoomOut(),recenter=()=>map.setView(center,13);window.addEventListener('davao-zoom-in',zoomIn);window.addEventListener('davao-zoom-out',zoomOut);window.addEventListener('davao-recenter',recenter);return()=>{window.removeEventListener('davao-zoom-in',zoomIn);window.removeEventListener('davao-zoom-out',zoomOut);window.removeEventListener('davao-recenter',recenter);};},[map]);return null; }
function MapAutoFocus({ positions,focusKey }) { const map=useMap();useEffect(()=>{if(positions?.length>1)map.fitBounds(L.latLngBounds(positions),{padding:[85,85],maxZoom:13,animate:true});},[map,focusKey]);return null; }
function LocationSearch({ label,value,onChange,placeholder }) {
  const [open,setOpen]=useState(false); const hits=places.filter(p=>!value||p.name.toLowerCase().includes(value.toLowerCase())||p.area.toLowerCase().includes(value.toLowerCase())).slice(0,5);
  return <div className="location-search"><div className="loc-dot"/><input value={value} placeholder={placeholder} onChange={e=>{onChange(e.target.value);setOpen(true);}} onFocus={()=>setOpen(true)} onBlur={()=>setTimeout(()=>setOpen(false),130)} aria-label={label}/>{value&&<button className="input-clear" onClick={()=>onChange('')} aria-label={`Clear ${label}`}><X size={14}/></button>}{open&&<div className="suggestions">{hits.map(p=><button key={p.name} onMouseDown={()=>{onChange(p.name);setOpen(false);}}><span className="suggestion-pin"><MapPin size={15}/></span><span><b>{p.name}</b><small>{p.area}</small></span><ArrowRight size={14}/></button>)}</div>}</div>
}
function App(){
  const [tab,setTab]=useState('plan'),[activeRoute,setActiveRoute]=useState('route-1'),[routeMode,setRouteMode]=useState('single'),[query,setQuery]=useState(''),[routeCategory,setRouteCategory]=useState('All'),[originName,setOriginName]=useState(''),[destName,setDestName]=useState(''),[vehicle,setVehicle]=useState('traditional'),[peak,setPeak]=useState(false),[placing,setPlacing]=useState(null),[originPoint,setOriginPoint]=useState(null),[destPoint,setDestPoint]=useState(null),[collapsed,setCollapsed]=useState(false),[mobileOpen,setMobileOpen]=useState(false);
  const origin=useMemo(()=>places.find(p=>p.name===originName)||(originPoint?{name:'Map pin',area:'Selected on map',point:originPoint}:null),[originName,originPoint]); const destination=useMemo(()=>places.find(p=>p.name===destName)||(destPoint?{name:'Map pin',area:'Selected on map',point:destPoint}:null),[destName,destPoint]);
  const journey=useMemo(()=>findJourney(origin,destination),[origin,destination]);
  const selected=routes.find(r=>r.id===activeRoute)||routes[0]; const categoryFor=r=>['toril','mintal','matina-pangi','ecoland','route-1','route-2','catalunan-grande'].includes(r.id)?'South':['sasa','r-castillo','panacan','buhangin','bunawan'].includes(r.id)?'North':['route-4','route-5'].includes(r.id)?'West':'Downtown'; const filtered=routes.filter(r=>(routeCategory==='All'||categoryFor(r)===routeCategory)&&`${r.name} ${r.signboard} ${r.landmarks.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const mapPick=point=>{if(placing==='A'){setOriginPoint(point);setOriginName('');setPlacing('B');}else{setDestPoint(point);setDestName('');setPlacing(null);}};
  const setPlace=(which,value)=>{if(which==='A'){setOriginName(value);setOriginPoint(null);}else{setDestName(value);setDestPoint(null);}};
  const clear=()=>{setOriginName('');setDestName('');setOriginPoint(null);setDestPoint(null);setPlacing(null);};
  const swap=()=>{setOriginName(destName);setDestName(originName);setOriginPoint(destPoint);setDestPoint(originPoint);};
  const fareFor=km=>{const minimum=vehicle==='traditional'?14:17,rate=vehicle==='traditional'?2:2.4;const regular=minimum+Math.max(0,km-4)*rate;return {regular:Math.round(regular*100)/100,discount:Math.round((regular*.8)*4)/4};};
  const distance=journey?.legs.reduce((s,l)=>s+l.distance,0)||0;const fare=journey?.legs.reduce((s,l)=>s+fareFor(l.distance).regular,0)||0;const rideMinutes=distance/(vehicle==='modern'?20:17)*60; const time=Math.round((rideMinutes+(journey?.legs.length||0)*8+(journey?.transfers.length||0)*7)*(peak?1.35:1));
  const tripActive=!!journey;
  const onMarkerDrag=(which,e)=>{const p=[e.target.getLatLng().lat,e.target.getLatLng().lng];if(which==='A'){setOriginPoint(p);setOriginName('');}else{setDestPoint(p);setDestName('');}};
  return <main className="app-shell">
    <MapContainer center={center} zoom={13} zoomControl={false} className="map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><MapInteractions placing={placing} onMapPick={mapPick}/><MapControlEvents/><MapAutoFocus positions={tripActive?journey.legs.flatMap(l=>l.line):routeMode==='all'?routes.flatMap(r=>r.coordinates):selected.coordinates} focusKey={tripActive?`${originName}:${destName}:${originPoint}:${destPoint}`:`${tab}:${routeMode}:${activeRoute}`}/>
      {routeMode==='all'?routes.map(r=><Polyline key={r.id} positions={r.coordinates} pathOptions={{color:r.color,weight:activeRoute===r.id?5:3,opacity:activeRoute===r.id ? 0.95 : 0.46}} eventHandlers={{click:()=>setActiveRoute(r.id)}}/>):(!tripActive&&<Polyline positions={selected.coordinates} pathOptions={{color:selected.color,weight:5,opacity:.85}}/>)}
      {journey?.legs.map((leg,i)=><Polyline key={`${leg.route.id}-${i}`} positions={leg.line} pathOptions={{color:'#fff',weight:10,opacity:.95}}/>)}
      {journey?.legs.map((leg,i)=><Polyline key={`line-${leg.route.id}-${i}`} positions={leg.line} pathOptions={{color:leg.route.color,weight:6,opacity:1}}/>)}
      {journey?.transfers.map((t,i)=>{const p=placeByLandmark(t);return <CircleMarker key={t+i} center={p.point} radius={8} pathOptions={{color:'#fff',weight:3,fillColor:'#202927',fillOpacity:1}}/>;})}
      {(origin||originPoint)&&<Marker position={origin?.point||originPoint} icon={pinIcon('A','pin-a')} draggable eventHandlers={{dragend:e=>onMarkerDrag('A',e)}}/>}
      {(destination||destPoint)&&<Marker position={destination?.point||destPoint} icon={pinIcon('B','pin-b')} draggable eventHandlers={{dragend:e=>onMarkerDrag('B',e)}}/>}
    </MapContainer>
    <div className="map-brand"><div className="brand-icon"><BusFront size={20}/></div><div><strong>Davao Jeepney</strong><span>ROUTE GUIDE</span></div></div>
    <div className="map-controls"><button aria-label="Zoom in" onClick={()=>window.dispatchEvent(new CustomEvent('davao-zoom-in'))}><Plus size={17}/></button><button aria-label="Zoom out" onClick={()=>window.dispatchEvent(new CustomEvent('davao-zoom-out'))}><Minus size={17}/></button><span/><button aria-label="Recenter map" onClick={()=>window.dispatchEvent(new CustomEvent('davao-recenter'))}><LocateFixed size={17}/></button></div>
    {placing&&<div className="map-prompt"><LocateFixed size={16}/> Tap the map to place <b>Point {placing}</b><button onClick={()=>setPlacing(null)}><X size={15}/></button></div>}
    <aside className={`side-panel ${collapsed?'is-collapsed':''} ${mobileOpen?'mobile-open':''}`}>
      <div className="panel-top"><div className="mobile-handle" onClick={()=>setMobileOpen(!mobileOpen)}/><div className="panel-heading"><div><p className="eyebrow">YOUR CITY, YOUR WAY</p><h1>Where to,<br/><em>Davao?</em></h1></div><button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)} aria-label="Collapse panel"><ChevronLeft size={18}/></button></div>
        <div className="tabs"><button className={tab==='plan'?'active':''} onClick={()=>setTab('plan')}><ArrowLeftRight size={15}/> Plan a trip</button><button className={tab==='routes'?'active':''} onClick={()=>setTab('routes')}><Compass size={15}/> Explore routes</button></div>
      </div>
      <div className="panel-content">
        {tab==='plan'?<>
          <section className="trip-inputs"><div className="input-stack"><div className="route-rail"><i/><i/><span/></div><div className="searches"><LocationSearch label="Origin" value={originName} onChange={v=>setPlace('A',v)} placeholder="Choose starting point"/><LocationSearch label="Destination" value={destName} onChange={v=>setPlace('B',v)} placeholder="Where are you going?"/></div><button className="swap-btn" onClick={swap} title="Swap origin and destination"><ArrowDownUp size={15}/></button></div>
            <div className="map-pick-row"><button onClick={()=>setPlacing(placing==='A'?null:'A')} className={placing==='A'?'armed':''}><MapPin size={14}/> Set A on map</button><button onClick={()=>setPlacing(placing==='B'?null:'B')} className={placing==='B'?'armed':''}><MapPin size={14}/> Set B on map</button><button className="clear-btn" onClick={clear}>Clear</button></div>
          </section>
          {tripActive?<>
            <div className="result-top"><div><span className="status-tag"><span/> BEST ROUTE</span><h2>{journey.legs.length===1?'Direct ride':`${journey.legs.length} rides`} <span>· {distance.toFixed(1)} km</span></h2></div><div className="duration"><Clock3 size={14}/>{time} min</div></div>
            <div className="leg-list">{journey.legs.map((leg,i)=><div className="leg" key={leg.route.id+i}><div className="leg-mark"><span style={{background:leg.route.color}}>{i+1}</span><i style={{background:leg.route.color}}/></div><div className="leg-body"><div className="leg-head"><strong>{leg.route.name}</strong><span>{leg.distance.toFixed(1)} km</span></div><div className="signboard">{leg.route.signboard}</div><p>{i===0?origin.name:journey.transfers[i-1]} <ArrowRight size={12}/> {i===journey.legs.length-1?destination.name:journey.transfers[i]}</p>{journey.transfers[i]&&<div className="transfer-note"><ArrowDownUp size={12}/> Transfer at <b>{journey.transfers[i]}</b></div>}</div></div>)}</div>
            <div className="estimate-card"><div className="estimate-head"><div><span className="eyebrow">YOUR ESTIMATE · 2026 RATES</span><strong>Trip details</strong></div><div className="vehicle-toggle"><button className={vehicle==='traditional'?'active':''} onClick={()=>setVehicle('traditional')}>Traditional</button><button className={vehicle==='modern'?'active':''} onClick={()=>setVehicle('modern')}>Modern</button></div></div><div className="estimate-grid"><div><span>Regular fare</span><strong>₱{fare.toFixed(2)}</strong></div><div><span>Discounted fare <small>−20%</small></span><strong>₱{journey.legs.reduce((s,l)=>s+fareFor(l.distance).discount,0).toFixed(2)}</strong></div></div><div className="fare-details">{journey.legs.map((leg,i)=><span key={i}>{leg.route.name} · {leg.distance.toFixed(1)} km <b>₱{fareFor(leg.distance).regular.toFixed(2)}</b></span>)}</div><p className="disclaimer">Minimum fare resets at every boarding. Posted LTFRB fare matrices inside the jeepney always take priority.</p></div>
            <div className="peak-card"><div className="peak-copy"><span className="peak-icon"><Clock3 size={16}/></span><div><strong>Peak hour traffic</strong><small>Weekdays · 6:30–9 AM & 4:30–7:30 PM</small></div></div><button className={`toggle ${peak?'on':''}`} onClick={()=>setPeak(!peak)} aria-label="Toggle peak hour estimate"><i/></button></div>{peak&&<p className="traffic-note">Allow extra time around Quimpo Blvd, J.P. Laurel / Bajada, Matina Crossing and the C.P. Garcia flyover.</p>}
            <div className="hours-note"><span className="hours-icon"><Clock3 size={14}/></span><span>Most jeepney routes operate around <b>5:00 AM – 9:00 PM</b>.</span></div>
          </>:<div className="empty-trip"><div className="empty-graphic"><MapPin size={24}/><ArrowRight size={15}/><MapPin size={24}/></div><strong>Your Davao trip starts here</strong><p>Pick two places above to find a jeepney route, transfers, fare and travel time.</p><div><Check size={13}/> 14 routes across the city</div></div>}
        </>:<>
          <section className="directory-intro"><div><span className="eyebrow">GET TO KNOW THE CITY</span><h2>Find your route</h2></div><span className="route-count">{routes.length} ROUTES</span></section>
          <div className="route-search"><Search size={16}/><input placeholder="Search route or landmark" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery('')}><X size={14}/></button>}<SlidersHorizontal size={15} className="search-filter"/></div>
          <div className="directory-tabs"><button className={routeMode==='single'?'active':''} onClick={()=>setRouteMode('single')}>Single route</button><button className={routeMode==='all'?'active':''} onClick={()=>setRouteMode('all')}>All routes <span className="tiny-spark"><Sparkles size={11}/></span></button></div>
          <div className="category-row">{['All','Downtown','North','South','West'].map(c=><button key={c} className={routeCategory===c?'active':''} onClick={()=>setRouteCategory(c)}>{c}</button>)}</div>
          <div className="route-group-label">POPULAR ROUTES <span>Tap to view on map</span></div>
          <div className="route-list">{filtered.map(r=><button className={`route-item ${activeRoute===r.id?'selected':''}`} key={r.id} onClick={()=>{setActiveRoute(r.id);setRouteMode('single');}}><span className="route-color" style={{background:r.color}}><BusFront size={15}/></span><span className="route-meta"><strong>{r.name}</strong><small>{r.signboard}</small></span><ChevronRight size={16}/></button>)}{!filtered.length&&<div className="no-routes">No routes match “{query}”. Try a landmark or route name.</div>}</div>
          <div className="selected-detail"><div className="detail-top"><span className="route-color big" style={{background:selected.color}}><BusFront size={17}/></span><div><span className="eyebrow">SELECTED JEEPNEY</span><strong>{selected.signboard}</strong></div></div><div className="landmark-list">{selected.landmarks.map((l,i)=><span key={l}><i/>{l}{i<selected.landmarks.length-1&&<b>·</b>}</span>)}</div><div className="service-row"><span><span className="live-dot"/> Usually operating</span><span>~5:00 AM – 9:00 PM</span></div></div>
          <div className="hours-note"><span className="hours-icon"><Clock3 size={14}/></span><span>Route paths are community-friendly estimates. Confirm the signboard before boarding.</span></div>
        </>}
      </div>
      <div className="panel-footer"><span><span className="open-dot"/> Davao City, Philippines</span><span>BUILT FOR THE RIDE <span className="footer-star">✳</span></span></div>
    </aside>
    {collapsed&&<button className="panel-reopen" onClick={()=>setCollapsed(false)} aria-label="Open route guide"><ChevronRight size={17}/></button>}
    <button className="mobile-open-btn" onClick={()=>setMobileOpen(!mobileOpen)}><Menu size={17}/>{mobileOpen?'Close guide':'Plan your trip'}<ChevronDown size={15}/></button>
    <div className="map-attribution">© OpenStreetMap contributors</div>
  </main>;
}
export default App;
