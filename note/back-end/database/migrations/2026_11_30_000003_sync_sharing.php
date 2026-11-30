<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {
  Schema::table('note_workspaces',fn(Blueprint $t)=>$t->unsignedBigInteger('revision')->default(0));
  Schema::create('note_shares',function(Blueprint $t){$t->id();$t->foreignId('owner_id')->constrained('users')->cascadeOnDelete();$t->foreignId('recipient_id')->constrained('users')->cascadeOnDelete();$t->string('note_id',100);$t->string('permission',10);$t->timestamps();$t->unique(['owner_id','recipient_id','note_id']);});
 }
 public function down():void {Schema::dropIfExists('note_shares');Schema::table('note_workspaces',fn(Blueprint $t)=>$t->dropColumn('revision'));}
};
