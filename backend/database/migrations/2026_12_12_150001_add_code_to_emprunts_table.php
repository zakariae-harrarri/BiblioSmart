<?php

use App\Models\Emprunt;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            $table->string('code', 20)->nullable()->unique(); // contenu du QR code
            $table->date('date_retour')->nullable();          // date reelle du retour
        });

        // Les emprunts deja enregistres recoivent aussi un code
        foreach (DB::table('emprunts')->pluck('id') as $id) {
            DB::table('emprunts')->where('id', $id)->update(['code' => Emprunt::nouveauCode()]);
        }
    }

    public function down(): void
    {
        Schema::table('emprunts', function (Blueprint $table) {
            $table->dropUnique(['code']);
            $table->dropColumn(['code', 'date_retour']);
        });
    }
};
