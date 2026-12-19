<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Emprunt;
use App\Models\Livre;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EmpruntController extends Controller
{
    private array $rules = [
        'livre_id' => 'required|exists:livres,id',
        'adherent_id' => 'required|exists:adherents,id',
        'date_emprunt' => 'required|date',
        'date_retour_prevue' => 'required|date|after_or_equal:date_emprunt',
        'rendu' => 'boolean',
    ];

    // Refuse l'emprunt (erreur 422) s'il ne reste aucun exemplaire du livre
    private function verifierDisponibilite(int $livreId): void
    {
        if (Livre::findOrFail($livreId)->exemplairesDisponibles() < 1) {
            throw ValidationException::withMessages([
                'livre_id' => "Aucun exemplaire de ce livre n'est disponible.",
            ]);
        }
    }

    // Refuse l'action (erreur 422) si l'emprunt n'est pas dans l'etat attendu
    private function verifierStatut(Emprunt $emprunt, string $statut, string $message): void
    {
        if ($emprunt->statut !== $statut) {
            throw ValidationException::withMessages(['statut' => $message]);
        }
    }

    public function index()
    {
        return Emprunt::with(['livre', 'adherent'])->latest('date_emprunt')->latest('id')->get();
    }

    // GET /api/notifications : demandes a traiter et nombre de retards (pour l'admin)
    public function notifications()
    {
        return [
            'demandes' => Emprunt::with(['livre', 'adherent'])->where('statut', Emprunt::EN_ATTENTE)->oldest()->get(),
            'retards' => Emprunt::enRetard()->count(),
        ];
    }

    // POST /api/mes-emprunts : l'adherent connecte demande un livre
    public function demander(Request $request)
    {
        $data = $request->validate([
            'livre_id' => 'required|exists:livres,id',
            'date_retour_prevue' => 'required|date|after:today|before_or_equal:' . now()->addDays(30)->toDateString(),
        ], [
            'date_retour_prevue.after' => 'La date de retour doit être après aujourd\'hui.',
            'date_retour_prevue.before_or_equal' => 'Un emprunt dure 30 jours au maximum.',
        ]);
        $adherentId = $request->user()->adherent_id;
        abort_unless($adherentId, 403, 'Seul un adhérent peut demander un emprunt.');

        // Pas deux demandes pour le meme livre
        $dejaDemande = Emprunt::where('adherent_id', $adherentId)->where('livre_id', $data['livre_id'])
            ->where('rendu', false)->whereIn('statut', [Emprunt::EN_ATTENTE, Emprunt::ACCEPTE])->exists();
        if ($dejaDemande) {
            throw ValidationException::withMessages(['livre_id' => 'Vous avez déjà une demande ou un emprunt en cours pour ce livre.']);
        }
        $this->verifierDisponibilite($data['livre_id']);

        $emprunt = Emprunt::create($data + [
            'adherent_id' => $adherentId,
            'date_emprunt' => now()->toDateString(),
            'statut' => Emprunt::EN_ATTENTE,
        ]);

        return response()->json($emprunt->load('livre.categorie'), 201);
    }

    // DELETE /api/mes-emprunts/{id} : l'adherent annule sa demande (seulement si elle est en attente)
    public function annuler(Request $request, Emprunt $emprunt)
    {
        abort_unless($emprunt->adherent_id === $request->user()->adherent_id, 404);
        $this->verifierStatut($emprunt, Emprunt::EN_ATTENTE, 'Seule une demande en attente peut être annulée.');
        $emprunt->delete();

        return response()->noContent();
    }

    // POST /api/emprunts/{id}/accepter : le livre sort, la duree demandee commence aujourd'hui
    public function accepter(Emprunt $emprunt)
    {
        $this->verifierStatut($emprunt, Emprunt::EN_ATTENTE, 'Cette demande a déjà été traitée.');
        $this->verifierDisponibilite($emprunt->livre_id);

        $jours = max(1, $emprunt->date_emprunt->diffInDays($emprunt->date_retour_prevue));
        $emprunt->update([
            'statut' => Emprunt::ACCEPTE,
            'vu_adherent' => false,
            'date_emprunt' => now()->toDateString(),
            'date_retour_prevue' => now()->addDays($jours)->toDateString(),
        ]);

        return $emprunt->load(['livre', 'adherent']);
    }

    // POST /api/emprunts/{id}/refuser
    public function refuser(Emprunt $emprunt)
    {
        $this->verifierStatut($emprunt, Emprunt::EN_ATTENTE, 'Cette demande a déjà été traitée.');
        $emprunt->update(['statut' => Emprunt::REFUSE, 'vu_adherent' => false]);

        return $emprunt->load(['livre', 'adherent']);
    }

    public function show(Emprunt $emprunt)
    {
        return $emprunt->load(['livre', 'adherent']);
    }

    public function update(Request $request, Emprunt $emprunt)
    {
        $data = $request->validate($this->rules);
        if ($emprunt->statut !== Emprunt::ACCEPTE && ($data['rendu'] ?? false)) {
            throw ValidationException::withMessages(['rendu' => "Cette demande n'a pas été acceptée."]);
        }
        $enCours = $emprunt->statut === Emprunt::ACCEPTE && ! ($data['rendu'] ?? $emprunt->rendu);
        // Cet emprunt occupe deja un exemplaire si le livre ne change pas
        $dejaCompte = ! $emprunt->rendu && $emprunt->livre_id == $data['livre_id'];
        if ($enCours && ! $dejaCompte) {
            $this->verifierDisponibilite($data['livre_id']);
        }
        // Livre marque comme rendu : l'adherent recoit une notification
        if (! $emprunt->rendu && ($data['rendu'] ?? false)) {
            $data['vu_adherent'] = false;
        }
        $emprunt->update($data);
        return $emprunt->load(['livre', 'adherent']);
    }

    // GET /api/mes-emprunts : seulement les emprunts de l'adherent connecte
    public function mesEmprunts(Request $request)
    {
        return Emprunt::with(['livre.categorie', 'adherent'])
            ->where('adherent_id', $request->user()->adherent_id)
            ->latest('date_emprunt')->latest('id')->get();
    }

    // GET /api/mes-notifications : ce que l'adherent doit savoir
    // (reponses de l'admin et retours enregistres pas encore vus, retards, retours a faire dans les 2 jours)
    public function mesNotifications(Request $request)
    {
        $adherent = $request->user()->adherent_id;
        abort_unless($adherent, 403, 'Ce compte n\'est pas lié à un adhérent.');
        $miens = fn () => Emprunt::with('livre')->where('adherent_id', $adherent);

        return [
            'reponses' => $miens()->where('vu_adherent', false)->latest('updated_at')->get(),
            'retards' => $miens()->enRetard()->orderBy('date_retour_prevue')->get(),
            'bientot' => $miens()->enCours()
                ->whereBetween('date_retour_prevue', [now()->toDateString(), now()->addDays(2)->toDateString()])
                ->orderBy('date_retour_prevue')->get(),
        ];
    }

    // POST /api/mes-notifications/vu : l'adherent a lu les reponses de l'admin
    public function notificationsVues(Request $request)
    {
        Emprunt::where('adherent_id', $request->user()->adherent_id)->where('vu_adherent', false)->update(['vu_adherent' => true]);

        return response()->noContent();
    }

    // GET /api/emprunts/code/{code} : emprunt correspondant au QR code scanne
    public function parCode(string $code)
    {
        $emprunt = Emprunt::with(['livre', 'adherent'])->where('code', $code)->first();
        abort_unless($emprunt, 404, 'Aucun emprunt ne correspond à ce code.');

        return $emprunt;
    }

    // POST /api/emprunts/{id}/retour : le livre est rendu
    public function retour(Emprunt $emprunt)
    {
        $this->verifierStatut($emprunt, Emprunt::ACCEPTE, "Cette demande n'a pas été acceptée : le livre n'est pas sorti.");
        if ($emprunt->rendu) {
            throw ValidationException::withMessages(['rendu' => 'Ce livre a déjà été rendu.']);
        }
        // vu_adherent = false : l'adherent est prevenu que son retour est enregistre
        $emprunt->update(['rendu' => true, 'vu_adherent' => false]);

        return $emprunt->load(['livre', 'adherent']);
    }

    public function destroy(Emprunt $emprunt)
    {
        $emprunt->delete();
        return response()->noContent();
    }
}
