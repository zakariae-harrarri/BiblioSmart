<?php

namespace Database\Seeders;

use App\Models\Adherent;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    // Comptes de demonstration : un admin et un adherent
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@mail.com'],
            ['name' => 'Administrateur', 'password' => '12345678', 'role' => 'admin'],
        );

        // Le compte de l'adherent est lie a sa fiche
        $adherent = Adherent::firstOrCreate(
            ['email' => 'user1@mail.com'],
            ['nom' => 'Alaoui', 'prenom' => 'Sara', 'telephone' => '0600000001'],
        );
        User::firstOrCreate(
            ['email' => $adherent->email],
            ['name' => "{$adherent->prenom} {$adherent->nom}", 'password' => '12345678', 'role' => 'adherent', 'adherent_id' => $adherent->id],
        );
    }
}
