<?php

namespace Tests\Feature;

use App\Models\Adherent;
use App\Models\Categorie;
use App\Models\Emprunt;
use App\Models\Livre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BiblioSmartTest extends TestCase
{
    use RefreshDatabase; // base SQLite en memoire : la base MySQL n'est pas touchee

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.gemini.key' => 'cle-de-test']);
        Http::preventStrayRequests(); // aucun vrai appel a Gemini
        $this->connecterAdmin();      // par defaut, les tests sont faits en admin
    }

    private function connecterAdmin(): void
    {
        Sanctum::actingAs(User::firstOrCreate(
            ['email' => 'admin@example.com'],
            ['name' => 'Admin', 'password' => 'motdepasse', 'role' => 'admin'],
        ));
    }

    private function connecterAdherent(string $email = 'sara@example.com'): Adherent
    {
        $adherent = Adherent::firstOrCreate(['email' => $email], ['nom' => 'Alaoui', 'prenom' => 'Sara']);
        Sanctum::actingAs(User::firstOrCreate(['email' => $email], [
            'name' => 'Sara', 'password' => 'motdepasse', 'role' => 'adherent', 'adherent_id' => $adherent->id,
        ]));

        return $adherent;
    }

    private function livre(string $titre, int $quantite = 1): Livre
    {
        $categorie = Categorie::firstOrCreate(['nom' => 'Roman']);

        return Livre::create(['titre' => $titre, 'auteur' => 'Auteur', 'quantite' => $quantite, 'categorie_id' => $categorie->id]);
    }

    private function donneesEmprunt(Livre $livre, bool $rendu = false): array
    {
        $adherent = Adherent::firstOrCreate(['email' => 'sara@example.com'], ['nom' => 'Alaoui', 'prenom' => 'Sara']);

        return [
            'livre_id' => $livre->id,
            'adherent_id' => $adherent->id,
            'date_emprunt' => '2026-12-01',
            'date_retour_prevue' => '2026-12-15',
            'rendu' => $rendu,
        ];
    }

    private function fakeGemini(string $texte): void
    {
        Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => $texte]]]]]])]);
    }

    public function test_nom_de_categorie_unique(): void
    {
        $this->postJson('/api/categories', ['nom' => 'Roman'])->assertCreated();
        $this->postJson('/api/categories', ['nom' => 'Roman'])->assertStatus(422)->assertJsonValidationErrors('nom');

        // Modifier une categorie sans changer son nom reste possible
        $id = Categorie::first()->id;
        $this->putJson("/api/categories/$id", ['nom' => 'Roman', 'description' => 'Test'])->assertOk();
    }

    private function demande(Livre $livre)
    {
        return $this->postJson('/api/mes-emprunts', ['livre_id' => $livre->id, 'date_retour_prevue' => now()->addDays(14)->toDateString()]);
    }

    public function test_demande_refusee_sans_exemplaire_disponible(): void
    {
        $livre = $this->livre('Sapiens', 1);
        Emprunt::create(['adherent_id' => Adherent::create(['nom' => 'B', 'prenom' => 'Y', 'email' => 'y@example.com'])->id] + $this->donneesEmprunt($livre));
        $this->connecterAdherent();

        $this->demande($livre)->assertStatus(422)->assertJsonValidationErrors('livre_id');
        // Un emprunt deja rendu n'occupe pas d'exemplaire
        Emprunt::query()->update(['rendu' => true]);
        $this->demande($livre)->assertCreated();
    }

    public function test_demande_acceptee_par_l_admin(): void
    {
        $livre = $this->livre('Sapiens', 1);
        $this->connecterAdherent();

        // L'adherent demande : en attente, le livre reste disponible
        $id = $this->demande($livre)->assertCreated()->assertJsonPath('statut', 'en_attente')->json('id');
        $this->demande($livre)->assertStatus(422); // pas deux demandes pour le meme livre
        $this->postJson('/api/mes-emprunts', ['livre_id' => $livre->id, 'date_retour_prevue' => now()->addDays(40)->toDateString()])
            ->assertStatus(422)->assertJsonValidationErrors('date_retour_prevue');
        $this->assertSame(1, $livre->exemplairesDisponibles());

        // L'admin recoit la notification et accepte : la duree de 14 jours commence aujourd'hui
        $this->connecterAdmin();
        $this->getJson('/api/notifications')->assertOk()->assertJsonCount(1, 'demandes')->assertJsonPath('demandes.0.livre.titre', 'Sapiens');
        $this->postJson("/api/emprunts/$id/accepter")->assertOk()->assertJsonPath('statut', 'accepte')
            ->assertJsonPath('date_emprunt', now()->toDateString())
            ->assertJsonPath('date_retour_prevue', now()->addDays(14)->toDateString());
        $this->postJson("/api/emprunts/$id/accepter")->assertStatus(422); // deja traitee
        $this->assertSame(0, $livre->exemplairesDisponibles());
        $this->getJson('/api/notifications')->assertJsonCount(0, 'demandes');
    }

    public function test_notifications_de_l_adherent(): void
    {
        $livre = $this->livre('Sapiens', 2);
        $sara = $this->connecterAdherent();
        $id = $this->demande($livre)->json('id');
        $this->getJson('/api/mes-notifications')->assertOk()->assertJsonCount(0, 'reponses');

        // L'admin accepte : l'adherent recoit la reponse
        $this->connecterAdmin();
        $this->postJson("/api/emprunts/$id/accepter")->assertOk();
        $this->getJson('/api/mes-notifications')->assertStatus(403); // l'admin n'est pas un adherent

        $this->connecterAdherent();
        $this->getJson('/api/mes-notifications')->assertOk()
            ->assertJsonCount(1, 'reponses')->assertJsonPath('reponses.0.statut', 'accepte')
            ->assertJsonPath('reponses.0.livre.titre', 'Sapiens');

        // Une fois lue, la reponse disparait
        $this->postJson('/api/mes-notifications/vu')->assertNoContent();
        $this->getJson('/api/mes-notifications')->assertJsonCount(0, 'reponses');

        // Un emprunt en retard et un retour a faire demain
        Emprunt::create(['livre_id' => $livre->id, 'adherent_id' => $sara->id, 'statut' => 'accepte',
            'date_emprunt' => now()->subDays(20)->toDateString(), 'date_retour_prevue' => now()->subDays(3)->toDateString()]);
        Emprunt::find($id)->update(['date_retour_prevue' => now()->addDay()->toDateString()]);
        $this->getJson('/api/mes-notifications')->assertJsonCount(1, 'retards')->assertJsonCount(1, 'bientot');

        // L'admin enregistre le retour : l'adherent est prevenu
        $this->connecterAdmin();
        $this->postJson("/api/emprunts/$id/retour")->assertOk();
        $this->connecterAdherent();
        $this->getJson('/api/mes-notifications')->assertJsonCount(1, 'reponses')
            ->assertJsonPath('reponses.0.rendu', true)->assertJsonCount(0, 'bientot');
    }

    public function test_demande_refusee_ou_annulee(): void
    {
        $livre = $this->livre('Sapiens', 1);
        $this->connecterAdherent();
        $premiere = $this->demande($livre)->json('id');

        $this->connecterAdmin();
        $this->postJson("/api/emprunts/$premiere/refuser")->assertOk()->assertJsonPath('statut', 'refuse');
        $this->postJson("/api/emprunts/$premiere/retour")->assertStatus(422); // jamais sorti

        // Apres un refus, l'adherent peut redemander, puis annuler sa demande
        $this->connecterAdherent();
        $seconde = $this->demande($livre)->assertCreated()->json('id');
        $this->deleteJson("/api/mes-emprunts/$premiere")->assertStatus(422); // deja traitee
        $this->deleteJson("/api/mes-emprunts/$seconde")->assertNoContent();
        $this->assertSame(1, Emprunt::count());
    }

    public function test_modifier_et_rendre_un_emprunt(): void
    {
        $livre = $this->livre('Sapiens', 1);
        $premier = Emprunt::create($this->donneesEmprunt($livre));

        $this->putJson("/api/emprunts/{$premier->id}", $this->donneesEmprunt($livre))->assertOk();
        $this->putJson("/api/emprunts/{$premier->id}", $this->donneesEmprunt($livre, true))->assertOk();
        Emprunt::create($this->donneesEmprunt($livre));

        // L'exemplaire est repris : on ne peut pas remettre le premier emprunt en cours
        $this->putJson("/api/emprunts/{$premier->id}", $this->donneesEmprunt($livre))->assertStatus(422);
    }

    public function test_gemini_injoignable_donne_un_message_clair(): void
    {
        Http::fake(['*' => Http::failedConnection('cURL error 60')]);

        $response = $this->postJson('/api/ai/resume', ['titre' => 'Sapiens', 'auteur' => 'Harari'])->assertStatus(503);
        $this->assertStringContainsString('injoignable', $response->json('message'));
        $this->assertStringNotContainsString('cURL', $response->json('message'));
    }

    public function test_reponse_vide_de_gemini(): void
    {
        $this->fakeGemini('');
        $this->postJson('/api/ai/resume', ['titre' => 'Sapiens', 'auteur' => 'Harari'])->assertStatus(502);
    }

    public function test_recommandations_avec_disponibilite(): void
    {
        $this->livre('Epuise', 0);
        Emprunt::create($this->donneesEmprunt($this->livre('Deja emprunte', 1)));
        foreach (['A', 'B', 'C'] as $titre) {
            $this->livre($titre);
        }
        $this->connecterAdherent(); // l'adherent a aussi acces aux recommandations

        // L'IA repond avec un id inexistant, un doublon et plus de 3 livres
        $ids = [999, ...Livre::pluck('id'), Livre::value('id')];
        $this->fakeGemini(json_encode(array_map(fn ($id) => ['id' => $id, 'raison' => 'ok'], $ids)));

        $response = $this->postJson('/api/ai/recommandations', ['gouts' => 'romans'])->assertOk();

        $this->assertSame(['Epuise', 'Deja emprunte', 'A'], $response->json('recommandations.*.livre.titre'));
        $this->assertSame([false, false, true], $response->json('recommandations.*.disponible'));
    }

    public function test_infos_du_livre_par_l_ia(): void
    {
        $categorie = Categorie::create(['nom' => 'Histoire']);
        $demande = ['titre' => 'Sapiens', 'auteur' => 'Harari'];

        $this->fakeGemini(json_encode(['resume' => 'Un resume.', 'annee' => 2011, 'categorie_id' => $categorie->id]));
        $this->postJson('/api/ai/resume', $demande)->assertOk()
            ->assertExactJson(['resume' => 'Un resume.', 'annee' => 2011, 'categorie_id' => $categorie->id]);
    }

    public function test_infos_inventees_par_l_ia_sont_refusees(): void
    {
        $this->fakeGemini(json_encode(['resume' => '', 'annee' => 'inconnue', 'categorie_id' => 999]));
        $this->postJson('/api/ai/resume', ['titre' => 'X', 'auteur' => 'Y'])->assertOk()
            ->assertExactJson(['resume' => null, 'annee' => null, 'categorie_id' => null]);
    }

    public function test_connexion_et_deconnexion(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/livres')->assertUnauthorized();
        $this->get('/api/livres')->assertUnauthorized(); // meme sans demander du JSON
        $this->postJson('/api/login', ['email' => 'admin@example.com', 'password' => 'faux'])->assertStatus(422);

        $token = $this->postJson('/api/login', ['email' => 'admin@example.com', 'password' => 'motdepasse'])
            ->assertOk()->assertJsonPath('user.role', 'admin')->assertJsonMissingPath('user.password')->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('email', 'admin@example.com');
        $this->withToken($token)->postJson('/api/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_adherent_consulte_sans_modifier(): void
    {
        $livre = $this->livre('Sapiens', 3);
        $emprunt = Emprunt::create($this->donneesEmprunt($livre));
        $autre = Adherent::create(['nom' => 'B', 'prenom' => 'Y', 'email' => 'y@example.com']);
        Emprunt::create(['adherent_id' => $autre->id] + $this->donneesEmprunt($livre));
        $this->connecterAdherent();

        $this->getJson('/api/livres')->assertOk()->assertJsonPath('0.emprunts_en_cours', 2);
        $this->getJson('/api/mes-emprunts')->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $emprunt->id);

        $this->postJson('/api/livres', [])->assertForbidden();
        $this->putJson("/api/livres/{$livre->id}", [])->assertForbidden();
        $this->deleteJson("/api/livres/{$livre->id}")->assertForbidden();
        $this->postJson("/api/emprunts/{$emprunt->id}/retour")->assertForbidden();
        $this->postJson("/api/emprunts/{$emprunt->id}/accepter")->assertForbidden();
        $this->postJson('/api/ai/resume', [])->assertForbidden();
        foreach (['categories', 'adherents', 'emprunts', 'notifications', "emprunts/code/{$emprunt->code}"] as $url) {
            $this->getJson("/api/$url")->assertForbidden();
        }
    }

    public function test_admin_cree_un_compte_adherent(): void
    {
        $infos = ['nom' => 'Idrissi', 'prenom' => 'Omar', 'email' => 'omar@example.com'];
        $id = $this->postJson('/api/adherents', $infos)->assertCreated()->json('id');
        $this->assertNull(User::where('email', 'omar@example.com')->first()); // sans mot de passe : pas de compte

        $this->putJson("/api/adherents/$id", $infos + ['password' => 'court'])->assertStatus(422);
        $this->putJson("/api/adherents/$id", $infos + ['password' => 'motdepasse1'])->assertOk()->assertJsonMissingPath('password');
        $this->postJson('/api/login', ['email' => 'omar@example.com', 'password' => 'motdepasse1'])
            ->assertOk()->assertJsonPath('user.role', 'adherent');

        // Changer l'e-mail sans mot de passe garde l'ancien mot de passe
        $this->putJson("/api/adherents/$id", ['email' => 'omar2@example.com'] + $infos)->assertOk();
        $this->postJson('/api/login', ['email' => 'omar2@example.com', 'password' => 'motdepasse1'])->assertOk();
        $this->putJson("/api/adherents/$id", ['email' => 'admin@example.com'] + $infos)->assertStatus(422);

        $this->deleteJson("/api/adherents/$id")->assertNoContent();
        $this->assertDatabaseMissing('users', ['email' => 'omar2@example.com']);
    }

    public function test_retour_avec_le_qr_code(): void
    {
        $livre = $this->livre('Sapiens', 1);
        $emprunt = $this->getJson('/api/emprunts/' . Emprunt::create($this->donneesEmprunt($livre))->id)->assertOk();
        $code = $emprunt->json('code');
        $this->assertMatchesRegularExpression('/^EMP-[A-Z0-9]{10}$/', $code);

        $this->getJson("/api/emprunts/code/$code")->assertOk()
            ->assertJsonPath('livre.titre', 'Sapiens')->assertJsonPath('adherent.nom', 'Alaoui');
        $this->getJson('/api/emprunts/code/EMP-INCONNU')->assertNotFound();

        $id = $emprunt->json('id');
        $this->postJson("/api/emprunts/$id/retour")->assertOk()
            ->assertJsonPath('rendu', true)->assertJsonPath('date_retour', now()->toDateString());
        $this->postJson("/api/emprunts/$id/retour")->assertStatus(422); // deja rendu
        $this->assertSame(1, $livre->exemplairesDisponibles());
    }
}
