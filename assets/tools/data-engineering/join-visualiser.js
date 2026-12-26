/* Stackpile tool: join-visualiser (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("join-visualiser",{id:"join-visualiser",cat:"Data Engineering",name:"JOIN Visualiser & Type Picker",desc:"Paste two small CSV tables and a key — see the exact joined rows, Venn counts for every join type, and duplicate-key fan-out warnings.",
 sample:"left:\norder_id,customer_id,total\n101,1,50\n102,2,75\n103,3,20\n104,2,10\nright:\ncustomer_id,name,region\n1,Asha,IN\n2,Ravi,IN\n4,Mei,SG\nkey: customer_id\ntype: left",
 run:function(inp){
  /* Syntax:
       left:            (CSV with header row)
       order_id,customer_id,total
       …
       right:
       customer_id,name
       …
       key: customer_id          (or left_key=right_key, composite: a,b)
       type: left                (inner|left|right|full|anti|semi,
                                  optionally "right anti" / "right semi")
     Naive pastes: two CSV blocks separated by a blank line or --- (key =
     first shared column, type = inner, both stated), or an English line
     anywhere: "left join on customer_id" / "show unmatched left rows on id".
     SQL semantics: empty/NULL keys never match; duplicate keys fan out
     multiplicatively and are called out with the worst offenders. */
  var raw=String(inp==null?"":inp);
  if(!raw.trim())
    throw new Error("Paste two CSV tables with left:/right: headers plus key: and type: lines — or just two CSV blocks separated by a blank line and the shared column becomes the key.");

  var lines=raw.split("\n");
  var sections={left:null,right:null},keySpec=null,typeSpec=null,english=null;
  var current=null,buffers={left:[],right:[]},loose=[];
  var TYPE_WORDS={inner:1,left:1,right:1,full:1,outer:1,anti:1,semi:1,cross:1};
  lines.forEach(function(line){
    var m;
    if(m=line.match(/^\s*(left|right)\s*:\s*$/i)){current=m[1].toLowerCase();return;}
    if(m=line.match(/^\s*(?:left|right)\s+(?:table\s*)?:\s*(.+)$/i)){
      /* "left: orders" naming a table — label only, CSV follows */
      current=/left/i.test(line)?"left":"right";return;
    }
    if(m=line.match(/^\s*key\s*:\s*(.+)$/i)){keySpec=m[1].trim();current=null;return;}
    if(m=line.match(/^\s*(?:join\s*)?type\s*:\s*(.+)$/i)){typeSpec=m[1].trim();current=null;return;}
    if(m=line.match(/^\s*on\s*:\s*(.+)$/i)){keySpec=m[1].trim();current=null;return;}
    if(current){buffers[current].push(line);return;}
    loose.push(line);
  });
  /* English instruction among loose lines (or anywhere if no sections). */
  var looseText=loose.join("\n");
  var eng=looseText.match(/\b(left|right|inner|full(?:\s+outer)?|anti|semi|cross)?\s*(?:outer\s+)?join\b[^\n]*?\bon\s+([A-Za-z_][\w]*(?:\s*=\s*[A-Za-z_][\w]*)?(?:\s*,\s*[A-Za-z_][\w]*(?:\s*=\s*[A-Za-z_][\w]*)?)*)/i)
       || looseText.match(/\b(unmatched|anti|semi)\b[^\n]*?\bon\s+([A-Za-z_][\w]*)/i);
  if(eng){
    english=eng[0].trim();
    if(!typeSpec&&eng[1])typeSpec=/unmatched/i.test(eng[1])?"anti":eng[1];
    if(!keySpec)keySpec=eng[2];
    looseText=looseText.replace(eng[0]," ");
  }
  var detected;
  if(buffers.left.length||buffers.right.length){
    if(!buffers.left.join("").trim()||!buffers.right.join("").trim())
      throw new Error("Both tables are needed: a left: CSV block and a right: CSV block, each with a header row. One side is empty.");
    sections.left=buffers.left.join("\n");sections.right=buffers.right.join("\n");
    detected="labelled left:/right: CSV tables"+(english?" + English instruction '"+english+"'":"");
  }else{
    var blocks=looseText.split(/\n[ \t]*---[ \t]*\n|\n\s*\n/).map(function(b){return b.trim();}).filter(Boolean);
    /* A block may start with a bare table name line; keep it simple: blocks
       whose first line has no delimiter are dropped only if 2 CSV blocks remain. */
    var csvBlocks=blocks.filter(function(b){return /[,;\t|]/.test(b.split("\n")[0]);});
    if(csvBlocks.length<2&&/\bselect\b[\s\S]*\bjoin\b/i.test(raw))
      throw new Error("That is a SQL join with no data — row counts depend on the actual keys, so paste sample rows from both tables as left:/right: CSV blocks (header + a few rows each) plus key: and type: lines, e.g. left:\ncustomer_id,total\n1,50\nright:\ncustomer_id,name\n1,Asha\nkey: customer_id\ntype: left");
    if(csvBlocks.length<2)
      throw new Error("Could not find two CSV tables — paste them as left:/right: blocks, or two CSV blocks separated by a blank line, each starting with a header row like customer_id,name. Got "+csvBlocks.length+" table-like block(s).");
    if(csvBlocks.length>2)
      throw new Error("Found "+csvBlocks.length+" CSV blocks but a join takes exactly two tables — label them left: and right: and remove the extras.");
    sections.left=csvBlocks[0];sections.right=csvBlocks[1];
    detected="two unlabelled CSV blocks pasted (first = left, second = right)"+(english?" + English instruction '"+english+"'":"");
  }

  function parseCSV(text,side){
    var rows=text.split("\n").map(function(l){return l.replace(/\r$/,"");})
      .filter(function(l,idx,arr){return l.trim()||idx<arr.length-1;});
    while(rows.length&&!rows[rows.length-1].trim())rows.pop();
    if(rows.length<1)throw new Error("The "+side+" table is empty.");
    var headerLine=rows[0];
    var delim=[",","\t",";","|"].map(function(d){return{d:d,n:headerLine.split(d).length-1};})
      .sort(function(a,b){return b.n-a.n;})[0];
    if(delim.n===0&&!/^[A-Za-z_][\w ]*$/.test(headerLine.trim()))
      throw new Error("The "+side+" table header '"+headerLine.trim()+"' has no delimiter — paste CSV with a header row like customer_id,name (a single key column named e.g. customer_id also works).");
    function splitRow(line,lineNo){
      var cells=[],cur="",q=false;
      for(var i=0;i<line.length;i++){
        var ch=line[i];
        if(q){
          if(ch==='"'&&line[i+1]==='"'){cur+='"';i++;}
          else if(ch==='"')q=false;
          else cur+=ch;
        }else if(ch==='"'&&cur==="")q=true;
        else if(ch===delim.d){cells.push(cur);cur="";}
        else cur+=ch;
      }
      if(q)throw new Error(side+" table line "+lineNo+" has an unclosed quote: "+line);
      cells.push(cur);
      return cells.map(function(c){return c.trim();});
    }
    var header=splitRow(headerLine,1);
    header.forEach(function(h){
      if(!h)throw new Error("The "+side+" table has an empty column name in its header — name every column.");
      if(/^-?\d+(\.\d+)?$/.test(h))
        throw new Error("The "+side+" table's first row looks like data ('"+headerLine.trim()+"'), not a header — add a header row naming the columns, including the join key.");
    });
    var seenH={};
    header.forEach(function(h){
      if(seenH[h.toLowerCase()])throw new Error("The "+side+" table repeats column '"+h+"' — rename one so output columns stay unambiguous.");
      seenH[h.toLowerCase()]=1;});
    var data=[];
    for(var r=1;r<rows.length;r++){
      if(!rows[r].trim())continue;
      var cells=splitRow(rows[r],r+1);
      if(cells.length!==header.length)
        throw new Error(side+" table line "+(r+1)+" has "+cells.length+" fields but the header has "+header.length+": '"+rows[r].trim()+"' — ragged rows would silently shift values into the wrong columns.");
      data.push(cells);
    }
    if(data.length>5000)
      throw new Error("The "+side+" table has "+data.length+" rows — this visualiser caps at 5,000 rows per side; sample the tables or run the join in SQL.");
    return{header:header,rows:data,delim:delim.d};
  }
  var L=parseCSV(sections.left,"left"),R=parseCSV(sections.right,"right");

  /* Key resolution */
  var assumptions=[];
  var keyPairs;
  if(keySpec){
    keyPairs=keySpec.split(",").map(function(part){
      var p=part.trim(),m=p.match(/^([A-Za-z_][\w]*)\s*(?:=\s*([A-Za-z_][\w]*))?$/);
      if(!m)throw new Error("Key '"+p+"' is not understood — use key: customer_id, key: left_id=right_id, or composite key: region, customer_id.");
      return{left:m[1],right:m[2]||m[1]};
    });
  }else{
    var shared=L.header.filter(function(h){
      return R.header.some(function(rh){return rh.toLowerCase()===h.toLowerCase();});});
    if(!shared.length)
      throw new Error("No shared column name between left ("+L.header.join(", ")+") and right ("+R.header.join(", ")+") to infer a key from — add key: left_col=right_col.");
    keyPairs=[{left:shared[0],right:shared[0]}];
    assumptions.push("key inferred as '"+shared[0]+"' (first shared column"+(shared.length>1?"; also shared: "+shared.slice(1).join(", ")+" — add key: to choose":"")+")");
  }
  function colIndex(table,name,side){
    var idx=table.header.map(function(h){return h.toLowerCase();}).indexOf(name.toLowerCase());
    if(idx<0)throw new Error("Key column '"+name+"' is not in the "+side+" table ("+table.header.join(", ")+") — check spelling or add key: left_col=right_col.");
    return idx;
  }
  keyPairs.forEach(function(kp){
    kp.li=colIndex(L,kp.left,"left");kp.ri=colIndex(R,kp.right,"right");
    kp.left=L.header[kp.li];kp.right=R.header[kp.ri];
  });

  /* Join type */
  var joinType="inner",antiSide="left";
  if(typeSpec){
    var t=typeSpec.toLowerCase().replace(/\s+/g," ").trim();
    if(t==="outer"||t==="full outer")t="full";
    if(t==="left outer")t="left";
    if(t==="right outer")t="right";
    if(t==="right anti"||t==="right semi"){antiSide="right";t=t.split(" ")[1];}
    if(t==="left anti"||t==="left semi")t=t.split(" ")[1];
    if(["inner","left","right","full","anti","semi"].indexOf(t)<0){
      if(t==="cross")
        throw new Error("CROSS JOIN would produce "+L.rows.length+" × "+R.rows.length+" = "+(L.rows.length*R.rows.length)+" rows with no key — that is almost never intended on real tables; if you truly want it, it is 'select * from left cross join right'. Pick inner/left/right/full/anti/semi here.");
      throw new Error("Join type '"+typeSpec+"' is not understood — use inner, left, right, full, anti (left rows with no match) or semi (left rows with a match).");
    }
    joinType=t;
  }else{
    assumptions.push("join type defaulted to inner (only matched rows) — add type: left/right/full/anti/semi to change it");
  }

  function keyOf(row,pairs,side){
    var vals=pairs.map(function(kp){return row[side==="left"?kp.li:kp.ri];});
    if(vals.some(function(v){return v===""||/^null$/i.test(v);}))return null;
    return vals.join("\u0001");
  }
  function keyLabel(key){return key.split("\u0001").join(" + ");}
  var rightByKey={},leftKeyCounts={},rightKeyCounts={};
  var nullLeft=0,nullRight=0;
  L.rows.forEach(function(row){
    var k=keyOf(row,keyPairs,"left");
    if(k===null)nullLeft++;else leftKeyCounts[k]=(leftKeyCounts[k]||0)+1;
  });
  R.rows.forEach(function(row,idx){
    var k=keyOf(row,keyPairs,"right");
    if(k===null)nullRight++;
    else{rightKeyCounts[k]=(rightKeyCounts[k]||0)+1;
      (rightByKey[k]=rightByKey[k]||[]).push(idx);}
  });
  var matchedKeys=Object.keys(leftKeyCounts).filter(function(k){return rightKeyCounts[k];});
  var leftOnlyKeys=Object.keys(leftKeyCounts).filter(function(k){return!rightKeyCounts[k];});
  var rightOnlyKeys=Object.keys(rightKeyCounts).filter(function(k){return!leftKeyCounts[k];});
  var innerRows=matchedKeys.reduce(function(s,k){return s+leftKeyCounts[k]*rightKeyCounts[k];},0);
  var leftMatchedRows=L.rows.filter(function(row){var k=keyOf(row,keyPairs,"left");return k!==null&&rightKeyCounts[k];}).length;
  var rightMatchedRows=R.rows.filter(function(row){var k=keyOf(row,keyPairs,"right");return k!==null&&leftKeyCounts[k];}).length;
  var leftUnmatched=L.rows.length-leftMatchedRows;
  var rightUnmatched=R.rows.length-rightMatchedRows;
  var counts={
    inner:innerRows,
    left:innerRows+leftUnmatched,
    right:innerRows+rightUnmatched,
    full:innerRows+leftUnmatched+rightUnmatched,
    anti:antiSide==="left"?leftUnmatched:rightUnmatched,
    semi:antiSide==="left"?leftMatchedRows:rightMatchedRows
  };

  /* Build exact result rows for the chosen type. */
  var rightKeyIdx={};keyPairs.forEach(function(kp){if(kp.left.toLowerCase()===kp.right.toLowerCase())rightKeyIdx[kp.ri]=1;});
  var outHeader=L.header.slice();
  var rightCols=[];
  R.header.forEach(function(h,idx){
    if(rightKeyIdx[idx])return;
    var name=h;
    if(outHeader.some(function(x){return x.toLowerCase()===name.toLowerCase();}))name=h+"_right";
    outHeader.push(name);rightCols.push(idx);
  });
  if(joinType==="anti"||joinType==="semi"){
    outHeader=(antiSide==="left"?L:R).header.slice();rightCols=[];
  }
  var result=[];
  function joinedRow(lrow,rrow){
    var cells=lrow?lrow.slice():L.header.map(function(h,idx){
      var kp=keyPairs.filter(function(k){return k.li===idx;})[0];
      return kp&&rrow?rrow[kp.ri]:"NULL";});
    rightCols.forEach(function(idx){cells.push(rrow?rrow[idx]:"NULL");});
    return cells;
  }
  var rightMatchedIdx={};
  L.rows.forEach(function(lrow){
    var k=keyOf(lrow,keyPairs,"left");
    var matches=k!==null?(rightByKey[k]||[]):[];
    if(joinType==="anti"&&antiSide==="left"){if(!matches.length)result.push(lrow.slice());return;}
    if(joinType==="semi"&&antiSide==="left"){if(matches.length)result.push(lrow.slice());return;}
    if(matches.length){
      matches.forEach(function(ri){
        rightMatchedIdx[ri]=1;
        if(joinType!=="anti"&&joinType!=="semi")result.push(joinedRow(lrow,R.rows[ri]));
      });
    }else if(joinType==="left"||joinType==="full"){
      result.push(joinedRow(lrow,null));
    }
  });
  if(joinType==="right"||joinType==="full"){
    R.rows.forEach(function(rrow,ri){
      if(!rightMatchedIdx[ri])result.push(joinedRow(null,rrow));
    });
  }
  if((joinType==="anti"||joinType==="semi")&&antiSide==="right"){
    R.rows.forEach(function(rrow){
      var k=keyOf(rrow,keyPairs,"right");
      var has=k!==null&&!!leftKeyCounts[k];
      if(joinType==="anti"&&!has)result.push(rrow.slice());
      if(joinType==="semi"&&has)result.push(rrow.slice());
    });
  }
  if(result.length!==counts[joinType])
    throw new Error("Internal count mismatch ("+result.length+" rows built vs "+counts[joinType]+" counted) — refusing to show inconsistent results.");

  /* Fan-out analysis */
  var fanout=matchedKeys.map(function(k){
    return{key:k,l:leftKeyCounts[k],r:rightKeyCounts[k],rows:leftKeyCounts[k]*rightKeyCounts[k]};})
    .filter(function(f){return f.l>1||f.r>1;})
    .sort(function(a,b){return b.rows-a.rows;});
  var dupLeft=Object.keys(leftKeyCounts).filter(function(k){return leftKeyCounts[k]>1;});
  var dupRight=Object.keys(rightKeyCounts).filter(function(k){return rightKeyCounts[k]>1;});

  var keyDesc=keyPairs.map(function(kp){
    return kp.left===kp.right?kp.left:kp.left+"="+kp.right;}).join(", ");
  var typeLabel=(joinType==="anti"||joinType==="semi"?antiSide+" ":"")+joinType;
  var out=[];
  out.push("Detected: "+detected+" — left "+L.rows.length+" rows × "+L.header.length+" cols, right "+R.rows.length+" rows × "+R.header.length+" cols; key: "+keyDesc+"; type: "+typeLabel+".");
  assumptions.forEach(function(a){out.push("Assumption: "+a+".");});
  out.push("Assumption: empty/NULL keys never match (SQL semantics — NULL = NULL is not true), and key comparison is exact text ('01' ≠ '1', 'Asha' ≠ 'asha'); cast/trim in staging if that is not what you want.");
  out.push("",
    "Venn (distinct keys):  left-only "+leftOnlyKeys.length+"   matched "+matchedKeys.length+"   right-only "+rightOnlyKeys.length,
    "        ╭───────────╮   ╭───────────╮",
    "       ╱  left-only  ╲ ╱  right-only ╲",
    "      │     "+pad(leftOnlyKeys.length,5)+"      X      "+pad(rightOnlyKeys.length,5)+"    │",
    "       ╲             ╱ ╲   matched   ╱",
    "        ╰───────────╯   ╰───"+pad(matchedKeys.length,5)+"───╯",
    "Rows: left "+L.rows.length+" ("+leftMatchedRows+" matched, "+leftUnmatched+" unmatched) · right "+R.rows.length+" ("+rightMatchedRows+" matched, "+rightUnmatched+" unmatched)"+
      (nullLeft||nullRight?" · NULL/empty keys: left "+nullLeft+", right "+nullRight+" (never match)":""),
    "",
    "Type picker — exact output rows for each choice on THIS data:",
    "  inner  "+pad(counts.inner,6)+"  only matched pairs",
    "  left   "+pad(counts.left,6)+"  all left rows; unmatched get NULL right columns",
    "  right  "+pad(counts.right,6)+"  all right rows; unmatched get NULL left columns",
    "  full   "+pad(counts.full,6)+"  both sides kept; NULLs wherever unmatched",
    "  anti   "+pad(counts.anti,6)+"  "+antiSide+" rows with NO match (orphan hunt / incremental load)",
    "  semi   "+pad(counts.semi,6)+"  "+antiSide+" rows WITH a match, once each (existence filter, no fan-out)");
  function pad(n,w){var s=String(n);while(s.length<w)s=" "+s;return s;}

  if(fanout.length){
    out.push("","⚠ Duplicate-key fan-out: "+fanout.length+" matched key(s) repeat on at least one side, so matched pairs multiply (left_count × right_count) instead of pairing 1:1:");
    fanout.slice(0,5).forEach(function(f){
      out.push("    key "+keyLabel(f.key)+": "+f.l+" left × "+f.r+" right = "+f.rows+" output rows");
    });
    if(fanout.length>5)out.push("    … and "+(fanout.length-5)+" more.");
    out.push("  If the right side is meant to be a dimension, dedupe it to one row per key first (or aggregate); if the left is facts, fan-out inflates every SUM downstream. Semi join avoids fan-out when you only need existence.");
  }else if(dupLeft.length||dupRight.length){
    out.push("","Note: duplicate keys exist ("+(dupLeft.length?"left: "+dupLeft.slice(0,3).map(keyLabel).join(", "):"")+(dupLeft.length&&dupRight.length?"; ":"")+(dupRight.length?"right: "+dupRight.slice(0,3).map(keyLabel).join(", "):"")+") but none of them match across sides, so no fan-out in this result.");
  }
  if(leftUnmatched&&joinType==="inner")
    out.push("Note: inner join silently drops "+leftUnmatched+" left row(s) with no match — type: left keeps them with NULLs; type: anti lists exactly those orphans.");
  if(rightUnmatched&&joinType==="left")
    out.push("Note: "+rightUnmatched+" right row(s) match nothing on the left and do not appear in a left join — type: full keeps them, right anti lists them.");

  out.push("","Result — "+typeLabel+" join on "+keyDesc+": "+result.length+" row(s)");
  var show=result.slice(0,200);
  var widths=outHeader.map(function(h,idx){
    return Math.max(h.length,show.reduce(function(mx,r){return Math.max(mx,String(r[idx]).length);},0));});
  function fmtRow(cells){
    return "  "+cells.map(function(c,idx){
      var s=String(c);while(s.length<widths[idx])s+=" ";return s;}).join(" | ");
  }
  out.push(fmtRow(outHeader));
  out.push("  "+widths.map(function(w){return new Array(w+1).join("-");}).join("-+-"));
  show.forEach(function(r){out.push(fmtRow(r));});
  if(result.length>show.length)
    out.push("  … showing first "+show.length+" of "+result.length+" rows (count above is exact).");
  if(!result.length)
    out.push("  (no rows — "+(joinType==="anti"?"every "+antiSide+" row matched, so there are no orphans":joinType==="inner"||joinType==="semi"?"no keys matched across the tables; check key spelling/types on both sides":"the chosen side is empty")+")");

  var onClause=keyPairs.map(function(kp){return "l."+kp.left+" = r."+kp.right;}).join(" and ");
  out.push("","SQL equivalent:");
  if(joinType==="anti"||joinType==="semi"){
    var main=antiSide==="left"?"left_table l":"right_table r";
    var other=antiSide==="left"?"right_table r":"left_table l";
    out.push("  select "+(antiSide==="left"?"l":"r")+".* from "+main,
      "  where "+(joinType==="anti"?"not exists":"exists")+" (select 1 from "+other+" where "+onClause+");");
  }else{
    var kw={inner:"inner join",left:"left join",right:"right join",full:"full outer join"}[joinType];
    out.push("  select l.*, r.* from left_table l "+kw+" right_table r on "+onClause+";",
      "  -- name columns explicitly in real code; l.*/r.* hides key duplication and column-order changes.");
  }
  return out.join("\n");
 }});
