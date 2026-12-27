const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";
const CACHE_MS = 10 * 60 * 1000;
const $ = (id) => document.getElementById(id);

const form = $("search-form"), input = $("city-input"), button = $("search-button");
const statusEl = $("status"), content = $("weather-content"), loading = $("loading-view");
const grid = $("forecast-grid"), suggestions = $("suggestions");
let activeCity = null, activeWeather = null, suggestionTimer = null, requestController = null;

const codes = {
  0:["Clear sky","☀"],1:["Mainly clear","🌤"],2:["Partly cloudy","⛅"],3:["Overcast","☁"],
  45:["Fog","〰"],48:["Rime fog","〰"],51:["Light drizzle","🌦"],53:["Drizzle","🌦"],55:["Dense drizzle","🌧"],
  56:["Freezing drizzle","🌧"],57:["Heavy freezing drizzle","🌧"],61:["Light rain","🌦"],63:["Rain","🌧"],65:["Heavy rain","🌧"],
  66:["Freezing rain","🌧"],67:["Heavy freezing rain","🌧"],71:["Light snow","🌨"],73:["Snow","❄"],75:["Heavy snow","❄"],
  77:["Snow grains","❄"],80:["Rain showers","🌦"],81:["Showers","🌧"],82:["Heavy showers","⛈"],85:["Snow showers","🌨"],
  86:["Heavy snow showers","🌨"],95:["Thunderstorm","⛈"],96:["Thunderstorm with hail","⛈"],99:["Severe thunderstorm","⛈"]
};
const weatherInfo = code => codes[code] || ["Unknown conditions","☁"];
const safeStorage = {
  get(key){try{return localStorage.getItem(key)}catch{return null}},
  set(key,value){try{localStorage.setItem(key,value)}catch{}}
};
function setStatus(message,type=""){statusEl.textContent=message;statusEl.className=`status ${type}`.trim()}
function showLoading(on){loading.hidden=!on;content.hidden=on;button.disabled=on;button.textContent=on?"Loading…":"Search ↗"}
function dateLabel(date,opts){return new Date(`${date}T12:00:00`).toLocaleDateString(undefined,opts)}
async function fetchJson(url,signal){
  const response=await fetch(url,{signal,headers:{Accept:"application/json"}});
  if(!response.ok) throw new Error(`Weather service returned an error (${response.status}). Please retry.`);
  return response.json();
}
async function geocode(name,signal){
  const url=`${GEO_API}?count=5&language=en&format=json&name=${encodeURIComponent(name)}`;
  const data=await fetchJson(url,signal);
  if(!data.results?.length) throw new Error("City not found. Check the spelling and try again.");
  return data.results.map(c=>({name:c.name,country:c.country||"",admin:c.admin1||"",latitude:c.latitude,longitude:c.longitude,timezone:c.timezone}));
}
async function weatherFor(city,signal){
  const params=new URLSearchParams({latitude:city.latitude,longitude:city.longitude,
    current:"temperature_2m,weather_code",daily:"weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days:"5",timezone:"auto"});
  const key=`weather:${city.latitude.toFixed(2)}:${city.longitude.toFixed(2)}`;
  try{const cached=JSON.parse(safeStorage.get(key)||"null");if(cached&&Date.now()-cached.saved<CACHE_MS)return cached.data}catch{}
  const data=await fetchJson(`${WEATHER_API}?${params}`,signal);
  safeStorage.set(key,JSON.stringify({saved:Date.now(),data}));
  return data;
}
function render(city,data){
  activeCity=city;activeWeather=data;
  const current=data.current,daily=data.daily,info=weatherInfo(current.weather_code);
  $("location-name").textContent=[city.name,city.admin,city.country].filter(Boolean).join(", ");
  $("current-date").textContent=dateLabel(current.time.slice(0,10),{weekday:"long",day:"numeric",month:"long"});
  $("current-icon").textContent=info[1];$("current-temperature").textContent=`${Math.round(current.temperature_2m)}°`;
  $("current-condition").textContent=info[0];$("feels-note").textContent="Current temperature";
  $("today-high").textContent=`${Math.round(daily.temperature_2m_max[0])}°`;
  $("today-low").textContent=`${Math.round(daily.temperature_2m_min[0])}°`;
  $("coordinates").textContent=`${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}`;
  $("local-time").textContent=current.time.slice(11,16);
  const favs=getFavorites(),isFav=favs.some(f=>f.latitude===city.latitude&&f.longitude===city.longitude);
  $("favorite-button").textContent=isFav?"★":"☆";$("favorite-button").classList.toggle("active",isFav);
  $("favorite-button").setAttribute("aria-label",isFav?"Remove city from favorites":"Add city to favorites");
  grid.replaceChildren();
  daily.time.forEach((date,i)=>{
    const card=document.createElement("article");card.className="forecast-card";
    const day=document.createElement("p");day.className="forecast-day";day.textContent=i===0?"Today":dateLabel(date,{weekday:"short"});
    const icon=document.createElement("div");icon.className="forecast-icon";icon.textContent=weatherInfo(daily.weather_code[i])[1];icon.setAttribute("aria-hidden","true");
    const condition=document.createElement("p");condition.className="forecast-condition";condition.textContent=weatherInfo(daily.weather_code[i])[0];
    const temps=document.createElement("div");temps.className="forecast-temps";
    const high=document.createElement("strong");high.textContent=`${Math.round(daily.temperature_2m_max[i])}°`;
    const low=document.createElement("span");low.textContent=`${Math.round(daily.temperature_2m_min[i])}°`;
    temps.append(high,low);card.append(day,icon,condition,temps);grid.append(card);
  });
  renderFavorites();content.hidden=false;
}
async function search(name){
  const clean=name.trim();
  if(!clean){setStatus("Please enter a city name first.","error");input.focus();return}
  if(clean.length>80){setStatus("City name is too long.","error");return}
  if(requestController)requestController.abort();
  requestController=new AbortController();const signal=requestController.signal;
  showLoading(true);setStatus("Finding your city and checking the latest forecast…");
  try{
    const cities=await geocode(clean,signal);const city=cities[0];const data=await weatherFor(city,signal);
    render(city,data);safeStorage.set("skycast-last-city",city.name);setStatus(`Weather loaded for ${city.name}.`);
  }catch(error){
    if(error.name==="AbortError")return;
    content.hidden=true;setStatus(error.message||"Network issue. Check your connection and retry.","error");
  }finally{if(requestController?.signal===signal)showLoading(false)}
}
form.addEventListener("submit",e=>{e.preventDefault();suggestions.hidden=true;search(input.value)});
input.addEventListener("input",()=>{
  clearTimeout(suggestionTimer);const value=input.value.trim();suggestions.hidden=true;
  if(value.length<2)return;
  suggestionTimer=setTimeout(async()=>{
    try{
      const cities=await geocode(value,new AbortController().signal);suggestions.replaceChildren();
      cities.slice(0,4).forEach(city=>{
        const item=document.createElement("button");item.type="button";item.className="suggestion";
        item.setAttribute("role","option");item.textContent=[city.name,city.admin,city.country].filter(Boolean).join(", ");
        item.addEventListener("click",()=>{input.value=city.name;suggestions.hidden=true;search(city.name)});
        suggestions.append(item);
      });suggestions.hidden=!cities.length;
    }catch{suggestions.hidden=true}
  },300);
});
document.addEventListener("click",e=>{if(!form.contains(e.target))suggestions.hidden=true});
$("location-button").addEventListener("click",()=>{
  if(!navigator.geolocation){setStatus("Location is not supported by this browser.","error");return}
  setStatus("Requesting your location…");
  navigator.geolocation.getCurrentPosition(async position=>{
    const {latitude,longitude}=position.coords;
    searchCoordinates(latitude,longitude);
  },()=>setStatus("Location permission was denied or unavailable. You can search a city instead.","error"),{timeout:10000,maximumAge:300000});
});
async function searchCoordinates(latitude,longitude){
  const city={name:"Your location",country:"",latitude,longitude};
  if(requestController)requestController.abort();requestController=new AbortController();showLoading(true);
  try{const data=await weatherFor(city,requestController.signal);render(city,data);setStatus("Weather loaded for your location.")}
  catch(e){setStatus(e.message||"Could not load local weather.","error")}
  finally{showLoading(false)}
}
$("refresh-button").addEventListener("click",()=>{
  if(activeCity){const key=`weather:${activeCity.latitude.toFixed(2)}:${activeCity.longitude.toFixed(2)}`;try{localStorage.removeItem(key)}catch{}search(activeCity.name)}
});
function getFavorites(){try{return JSON.parse(safeStorage.get("skycast-favorites")||"[]")}catch{return[]}}
function renderFavorites(){
  const list=$("favorites-list");list.replaceChildren();const favs=getFavorites();
  if(!favs.length){const p=document.createElement("p");p.className="muted";p.textContent="Save a city with ☆ to see it here.";list.append(p);return}
  favs.forEach(city=>{const b=document.createElement("button");b.className="favorite-city";b.type="button";b.textContent=`☁ ${city.name}${city.country?`, ${city.country}`:""}`;b.addEventListener("click",()=>{input.value=city.name;search(city.name)});list.append(b)});
}
$("favorite-button").addEventListener("click",()=>{
  if(!activeCity)return;let favs=getFavorites();const exists=favs.some(f=>f.latitude===activeCity.latitude&&f.longitude===activeCity.longitude);
  favs=exists?favs.filter(f=>f.latitude!==activeCity.latitude||f.longitude!==activeCity.longitude):[...favs,activeCity].slice(-8);
  safeStorage.set("skycast-favorites",JSON.stringify(favs));render(activeCity,activeWeather);
});
const last=safeStorage.get("skycast-last-city");if(last){input.value=last;search(last)}
