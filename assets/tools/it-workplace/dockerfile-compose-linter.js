/* Stackpile tool: dockerfile-compose-linter (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dockerfile-compose-linter",{id:"dockerfile-compose-linter",cat:"IT & Workplace",name:"Dockerfile + Compose Linter",desc:"Lint a Dockerfile and docker-compose file for root users, unpinned images, baked secrets, cache-hostile layer order and risky compose settings, with line numbers and fixes.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dcDockerfile">Dockerfile</label><textarea id="dcDockerfile" rows="11">FROM node:latest\nWORKDIR /app\nCOPY . .\nRUN apt-get update\nRUN apt-get install -y curl\nENV API_KEY=supersecretvalue123\nRUN curl -fsSL https://example.com/install.sh | sh\nRUN chmod -R 777 /app\nEXPOSE 3000\nCMD npm start</textarea></div></div><div class="row"><div><label class="f" for="dcCompose">docker-compose.yml (optional)</label><textarea id="dcCompose" rows="9">services:\n  web:\n    image: myapp:latest\n    privileged: true\n    network_mode: host\n    ports:\n      - "3000:3000"\n    environment:\n      - DB_PASSWORD=hunter2secret\n    volumes:\n      - /var/run/docker.sock:/var/run/docker.sock</textarea></div></div><p class="mono">Secret values are masked in findings. Static guidance only — pair with hadolint, image scanning and a real build; this is not a security certification.</p>',
 noInput:true,
 run:function(){
  var df=($("dcDockerfile").value||""),compose=($("dcCompose").value||"");
  if(!df.trim()&&!compose.trim())throw new Error("Paste a Dockerfile, a compose file, or both.");
  var findings=[],score=100;
  function add(file,sev,pts,line,title,fix){findings.push({file:file,sev:sev,pts:pts,line:line,title:title,fix:fix});score-=pts;}
  function maskLine(s){return String(s).replace(/((?:password|secret|token|api[_-]?key|private[_-]?key)\w*\s*[=:]\s*)\S+/gi,"$1***");}
  if(df.trim()){
    // Join line continuations, keep starting line number.
    var rawLines=df.split(/\n/),logical=[],cur=null;
    rawLines.forEach(function(l,i){
      if(cur===null)cur={text:l,line:i+1};else cur.text+=" "+l.trim();
      if(/\\\s*$/.test(l)){cur.text=cur.text.replace(/\\\s*$/,"");return;}
      logical.push(cur);cur=null;});
    if(cur)logical.push(cur);
    var instr=logical.filter(function(l){return l.text.trim()&&!/^\s*#/.test(l.text);}).map(function(l){
      var m=l.text.trim().match(/^([A-Za-z]+)\s+([\s\S]*)$/);
      return m?{kw:m[1].toUpperCase(),arg:m[2].trim(),line:l.line,raw:l.text.trim()}:{kw:"?",arg:l.text.trim(),line:l.line,raw:l.text.trim()};});
    if(!instr.length)throw new Error("Dockerfile has no instructions — paste lines like FROM node:20-alpine");
    if(instr[0].kw!=="FROM"&&instr[0].kw!=="ARG")add("Dockerfile","HIGH",10,instr[0].line,"First instruction is "+instr[0].kw+", not FROM","A Dockerfile starts with ARG (optional) then FROM. Anything else fails or confuses builders.");
    var stages=instr.filter(function(x){return x.kw==="FROM";});
    var stageNames={};
    stages.forEach(function(f){
      var img=f.arg.split(/\s+/).filter(function(t){return !/^--/.test(t);})[0]||"";
      var asM=f.arg.match(/\s+AS\s+(\S+)/i);if(asM)stageNames[asM[1].toLowerCase()]=1;
      if(img&&!stageNames[img.toLowerCase()]&&img!=="scratch"){
        if(!/[:@]/.test(img.replace(/^[^\/]+\//,""))||/:latest$/i.test(img))
          add("Dockerfile","HIGH",10,f.line,"Base image '"+img+"' is unpinned (latest/implicit)","Pin an exact version, ideally digest: FROM "+img.replace(/:latest$/i,"")+":<version>@sha256:<digest>. Latest makes builds non-reproducible and surprise-upgrades production.");
        if(/:(latest|edge|nightly|dev|main|master)$/i.test(img))
          add("Dockerfile","MEDIUM",5,f.line,"Base image tag '"+img+"' floats","Floating tags are fine for experiments, not releases. Pin and bump deliberately with a changelog review.");
      }
    });
    if(stages.length===1&&instr.some(function(x){return x.kw==="RUN"&&/(npm ci|npm install|pip install|go build|mvn|gradle|cargo build|make)/.test(x.arg);}))
      add("Dockerfile","LOW",3,stages[0].line,"Single-stage build with build tooling","Consider a multi-stage build: compile in a builder stage, copy only artefacts into a slim runtime stage. Smaller image, smaller attack surface.");
    var hasUser=false,hasHealth=false,copyAllLine=0,installLine=0;
    instr.forEach(function(x){
      var a=x.arg;
      if(x.kw==="USER"){hasUser=true;if(/^(root|0)(:.*)?$/.test(a))add("Dockerfile","HIGH",10,x.line,"USER is root explicitly","Create and switch to a non-root user (USER node / appuser) before CMD. Root in a container is one escape away from host root in weak setups.");}
      if(x.kw==="HEALTHCHECK")hasHealth=true;
      if(x.kw==="ADD"&&!/^https?:\/\//.test(a)&&!/\.tar(\.(gz|xz|bz2))?$/.test(a.split(/\s+/)[0]))
        add("Dockerfile","LOW",3,x.line,"ADD used for a local file","Prefer COPY for local files — ADD has surprising tar-extraction and URL behaviour. Reserve ADD for remote archives you verify.");
      if(x.kw==="COPY"&&/^(\.\/?\s+\.?\/?|\.\s+\.)/.test(a))copyAllLine=x.line;
      if(x.kw==="RUN"){
        if(/(npm (ci|install)|pip install|yarn install|bundle install|go mod download)/.test(a))installLine=x.line;
        if(/apt-get update/.test(a)&&!/apt-get install/.test(a))
          add("Dockerfile","MEDIUM",6,x.line,"apt-get update in its own layer","Combine update + install + cleanup in one RUN, or the cached update layer goes stale and installs fail months later: RUN apt-get update && apt-get install -y --no-install-recommends <pkgs> && rm -rf /var/lib/apt/lists/*");
        if(/apt-get install/.test(a)&&!/--no-install-recommends/.test(a))
          add("Dockerfile","LOW",3,x.line,"apt-get install without --no-install-recommends","Add --no-install-recommends to keep the image lean.");
        if(/apt(-get)? install/.test(a)&&!/rm -rf \/var\/lib\/apt\/lists/.test(a))
          add("Dockerfile","LOW",2,x.line,"apt lists not cleaned in the install layer","Append && rm -rf /var/lib/apt/lists/* in the same RUN.");
        if(/curl[^|]*\|\s*(sudo\s+)?(sh|bash)/.test(a)||/wget[^|]*\|\s*(sh|bash)/.test(a))
          add("Dockerfile","HIGH",10,x.line,"Remote script piped straight into a shell","Download, verify a pinned checksum/signature, then run. curl | sh executes whatever the server (or a MITM) sends that day.");
        if(/chmod\s+(-R\s+)?777/.test(a))
          add("Dockerfile","HIGH",8,x.line,"chmod 777 (world-writable)","Grant the app user ownership instead (chown app:app) with 750/640 modes. 777 lets any compromised process rewrite your code.");
        if(/\bsudo\b/.test(a))add("Dockerfile","LOW",3,x.line,"sudo inside the image","Build steps already run as root; drop sudo and the package that provides it.");
        if(/^(cd\s+\S+\s*&&)/.test(a))add("Dockerfile","INFO",0,x.line,"RUN cd ... && ...","Prefer WORKDIR so later instructions inherit the directory.");
      }
      if((x.kw==="ENV"||x.kw==="ARG")&&/(password|secret|token|api[_-]?key|private[_-]?key)/i.test(a)&&/[=:]\s*\S+/.test(a)&&!/=\s*$/.test(a))
        add("Dockerfile","CRITICAL",20,x.line,x.kw+" bakes a secret into the image: "+maskLine(x.raw).slice(0,80),"Image layers are downloadable history — the secret is recoverable forever. Use BuildKit secret mounts (RUN --mount=type=secret) for build-time, and runtime env/secret manager for run-time. Rotate the exposed value.");
      if(x.kw==="CMD"&&!/^\[/.test(a))
        add("Dockerfile","MEDIUM",5,x.line,"CMD in shell form: "+a.slice(0,50),"Use exec form CMD [\"node\",\"server.js\"] so the app is PID 1 and receives SIGTERM for graceful shutdown. Shell form wraps it in sh and signals get lost.");
      if(x.kw==="ENTRYPOINT"&&!/^\[/.test(a))
        add("Dockerfile","MEDIUM",5,x.line,"ENTRYPOINT in shell form","Use exec form ENTRYPOINT [\"...\"] for signal handling and argument passing.");
      if(x.kw==="EXPOSE"&&!/^\d+(\/(tcp|udp))?(\s+\d+(\/(tcp|udp))?)*$/.test(a))
        add("Dockerfile","LOW",3,x.line,"EXPOSE value '"+a+"' looks off","EXPOSE takes ports like 3000 or 53/udp. It is documentation only — publishing happens with -p / compose ports.");
    });
    if(copyAllLine&&installLine&&copyAllLine<installLine)
      add("Dockerfile","MEDIUM",7,copyAllLine,"COPY . . before dependency install (line "+installLine+")","Every source change busts the dependency layer cache. Copy manifests first (package.json + lockfile), install, then COPY . . — builds drop from minutes to seconds.");
    if(!hasUser)add("Dockerfile","HIGH",10,instr[instr.length-1].line,"No USER instruction — container runs as root","Add a non-root user and USER <name> before CMD. Many scanners and admission policies reject root containers outright.");
    if(!hasHealth)add("Dockerfile","LOW",3,instr[instr.length-1].line,"No HEALTHCHECK","Add HEALTHCHECK CMD curl -f http://localhost:<port>/health || exit 1 (or a wget/binary equivalent) so orchestrators can detect a hung-but-running process.");
    if(!instr.some(function(x){return x.kw==="WORKDIR";}))
      add("Dockerfile","LOW",2,instr[0].line,"No WORKDIR","Set WORKDIR /app so relative paths and COPY destinations are predictable.");
  }
  if(compose.trim()){
    var cl=compose.split(/\n/);
    var serviceCount=(compose.match(/^\s{2}[A-Za-z0-9_-]+:\s*$/gm)||[]).length;
    cl.forEach(function(l,i){
      var line=i+1,t=l.trim();
      if(/^\s*privileged:\s*true/.test(l))add("Compose","CRITICAL",18,line,"privileged: true","Privileged containers get near-host access. Drop it; add only the specific cap_add / device you need.");
      if(/network_mode:\s*host/.test(l))add("Compose","HIGH",10,line,"network_mode: host","Host networking removes network isolation and port mapping. Use bridge networking with explicit ports unless you truly need host interfaces.");
      if(/docker\.sock/.test(l))add("Compose","CRITICAL",18,line,"Docker socket mounted into a container","/var/run/docker.sock is root-equivalent on the host. Use a socket proxy with an allowlist, or redesign so the container does not need it.");
      if(/image:\s*\S+:latest\s*$/.test(l)||/image:\s*[A-Za-z0-9._\/-]+\s*$/.test(l)&&!/image:.*[:@]/.test(l))
        add("Compose","MEDIUM",6,line,"Unpinned image: "+t,"Pin an exact tag (and digest for production) so deploys are reproducible and rollbacks mean something.");
      if(/(password|secret|token|api[_-]?key)\s*[:=]/i.test(l)&&!/^\s*#/.test(l)&&/\$\{/.test(l)===false&&/(password|secret|token|api[_-]?key)\s*[:=]\s*\S+/i.test(l))
        add("Compose","HIGH",12,line,"Plain-text secret in compose: "+maskLine(t).slice(0,80),"Move secrets to an env file excluded from git, Docker secrets, or your cloud secret manager. Rotate the exposed value if this file was committed.");
      if(/-\s*"?0\.0\.0\.0:\d+:\d+/.test(l))add("Compose","MEDIUM",5,line,"Port published on all interfaces (0.0.0.0)","Bind internal services to 127.0.0.1:port:port and put a reverse proxy in front of the public ones.");
      if(/cap_add:/.test(l))add("Compose","MEDIUM",5,line,"cap_add grants extra Linux capabilities","Review each capability (SYS_ADMIN is nearly privileged). Prefer cap_drop: [ALL] plus the minimum additions.");
    });
    if(!/restart:/.test(compose))add("Compose","LOW",3,1,"No restart policy","Add restart: unless-stopped (or on-failure) so services survive host reboots and crashes.");
    if(!/healthcheck:/.test(compose))add("Compose","LOW",3,1,"No compose healthcheck","Add healthchecks so depends_on: condition: service_healthy and monitoring can tell up from actually-ready.");
    if(/depends_on:/.test(compose)&&!/condition:\s*service_healthy/.test(compose))
      add("Compose","INFO",0,1,"depends_on without health condition","Plain depends_on only waits for container start, not readiness. Pair with healthchecks and condition: service_healthy for databases.");
    if(!/read_only:\s*true/.test(compose))add("Compose","INFO",0,1,"No read_only root filesystem","read_only: true plus tmpfs for scratch dirs stops a compromised app writing to its own image.");
    if(serviceCount>0&&!/deploy:|mem_limit|cpus:/.test(compose))add("Compose","INFO",0,1,"No resource limits","Set memory/cpu limits (deploy.resources or mem_limit) so one runaway service cannot starve the host.");
  }
  score=Math.max(0,score);
  var order={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3,INFO:4};
  findings.sort(function(a,b){return order[a.sev]-order[b.sev]||b.pts-a.pts;});
  var out=["=== Dockerfile + Compose lint ===","Score: "+score+"/100   Findings: "+findings.length+"   (transparent checklist deduction, not a scanner verdict)",""];
  if(!findings.length)out.push("No findings. Still build the image, scan it (Trivy/Grype), and run hadolint in CI — this tool reads text, not the built artefact.");
  findings.forEach(function(f,i){out.push((i+1)+". ["+f.sev+(f.pts?" -"+f.pts:"")+"] "+f.file+" line "+f.line+": "+f.title);out.push("   Fix: "+f.fix);});
  out.push("","--- .dockerignore starter ---","node_modules",".git",".env*","*.log","dist","coverage",".DS_Store",
    "A missing .dockerignore is why COPY . . ships .git history and local secrets into images.","",
    "--- Slim runtime stage sketch ---","FROM node:20-alpine AS deps","WORKDIR /app","COPY package.json package-lock.json ./","RUN npm ci --omit=dev",
    "FROM node:20-alpine","WORKDIR /app","ENV NODE_ENV=production","COPY --from=deps /app/node_modules ./node_modules","COPY . .","USER node",
    "HEALTHCHECK CMD wget -qO- http://localhost:3000/health || exit 1","CMD [\"node\",\"server.js\"]");
  out.push("","Limits: static text checks on-device. It does not build the image, scan packages for vulnerabilities, or verify base-image provenance — run hadolint + an image scanner in CI for that. Guidance, not certification.");
  return out.join("\n");
 }});