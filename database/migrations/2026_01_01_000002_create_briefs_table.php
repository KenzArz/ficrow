<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('briefs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('client_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->string('category')->default('Umum');
            $table->string('status', 20)->default('draft')->index();
            $table->text('summary')->nullable();
            $table->text('scope')->nullable();
            $table->text('out_of_scope')->nullable();
            $table->text('audience')->nullable();
            $table->text('estimate')->nullable();
            $table->text('deliverables')->nullable();
            $table->text('assets')->nullable();
            $table->timestamp('finalized_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('briefs');
    }
};
