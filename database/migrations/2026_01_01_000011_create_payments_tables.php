<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->unique()->constrained('projects')->cascadeOnDelete();
            $table->unsignedBigInteger('total_amount');
            $table->unsignedBigInteger('paid_amount')->default(0);
            $table->timestamp('dp_paid_at')->nullable();
            $table->timestamp('final_paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_payment_id')->constrained('project_payments')->cascadeOnDelete();
            $table->foreignUuid('payer_id')->constrained('users')->cascadeOnDelete();
            $table->string('stage', 20);
            $table->unsignedBigInteger('amount');
            $table->string('status', 20)->default('paid')->index();
            $table->string('provider', 40)->default('escrow_sim');
            $table->string('reference')->unique();
            $table->json('metadata')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('project_payments');
    }
};
