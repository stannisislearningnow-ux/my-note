<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::table('users',fn(Blueprint $t)=>$t->longText('avatar')->nullable());
  Schema::create('note_tokens',function(Blueprint $t){$t->id();$t->foreignId('user_id')->constrained()->cascadeOnDelete();$t->string('token',64)->unique();});
  Schema::create('note_workspaces',function(Blueprint $t){$t->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();$t->longText('payload');});
 }
 public function down(): void {Schema::dropIfExists('note_workspaces');Schema::dropIfExists('note_tokens');Schema::table('users',fn(Blueprint $t)=>$t->dropColumn('avatar'));}
};
