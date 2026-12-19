<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            // en_attente : demande de l'adherent ; accepte : livre sorti ; refuse : demande refusee
            // Les emprunts deja enregistres restent "accepte"
            $table->string('statut', 20)->default('accepte')->after('adherent_id');
        });
    }

    public function down(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            $table->dropColumn('statut');
        });
    }
};
