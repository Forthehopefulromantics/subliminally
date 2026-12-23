(function(){
  const KEY='mockdb';
  const load=()=>JSON.parse(localStorage.getItem(KEY)||'{"tables":{},"storage":{}}');
  const save=db=>localStorage.setItem(KEY,JSON.stringify(db));
  const log=(e)=>{ const l=JSON.parse(localStorage.getItem('mocklog')||'[]'); l.push(e); localStorage.setItem('mocklog',JSON.stringify(l)); };
  const user={id:'user-1',email:'tester@example.com',user_metadata:{}};
  const session=()=>localStorage.getItem('mock_logged_in')==='0'?null:{user,access_token:'tok',refresh_token:'r',expires_at:9999999999};
  class Q{
    constructor(t){this.t=t;this.op='select';this.f=[];this.vals=null;this.mode='many';this.opts={};this.ord=null;this.lim=null;}
    select(c,o){ if(this.op==='select') this.opts=o||{}; return this; }
    insert(v){this.op='insert';this.vals=v;return this;}
    update(v){this.op='update';this.vals=v;return this;}
    upsert(v){this.op='upsert';this.vals=v;return this;}
    delete(){this.op='delete';return this;}
    eq(k,v){this.f.push(r=>r[k]===v);return this;}
    neq(k,v){this.f.push(r=>r[k]!==v);return this;}
    in(k,v){this.f.push(r=>v.includes(r[k]));return this;}
    gte(k,v){this.f.push(r=>r[k]>=v);return this;} lte(k,v){this.f.push(r=>r[k]<=v);return this;}
    gt(k,v){this.f.push(r=>r[k]>v);return this;} lt(k,v){this.f.push(r=>r[k]<v);return this;}
    is(k,v){this.f.push(r=>(r[k]??null)===v);return this;}
    order(k,o){this.ord=[k,!(o&&o.ascending===false)];return this;}
    limit(n){this.lim=n;return this;} range(){return this;} not(k,op,v){ if(op==='is') this.f.push(r=>(r[k]??null)!==v); return this; } or(){return this;} filter(){return this;} match(){return this;} ilike(){return this;} contains(){return this;}
    single(){this.mode='single';return this;} maybeSingle(){this.mode='maybe';return this;}
    then(res,rej){ return Promise.resolve().then(()=>this.exec()).then(res,rej); }
    exec(){
      const db=load(); const rows=db.tables[this.t]=db.tables[this.t]||[]; let out;
      const match=r=>this.f.every(f=>f(r));
      if(this.op==='insert'||this.op==='upsert'){
        /* column defaults the real tables have */
        const DEFAULTS={habits:{archived:false,is_core:false,days_of_week:[0,1,2,3,4,5,6],once_on:null,mandala_node_id:null},mandala_nodes:{done:false,done_at:null},mandala_plans:{archived:false},evidence_entries:{is_favorite:false,withdraw_count:0}}[this.t]||{};
        out=(Array.isArray(this.vals)?this.vals:[this.vals]).map(v=>({id:crypto.randomUUID(),created_at:new Date().toISOString(),...JSON.parse(JSON.stringify(DEFAULTS)),...JSON.parse(JSON.stringify(v))}));
        rows.push(...out);
      } else if(this.op==='update'){
        out=rows.filter(match); out.forEach(r=>Object.assign(r,JSON.parse(JSON.stringify(this.vals))));
      } else if(this.op==='delete'){
        out=rows.filter(match); db.tables[this.t]=rows.filter(r=>!match(r));
      } else {
        out=rows.filter(match);
        if(this.ord){ const [k,asc]=this.ord; out=out.slice().sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1)); }
        if(this.lim) out=out.slice(0,this.lim);
      }
      /* Emulates public.sync_once_link() (tested against real Postgres in
         scripts/life-plan-rls-test.sh): a ONE-TIME linked task completes its step. */
      if(this.t==='habit_checkins'&&(this.op==='insert'||this.op==='delete')){
        out.forEach(c=>{ const h=(db.tables.habits||[]).find(x=>x.id===c.habit_id); if(!h||!h.mandala_node_id||!h.once_on) return;
          const n=(db.tables.mandala_nodes||[]).find(x=>x.id===h.mandala_node_id); if(n){ n.done=this.op==='insert'; n.done_at=this.op==='insert'?new Date().toISOString():null; } });
      }
      if(this.op!=='select'){ save(db); log({table:this.t,op:this.op,vals:this.vals,n:out.length}); }
      if(this.opts.head) return {data:null,count:out.length,error:null};
      if(this.mode==='single') return out.length===1?{data:out[0],error:null}:{data:null,error:{message:'expected one row, got '+out.length}};
      if(this.mode==='maybe') return {data:out[0]||null,error:null};
      return {data:out,count:out.length,error:null};
    }
  }
  const toDataUrl=b=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b);});
  const bucket=name=>({
    /* Like the real thing: a path that exists is refused unless upsert is set,
       and uploads can run side by side (the data is read after the await, so two
       at once cannot overwrite each other). Tests can make the next N uploads
       fail with localStorage.mock_upload_fail = N, or all of them with 'all'. */
    async upload(path,blob,opts){
      const failing=localStorage.getItem('mock_upload_fail');
      if(failing){ if(failing!=='all'){ const n=parseInt(failing,10)-1; if(n>0) localStorage.setItem('mock_upload_fail',String(n)); else localStorage.removeItem('mock_upload_fail'); }
        log({storage:name,op:'upload-failed',path}); return {data:null,error:{message:'network lost (injected)'}}; }
      const url=await toDataUrl(blob);
      const db=load();
      if(db.storage[name+'/'+path] && !(opts&&opts.upsert)){ log({storage:name,op:'upload-duplicate',path}); return {data:null,error:{message:'The resource already exists',statusCode:'409'}}; }
      db.storage[name+'/'+path]=url; save(db); log({storage:name,op:'upload',path}); return {data:{path},error:null};
    },
    async createSignedUrl(path){ const u=load().storage[name+'/'+path]; return u?{data:{signedUrl:u},error:null}:{data:null,error:{message:'not found'}}; },
    async createSignedUrls(paths){ const s=load().storage; return {data:paths.map(p=>({path:p,signedUrl:s[name+'/'+p]||null})),error:null}; },
    async remove(paths){ const db=load(); paths.forEach(p=>{ delete db.storage[name+'/'+p]; }); save(db); log({storage:name,op:'remove',paths}); return {data:paths,error:null}; },
    getPublicUrl(p){ return {data:{publicUrl:''}}; },
  });
  window.supabase={ createClient(){ return {
    from:t=>new Q(t),
    storage:{from:bucket},
    rpc:async(name,args)=>{
      if(name==='swap_mandala_steps'){ const db=load(); const ns=db.tables.mandala_nodes||[]; const a=ns.find(n=>n.id===args.a), b=ns.find(n=>n.id===args.b);
        if(!a||!b||a.parent_id!==b.parent_id) return {data:null,error:{message:'step not found',code:'42501'}};
        const t=a.position; a.position=b.position; b.position=t; save(db); log({rpc:name}); }
      return {data:null,error:null}; },
    functions:{invoke:async()=>({data:null,error:null})},
    channel(){ const c={on(){return c;},subscribe(){return c;}}; return c; }, removeChannel(){},
    auth:{
      getSession:async()=>({data:{session:session()},error:null}),
      getUser:async()=>({data:{user:session()&&user},error:null}),
      onAuthStateChange(cb){ setTimeout(()=>cb(session()?'INITIAL_SESSION':'SIGNED_OUT',session()),0); return {data:{subscription:{unsubscribe(){}}}}; },
      signOut:async()=>{ localStorage.setItem('mock_logged_in','0'); return {error:null}; },
      signInWithPassword:async()=>{ localStorage.setItem('mock_logged_in','1'); return {data:{session:session()},error:null}; },
      updateUser:async()=>({data:{},error:null}), resend:async()=>({error:null}),
      exchangeCodeForSession:async()=>({data:{},error:null}),
    }
  }; } };
})();
