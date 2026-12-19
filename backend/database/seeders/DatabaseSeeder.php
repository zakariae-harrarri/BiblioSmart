<?php

namespace Database\Seeders;

use App\Models\Categorie;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    // Donnees de test : php artisan migrate:fresh --seed (efface toutes les donnees)
    public function run(): void
    {
        $roman = Categorie::create(['nom' => 'Roman', 'description' => 'Romans et littérature']);
        $histoire = Categorie::create(['nom' => 'Histoire', 'description' => "Livres d'histoire"]);
        $science = Categorie::create(['nom' => 'Science', 'description' => 'Sciences et informatique']);

        // Un livre par categorie, cree avec la relation livres()
        $roman->livres()->create([
            'titre' => 'Le Petit Prince', 'auteur' => 'Antoine de Saint-Exupéry', 'annee' => 1943, 'quantite' => 3,
            'resume' => "Un aviateur en panne dans le désert rencontre un petit garçon venu d'une autre planète. L'enfant lui raconte son voyage et lui parle d'amitié, d'amour et de ce qui compte vraiment.",
        ]);
        $histoire->livres()->create([
            'titre' => 'Sapiens', 'auteur' => 'Yuval Noah Harari', 'annee' => 2011, 'quantite' => 2,
            'resume' => "L'auteur raconte l'histoire de l'humanité, des premiers Homo sapiens jusqu'à aujourd'hui, et explique comment les grandes révolutions ont changé nos sociétés.",
        ]);
        $science->livres()->create([
            'titre' => 'Clean Code', 'auteur' => 'Robert C. Martin', 'annee' => 2008, 'quantite' => 1,
            'resume' => 'Un guide pour écrire un code lisible et facile à maintenir : bien nommer, écrire des fonctions courtes, gérer les erreurs et tester.',
        ]);

        $this->call(UserSeeder::class);
    }
}
