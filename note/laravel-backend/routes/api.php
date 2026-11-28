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
Route::get('/workspace',function(Request $r){
    $u=noteUser($r); $data=DB::table('note_workspaces')->where('user_id',$u->id)->value('payload');
    return $data ? json_decode($data,true) : ['folders'=>[['id'=>1,'name'=>'Personal'],['id'=>2,'name'=>'School'],['id'=>3,'name'=>'Work']],'notes'=>[],'labels'=>[],'theme'=>'light'];
});
Route::put('/workspace',function(Request $r){
    $u=noteUser($r);
    $v=$r->validate(['folders'=>'present|array','folders.*.id'=>'required|integer','folders.*.name'=>'required|string|max:255','labels'=>'present|array','labels.*.id'=>'required|integer','labels.*.name'=>'required|string|max:255','notes'=>'present|array','notes.*.id'=>'required','notes.*.title'=>'required|string|max:1000','notes.*.content'=>'required|string','notes.*.folderId'=>'required|integer','notes.*.attachments'=>'sometimes|array','notes.*.attachments.*.size'=>'required|integer|min:0|max:10485760','theme'=>'required|in:light,dark']);
    $folderIds=array_column($v['folders'],'id');
    foreach($v['notes'] as $n) abort_unless(in_array($n['folderId'],$folderIds,true),422,'Invalid folder.');
    // Preserve the existing React note shape, including previews, labels and lock metadata.
    $payload=json_encode($r->only(['folders','notes','labels','theme']),JSON_THROW_ON_ERROR);
    abort_if(strlen($payload)>40*1024*1024,413,'Workspace exceeds 40 MB.');
    DB::table('note_workspaces')->upsert([['user_id'=>$u->id,'payload'=>$payload]],['user_id'],['payload']);
    return ['ok'=>true];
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
