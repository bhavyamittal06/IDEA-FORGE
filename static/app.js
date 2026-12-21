var SK=["Python","JavaScript","React","Go","Java","C++","SQL","ML basics"];
var IN=["AI agents","Web apps","Robotics","Security","Health","Climate","Fintech","Developer tools","Education"];
var I=[
{t:"Agent regression tester",d:"Record an AI agent’s runs, replay them on a new version, and flag behavior changes in CI.",i:["AI agents","Developer tools"],s:["Python","Go"],tm:"2weeks",df:"Medium",st:"Python, SQLite, GitHub Actions",sig:"Teams are shipping LLM agents and struggling to test them.",src:"Hacker News",g:["placement","startup","oss"],r:"Shows testing, CI and LLM skills"},
{t:"Campus project matchmaker",d:"Match students who want to build the same kind of project, based on skills and time.",i:["Education","Web apps"],s:["JavaScript","React"],tm:"2weeks",df:"Easy",st:"React, Supabase",sig:"Students keep asking where to find teammates.",src:"Reddit",g:["hackathon","placement"],r:"Full-stack app with real users"},
{t:"Open-source issue finder",d:"Rank GitHub ‘good first issue’ items by your language and available time.",i:["Developer tools","Education"],s:["Python","JavaScript"],tm:"weekend",df:"Easy",st:"Python, GitHub API",sig:"Open-source programs open applications every season.",src:"GitHub",g:["oss","placement"],r:"API work plus open-source credibility"},
{t:"On-device image classifier for crops",d:"Run a small model on a phone to spot plant disease from a leaf photo, offline.",i:["AI agents","Climate","Health"],s:["Python","ML basics"],tm:"semester",df:"Hard",st:"PyTorch, TFLite, Android",sig:"Small models running on-device are a hot area.",src:"Hugging Face",g:["research","startup"],r:"Data, training and deployment"},
{t:"Paper-to-code explainer",d:"Paste an arXiv link and get a summary plus a starter code skeleton of the method.",i:["AI agents","Education"],s:["Python","ML basics"],tm:"2weeks",df:"Medium",st:"Python, arXiv API, LLM API",sig:"New papers appear faster than students can read them.",src:"arXiv",g:["research","hackathon"],r:"LLM pipeline and retrieval"},
{t:"Phishing link checker extension",d:"A browser extension that scores a link’s risk using URL features and a small model.",i:["Security","Web apps"],s:["JavaScript","Python"],tm:"2weeks",df:"Medium",st:"Chrome extension, Python",sig:"Scam links keep spreading through chats and SMS.",src:"Reddit",g:["placement","hackathon"],r:"Security thinking plus a shipped product"},
{t:"Expense splitter with receipt scan",d:"Scan a bill, assign items to friends and generate UPI payment links.",i:["Fintech","Web apps"],s:["JavaScript","React"],tm:"weekend",df:"Easy",st:"React, OCR API",sig:"Group payments are a daily student pain.",src:"Product Hunt",g:["hackathon","startup"],r:"Clear demo and payment flow"},
{t:"Robot arm gesture control",d:"Control a low-cost robot arm with hand gestures from a webcam.",i:["Robotics","AI agents"],s:["Python","C++"],tm:"semester",df:"Hard",st:"OpenCV, MediaPipe, Arduino",sig:"Cheap robotics hardware and vision models are everywhere.",src:"GitHub",g:["research","hackathon"],r:"Hardware plus vision"},
{t:"Log anomaly alerter",d:"Watch service logs, detect unusual spikes and send a Slack alert.",i:["Developer tools","Security"],s:["Go","Python"],tm:"2weeks",df:"Medium",st:"Go, Slack webhooks",sig:"Observability tools are in high demand in job posts.",src:"Job trends",g:["placement","oss"],r:"Backend and monitoring skills"},
{t:"Mental-wellness check-in bot",d:"A private daily check-in that tracks mood trends and suggests simple habits.",i:["Health","Education"],s:["Python","JavaScript"],tm:"weekend",df:"Easy",st:"Python, SQLite, simple UI",sig:"Student stress is a growing campus topic.",src:"Reddit",g:["hackathon"],r:"Product thinking and privacy design"},
{t:"Carbon tracker for campus commute",d:"Log trips and show how much CO2 a class or hostel saves by carpooling.",i:["Climate","Web apps"],s:["JavaScript","SQL"],tm:"2weeks",df:"Medium",st:"React, Postgres, maps API",sig:"Sustainability projects score well at events.",src:"Devpost",g:["hackathon","startup"],r:"Data and dashboards"},
{t:"Interview question tracker",d:"Log DSA problems, tag weak topics and get a weekly revision plan.",i:["Education","Developer tools"],s:["SQL","Java","JavaScript"],tm:"weekend",df:"Easy",st:"Any web stack, SQL",sig:"Placement season starts earlier every year.",src:"Job trends",g:["placement"],r:"Complete CRUD app you use yourself"}
];
var selS={},selI={},$=function(x){return document.getElementById(x)};
function chips(id,arr,sel){var h=$(id);arr.forEach(function(v){var b=document.createElement("button");b.type="button";b.className="chip";b.textContent=v;b.setAttribute("aria-pressed","false");b.onclick=function(){sel[v]=!sel[v];b.setAttribute("aria-pressed",sel[v]?"true":"false")};h.appendChild(b)})}
chips("skills",SK,selS);chips("ints",IN,selI);
var FEEDBACK_URL="https://forms.gle/REPLACE_ME";
var saved={},limit=6,showSaved=false;
try{saved=JSON.parse(localStorage.getItem("if_saved")||"{}")}catch(e){}
function persist(){try{localStorage.setItem("if_saved",JSON.stringify(saved))}catch(e){}}
function nSaved(){return Object.keys(saved).filter(function(k){return saved[k]}).length}
function score(p,t,g){var n=0;p.i.forEach(function(x){if(selI[x])n+=3});p.s.forEach(function(x){if(selS[x])n+=2});if(t!=="any"&&p.tm===t)n+=2;if(g!=="any"&&p.g.indexOf(g)>-1)n+=2;return n}
function road(p){return ["Write the one-sentence problem and the MVP scope.","Create the repo and set up "+p.st.split(",")[0]+".","Build the core flow end to end, even if it’s rough.","Test with 3 classmates, fix what confuses them.","Add one stretch feature, then write the README and demo."]}
function render(){
 var t=$("time").value,g=$("goal").value;
 var any=Object.keys(selS).some(function(k){return selS[k]})||Object.keys(selI).some(function(k){return selI[k]});
 var list=I.map(function(p){return{p:p,s:score(p,t,g)}});
 if(showSaved)list=list.filter(function(x){return saved[x.p.t]});
 else if(any||t!=="any"||g!=="any")list=list.filter(function(x){return x.s>0});
 list.sort(function(a,b){return b.s-a.s});
 var total=list.length;list=list.slice(0,limit);
 $("count").textContent=total?(showSaved?"Saved: ":"")+"showing "+list.length+" of "+total:"";
 $("sv").textContent=(showSaved?"Show all":"Saved ("+nSaved()+")");
 $("more").style.display=total>limit?"inline-block":"none";
 var o=$("out");o.innerHTML="";
 if(!list.length){o.innerHTML="<p>"+(showSaved?"Nothing saved yet. Press Save on an idea you like.":"No ideas match yet. Remove a filter or pick another interest.")+"</p>";return}
 list.forEach(function(x){var p=x.p,c=document.createElement("article");c.className="card";
  c.innerHTML='<div class="top"><span>'+p.df+' · '+({weekend:"Weekend","2weeks":"2 weeks",semester:"Semester"})[p.tm]+'</span><span>'+p.src+'</span></div><div class="in"><h3 class="d"></h3><div class="d-t"></div><div class="why"></div><div class="meta"></div></div><ol class="road"></ol><div class="foot"><button class="save btn" type="button" style="box-shadow:3px 3px 0 #111;padding:8px 12px">Start this</button><button class="save sv" type="button" aria-pressed="false">Save</button></div>';
  c.querySelector("h3").textContent=p.t;c.querySelector(".d-t").textContent=p.d;
  var w=c.querySelector(".why");w.textContent="Why now: "+p.sig+" ";if(p.u&&/^https?:\/\//i.test(p.u)){var a=document.createElement("a");a.href=p.u;a.target="_blank";a.rel="noopener";a.textContent="(source)";a.style.color="inherit";w.appendChild(a)}
  var m=c.querySelector(".meta");["Stack: "+p.st,"Resume: "+p.r].forEach(function(s){var e=document.createElement("span");e.textContent=s;m.appendChild(e)});
  var r=c.querySelector(".road");road(p).forEach(function(s){var li=document.createElement("li");li.textContent=s;r.appendChild(li)});
  c.querySelector(".foot .btn").onclick=function(){r.classList.toggle("on");this.textContent=r.classList.contains("on")?"Hide roadmap":"Start this"};
  var sv=c.querySelector(".sv");sv.setAttribute("aria-pressed",saved[p.t]?"true":"false");sv.textContent=saved[p.t]?"Saved":"Save";
  sv.onclick=function(){if(saved[p.t])delete saved[p.t];else saved[p.t]=true;persist();if(showSaved){render();return}sv.setAttribute("aria-pressed",saved[p.t]?"true":"false");sv.textContent=saved[p.t]?"Saved":"Save";$("sv").textContent="Saved ("+nSaved()+")"};
  o.appendChild(c)})
}
$("more").onclick=function(){limit+=6;render()};
$("sv").onclick=function(){showSaved=!showSaved;limit=6;render()};
var fb=$("fb");if(FEEDBACK_URL.indexOf("REPLACE_ME")>-1)fb.style.display="none";else fb.href=FEEDBACK_URL;
$("go").onclick=function(){limit=6;showSaved=false;render();$("out").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})};
render();
fetch("/api/ideas").then(function(r){return r.json()}).then(function(d){
 if(d.ideas&&d.ideas.length){I=d.ideas;$("n").textContent=I.length;
  document.querySelector(".note").textContent="Ideas matched to live trends. Last updated "+new Date(d.updated*1000).toLocaleString()+".";render()}
}).catch(function(){});
fetch("/api/signals").then(function(r){return r.json()}).then(function(d){
 if(!d.signals.length)return;var h=document.querySelector("#sources .src");h.innerHTML="";
 d.signals.filter(function(s){return /^https?:\/\//i.test(s.url)}).slice(0,16).forEach(function(s){var a=document.createElement("a");a.textContent=s.source+": "+s.title.slice(0,60);a.href=s.url;a.target="_blank";a.rel="noopener";
  a.style.cssText="border:2px solid #111;background:var(--paper);padding:6px 12px;font-size:13px;color:inherit;text-decoration:none";h.appendChild(a)})
}).catch(function(){});
