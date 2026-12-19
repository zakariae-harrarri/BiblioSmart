<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            // false : l'adherent n'a pas encore vu la reponse de l'admin (acceptee ou refusee)
            $table->boolean('vu_adherent')->default(true)->after('statut');
        });
    }

    public function down(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            $table->dropColumn('vu_adherent');
        });
    }
};
