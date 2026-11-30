<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {Schema::table('users',fn(Blueprint $t)=>$t->text('note_preferences')->nullable());Schema::create('note_email_codes',function(Blueprint $t){$t->foreignId('user_id')->constrained()->cascadeOnDelete();$t->string('purpose',16);$t->string('digest',64)->unique();$t->timestamp('expires_at');$t->primary(['user_id','purpose']);});}
 public function down():void {Schema::dropIfExists('note_email_codes');Schema::table('users',fn(Blueprint $t)=>$t->dropColumn('note_preferences'));}
};
