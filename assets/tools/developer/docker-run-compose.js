/* Stackpile tool: docker-run-compose (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("docker-run-compose",{id:"docker-run-compose",cat:"Developer",name:"Docker Run → Compose Converter",desc:"Turn a docker run command into a docker-compose.yml service — ports, env, volumes, restart policy, networks and the command all carried across. Paste the run command you found in a README and get the Compose file you actually keep.",
 sample:"docker run -d --name web -p 8080:80 -e TZ=Asia/Kolkata -e MODE=prod -v site:/usr/share/nginx/html --restart unless-stopped nginx:1.27",
 run:function(inp){
  var s=inp.trim().replace(/\\\n/g," ").replace(/^docker\s+run\s+/,"");
  if(s===inp.trim()&&!/^docker/.test(inp))throw new Error("Start with a full docker run command.");
  var toks=s.match(/"([^"]*)"|'([^']*)'|(\S+)/g)||[];
  toks=toks.map(function(t){return t.replace(/^"|"$|^'|'$/g,"");});
  var o={ports:[],env:[],vols:[],nets:[]},image="",cmd=[],i=0;
  function val(){i++;return toks[i]||"";}
  for(i=0;i<toks.length;i++){
    var t=toks[i];
    if(t==="--name")o.name=val();
    else if(t==="-p"||t==="--publish")o.ports.push(val());
    else if(t==="-e"||t==="--env")o.env.push(val());
    else if(t==="--env-file")o.envfile=val();
    else if(t==="-v"||t==="--volume")o.vols.push(val());
    else if(t==="--restart")o.restart=val();
    else if(t==="--network")o.nets.push(val());
    else if(t==="-w"||t==="--workdir")o.workdir=val();
    else if(t==="--user")o.user=val();
    else if(t==="--entrypoint")o.entrypoint=val();
    else if(t==="-d"||t==="--detach"||t==="--rm"||t==="-it"||t==="-i"||t==="-t"||t==="--privileged"){if(t==="--privileged")o.privileged=true;}
    else if(t.indexOf("--name=")===0)o.name=t.slice(7);
    else if(t.indexOf("--restart=")===0)o.restart=t.slice(10);
    else if(t.indexOf("-e")===0&&t.length>2)o.env.push(t.slice(2));
    else if(t.indexOf("-p")===0&&t.length>2)o.ports.push(t.slice(2));
    else if(t.charAt(0)!=="-"&&!image)image=t;
    else if(image)cmd.push(t);
  }
  if(!image)throw new Error("No image found in that command — a docker run line ends with the image name (then an optional command).");
  var svc=o.name||image.split("/").pop().split(":")[0].replace(/[^a-z0-9_-]/gi,"-")||"app";
  var out=["services:","  "+svc+":","    image: "+image];
  if(o.name)out.push("    container_name: "+o.name);
  if(o.ports.length){out.push("    ports:");o.ports.forEach(function(p){out.push('      - "'+p+'"');});}
  if(o.env.length){out.push("    environment:");o.env.forEach(function(e){out.push("      - "+e);});}
  if(o.envfile)out.push("    env_file:","      - "+o.envfile);
  if(o.vols.length){out.push("    volumes:");o.vols.forEach(function(v){out.push("      - "+v);});}
  if(o.restart)out.push("    restart: "+o.restart);
  if(o.nets.length){out.push("    networks:");o.nets.forEach(function(n){out.push("      - "+n);});}
  if(o.workdir)out.push("    working_dir: "+o.workdir);
  if(o.user)out.push("    user: \""+o.user+"\"");
  if(o.entrypoint)out.push("    entrypoint: "+o.entrypoint);
  if(o.privileged)out.push("    privileged: true");
  if(cmd.length)out.push("    command: "+cmd.join(" "));
  out.push("","# -d / --rm / -it are run-time choices, not Compose settings, so they are not carried over.","# Start it with: docker compose up -d");
  return out.join("\n");
 }});
