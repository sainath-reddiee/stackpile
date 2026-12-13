/* Stackpile tool: kubernetes-manifest-validator (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kubernetes-manifest-validator",{id:"kubernetes-manifest-validator",cat:"IT & Workplace",name:"Kubernetes Manifest Validator & Explainer",desc:"Check Deployment, Service and Ingress manifests for missing resources and probes, root containers, selector mismatches and plain-text secrets — with a patched container snippet.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="k8sYaml">Kubernetes YAML (multiple documents separated by ---)</label><textarea id="k8sYaml" rows="16">apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 1\n  selector:\n    matchLabels:\n      app: web\n  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n        - name: web\n          image: myapp:latest\n          ports:\n            - containerPort: 3000\n          env:\n            - name: DB_PASSWORD\n              value: hunter2secret\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  type: LoadBalancer\n  selector:\n    app: web-frontend\n  ports:\n    - port: 80\n      targetPort: 8080</textarea></div></div><p class="mono">Secret values are masked. This is a best-practice review, not schema validation — pair with kubeconform or kubectl --dry-run=server. Guidance only, not a security certification.</p>',
 noInput:true,
 run:function(){
  var raw=($("k8sYaml").value||"");
  if(!raw.trim())throw new Error("Paste Kubernetes YAML with apiVersion and kind, documents separated by ---");
  if(/\t/.test(raw))throw new Error("YAML contains tab characters — Kubernetes YAML forbids tabs for indentation. Convert tabs to spaces.");
  // Minimal YAML subset parser: nested maps, lists, scalars, quoted strings, inline [a, b] / {k: v}.
  function scalar(s){
    s=s.trim();
    if(s==="")return null;
    if(/^".*"$/.test(s)||/^'.*'$/.test(s))return s.slice(1,-1);
    if(s==="true")return true;if(s==="false")return false;
    if(s==="null"||s==="~")return null;
    if(/^-?\d+$/.test(s))return parseInt(s,10);
    if(/^-?\d+\.\d+$/.test(s))return parseFloat(s);
    if(/^\[.*\]$/.test(s)){var inner=s.slice(1,-1).trim();return inner?inner.split(",").map(scalar):[];}
    if(/^\{.*\}$/.test(s)){var o={},body=s.slice(1,-1).trim();if(body)body.split(",").forEach(function(p){
      var kv=p.split(":");o[kv[0].trim()]=scalar(kv.slice(1).join(":"));});return o;}
    return s;
  }
  function parseDoc(text){
    var lines=[];
    text.split(/\n/).forEach(function(l){
      if(!l.trim()||/^\s*#/.test(l))return;
      var indent=l.match(/^\s*/)[0].length;
      lines.push({indent:indent,text:l.trim()});
    });
    var pos=0;
    function parseBlock(indent){
      if(pos>=lines.length)return null;
      if(lines[pos].text.indexOf("- ")===0||lines[pos].text==="-"){
        var arr=[];
        while(pos<lines.length&&lines[pos].indent===indent&&(lines[pos].text.indexOf("- ")===0||lines[pos].text==="-")){
          var rest=lines[pos].text.replace(/^-\s*/,"");
          if(rest===""){pos++;arr.push(parseBlock(lines[pos]?lines[pos].indent:indent+2));}
          else if(/^[^:\s][^:]*:(\s|$)/.test(rest)){
            // inline first key of a map item: rewrite as a virtual line
            lines[pos]={indent:indent+2,text:rest};
            arr.push(parseBlock(indent+2));
          }else{arr.push(scalar(rest));pos++;}
        }
        return arr;
      }
      var obj={};
      while(pos<lines.length&&lines[pos].indent===indent&&lines[pos].text.indexOf("- ")!==0){
        var m=lines[pos].text.match(/^([^:]+):\s*(.*)$/);
        if(!m)throw new Error("Could not parse YAML line: '"+lines[pos].text+"'. Check indentation (2 spaces per level) and that every key has a colon.");
        var key=m[1].trim().replace(/^"|"$/g,""),val=m[2];
        pos++;
        if(val==="|"||val===">"||val==="|-"||val===">-"){
          var block=[];while(pos<lines.length&&lines[pos].indent>indent){block.push(lines[pos].text);pos++;}
          obj[key]=block.join("\n");
        }else if(val!==""){obj[key]=scalar(val);}
        else if(pos<lines.length&&lines[pos].indent>indent){obj[key]=parseBlock(lines[pos].indent);}
        else if(pos<lines.length&&lines[pos].indent===indent&&lines[pos].text.indexOf("- ")===0){obj[key]=parseBlock(indent);}
        else obj[key]=null;
      }
      return obj;
    }
    if(!lines.length)return null;
    return parseBlock(lines[0].indent);
  }
  var docs=raw.split(/^---\s*$/m).map(function(d){return d.trim();}).filter(Boolean).map(function(d,i){
    var parsed;try{parsed=parseDoc(d);}catch(e){throw new Error("Document "+(i+1)+": "+e.message);}
    if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error("Document "+(i+1)+" is not a mapping — expected apiVersion/kind/metadata/spec.");
    return parsed;
  });
  if(!docs.length)throw new Error("No YAML documents found.");
  var findings=[],score=100;
  function add(sev,pts,where,title,fix){findings.push({sev:sev,pts:pts,where:where,title:title,fix:fix});score-=pts;}
  function get(o,path){var n=o;path.split(".").forEach(function(k){n=n&&n[k];});return n;}
  var deployments=[],services=[];
  docs.forEach(function(doc,di){
    var kind=doc.kind||"(missing kind)",name=get(doc,"metadata.name")||"(unnamed)",where=kind+"/"+name;
    if(!doc.apiVersion)add("HIGH",8,where,"No apiVersion","Add apiVersion (apps/v1 for Deployment, v1 for Service/ConfigMap, networking.k8s.io/v1 for Ingress) — kubectl rejects manifests without it.");
    if(!doc.kind)add("HIGH",8,where,"No kind","Add kind: Deployment / Service / Ingress / ... so the API server knows what to create.");
    if(!get(doc,"metadata.name"))add("MEDIUM",5,where,"No metadata.name","Name every resource; unnamed objects are unmanageable.");
    if(kind!=="Namespace"&&kind!=="ClusterRole"&&kind!=="ClusterRoleBinding"&&!get(doc,"metadata.namespace"))
      add("LOW",3,where,"No namespace (lands in default)","Set metadata.namespace explicitly — default namespace sprawl makes RBAC, quotas and cleanup painful.");
    if(kind==="Deployment"||kind==="StatefulSet"||kind==="DaemonSet"){
      deployments.push(doc);
      var spec=doc.spec||{},tmpl=spec.template||{},podSpec=tmpl.spec||{};
      var labels=get(tmpl,"metadata.labels")||{},match=get(spec,"selector.matchLabels")||{};
      Object.keys(match).forEach(function(k){
        if(String(labels[k])!==String(match[k]))add("CRITICAL",15,where,"Selector matchLabels "+k+"="+match[k]+" does not match pod template label "+k+"="+(labels[k]||"(missing)"),"Deployment selector must match template labels or the API server rejects it / no pods are managed. Align them.");
      });
      if(kind==="Deployment"){
        if(spec.replicas==null)add("LOW",3,where,"replicas not set (defaults to 1)","Set replicas explicitly; 1 replica means every deploy and node drain is downtime.");
        else if(spec.replicas===1)add("MEDIUM",5,where,"replicas: 1 — single point of failure","Run at least 2 replicas for anything user-facing, plus a PodDisruptionBudget, so rolling updates and node maintenance are zero-downtime.");
        if(!spec.strategy)add("INFO",0,where,"No update strategy stated","Default RollingUpdate (25% surge/unavailable) is fine for most; state maxUnavailable: 0 for strict zero-downtime.");
      }
      if(podSpec.hostNetwork)add("HIGH",10,where,"hostNetwork: true","Pods share the host network namespace — port conflicts and weakened isolation. Remove unless this is a node agent that truly needs it.");
      if(podSpec.hostPID||podSpec.hostIPC)add("HIGH",10,where,"hostPID/hostIPC enabled","Host namespaces expose other processes. Remove unless debugging tooling requires it.");
      var podSC=podSpec.securityContext||{};
      var containers=[].concat(podSpec.containers||[],podSpec.initContainers||[]);
      if(!containers.length)add("HIGH",10,where,"No containers in pod template","spec.template.spec.containers must list at least one container.");
      containers.forEach(function(c){
        var cw=where+" container "+(c.name||"(unnamed)");
        var img=String(c.image||"");
        if(!img)add("HIGH",10,cw,"No image","Set image with a pinned tag.");
        else if(/:latest$/.test(img)||!/[:@]/.test(img.replace(/^[^\/]+\//,"")))
          add("HIGH",8,cw,"Image '"+img+"' is unpinned (latest/implicit)","Pin an exact tag or digest. latest + IfNotPresent means nodes run different builds silently.");
        if(c.imagePullPolicy==="Always"&&/:latest$/.test(img))add("INFO",0,cw,"imagePullPolicy Always with latest","Consistent for dev; for production pin the tag and use IfNotPresent for faster, reproducible starts.");
        var res=c.resources||{};
        if(!get(res,"requests.cpu")||!get(res,"requests.memory"))
          add("HIGH",9,cw,"Missing CPU/memory requests","Requests drive scheduling. Without them pods are BestEffort QoS — first to be evicted under pressure. Start from observed usage (kubectl top) and set requests near p95.");
        if(!get(res,"limits.memory"))
          add("MEDIUM",6,cw,"No memory limit","Set a memory limit so a leak OOM-kills one container instead of pressuring the whole node. (CPU limits are more debatable — throttling hurts latency; many teams request CPU without limiting it.)");
        if(!c.livenessProbe)add("MEDIUM",6,cw,"No livenessProbe","Add an HTTP/TCP/exec liveness probe so a hung process is restarted instead of serving errors forever. Keep it cheap and dependency-free.");
        if(!c.readinessProbe)add("MEDIUM",6,cw,"No readinessProbe","Add a readiness probe so traffic only reaches pods that can serve — critical during rollouts and warm-up.");
        var sc=c.securityContext||{};
        if(sc.privileged)add("CRITICAL",18,cw,"privileged: true","Privileged containers are host-root equivalent. Remove; add back only specific capabilities if proven necessary.");
        if(sc.runAsUser===0)add("HIGH",10,cw,"runAsUser: 0 (root)","Run as a non-root UID (e.g. 10001) and set runAsNonRoot: true so the kubelet enforces it.");
        else if(!sc.runAsNonRoot&&!podSC.runAsNonRoot)add("MEDIUM",6,cw,"runAsNonRoot not enforced","Set securityContext.runAsNonRoot: true (pod or container) and a non-root runAsUser. Pod Security Standards restricted profile requires it.");
        if(sc.allowPrivilegeEscalation!==false)add("MEDIUM",5,cw,"allowPrivilegeEscalation not false","Set allowPrivilegeEscalation: false — blocks setuid binaries gaining more privilege than the parent.");
        if(sc.readOnlyRootFilesystem!==true)add("LOW",3,cw,"Root filesystem is writable","Set readOnlyRootFilesystem: true and mount emptyDir/tmpfs only where the app writes (/tmp, cache).");
        var caps=get(sc,"capabilities.drop")||[];
        if(!caps.map(String).some(function(x){return x.toUpperCase()==="ALL";}))
          add("LOW",3,cw,"Capabilities not dropped","Add capabilities: { drop: [\"ALL\"] } and add back only what is needed (often just NET_BIND_SERVICE for low ports, or none).");
        (c.env||[]).forEach(function(e){
          if(e&&e.name&&/(password|secret|token|api[_-]?key)/i.test(e.name)&&e.value)
            add("CRITICAL",16,cw,"Plain-text secret env "+e.name+" (value masked)","Use valueFrom.secretKeyRef with a Secret (ideally from an external secrets manager). Plain values sit in git, etcd and kubectl describe output. Rotate the exposed value.");
        });
        (c.ports||[]).forEach(function(p){
          if(p&&p.hostPort)add("MEDIUM",5,cw,"hostPort "+p.hostPort+" used","hostPort pins pods to nodes and causes scheduling conflicts. Use a Service instead.");
        });
      });
      var vols=podSpec.volumes||[];
      vols.forEach(function(v){if(v&&v.hostPath)add("HIGH",9,where,"hostPath volume '"+(v.name||"")+"' ("+get(v,"hostPath.path")+")","hostPath exposes node files to the pod. Use PVCs/ConfigMaps/Secrets; hostPath belongs to node agents only.");});
    }
    if(kind==="Service"){
      services.push(doc);
      var sspec=doc.spec||{};
      if(sspec.type==="LoadBalancer")add("MEDIUM",5,where,"type: LoadBalancer","Each LoadBalancer is a cloud LB with cost and a public IP. Prefer one Ingress/Gateway in front of ClusterIP services unless you need L4 exposure.");
      if(sspec.type==="NodePort")add("LOW",3,where,"type: NodePort","NodePort exposes a high port on every node — fine for dev/on-prem, usually replaced by Ingress in production.");
      if(!sspec.selector||!Object.keys(sspec.selector).length)add("MEDIUM",6,where,"Service has no selector","Without a selector the Service routes nowhere unless you manage Endpoints manually.");
      (sspec.ports||[]).forEach(function(p){
        if(p&&p.targetPort!=null&&typeof p.targetPort==="number"&&(p.targetPort<1||p.targetPort>65535))
          add("HIGH",8,where,"targetPort "+p.targetPort+" is out of range","targetPort must be 1-65535 or a named container port.");
      });
    }
    if(kind==="Ingress"){
      var ispec=doc.spec||{};
      if(!ispec.tls)add("HIGH",9,where,"Ingress has no TLS section","Terminate HTTPS at the Ingress (cert-manager + Lets Encrypt is the usual path) and redirect HTTP to HTTPS.");
      if(!ispec.ingressClassName&&!get(doc,"metadata.annotations.kubernetes\\.io/ingress\\.class"))
        add("LOW",3,where,"No ingressClassName","Set spec.ingressClassName so the right controller picks this up in multi-controller clusters.");
    }
    if(kind==="Secret"&&doc.stringData)
      add("MEDIUM",6,where,"Secret uses stringData in the manifest","Fine for applying, dangerous in git. Keep real values out of the repo (sealed-secrets / external-secrets / SOPS).");
    if(kind==="HorizontalPodAutoscaler")add("INFO",0,where,"HPA present","Confirm the target Deployment sets CPU/memory requests — utilisation percentages are meaningless without them.");
  });
  // Cross-check Service selector / targetPort against Deployments
  services.forEach(function(svc){
    var sel=get(svc,"spec.selector")||{},sname=get(svc,"metadata.name")||"service";
    deployments.forEach(function(dep){
      var labels=get(dep,"spec.template.metadata.labels")||{};
      var matches=Object.keys(sel).every(function(k){return String(labels[k])===String(sel[k]);});
      if(Object.keys(sel).length&&!matches)
        add("HIGH",10,"Service/"+sname,"Selector "+JSON.stringify(sel)+" matches no pod labels of Deployment/"+(get(dep,"metadata.name")||"")+" "+JSON.stringify(labels),"A Service whose selector matches no pods has zero endpoints and returns connection refused. Align selector with pod template labels.");
      var cports=[];
      (get(dep,"spec.template.spec.containers")||[]).forEach(function(c){(c.ports||[]).forEach(function(p){if(p&&p.containerPort)cports.push(p.containerPort);if(p&&p.name)cports.push(p.name);});});
      (get(svc,"spec.ports")||[]).forEach(function(p){
        if(p&&p.targetPort!=null&&cports.length&&cports.indexOf(p.targetPort)<0)
          add("HIGH",9,"Service/"+sname,"targetPort "+p.targetPort+" is not a containerPort of the Deployment ("+cports.join(", ")+")","Traffic will be refused. Set targetPort to the port the container actually listens on, or use a named port.");
      });
    });
  });
  score=Math.max(0,score);
  var order={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3,INFO:4};
  findings.sort(function(a,b){return order[a.sev]-order[b.sev]||b.pts-a.pts;});
  var out=["=== Kubernetes manifest review ===",
    "Documents: "+docs.length+" ("+docs.map(function(d){return (d.kind||"?")+"/"+(get(d,"metadata.name")||"?");}).join(", ")+")",
    "Score: "+score+"/100   Findings: "+findings.length+"   (best-practice checklist, not schema validation)",""];
  if(!findings.length)out.push("No findings — resources, probes, security context and selectors all look sane. Still run kubeconform/kubectl dry-run for schema and admission checks.");
  findings.forEach(function(f,i){out.push((i+1)+". ["+f.sev+(f.pts?" -"+f.pts:"")+"] "+f.where+": "+f.title);out.push("   Fix: "+f.fix);});
  out.push("","--- Hardened container snippet (adapt names/ports/values) ---",
    "          resources:",
    "            requests: { cpu: \"250m\", memory: \"256Mi\" }",
    "            limits:   { memory: \"512Mi\" }",
    "          readinessProbe:",
    "            httpGet: { path: /healthz, port: 3000 }",
    "            initialDelaySeconds: 5",
    "            periodSeconds: 10",
    "          livenessProbe:",
    "            httpGet: { path: /healthz, port: 3000 }",
    "            initialDelaySeconds: 15",
    "            periodSeconds: 20",
    "          securityContext:",
    "            runAsNonRoot: true",
    "            runAsUser: 10001",
    "            allowPrivilegeEscalation: false",
    "            readOnlyRootFilesystem: true",
    "            capabilities: { drop: [\"ALL\"] }",
    "            seccompProfile: { type: RuntimeDefault }",
    "          env:",
    "            - name: DB_PASSWORD",
    "              valueFrom: { secretKeyRef: { name: app-secrets, key: db-password } }");
  out.push("","Also consider: PodDisruptionBudget for multi-replica services, NetworkPolicy default-deny, image digest pinning, and resource quotas per namespace.");
  out.push("Limits: a YAML-subset parser and best-practice rules on-device. It does not validate against the Kubernetes OpenAPI schema, CRDs, or admission policies (Kyverno/OPA) — run kubeconform and kubectl apply --dry-run=server before applying. Guidance, not certification.");
  return out.join("\n");
 }});