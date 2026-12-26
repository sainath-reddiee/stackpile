/* Stackpile tool: docker-stack (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("docker-stack",{id:"docker-stack",cat:"Data Engineering",name:"Docker Compose Data Stack Generator",desc:"Generate a docker-compose.yml for a local data stack — Kafka, Postgres, MinIO, Airflow, Spark, Jupyter — pick the services, get a runnable file.",
 sample:"kafka, postgres, minio, airflow",
 extras:'<div class="row"><div><label class="f" for="dsProfile">Compose profile</label><select id="dsProfile"><option value="all">All services start together</option><option value="lean">Lean — jupyter/dbt behind tools profile</option></select></div><div><label class="f" for="dsLimits">Resource limits</label><select id="dsLimits"><option value="none">None (Docker defaults)</option><option value="small">Small laptop (capped CPU/RAM)</option><option value="medium">Medium workstation</option></select></div><div><label class="f" for="dsRestart">Restart policy</label><select id="dsRestart"><option value="unless-stopped">unless-stopped</option><option value="no">no</option><option value="on-failure">on-failure</option></select></div></div>',
 run:function(inp){
  /* Input: comma/newline list. Variants per service:
       postgres:5433            custom host port
       postgres:5433:s3cret     custom host port + password (postgres/minio)
       spark-worker             extra Spark worker (auto-adds spark master)
       dbt                      dbt-postgres shell (auto-adds postgres)
       limits=small|medium|none profile=all|lean restart=unless-stopped|no|on-failure
     Unknown or empty input fails loudly instead of emitting an empty stack. */
  var ALIAS={pg:"postgres",postgresql:"postgres",s3:"minio",jupyterlab:"jupyter",notebook:"jupyter",sparkworker:"spark-worker","spark_worker":"spark-worker"};
  var KNOWN=["kafka","postgres","minio","airflow","spark","spark-worker","jupyter","dbt"];
  var DEFAULT_PORT={kafka:9092,postgres:5432,minio:9000,airflow:8080,spark:7077,jupyter:8888};
  var LIMITS={
    small:{kafka:["1.0","1G"],postgres:["0.5","512M"],minio:["0.5","512M"],airflow:["1.0","1G"],spark:["1.0","1G"],"spark-worker":["1.0","2G"],jupyter:["1.0","2G"],dbt:["0.5","512M"]},
    medium:{kafka:["2.0","2G"],postgres:["1.0","1G"],minio:["1.0","1G"],airflow:["2.0","2G"],spark:["2.0","2G"],"spark-worker":["2.0","4G"],jupyter:["2.0","4G"],dbt:["1.0","1G"]}};
  function yq(v){return "'"+String(v).replace(/'/g,"''")+"'";}
  function ctl(id){try{var e=$(id);return e&&e.value?String(e.value):"";}catch(x){return "";}}
  var opt={profile:ctl("dsProfile")||"all",limits:ctl("dsLimits")||"none",restart:ctl("dsRestart")||"unless-stopped"};
  var rawText=String(inp==null?"":inp).trim().replace(/^(please\s+)?(add|with|use|i need|give me)\s+/i,"").replace(/\s+for local dev(elopment)?\.?$/i,"");
  var detectedEnglish=/\b(and|plus)\b|\+/.test(rawText);
  var raw=rawText.split(/[,;\n]+|\s+(?:and|plus)\s+|\s*\+\s*/i).map(function(x){return x.trim();}).filter(Boolean);
  if(raw.length===1&&/^(all|everything|full stack)$/i.test(raw[0])){raw=KNOWN.slice();detectedEnglish=true;}
  if(!raw.length)throw new Error("List at least one service — known: "+KNOWN.join(", ")+" (e.g. kafka, postgres:5433, airflow).");
  var want={},order=[],dupes=[];
  raw.forEach(function(tok){
    var om=tok.match(/^(limits|profile|restart)\s*=\s*(\S+)$/i);
    if(om){opt[om[1].toLowerCase()]=om[2].toLowerCase();return;}
    var parts=tok.split(":");
    var name=parts[0].trim().toLowerCase().replace(/\s+/g,"-");
    name=ALIAS[name]||name;
    if(KNOWN.indexOf(name)<0)throw new Error("Unknown service '"+parts[0].trim()+"' — known services: "+KNOWN.join(", ")+", plus limits=/profile=/restart= options. Fix the name instead of silently skipping it.");
    var port=null,pass=null;
    if(parts[1]!=null&&parts[1].trim()!==""){
      if(!/^\d+$/.test(parts[1].trim()))throw new Error("Port in '"+tok+"' must be a number, e.g. postgres:5433.");
      port=parseInt(parts[1],10);
      if(port<1||port>65535)throw new Error("Port "+port+" in '"+tok+"' is outside 1-65535.");
      if(port<1024)throw new Error("Port "+port+" in '"+tok+"' is privileged (<1024) — pick e.g. "+(DEFAULT_PORT[name]||8080)+".");
      if(name==="minio"&&port>65534)throw new Error("MinIO port "+port+" leaves no room for its console on port+1 ("+(port+1)+") — pick 65534 or lower, e.g. minio:9000.");
      if(!DEFAULT_PORT[name])throw new Error("Service '"+name+"' publishes no host port — drop the :"+port+" from '"+tok+"'.");
    }
    if(parts.length>2){
      pass=parts.slice(2).join(":");
      if(!pass)throw new Error("Empty password in '"+tok+"'.");
      if(name!=="postgres"&&name!=="minio")throw new Error("A password only applies to postgres/minio, not '"+name+"'.");
      if(/[\n\r]/.test(pass))throw new Error("Password for '"+name+"' must be one line.");
    }
    if(want[name]){
      if((port&&want[name].port&&port!==want[name].port)||(pass&&want[name].pass&&pass!==want[name].pass))
        throw new Error("Service '"+name+"' listed twice with conflicting port/password — list it once.");
      dupes.push(name);return;
    }
    want[name]={port:port||DEFAULT_PORT[name]||null,pass:pass};
    order.push(name);
  });
  if(["all","lean"].indexOf(opt.profile)<0)throw new Error("profile must be all or lean — got '"+opt.profile+"'.");
  if(["none","small","medium"].indexOf(opt.limits)<0)throw new Error("limits must be none, small or medium — got '"+opt.limits+"'.");
  if(["unless-stopped","no","on-failure"].indexOf(opt.restart)<0)throw new Error("restart must be unless-stopped, no or on-failure — got '"+opt.restart+"'.");
  if(!order.length)throw new Error("List at least one service — options alone (limits/profile/restart) start nothing. Known: "+KNOWN.join(", ")+".");
  var notes=[];
  if(detectedEnglish)notes.push("Detected: plain-English service list — parsed as "+order.join(", ")+".");
  if(dupes.length)notes.push("Duplicate service(s) listed once in the output: "+dupes.join(", ")+".");
  if(want["spark-worker"]&&!want.spark){want.spark={port:DEFAULT_PORT.spark,pass:null};order.unshift("spark");notes.push("Added spark master — a worker cannot run alone.");}
  if((want.airflow||want.dbt)&&!want.postgres){want.postgres={port:DEFAULT_PORT.postgres,pass:null};order.push("postgres");notes.push("Added postgres — "+(want.airflow?"Airflow needs a metadata database":"dbt-postgres needs a target database")+".");}
  var usedPorts={};
  order.forEach(function(n){
    var p=want[n].port;if(!p)return;
    var extra=n==="minio"?[p+1]:n==="spark"?[8081]:[];
    [p].concat(extra).forEach(function(pp){
      if(usedPorts[pp])throw new Error(usedPorts[pp]===n?"Host port "+pp+" collides with "+n+"'s own second published port — pick a different host port for "+n+", e.g. "+n+":"+(pp+100)+".":"Host port "+pp+" is claimed by both '"+usedPorts[pp]+"' and '"+n+"' — give one a different port, e.g. "+n+":"+(pp+100)+".");
      usedPorts[pp]=n;
    });
  });
  var pgPass=(want.postgres&&want.postgres.pass)||"devonly";
  var minioPass=(want.minio&&want.minio.pass)||"minioadmin";
  if(want.minio&&minioPass.length<8)throw new Error("MinIO root password must be at least 8 characters or the container refuses to start.");
  var pgUrl="postgresql+psycopg2://dev:"+encodeURIComponent(pgPass)+"@postgres:5432/dev";
  function tail(n,lines){
    if(opt.restart!=="no")lines.push("    restart: "+opt.restart);
    if(opt.profile==="lean"&&(n==="jupyter"||n==="dbt"))lines.push("    profiles: ['tools']");
    if(opt.limits!=="none"){var L=LIMITS[opt.limits][n];
      lines.push("    deploy:","      resources:","        limits:","          cpus: '"+L[0]+"'","          memory: "+L[1]);}
    lines.push("    networks: ['datastack']");
    return lines;
  }
  var svc={
   kafka:function(w){return tail("kafka",["  kafka:","    image: apache/kafka:3.9.0","    ports: ["+yq(w.port+":9092")+"]","    environment:","      KAFKA_NODE_ID: 1","      KAFKA_PROCESS_ROLES: broker,controller","      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093","      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:"+w.port,"      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@kafka:9093","      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER","      KAFKA_LOG_DIRS: /var/lib/kafka/data","      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1","    volumes: ['kafkadata:/var/lib/kafka/data']","    healthcheck:","      test: ['CMD-SHELL', '/opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list']","      interval: 10s","      timeout: 5s","      retries: 5","      start_period: 20s"]);},
   postgres:function(w){return tail("postgres",["  postgres:","    image: postgres:16","    ports: ["+yq(w.port+":5432")+"]","    environment:","      POSTGRES_USER: dev","      POSTGRES_PASSWORD: "+yq(pgPass),"      POSTGRES_DB: dev","    volumes: ['pgdata:/var/lib/postgresql/data']","    healthcheck:","      test: ['CMD-SHELL', 'pg_isready -U dev -d dev']","      interval: 5s","      timeout: 3s","      retries: 10"]);},
   minio:function(w){return tail("minio",["  minio:","    image: minio/minio","    command: server /data --console-address :9001","    ports: ["+yq(w.port+":9000")+", "+yq((w.port+1)+":9001")+"]","    environment:","      MINIO_ROOT_USER: minioadmin","      MINIO_ROOT_PASSWORD: "+yq(minioPass),"    volumes: ['miniodata:/data']","    healthcheck:","      test: ['CMD', 'curl', '-f', 'http://localhost:9000/minio/health/live']","      interval: 10s","      timeout: 5s","      retries: 5"]);},
   airflow:function(w){return tail("airflow",["  airflow:","    image: apache/airflow:2.10.4","    command: standalone","    ports: ["+yq(w.port+":8080")+"]","    environment:","      AIRFLOW__DATABASE__SQL_ALCHEMY_CONN: "+yq(pgUrl),"      AIRFLOW__CORE__EXECUTOR: LocalExecutor","      AIRFLOW__CORE__LOAD_EXAMPLES: 'false'","      AIRFLOW__CORE__DAGS_ARE_PAUSED_AT_CREATION: 'true'","    volumes: ['./dags:/opt/airflow/dags', './logs:/opt/airflow/logs', './plugins:/opt/airflow/plugins']","    depends_on:","      postgres:","        condition: service_healthy","    healthcheck:","      test: ['CMD-SHELL', 'curl -f http://localhost:8080/health']","      interval: 15s","      timeout: 5s","      retries: 5","      start_period: 60s"]);},
   spark:function(w){return tail("spark",["  spark:","    image: apache/spark:3.5.3","    command: /opt/spark/bin/spark-class org.apache.spark.deploy.master.Master","    ports: ["+yq(w.port+":7077")+", "+yq("8081:8080")+"]","    environment:","      SPARK_MASTER_HOST: spark","    healthcheck:","      test: ['CMD-SHELL', 'bash -c \"exec 3<>/dev/tcp/127.0.0.1/7077\"']","      interval: 10s","      timeout: 5s","      retries: 5"]);},
   "spark-worker":function(){return tail("spark-worker",["  spark-worker:","    image: apache/spark:3.5.3","    command: /opt/spark/bin/spark-class org.apache.spark.deploy.worker.Worker spark://spark:7077","    environment:","      SPARK_WORKER_CORES: '2'","      SPARK_WORKER_MEMORY: 2g","    depends_on:","      spark:","        condition: service_healthy","    healthcheck:","      test: ['CMD-SHELL', 'bash -c \"exec 3<>/dev/tcp/127.0.0.1/8081\"']","      interval: 10s","      timeout: 5s","      retries: 5"]);},
   dbt:function(){
     var env=["      DBT_PROFILES_DIR: /usr/app/profiles","      PGHOST: postgres","      PGPORT: '5432'","      PGUSER: dev","      PGPASSWORD: "+yq(pgPass),"      PGDATABASE: dev"];
     if(want.minio)env.push("      AWS_ENDPOINT_URL: http://minio:9000","      AWS_ACCESS_KEY_ID: minioadmin","      AWS_SECRET_ACCESS_KEY: "+yq(minioPass));
     return tail("dbt",["  dbt:","    image: ghcr.io/dbt-labs/dbt-postgres:1.9.latest","    command: ['sleep', 'infinity']","    working_dir: /usr/app","    environment:"].concat(env).concat(["    volumes: ['./dbt:/usr/app']","    depends_on:","      postgres:","        condition: service_healthy","    healthcheck:","      test: ['CMD-SHELL', 'dbt --version']","      interval: 30s","      timeout: 10s","      retries: 3"]));},
   jupyter:function(w){
     var env=["      JUPYTER_ENABLE_LAB: 'yes'"];
     if(want.spark)env.push("      SPARK_MASTER: spark://spark:7077");
     if(want.kafka)env.push("      KAFKA_BOOTSTRAP_SERVERS: kafka:9092");
     if(want.minio)env.push("      AWS_ENDPOINT_URL: http://minio:9000","      AWS_ACCESS_KEY_ID: minioadmin","      AWS_SECRET_ACCESS_KEY: "+yq(minioPass));
     if(want.postgres)env.push("      DATABASE_URL: "+yq("postgresql://dev:"+encodeURIComponent(pgPass)+"@postgres:5432/dev"));
     var dep=[];["spark","kafka","minio","postgres"].forEach(function(d){if(want[d])dep.push(d);});
     var lines=["  jupyter:","    image: jupyter/pyspark-notebook","    ports: ["+yq(w.port+":8888")+"]","    environment:"].concat(env).concat(["    volumes: ['./notebooks:/home/jovyan/work']","    healthcheck:","      test: ['CMD-SHELL', 'curl -f http://localhost:8888/api']","      interval: 15s","      timeout: 5s","      retries: 5"]);
     if(dep.length)lines=lines.concat(["    depends_on:"]).concat(dep.map(function(d){return "      - "+d;}));
     return tail("jupyter",lines);},
  };
  var out=["# Local data stack — development only; the default passwords are not for shared machines","services:"];
  order.forEach(function(n){out=out.concat(svc[n](want[n]));});
  var vols=[];if(want.kafka)vols.push("kafkadata");if(want.postgres)vols.push("pgdata");if(want.minio)vols.push("miniodata");
  if(vols.length){out.push("","volumes:");vols.forEach(function(v){out.push("  "+v+":");});}
  out.push("","networks:","  datastack:","    driver: bridge");
  out.push("","# Run: docker compose up -d    Stop: docker compose down (add -v to wipe volumes)");
  if(opt.profile==="lean")out.push("# Lean profile: jupyter/dbt do not start by default — docker compose --profile tools up -d");
  if(opt.limits!=="none"){
    var cpu=0,mem=0;order.forEach(function(n){var L=LIMITS[opt.limits][n];cpu+=parseFloat(L[0]);mem+=/G$/.test(L[1])?parseFloat(L[1])*1024:parseFloat(L[1]);});
    out.push("# Resource limits ("+opt.limits+"): caps sum to "+cpu.toFixed(1)+" CPUs / "+(mem>=1024?(mem/1024).toFixed(1)+" GiB":mem+" MiB")+" across "+order.length+" services — caps, not reservations.");
  }
  notes.forEach(function(n){out.push("# "+n);});
  if(want.kafka)out.push("# Kafka (KRaft, no ZooKeeper): bootstrap localhost:"+want.kafka.port+" from the host, kafka:9092 inside the stack.");
  if(want.airflow)out.push("# Airflow login is printed in its logs: docker compose logs airflow");
  if(want.dbt)out.push("# dbt: put your project in ./dbt (profiles.yml in ./dbt/profiles reading PGHOST/PGUSER/PGPASSWORD), then: docker compose exec dbt dbt run");
  out.push("# Variants: postgres:5433 changes the host port; postgres:5433:secret sets the password; spark-worker adds a worker; limits=small caps CPU/RAM; profile=lean gates jupyter/dbt.");
  return out.join("\n");
 }});
