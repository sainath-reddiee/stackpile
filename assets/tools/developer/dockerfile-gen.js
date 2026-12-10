/* Stackpile tool: dockerfile-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dockerfile-gen",{id:"dockerfile-gen",cat:"Developer",name:"Dockerfile Generator",desc:"A sane, production-leaning Dockerfile for Node, Python, Go or a static site — small base images, dependencies installed before source is copied (layer caching), non-dev defaults.",sample:"",
 extras:'<div class="row"><div><label class="f" for="dfRt">Runtime</label><select id="dfRt"><option value="node">Node.js 20</option><option value="python">Python 3.12</option><option value="go">Go 1.22 (multi-stage)</option><option value="static">Static site (nginx)</option></select></div><div><label class="f" for="dfPort">App port</label><input type="number" id="dfPort" value="3000"></div></div>',noInput:true,
 run:function(){var rt=($("dfRt")&&$("dfRt").value)||"node",port=parseInt(($("dfPort")&&$("dfPort").value),10)||3000;
 if(rt==="python")return ["FROM python:3.12-slim","WORKDIR /app","COPY requirements.txt .","RUN pip install --no-cache-dir -r requirements.txt","COPY . .","EXPOSE "+port,"CMD [\"python\", \"app.py\"]"].join("\n");
 if(rt==="go")return ["FROM golang:1.22-alpine AS build","WORKDIR /src","COPY . .","RUN go build -o /out/app .","","FROM alpine:3.20","COPY --from=build /out/app /usr/local/bin/app","EXPOSE "+port,"CMD [\"/usr/local/bin/app\"]"].join("\n");
 if(rt==="static")return ["FROM nginx:alpine","COPY . /usr/share/nginx/html","EXPOSE "+port].join("\n");
 return ["FROM node:20-alpine","WORKDIR /app","COPY package*.json ./","RUN npm ci --omit=dev","COPY . .","EXPOSE "+port,"CMD [\"node\", \"server.js\"]"].join("\n");}});
