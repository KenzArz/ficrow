<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('candidates', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('brief_id')->constrained('briefs')->cascadeOnDelete();
            $table->foreignUuid('freelancer_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('match_percentage');
            $table->text('match_reason');
            $table->string('status', 20)->default('tersedia');
            $table->timestamps();

            $table->unique(['brief_id', 'freelancer_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('candidates');
    }
};
