<?php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Route,DB,Hash,Mail};
use Illuminate\Support\Str;

// Only a hashed copy of each bearer token is stored in MySQL.
function noteUser(Request $r) {
    $token = $r->bearerToken();
    abort_unless($token, 401, 'Please log in.');
    $id = DB::table('note_tokens')->where('token', hash('sha256', $token))->value('user_id');
    $user = $id ? DB::table('users')->where('id', $id)->first() : null;
    abort_unless($user, 401, 'Invalid session.');
    return $user;
}
function notePublic($u) { return ['id'=>$u->id,'name'=>$u->name,'email'=>$u->email,'avatar'=>$u->avatar,'verified'=>!empty($u->email_verified_at),'preferences'=>json_decode($u->note_preferences ?? '{}',true)]; }
function noteSession($u) {
    $token = Str::random(80);
    DB::table('note_tokens')->insert(['user_id'=>$u->id,'token'=>hash('sha256',$token)]);
    return ['user'=>notePublic($u),'token'=>$token];
}
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/auth/register', function(Request $r) {
        $v=$r->validate(['name'=>'required|string|max:255','email'=>'required|email|max:255|unique:users,email','password'=>'required|string|min:6|max:72|confirmed']);
        $id=DB::table('users')->insertGetId(['name'=>$v['name'],'email'=>$v['email'],'password'=>Hash::make($v['password']),'created_at'=>now(),'updated_at'=>now()]);
        $u=DB::table('users')->find($id);
        try { noteSendCode($u,'verify'); } catch (\Throwable $e) { report($e); }
        return response()->json(noteSession($u),201);
    });
    Route::post('/auth/login', function(Request $r) {
        $v=$r->validate(['email'=>'required|email','password'=>'required|string']);
        $u=DB::table('users')->where('email',$v['email'])->first();
        abort_unless($u && Hash::check($v['password'],$u->password),401,'Invalid email or password.');
        return noteSession($u);
    });
});
Route::get('/auth/me',fn(Request $r)=>['user'=>notePublic(noteUser($r))]);
Route::patch('/auth/profile',function(Request $r){
    $u=noteUser($r);
    $v=$r->validate(['name'=>'required|string|max:255','avatar'=>'nullable|string|max:3000000']);
    if (!empty($v['avatar'])) abort_unless(preg_match('~^data:image/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$~D',$v['avatar']),422,'Invalid avatar.');
    DB::table('users')->where('id',$u->id)->update($v);
    return ['user'=>notePublic(DB::table('users')->find($u->id))];
});
Route::post('/auth/logout',function(Request $r){noteUser($r); DB::table('note_tokens')->where('token',hash('sha256',$r->bearerToken()))->delete();return ['ok'=>true];});
function noteWorkspace($id) {
 $row=DB::table('note_workspaces')->where('user_id',$id)->first();
 return ['data'=>$row?json_decode($row->payload,true):['folders'=>[['id'=>1,'name'=>'Personal'],['id'=>2,'name'=>'School'],['id'=>3,'name'=>'Work']],'notes'=>[],'labels'=>[],'theme'=>'light'],'revision'=>$row?(int)$row->revision:0];
}
Route::get('/workspace',fn(Request $r)=>noteWorkspace(noteUser($r)->id));
Route::put('/workspace',function(Request $r){
 $u=noteUser($r);
 $r->validate(['revision'=>'required|integer|min:0']);
    $v=$r->validate(['folders'=>'present|array','folders.*.id'=>'required|integer','folders.*.name'=>'required|string|max:255','labels'=>'present|array','labels.*.id'=>'required|integer','labels.*.name'=>'required|string|max:255','notes'=>'present|array','notes.*.id'=>'required','notes.*.title'=>'required|string|max:1000','notes.*.content'=>'required|string','notes.*.folderId'=>'required|integer','notes.*.attachments'=>'sometimes|array','notes.*.attachments.*.size'=>'required|integer|min:0|max:10485760','theme'=>'required|in:light,dark']);
    $folderIds=array_column($v['folders'],'id');
    foreach($v['notes'] as $n) abort_unless(in_array($n['folderId'],$folderIds,true),422,'Invalid folder.');
    // Preserve the existing React note shape, including previews, labels and lock metadata.
    $payload=json_encode($r->only(['folders','notes','labels','theme']),JSON_THROW_ON_ERROR);
    abort_if(strlen($payload)>40*1024*1024,413,'Workspace exceeds 40 MB.');
 return DB::transaction(function()use($u,$r,$payload){
  DB::table('users')->where('id',$u->id)->lockForUpdate()->first();
  $current=noteWorkspace($u->id);
  abort_unless($current['revision']===(int)$r->revision,409,'Workspace changed on another device. Local changes retained.');
  $next=$current['revision']+1;
  DB::table('note_workspaces')->upsert([['user_id'=>$u->id,'payload'=>$payload,'revision'=>$next]],['user_id'],['payload','revision']);
  $ids=array_map(fn($n)=>(string)$n['id'],array_filter(json_decode($payload,true)['notes'],fn($n)=>empty($n['passwordHash'])));
  DB::table('note_shares')->where('owner_id',$u->id)->whereNotIn('note_id',$ids)->delete();
  return ['revision'=>$next];
 });
});

