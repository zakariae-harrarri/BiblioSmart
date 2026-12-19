<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emprunts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('livre_id')->constrained()->cascadeOnDelete();
            $table->foreignId('adherent_id')->constrained()->cascadeOnDelete();
            $table->date('date_emprunt');
            $table->date('date_retour_prevue');
            $table->boolean('rendu')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emprunts');
    }
};
