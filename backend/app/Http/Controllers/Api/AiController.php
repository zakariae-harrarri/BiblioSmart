<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categorie;
use App\Models\Livre;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AiController extends Controller
{
    /**
     * Envoie une question (prompt) a l'API Gemini et retourne le texte de la reponse.
     */
    private function askGemini(string $prompt, bool $json = false): string
    {
        $key = config('services.gemini.key');
        if (! $key) {
            abort(500, "La cle GEMINI_API_KEY n'est pas definie dans le fichier .env");
        }

        $model = config('services.gemini.model');
        $body = ['contents' => [['parts' => [['text' => $prompt]]]]];
        if ($json) {
            // On demande a Gemini de repondre en JSON
            $body['generationConfig'] = ['responseMimeType' => 'application/json'];
        }

        try {
            $response = Http::withHeaders(['x-goog-api-key' => $key])
                ->timeout(60)
                ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", $body);
        } catch (ConnectionException $e) {
            // Pas d'internet, delai depasse, probleme SSL...
            report($e);
            abort(503, "Le service d'IA est injoignable. Vérifiez la connexion internet et réessayez.");
        }

        if ($response->failed()) {
            abort(502, 'Erreur Gemini : ' . $response->json('error.message', 'reponse invalide'));
        }

        $texte = trim($response->json('candidates.0.content.parts.0.text') ?? '');
        if ($texte === '') {
            abort(502, "L'IA n'a pas donné de réponse. Veuillez réessayer.");
        }

        return $texte;
    }

    /**
     * POST /api/ai/resume
     * A partir du titre et de l'auteur : resume, annee et categorie (parmi celles de la base).
     */
    public function resume(Request $request)
    {
        $data = $request->validate([
            'titre' => 'required|string|max:255',
            'auteur' => 'required|string|max:255',
        ]);

        // L'IA doit choisir la categorie parmi celles qui existent deja
        $categories = Categorie::all();
        $liste = $categories->map(fn ($c) => "id={$c->id} | {$c->nom} | {$c->description}")->implode("\n");

        $prompt = "Voici les categories de la bibliotheque :\n{$liste}\n\n"
            . "Pour le livre \"{$data['titre']}\" de {$data['auteur']}, donne : "
            . "un resume en francais (4 a 5 phrases, sans spoiler la fin, sans mise en forme Markdown), "
            . "l'annee de la premiere publication, "
            . "et l'id de la categorie la plus adaptee UNIQUEMENT dans cette liste (null si aucune ne convient). "
            . "Si tu ne connais pas ce livre, mets null partout. N'invente rien. "
            . "Reponds en JSON avec ce format exact : "
            . '{"resume": "texte", "annee": 1943, "categorie_id": 1}';

        $reponse = json_decode($this->askGemini($prompt, true), true);
        $reponse = is_array($reponse) ? $reponse : [];

        // On verifie la reponse avant de l'envoyer a React
        $resume = $reponse['resume'] ?? null;
        $annee = filter_var($reponse['annee'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => (int) date('Y')]]);
        $categorie = $categories->firstWhere('id', $reponse['categorie_id'] ?? null);

        return [
            'resume' => is_string($resume) && trim($resume) !== '' ? trim($resume) : null,
            'annee' => $annee ?: null,
            'categorie_id' => $categorie?->id,
        ];
    }

    /**
     * POST /api/ai/recommandations
     * Recommande des livres de la bibliotheque selon les gouts du lecteur,
     * et indique pour chacun s'il est disponible.
     */
    public function recommandations(Request $request)
    {
        $data = $request->validate(['gouts' => 'required|string|max:500']);

        $livres = Livre::with('categorie')->avecEmpruntsEnCours()->get();
        if ($livres->isEmpty()) {
            return ['recommandations' => []];
        }

        // La disponibilite est calculee par Laravel, pas par l'IA
        $estDisponible = fn ($l) => $l->quantite > $l->emprunts_en_cours;

        // On donne a l'IA la liste des livres de la bibliotheque
        $catalogue = $livres->map(fn ($l) => "id={$l->id} | {$l->titre} | {$l->auteur} | "
            . ($l->categorie->nom ?? '') . ' | ' . ($estDisponible($l) ? 'disponible' : 'non disponible'))
            ->implode("\n");

        $prompt = "Tu es le bibliothecaire. Voici le catalogue de la bibliotheque :\n{$catalogue}\n\n"
            . "Un lecteur dit : \"{$data['gouts']}\".\n"
            . "Choisis au maximum 3 livres UNIQUEMENT dans ce catalogue, sans proposer deux fois le meme titre. "
            . "A interet egal, prefere un livre disponible. Ne parle pas de la disponibilite dans la raison. "
            . "Reponds en JSON avec ce format exact : "
            . '[{"id": 1, "raison": "explication courte en francais"}]';

        $reponse = json_decode($this->askGemini($prompt, true), true) ?? [];

        // On garde seulement les ids qui existent vraiment, sans doublon et 3 au maximum
        $resultat = collect($reponse)
            ->filter(fn ($r) => isset($r['id']) && $livres->contains('id', $r['id']))
            ->unique('id')
            ->take(3)
            ->map(fn ($r) => ['livre' => $livres->firstWhere('id', $r['id']), 'raison' => $r['raison'] ?? ''])
            ->map(fn ($r) => $r + ['disponible' => $estDisponible($r['livre'])])
            ->values();

        return ['recommandations' => $resultat];
    }
}
