/* Stackpile tool: dbt-ci (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-ci",{id:"dbt-ci",cat:"Data Engineering",name:"dbt CI Pipeline Generator (GitHub Actions)",desc:"Generate a GitHub Actions CI pipeline for dbt pull requests — slim CI with state selection, so a PR builds only what it changed.",
 sample:"my_project | snowflake | main",
 extras:'<div class="row"><div><label class="f" for="dbtCiVersion">dbt version pin</label><input type="text" id="dbtCiVersion" value="1.9.*"></div><div><label class="f" for="dbtCiWorkflow">Prod deploy workflow file</label><input type="text" id="dbtCiWorkflow" value="deploy.yml"></div></div>',
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<2||p.length>3||!p[0]||!p[1])throw new Error("Use: dbt project name | adapter (snowflake, bigquery, duckdb, postgres, redshift, databricks, spark) | base branch (optional)");
   var proj=p[0],ad=p[1].toLowerCase(),base=p[2]||"main";
   if(/[\s~^:?*[\\]/.test(base)||base.indexOf("..")>=0||base.indexOf("//")>=0||base.indexOf("@{")>=0||base==="@"||base==="HEAD"||base.charAt(0)==="-"||base.charAt(0)==="/"||base.charAt(0)==="."||base.slice(-1)==="/"||base.slice(-1)==="."||base.split("/").some(function(c){return c.charAt(0)==="."||/\.lock$/.test(c);}))throw new Error("Base branch '"+base+"' is not a valid git branch name.");
   var ver=(($("dbtCiVersion")&&$("dbtCiVersion").value)||"1.9.*").trim()||"1.9.*";
   if(!/^\d+\.\d+(\.\d+|\.\*)?$/.test(ver))throw new Error("dbt version pin '"+ver+"' should look like 1.9.* or 1.9.4 — it must match the dbt version production runs, or state selection compares incompatible manifests.");
   var wf=(($("dbtCiWorkflow")&&$("dbtCiWorkflow").value)||"deploy.yml").trim()||"deploy.yml";
   if(!/^[A-Za-z0-9_.-]+\.ya?ml$/.test(wf))throw new Error("Prod deploy workflow '"+wf+"' should be a workflow file name like deploy.yml (in .github/workflows/).");
   var pkg={snowflake:"dbt-snowflake",bigquery:"dbt-bigquery",duckdb:"dbt-duckdb",postgres:"dbt-postgres",redshift:"dbt-redshift",databricks:"dbt-databricks",spark:"dbt-spark"}[ad];
   if(!pkg)throw new Error("Unknown adapter '"+p[1]+"' — choose snowflake, bigquery, duckdb, postgres, redshift, databricks or spark (a typo here would pip-install a package that does not exist).");
   if(!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(proj))throw new Error("Project name '"+proj+"' should be the folder/name of your dbt project, with no spaces or shell characters.");
   function yq(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   var profile={
     snowflake:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: snowflake","            account: \"{{ env_var('DBT_ACCOUNT') }}\"","            user: \"{{ env_var('DBT_USER') }}\"","            password: \"{{ env_var('DBT_PASSWORD') }}\"","            role: \"{{ env_var('DBT_ROLE', 'CI') }}\"","            database: \"{{ env_var('DBT_DATABASE', 'CI') }}\"","            warehouse: \"{{ env_var('DBT_WAREHOUSE', 'CI_WH') }}\"","            schema: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            threads: 4"],
     bigquery:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: bigquery","            method: service-account-json","            project: \"{{ env_var('DBT_GCP_PROJECT') }}\"","            dataset: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            keyfile_json: \"{{ env_var('DBT_GCP_KEYFILE_JSON') }}\"","            threads: 4"],
     duckdb:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: duckdb","            path: ci.duckdb","            threads: 4"],
     postgres:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: postgres","            host: \"{{ env_var('DBT_HOST') }}\"","            user: \"{{ env_var('DBT_USER') }}\"","            pass: \"{{ env_var('DBT_PASSWORD') }}\"","            port: 5432","            dbname: \"{{ env_var('DBT_DATABASE', 'ci') }}\"","            schema: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            threads: 4"],
     redshift:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: redshift","            host: \"{{ env_var('DBT_HOST') }}\"","            user: \"{{ env_var('DBT_USER') }}\"","            password: \"{{ env_var('DBT_PASSWORD') }}\"","            port: 5439","            dbname: \"{{ env_var('DBT_DATABASE', 'ci') }}\"","            schema: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            threads: 4"],
     databricks:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: databricks","            catalog: \"{{ env_var('DBT_CATALOG', 'ci') }}\"","            schema: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            host: \"{{ env_var('DBT_HOST') }}\"","            http_path: \"{{ env_var('DBT_HTTP_PATH') }}\"","            token: \"{{ env_var('DBT_TOKEN') }}\"","            threads: 4"],
     spark:["      "+proj+":","        target: ci","        outputs:","          ci:","            type: spark","            method: thrift","            host: \"{{ env_var('DBT_HOST') }}\"","            port: 10000","            schema: \"ci_{{ env_var('GITHUB_RUN_ID', 'local') }}\"","            threads: 4"]
   }[ad];
   function shq(v){return "'"+String(v).replace(/'/g,"'\\''")+"'";}
   var lines=["# Save as .github/workflows/dbt-ci.yml",
     "name: dbt PR checks","","on:","  pull_request:","    branches: ["+yq(base)+"]","",
     "# actions: read lets this workflow find + download the prod manifest artifact",
     "# from the deploy workflow's run (a different run than this PR run).",
     "permissions:","  contents: read","  actions: read","",
     "jobs:","  slim-ci:","    runs-on: ubuntu-latest","    env:","      DBT_PROFILES_DIR: ./.ci-profiles","    steps:",
     "      - uses: actions/checkout@v4","        with:","          fetch-depth: 0",
     "      - uses: actions/setup-python@v5","        with:","          python-version: '3.11'",
     "      # Pinned to the production dbt version: state selection across dbt",
     "      # versions compares incompatible manifests and selects everything.",
     "      - run: pip install \""+pkg+"=="+ver+"\"",
     "      # CI profile: secrets come from GitHub Actions secrets via env_var(),",
     "      # never from the repo. Add DBT_* secrets under Settings > Secrets.",
     "      - name: Write CI profiles.yml","        run: |","          mkdir -p .ci-profiles","          cat > .ci-profiles/profiles.yml <<'EOF'"]
     .concat(profile.map(function(l){return "    "+l;}))
     .concat(["          EOF",
     "      - run: dbt deps --project-dir "+proj,
     "      # Slim CI diffs against the production manifest. download-artifact alone",
     "      # only sees artifacts from THIS run, so first find the latest successful",
     "      # "+wf+" run on "+base+", then download its 'prod-manifest' artifact by run-id.",
     "      - name: Find latest successful prod deploy run",
     "        id: prod",
     "        env:",
     "          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}",
     "        run: |",
     "          run_id=$(gh run list --workflow "+shq(wf)+" --branch "+shq(base)+" --status success --limit 1 --json databaseId --jq '.[0].databaseId // empty')",
     "          echo \"run_id=$run_id\" >> \"$GITHUB_OUTPUT\"",
     "          if [ -z \"$run_id\" ]; then echo \"No successful prod deploy yet — slim CI will fall back to a full build.\"; fi",
     "      - name: Download production manifest",
     "        if: steps.prod.outputs.run_id != ''",
     "        uses: actions/download-artifact@v4",
     "        with:",
     "          name: prod-manifest",
     "          path: ./prod-manifest",
     "          run-id: ${{ steps.prod.outputs.run_id }}",
     "          github-token: ${{ secrets.GITHUB_TOKEN }}",
     "      - name: Build changed models (full build until a prod manifest exists)",
     "        run: |",
     "          if [ -f ./prod-manifest/manifest.json ]; then",
     "            dbt build --select state:modified+ --state ./prod-manifest --project-dir "+proj,
     "          else",
     "            echo \"No prod manifest available — running a full build instead of failing.\"",
     "            dbt build --project-dir "+proj,
     "          fi",
     "",
     "# ---------------------------------------------------------------------------",
     "# One-time setup in your prod deploy workflow (.github/workflows/"+wf+"),",
     "# after the production `dbt build`/`dbt run` step — this is what slim CI reads:",
     "#",
     "#   - name: Upload production manifest for slim CI",
     "#     uses: actions/upload-artifact@v4",
     "#     with:",
     "#       name: prod-manifest",
     "#       path: "+proj+"/target/manifest.json",
     "#       retention-days: 30",
     "#",
     "# Project: "+proj+" \u00b7 adapter: "+ad+" \u00b7 base branch: "+base+" \u00b7 dbt "+ver,
     "# Keep the CI warehouse tiny and the CI role read-mostly: CI proves models build",
     "# and tests pass \u2014 it is not a performance test."]);
   return lines.join("\n");
 }});