// One-time, hashed email tokens. Configure NOTE_FRONTEND_URL in Laravel .env via config below.
function noteSendCode($u,$purpose) {
    $token=Str::random(64);
    DB::table('note_email_codes')->upsert([['user_id'=>$u->id,'purpose'=>$purpose,'digest'=>hash('sha256',$token),'expires_at'=>now()->addMinutes(30)]],['user_id','purpose'],['digest','expires_at']);
    $url=rtrim(config('note.frontend_url'),'/').'/?'.http_build_query(['action'=>$purpose,'token'=>$token]);
    Mail::raw(($purpose==='verify'?'Activate your account: ':'Reset your password: ').$url."\nThis link expires in 30 minutes.",fn($m)=>$m->to($u->email)->subject($purpose==='verify'?'Activate My Notes':'Reset My Notes password'));
}
Route::middleware('throttle:5,1')->group(function(){
 Route::post('/auth/resend',function(Request $r){$u=noteUser($r);if(!$u->email_verified_at)noteSendCode($u,'verify');return ['ok'=>true];});
 Route::post('/auth/forgot',function(Request $r){$v=$r->validate(['email'=>'required|email']);$u=DB::table('users')->where('email',$v['email'])->first();if($u){try{noteSendCode($u,'reset');}catch(\Throwable $e){report($e);}}return ['ok'=>true];});
 Route::post('/auth/verify',function(Request $r){$v=$r->validate(['token'=>'required|string|size:64']);DB::transaction(function()use($v){$c=DB::table('note_email_codes')->where('purpose','verify')->where('digest',hash('sha256',$v['token']))->where('expires_at','>',now())->lockForUpdate()->first();abort_unless($c,422,'Invalid or expired link.');DB::table('users')->where('id',$c->user_id)->update(['email_verified_at'=>now()]);DB::table('note_email_codes')->where('user_id',$c->user_id)->where('purpose','verify')->delete();});return ['ok'=>true];});
 Route::post('/auth/reset',function(Request $r){$v=$r->validate(['token'=>'required|string|size:64','password'=>'required|string|min:6|max:72|confirmed']);DB::transaction(function()use($v){$c=DB::table('note_email_codes')->where('purpose','reset')->where('digest',hash('sha256',$v['token']))->where('expires_at','>',now())->lockForUpdate()->first();abort_unless($c,422,'Invalid or expired link.');DB::table('users')->where('id',$c->user_id)->update(['password'=>Hash::make($v['password'])]);DB::table('note_tokens')->where('user_id',$c->user_id)->delete();DB::table('note_email_codes')->where('user_id',$c->user_id)->where('purpose','reset')->delete();});return ['ok'=>true];});
 Route::post('/auth/password',function(Request $r){$u=noteUser($r);$v=$r->validate(['current_password'=>'required|string','password'=>'required|string|min:6|max:72|confirmed']);abort_unless(Hash::check($v['current_password'],$u->password),422,'Current password is incorrect.');DB::transaction(function()use($u,$v){DB::table('users')->where('id',$u->id)->update(['password'=>Hash::make($v['password'])]);DB::table('note_tokens')->where('user_id',$u->id)->delete();DB::table('note_email_codes')->where('user_id',$u->id)->where('purpose','reset')->delete();});return ['ok'=>true];});
});
Route::patch('/auth/preferences',function(Request $r){$u=noteUser($r);$v=$r->validate(['fontSize'=>'required|integer|in:14,16,18,20,24','defaultColor'=>'required|in:yellow,green,pink,blue,purple,violet,teal,cyan,orange,gold,gray']);DB::table('users')->where('id',$u->id)->update(['note_preferences'=>json_encode($v)]);return ['user'=>notePublic(DB::table('users')->find($u->id))];});

