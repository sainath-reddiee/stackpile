/* Stackpile tool: gha-ci (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gha-ci",{id:"gha-ci",cat:"Developer",name:"GitHub Actions CI Generator",desc:"A production-shaped GitHub Actions CI workflow for your stack — checkout, cached setup, lint, test, build — from 'stack | version | branch'. Node, Python, Go, Java (Maven) or a Docker image build.",
 sample:"python | 3.12 | main",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<1||!p[0])throw new Error("Use: stack | version | branch — stacks: node, python, go, java, docker");
   var stack=p[0].toLowerCase(),ver=p[1]||"",branch=p[2]||"main";
   var head=["name: CI","","on:","  push:","    branches: ["+branch+"]","  pull_request:","    branches: ["+branch+"]","","permissions:","  contents: read","","concurrency:","  group: ci-${{ github.ref }}","  cancel-in-progress: true","","jobs:","  build:","    runs-on: ubuntu-latest","    steps:","      - uses: actions/checkout@v4"];
   var tails={
     node:["      - uses: actions/setup-node@v4","        with:","          node-version: '"+(ver||"20")+"'","          cache: npm","      - run: npm ci","      - run: npm run lint --if-present","      - run: npm test","      - run: npm run build --if-present"],
     python:["      - uses: actions/setup-python@v5","        with:","          python-version: '"+(ver||"3.12")+"'","          cache: pip","      - run: pip install -r requirements.txt","      - run: ruff check .        # or flake8 — keep ONE linter, configured in the repo","      - run: pytest -q"],
     go:["      - uses: actions/setup-go@v5","        with:","          go-version: '"+(ver||"1.22")+"'","      - run: go vet ./...","      - run: go test ./...","      - run: go build ./..."],
     java:["      - uses: actions/setup-java@v4","        with:","          distribution: temurin","          java-version: '"+(ver||"21")+"'","          cache: maven","      - run: mvn -B verify"],
     docker:["      - uses: docker/setup-buildx-action@v3","      - uses: docker/build-push-action@v6","        with:","          context: .","          push: false   # CI proves the image builds; pushing belongs in the release workflow","          tags: app:ci","          cache-from: type=gha","          cache-to: type=gha,mode=max"]
   };
   if(!tails[stack])throw new Error("Unknown stack '"+p[0]+"' — choose node, python, go, java or docker. For dbt projects use the dbt CI Pipeline Generator (Data Engineering).");
   return head.concat(tails[stack],["","# Kept deliberately small: one job that must be green before merge.","# Add deploy as a separate workflow on tags/releases — CI that can also","# deploy turns every red build into a production question."]).join("\n");
 }});
