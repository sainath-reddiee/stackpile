/* Stackpile tool: git-ref (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("git-ref",{id:"git-ref",cat:"Developer",name:"Git Command Reference",desc:"The git commands working developers actually reach for, in plain words — search by what you are trying to do ('undo', 'stash', 'cherry'). The companion to the Git Command Builder, which assembles commands interactively.",
 sample:"undo",
 run:function(inp){
   var rows=[
["git status","See what is changed, staged and untracked right now. Run it constantly."],
["git switch -c feat/x","Create a branch and move to it (the modern spelling of checkout -b)."],
["git switch main","Move back to main. Uncommitted work travels with you if it does not conflict."],
["git add -p","Stage changes hunk by hunk — review as you stage, commit clean stories."],
["git commit --amend --no-edit","Fold staged changes into the last commit, keeping its message. Only before pushing."],
["git restore file.sql","Throw away unstaged edits to one file. Gone is gone — no undo for this undo."],
["git restore --staged file.sql","Unstage a file but keep the edits in your working tree."],
["git reset --soft HEAD~1","Undo the last commit, keep everything staged. The gentle reset."],
["git reset --hard HEAD~1","Undo the last commit AND its changes. The one to say out loud before running."],
["git stash push -m 'wip'","Park uncommitted work; git stash pop brings it back. -u includes untracked files."],
["git log --oneline --graph --all","The map of everything — branches, merges and where you are."],
["git diff --staged","What is about to be committed. Read it before every commit."],
["git blame -L 40,60 file.sql","Who last touched lines 40–60, and in which commit. For context, not blame."],
["git cherry-pick <sha>","Copy one commit onto this branch — a hotfix from main onto a release branch."],
["git rebase -i HEAD~4","Rewrite, squash, reorder or reword the last 4 commits. Interactive and powerful."],
["git pull --rebase","Replay your local commits on top of the freshly fetched remote — linear history."],
["git push --force-with-lease","Force-push a rewritten branch, but only if the remote is where you last saw it. The safe force."],
["git bisect start","Binary-search history for the commit that broke it: mark good/bad, git does the halving."],
["git worktree add ../hotfix main","A second working directory on another branch — fix production without disturbing your feature tree."],
["git reflog","Everywhere HEAD has been. The real undo history — lost commits live here for ~90 days."],
["git clean -nd","Preview deleting untracked files (-n = dry run). Run with -f only after the preview."],
["git remote -v","Where this repo pushes and pulls. Two lines per remote, fetch and push."],
["git tag -a v1.4.0 -m 'release'","An annotated, named snapshot — how releases are marked."],
["git shortlog -sn","Commits per author, counted. Standup archaeology."],
["git rev-parse --abbrev-ref HEAD","Print the current branch name — for scripts and prompts."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("Nothing matches '"+inp.trim()+"' — try 'undo', 'stash', 'branch' or 'commit'.");
   return hits.map(function(r){return r[0]+"\n  "+r[1];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" commands shown.";
 }});