function sharedNote($owner,$id) {
 foreach(noteWorkspace($owner)['data']['notes'] as $n) if((string)$n['id']===(string)$id && empty($n['passwordHash'])) return $n;
 return null;
}
Route::get('/shares',function(Request $r){
 $u=noteUser($r);$incoming=[];$outgoing=[];
 foreach(DB::table('note_shares')->where('recipient_id',$u->id)->orWhere('owner_id',$u->id)->get() as $s){
  $n=sharedNote($s->owner_id,$s->note_id);if(!$n)continue;
  if($s->owner_id==$u->id){$outgoing[]=['id'=>$s->id,'note_id'=>$s->note_id,'email'=>DB::table('users')->where('id',$s->recipient_id)->value('email'),'permission'=>$s->permission];}
  else {$incoming[]=['id'=>$s->id,'note'=>$n,'sender'=>DB::table('users')->where('id',$s->owner_id)->value('email'),'permission'=>$s->permission,'created_at'=>$s->created_at];}
 }
 return compact('incoming','outgoing');
});
Route::post('/shares',function(Request $r){
 $u=noteUser($r);$v=$r->validate(['note_id'=>'required|string|max:100','email'=>'required|email','permission'=>'required|in:read,edit']);
 abort_unless(sharedNote($u->id,$v['note_id']),404,'Save and unlock the note before sharing.');
 $recipient=DB::table('users')->where('email',$v['email'])->first();abort_unless($recipient && $recipient->id!=$u->id,422,'Choose another registered user.');
 DB::transaction(function()use($u,$v,$recipient){DB::table('users')->where('id',$u->id)->lockForUpdate()->first();abort_unless(sharedNote($u->id,$v['note_id']),404);DB::table('note_shares')->upsert([['owner_id'=>$u->id,'recipient_id'=>$recipient->id,'note_id'=>$v['note_id'],'permission'=>$v['permission'],'created_at'=>now(),'updated_at'=>now()]],['owner_id','recipient_id','note_id'],['permission','updated_at']);});return ['ok'=>true];
});
Route::delete('/shares/{id}',function(Request $r,$id){$u=noteUser($r);DB::transaction(function()use($u,$id){DB::table('users')->where('id',$u->id)->lockForUpdate()->first();abort_unless(DB::table('note_shares')->where('id',$id)->where('owner_id',$u->id)->delete(),404);});return ['ok'=>true];});
Route::patch('/shares/{id}',function(Request $r,$id){
 $u=noteUser($r);$v=$r->validate(['title'=>'required|string|max:1000','content'=>'required|string','updatedAt'=>'required|string']);
 return DB::transaction(function()use($u,$id,$v){
  $s=DB::table('note_shares')->where('id',$id)->where('recipient_id',$u->id)->where('permission','edit')->first();abort_unless($s,403);
  DB::table('users')->where('id',$s->owner_id)->lockForUpdate()->first();
  $s=DB::table('note_shares')->where('id',$id)->where('recipient_id',$u->id)->where('permission','edit')->first();abort_unless($s,403);
  $w=noteWorkspace($s->owner_id);$found=false;
  foreach($w['data']['notes'] as &$n){if((string)$n['id']!==$s->note_id||!empty($n['passwordHash']))continue;abort_unless(($n['updatedAt']??'')===$v['updatedAt'],409,'Note changed. Refresh before editing.');$n['title']=$v['title'];$n['content']=$v['content'];$n['updatedAt']=now()->toISOString();$found=true;break;}unset($n);abort_unless($found,404);
  DB::table('note_workspaces')->where('user_id',$s->owner_id)->update(['payload'=>json_encode($w['data'],JSON_THROW_ON_ERROR),'revision'=>$w['revision']+1]);return ['ok'=>true];
 });
});
